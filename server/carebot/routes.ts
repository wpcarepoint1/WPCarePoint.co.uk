import type { Express, Request, Response } from 'express';
import { hasGeminiApiKey } from './geminiClient.ts';
import { classifyAndRecordCareBotTopic } from '../advisor/telemetryStore.ts';
import {
  getCareBotAdminOverview,
  getCareBotPublicStatus,
  ingestWordPressWebhookDocument,
  recordCareBotLead,
  syncKnowledgeBase,
  updateSourceSettings,
} from './knowledgeSync.ts';
import { runCareBotChat } from './ragService.ts';
import { getRegionalConfig } from './regions.ts';
import { buildCareBotFallbackReply } from '../../src/lib/serviceMatcher.ts';
import { submitPublicProjectEnquiry } from '../admin/workspaceStore.ts';
import {
  claimFirstRunAdminPasscode,
  createRateLimiter,
  getAdminAuthStatus,
  getClientIp,
  issueAdminSessionToken,
  sanitiseVisitorInput,
  sanitizePublicUrl,
  verifyAdminPasscode,
  verifyAdminRequest,
  verifyWordPressWebhookRequest,
} from './security.ts';
import type {
  CareBotChatRequest,
  CareBotHistoryTurn,
  KnowledgeSourceId,
} from './types.ts';

const chatRateLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 24 });
const leadRateLimiter = createRateLimiter({ windowMs: 10 * 60_000, maxRequests: 10 });
const adminAuthLimiter = createRateLimiter({ windowMs: 5 * 60_000, maxRequests: 12 });

const VALID_SOURCES = new Set<KnowledgeSourceId>([
  'website-pages',
  'website-llms-reference',
  'wordpress-rest-api',
  'wordpress-webhook',
]);

function requireAdminAuth(req: Request, res: Response): boolean {
  if (!verifyAdminRequest(req)) {
    res.status(401).json({
      error: 'Administrator authentication is required to access knowledge management.',
    });
    return false;
  }
  return true;
}

export function registerCareBotRoutes(app: Express): void {
  app.get('/api/carebot/status', (_req, res) => {
    res.json(getCareBotPublicStatus('uk'));
  });

  app.post('/api/carebot/chat', async (req, res) => {
    const ip = getClientIp(req);
    const rate = chatRateLimiter.check(`chat:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Too many messages sent in a short window. Please wait a moment or email wpcarepoint@gmail.com.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const message = sanitiseVisitorInput(body.message, 1200);
    if (!message || message.length < 2) {
      res.status(400).json({
        error: 'Please enter a clear question (at least 2 characters).',
      });
      return;
    }

    const region = 'uk' as const;
    const language = 'en' as const;
    const currentPath =
      typeof body.currentPath === 'string'
        ? sanitizePublicUrl(body.currentPath) || undefined
        : undefined;

    const history: CareBotHistoryTurn[] = Array.isArray(body.history)
      ? body.history
          .filter(
            (item): item is { role: 'user' | 'assistant'; text: string } =>
              Boolean(item) &&
              typeof item === 'object' &&
              ((item as { role?: unknown }).role === 'user' ||
                (item as { role?: unknown }).role === 'assistant') &&
              typeof (item as { text?: unknown }).text === 'string'
          )
          .slice(-6)
          .map((item) => ({
            role: item.role,
            text: sanitiseVisitorInput(item.text, 600),
          }))
      : [];

    const chatRequest: CareBotChatRequest = {
      message,
      history,
      region,
      language,
      currentPath,
    };

    classifyAndRecordCareBotTopic(message);

    try {
      const response = await runCareBotChat(chatRequest);
      res.json(response);
    } catch {
      const site = getRegionalConfig('uk');
      const fallback = buildCareBotFallbackReply(message, currentPath || '/');
      res.json({
        reply: fallback.answer,
        detectedLanguage: 'en',
        region: 'uk',
        citations: fallback.citations,
        suggestedFollowUps: fallback.suggestedFollowUps,
        offerLeadCapture: fallback.offerLeadCapture,
        offerHumanHandover: fallback.offerHumanHandover,
        blockedBySecurityPolicy: fallback.blockedBySecurityPolicy,
        handoverDetails: {
          email: site.contactEmail,
          contactPath: fallback.handoverDetails.enquiryPath,
          consultationUrl: fallback.handoverDetails.enquiryPath,
          note: hasGeminiApiKey()
            ? 'Live AI response temporarily unavailable; showing guided service matching from public WPCarePoint pages.'
            : 'Guided service matching from WPCarePoint public pages (live AI standby mode).',
        },
      });
    }
  });

  app.post('/api/carebot/lead', (req, res) => {
    const ip = getClientIp(req);
    const rate = leadRateLimiter.check(`lead:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Enquiry submission limit reached. Please email wpcarepoint@gmail.com directly.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const name = sanitiseVisitorInput(body.name, 120);
    const email = sanitiseVisitorInput(body.email, 254);
    const websiteUrl = sanitiseVisitorInput(body.websiteUrl, 250);
    const service = sanitiseVisitorInput(body.service, 120);
    const description = sanitiseVisitorInput(body.description, 2000);
    const consent = body.consent === true;
    const region = 'uk' as const;

    if (!consent) {
      res.status(400).json({
        error: 'Explicit consent is required before submitting your enquiry.',
      });
      return;
    }

    if (
      name.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      service.length < 2 ||
      description.length < 5
    ) {
      res.status(400).json({
        error: 'Please enter your name, a valid email address, selected service, and a brief project description.',
      });
      return;
    }

    let safeWebsite = '';
    if (websiteUrl) {
      const candidate = /^https?:\/\//i.test(websiteUrl)
        ? websiteUrl
        : `https://${websiteUrl}`;
      const validated = sanitizePublicUrl(candidate);
      if (!validated) {
        res.status(400).json({
          error: 'Website URL must be a valid http or https address.',
        });
        return;
      }
      safeWebsite = validated;
    }

    const ALLOWED_SOURCE_CATEGORIES = new Set([
      'organic_search',
      'direct',
      'referral',
      'campaign',
      'contact_form',
      'project_enquiry',
      'carebot',
      'consultation',
      'unknown',
    ]);
    let safeAttribution:
      | {
          sourceCategory: string;
          landingPage?: string;
          referrer?: string;
          utmSource?: string;
          utmMedium?: string;
          utmCampaign?: string;
          utmTerm?: string;
          utmContent?: string;
        }
      | undefined;
    if (body.attribution && typeof body.attribution === 'object' && !Array.isArray(body.attribution)) {
      const a = body.attribution as Record<string, unknown>;
      const rawCat = sanitiseVisitorInput(a.sourceCategory, 40).toLowerCase();
      const sourceCategory = ALLOWED_SOURCE_CATEGORIES.has(rawCat) ? rawCat : 'unknown';
      const rawLanding = sanitiseVisitorInput(a.landingPage, 160).split('?')[0].split('#')[0];
      const landingPage =
        rawLanding.startsWith('/') &&
        !rawLanding.startsWith('//') &&
        !rawLanding.toLowerCase().startsWith('/69admin') &&
        !rawLanding.toLowerCase().startsWith('/api') &&
        !rawLanding.toLowerCase().startsWith('/login') &&
        !rawLanding.toLowerCase().startsWith('/account')
          ? rawLanding
          : undefined;
      const rawRef = sanitiseVisitorInput(a.referrer, 240);
      let referrer: string | undefined;
      if (rawRef) {
        try {
          const parsed = new URL(/^https?:\/\//i.test(rawRef) ? rawRef : `https://${rawRef}`);
          if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            referrer = parsed.hostname.toLowerCase().replace(/^www\./, '').slice(0, 120) || undefined;
          }
        } catch {
          referrer = undefined;
        }
      }
      const utmSource = sanitiseVisitorInput(a.utmSource, 80) || undefined;
      const utmMedium = sanitiseVisitorInput(a.utmMedium, 80) || undefined;
      const utmCampaign = sanitiseVisitorInput(a.utmCampaign, 120) || undefined;
      const utmTerm = sanitiseVisitorInput(a.utmTerm, 120) || undefined;
      const utmContent = sanitiseVisitorInput(a.utmContent, 120) || undefined;
      safeAttribution = {
        sourceCategory,
        ...(landingPage ? { landingPage } : {}),
        ...(referrer ? { referrer } : {}),
        ...(utmSource ? { utmSource } : {}),
        ...(utmMedium ? { utmMedium } : {}),
        ...(utmCampaign ? { utmCampaign } : {}),
        ...(utmTerm ? { utmTerm } : {}),
        ...(utmContent ? { utmContent } : {}),
      };
    }

    const sourcePage =
      typeof body.sourcePage === 'string'
        ? sanitizePublicUrl(body.sourcePage) || undefined
        : safeAttribution?.landingPage;

    let unifiedRef = `WPC-BOT-${Date.now().toString(36).toUpperCase()}`;
    let receivedAt = new Date().toISOString();
    let notificationStatus: string = 'not_configured';

    try {
      const unified = submitPublicProjectEnquiry(
        {
          name,
          email,
          websiteUrl: safeWebsite,
          service,
          description,
          consent: true,
          region,
          sourcePage,
          attribution: safeAttribution,
          websiteConfirm: body.websiteConfirm,
        },
        'carebot'
      );
      unifiedRef = unified.enquiryRef;
      receivedAt = unified.receivedAt;
      notificationStatus = unified.notificationStatus;
    } catch (err) {
      const code =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      const existingRef =
        typeof err === 'object' &&
        err !== null &&
        'enquiryRef' in err &&
        typeof (err as { enquiryRef?: unknown }).enquiryRef === 'string'
          ? (err as { enquiryRef: string }).enquiryRef
          : undefined;
      res.status(code).json({
        error:
          err instanceof Error ? err.message : 'Unable to record your enquiry right now.',
        ...(existingRef ? { enquiryRef: existingRef } : {}),
      });
      return;
    }

    const record = {
      reference: unifiedRef,
      receivedAt,
      region,
      name,
      email,
      websiteUrl: safeWebsite,
      service,
      descriptionLength: description.length,
      ...(safeAttribution ? { attribution: safeAttribution } : {}),
    };

    recordCareBotLead(record);
    const site = getRegionalConfig('uk');

    res.status(201).json({
      ok: true,
      reference: unifiedRef,
      enquiryRef: unifiedRef,
      receivedAt,
      notificationStatus,
      contactEmail: site.contactEmail,
      message:
        notificationStatus === 'not_configured'
          ? `Enquiry recorded under reference ${unifiedRef}. Outbound email alerts are not enabled here, so keep this reference or email ${site.contactEmail} directly if urgent.`
          : `Enquiry recorded under reference ${unifiedRef}. Our UK team handles written scoping directly via ${site.contactEmail}.`,
    });
  });

  app.get('/api/carebot/admin/auth-status', (_req, res) => {
    res.json(getAdminAuthStatus());
  });

  app.post('/api/carebot/admin/claim', (req, res) => {
    const ip = getClientIp(req);
    const rate = adminAuthLimiter.check(`admin:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Too many authentication attempts.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const passcode = typeof body.passcode === 'string' ? body.passcode : '';
    const result = claimFirstRunAdminPasscode(passcode);
    if (!result.ok || !result.token) {
      res.status(400).json({ error: result.error || 'Unable to claim admin access.' });
      return;
    }
    res.status(201).json({ token: result.token, expiresInMs: 4 * 60 * 60 * 1000 });
  });

  app.post('/api/carebot/admin/login', (req, res) => {
    const ip = getClientIp(req);
    const rate = adminAuthLimiter.check(`admin:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Too many authentication attempts.' });
      return;
    }
    const status = getAdminAuthStatus();
    if (!status.configured) {
      res.status(409).json({
        error: 'Administrator passcode is not configured yet. Claim initial admin access first.',
      });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const passcode = typeof body.passcode === 'string' ? body.passcode : '';
    if (!verifyAdminPasscode(passcode)) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }
    res.json({
      token: issueAdminSessionToken(),
      expiresInMs: 4 * 60 * 60 * 1000,
    });
  });

  app.get('/api/carebot/admin/overview', (req, res) => {
    if (!requireAdminAuth(req, res)) return;
    res.json(getCareBotAdminOverview());
  });

  app.post('/api/carebot/admin/sync', async (req, res) => {
    if (!requireAdminAuth(req, res)) return;
    const job = await syncKnowledgeBase('manual');
    res.json({
      job,
      overview: getCareBotAdminOverview(),
    });
  });

  app.post('/api/carebot/admin/sources', async (req, res) => {
    if (!requireAdminAuth(req, res)) return;
    const body = (req.body || {}) as Record<string, unknown>;
    const rawSourceId = typeof body.sourceId === 'string' ? body.sourceId : '';
    const sourceId = VALID_SOURCES.has(rawSourceId as KnowledgeSourceId)
      ? (rawSourceId as KnowledgeSourceId)
      : undefined;
    const enabled = typeof body.enabled === 'boolean' ? body.enabled : undefined;
    const excludePath =
      typeof body.excludePath === 'string' ? sanitiseVisitorInput(body.excludePath, 160) : undefined;
    const includePath =
      typeof body.includePath === 'string' ? sanitiseVisitorInput(body.includePath, 160) : undefined;

    if (!sourceId && !excludePath && !includePath) {
      res.status(400).json({
        error: 'Specify a valid sourceId toggle or excludePath/includePath rule.',
      });
      return;
    }

    const job = await updateSourceSettings({
      sourceId,
      enabled,
      excludePath,
      includePath,
    });
    res.json({
      job,
      overview: getCareBotAdminOverview(),
    });
  });

  app.post('/api/carebot/webhook/wordpress', async (req, res) => {
    if (!verifyWordPressWebhookRequest(req)) {
      res.status(401).json({
        error: 'Invalid or missing WordPress sync webhook credential.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const action = body.action;
    if (
      action !== 'publish' &&
      action !== 'update' &&
      action !== 'unpublish' &&
      action !== 'delete'
    ) {
      res.status(400).json({
        error: 'Webhook action must be publish, update, unpublish, or delete.',
      });
      return;
    }

    const id = sanitiseVisitorInput(body.id, 80);
    const routePath = sanitiseVisitorInput(body.routePath, 180);
    if (!id || !routePath) {
      res.status(400).json({
        error: 'Webhook payload requires non-empty id and routePath.',
      });
      return;
    }

    const title = sanitiseVisitorInput(body.title, 180);
    const category = sanitiseVisitorInput(body.category, 80);
    const content = sanitiseVisitorInput(body.content, 16000);
    const canonicalUrl =
      typeof body.canonicalUrl === 'string'
        ? sanitizePublicUrl(body.canonicalUrl) || undefined
        : undefined;
    const region = 'uk' as const;

    if ((action === 'publish' || action === 'update') && content.length < 20) {
      res.status(400).json({
        error: 'Published webhook updates require public page content (min 20 chars).',
      });
      return;
    }

    const result = await ingestWordPressWebhookDocument({
      action,
      id,
      routePath,
      canonicalUrl,
      title,
      category,
      content,
      region,
    });

    res.json({
      ok: true,
      affectedId: result.affectedId,
      syncJob: result.syncJob,
    });
  });
}
