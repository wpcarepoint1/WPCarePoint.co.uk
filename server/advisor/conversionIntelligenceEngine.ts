import fs from 'node:fs';
import path from 'node:path';
import { CORE_PROTECTED_ROUTES } from '../../src/lib/coreProtectedRoutes.ts';
import {
  LEAD_SOURCE_CATEGORIES,
  LEAD_SOURCE_LABELS,
  LEAD_STATUS_META,
  type AppointmentDoc,
  type BlogArticleDoc,
  type ClientLeadDoc,
  type LeadSourceCategory,
  type PageSeoDoc,
  type ServiceTrackDoc,
} from '../../src/lib/adminTypes.ts';
import type {
  AdvisorApprovalProposal,
  ContentStrategySnapshot,
  ConversionAnalyticsSummary,
  ConversionCheckScore,
  ConversionIntelligenceSnapshot,
  ConversionPageAuditItem,
  ConversionRecentLeadActivityItem,
  ConversionRecommendationItem,
  ConversionUpcomingFollowUpItem,
  GrowthRecommendationItem,
  LeadSourceBreakdownItem,
  PageContentIntelligenceItem,
  TelemetrySnapshot,
  UkLocalKeywordResearchReport,
} from '../../src/types/aiAdvisor.ts';

const SUPPORTING_SERVICE_ROUTES = [
  '/services/search-engine-optimisation/',
  '/services/custom-web-solutions-integrations/',
  '/services/ai-powered-website-development/',
  '/services/branding-brand-identity/',
  '/services/digital-marketing-online-growth/',
];

const HEURISTIC_DISCLAIMER =
  'Internal heuristic conversion check based on local HTML/content structure — not live session conversion rates.';

const DATA_INTEGRITY_NOTICE =
  'Lead counts, statuses, priorities, source attribution, follow-ups, and appointments reflect stored local workspace records only. Missing attribution is kept strictly as "Unknown (Not Recorded)" and never guessed. Page conversion scores are structural HTML/content heuristics, not live analytics or revenue forecasts.';

const ACTUAL_MEASUREMENTS_NOTE =
  'All figures in Lead Pipeline, Source Attribution, Landing Pages, Monthly Trends, and Appointment counts are counted strictly from saved lead, appointment, and local telemetry records in this workspace.';

const ESTIMATED_OPPORTUNITIES_NOTE =
  'Conversion recommendations and growth opportunities are AI/heuristic interpretations of page structure, SEO gaps, and UK/Surrey research — they are not predicted traffic, conversion rate lifts, or guaranteed enquiries.';

interface RawConversionPageData {
  routePath: string;
  pageType: PageContentIntelligenceItem['pageType'];
  title: string;
  html: string;
  bodyText: string;
  h1Count: number;
  h2Count: number;
  wordCount: number;
  hasBookAppointmentLink: boolean;
  hasContactLink: boolean;
  hasMailtoLink: boolean;
  hasTelLink: boolean;
  hasFormTag: boolean;
  hasViewportMeta: boolean;
  hasResponsiveSignals: boolean;
  ctaKeywordHits: number;
  trustSignalHits: number;
  hasPricingOrScopeSignal: boolean;
  hasFaqSignal: boolean;
  hasTestimonialOrProofSignal: boolean;
  hasUkLocalSignal: boolean;
  hasAboveFoldCtaSignal: boolean;
  hasEarlyHeroButton: boolean;
}

function classifyPageType(routePath: string): PageContentIntelligenceItem['pageType'] {
  if (routePath === '/') return 'home';
  if (routePath.startsWith('/blog/') && routePath !== '/blog/') return 'blog';
  if (routePath === '/blog/' || routePath === '/services/' || routePath === '/site-map/') return 'hub';
  if (routePath.startsWith('/services/') || routePath === '/wordpress-speed-optimisation/') return 'service';
  if (routePath === '/book-appointment/') return 'booking';
  if (routePath === '/contact/') return 'contact';
  return 'other';
}

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#39;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&quot;|&ldquo;|&rdquo;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function statusForScore(score: number): 'strong' | 'needs_work' | 'weak' {
  if (score >= 78) return 'strong';
  if (score >= 52) return 'needs_work';
  return 'weak';
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function countPattern(text: string, regex: RegExp): number {
  const matches = text.match(regex);
  return matches ? matches.length : 0;
}

function getTodayUkIsoDate(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/London',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value || '1970';
  const m = parts.find((p) => p.type === 'month')?.value || '01';
  const d = parts.find((p) => p.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
}

function loadRawRouteData(input: {
  rootDir: string;
  seoPages: PageSeoDoc[];
  blogPosts: BlogArticleDoc[];
  services: ServiceTrackDoc[];
}): RawConversionPageData[] {
  const distDir = path.join(input.rootDir, 'dist');
  const contentBlogDir = path.join(input.rootDir, 'content', 'blog');

  const seoMap = new Map<string, PageSeoDoc>();
  for (const s of input.seoPages) {
    const key = s.routePath.endsWith('/') ? s.routePath : `${s.routePath}/`;
    seoMap.set(key, s);
  }

  const serviceMap = new Map<string, ServiceTrackDoc>();
  for (const svc of input.services) {
    if (!svc.routePath) continue;
    const key = svc.routePath.endsWith('/') ? svc.routePath : `${svc.routePath}/`;
    serviceMap.set(key, svc);
  }

  const cmsBlogMap = new Map<string, BlogArticleDoc>();
  for (const b of input.blogPosts) {
    if (b.status === 'published' && b.slug) {
      cmsBlogMap.set(`/blog/${b.slug}/`, b);
    }
  }

  const builtInBlogFiles = new Map<string, string>();
  if (fs.existsSync(contentBlogDir)) {
    for (const file of fs.readdirSync(contentBlogDir)) {
      if (!file.endsWith('.md')) continue;
      builtInBlogFiles.set(`/blog/${file.slice(0, -3)}/`, path.join(contentBlogDir, file));
    }
  }

  const allRoutes = Array.from(
    new Set([
      ...CORE_PROTECTED_ROUTES,
      ...SUPPORTING_SERVICE_ROUTES,
      ...builtInBlogFiles.keys(),
      ...cmsBlogMap.keys(),
    ])
  ).sort();

  return allRoutes.map((routePath) => {
    const pageType = classifyPageType(routePath);
    const mdPath = builtInBlogFiles.get(routePath);
    const cmsBlog = cmsBlogMap.get(routePath);
    const seoOverride = seoMap.get(routePath);
    const serviceDoc = serviceMap.get(routePath);

    let html = '';
    let title = '';
    let bodyText = '';
    let h1Count = 0;
    let h2Count = 0;

    const candidateHtml =
      routePath === '/'
        ? path.join(distDir, 'index.html')
        : path.join(distDir, routePath.replace(/^\/+|\/+$/g, ''), 'index.html');

    if (fs.existsSync(candidateHtml)) {
      try {
        html = fs.readFileSync(candidateHtml, 'utf-8');
        const tMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        title = tMatch ? stripTags(tMatch[1]) : '';
        h1Count = countPattern(html, /<h1\b/gi);
        h2Count = countPattern(html, /<h2\b/gi);
        const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        bodyText = stripTags(bodyMatch ? bodyMatch[1] : html);
      } catch {
        // leave empty
      }
    }

    if (mdPath && (!bodyText || bodyText.length < 180)) {
      try {
        const md = fs.readFileSync(mdPath, 'utf-8');
        const fmMatch = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
        const fm = fmMatch?.[1] || '';
        const body = fmMatch?.[2] || md;
        const tMatch = fm.match(/^title:\s*(.+)$/m);
        if (!title && tMatch) {
          title = tMatch[1].replace(/^["']|["']$/g, '').trim();
        }
        h1Count = Math.max(h1Count, 1);
        h2Count = Math.max(h2Count, countPattern(body, /^##\s+/gm));
        bodyText = `${bodyText} ${body}`.trim();
        if (!html) {
          html = body;
        }
      } catch {
        // ignore read errors
      }
    }

    if (cmsBlog) {
      if (!title) title = cmsBlog.metaTitle || cmsBlog.title;
      if (!bodyText || bodyText.length < 180) {
        bodyText = `${cmsBlog.summaryAnswer || ''} ${cmsBlog.bodyMarkdown || ''}`.trim();
      }
      if (!html) html = bodyText;
      h1Count = Math.max(h1Count, 1);
      h2Count = Math.max(h2Count, countPattern(cmsBlog.bodyMarkdown || '', /^##\s+/gm));
    }

    if (serviceDoc && !bodyText) {
      title = title || serviceDoc.title;
      bodyText = `${serviceDoc.subtitle} ${serviceDoc.description} ${(serviceDoc.deliverables || []).join(' ')}`;
    }
    if (seoOverride?.metaTitle) {
      title = seoOverride.metaTitle;
    }

    const lowerHtml = html.toLowerCase();
    const lowerText = bodyText.toLowerCase();
    const wordCount = bodyText ? bodyText.split(/\s+/).filter(Boolean).length : 0;

    // Slice early portion of body HTML to detect above-the-fold CTA presence
    const bodyStart = lowerHtml.indexOf('<body');
    const bodySnippet = bodyStart >= 0 ? lowerHtml.slice(bodyStart, bodyStart + 4200) : lowerHtml.slice(0, 4200);

    const hasBookAppointmentLink =
      /href=["'][^"']*\/book-appointment\/?["']/i.test(html) ||
      /\/book-appointment\//i.test(html);
    const hasContactLink =
      /href=["'][^"']*\/contact\/?["']/i.test(html) ||
      /\/contact\//i.test(html);
    const hasMailtoLink =
      /mailto:wpcarepoint@gmail\.com/i.test(html) ||
      /mailto:/i.test(html) ||
      /wpcarepoint@gmail\.com/i.test(lowerText);
    const hasTelLink = /href=["']tel:/i.test(html);
    const hasFormTag = /<form\b/i.test(html);
    const hasViewportMeta = /<meta[^>]*name=["']viewport["']/i.test(html);
    const hasResponsiveSignals =
      hasViewportMeta || /\b(sm:|md:|lg:|xl:|grid-cols|flex-wrap)\b/.test(html);

    const ctaKeywordHits = countPattern(
      lowerText,
      /\b(book a consultation|book consultation|book an appointment|get started|request a quote|free audit|speak with us|talk to us|email us|start a project|schedule a call|book now|contact us|get in touch|enquire)\b/g
    );

    const trustSignalHits = countPattern(
      lowerText,
      /\b(surrey|nutfield|united kingdom|\buk\b|fiverr|portfolio|verified|ssl|security|gdpr|iso|core web vitals|sla|guarantee|reviews?|clients?|experience|years?|case study|deliverables|transparent|uk-based|response time)\b/g
    );

    const hasPricingOrScopeSignal =
      /\b(£\d+|pricing|care plan|retainer|package|fixed[- ]scope|deliverable|from £|monthly)\b/i.test(
        lowerText
      );
    const hasFaqSignal = /\b(faq|frequently asked|questions)\b/i.test(lowerText);
    const hasTestimonialOrProofSignal =
      /\b(review|testimonial|portfolio|fiverr|rating|case study|proven|trusted)\b/i.test(
        lowerText
      );
    const hasUkLocalSignal =
      /\b(surrey|nutfield|rh1|england|united kingdom|uk-based|london|europe\/london)\b/i.test(
        lowerText
      );

    const hasAboveFoldCtaSignal =
      /\/book-appointment\/|\/contact\/|mailto:/i.test(bodySnippet) ||
      /\b(book|consultation|get in touch|contact)\b/i.test(stripTags(bodySnippet));
    const hasEarlyHeroButton =
      /<(a|button)\b[^>]*class=["'][^"']*(?:rounded|bg-|px-)[^"']*["'][^>]*>/i.test(bodySnippet);

    return {
      routePath,
      pageType,
      title: title || routePath,
      html,
      bodyText,
      h1Count,
      h2Count,
      wordCount,
      hasBookAppointmentLink,
      hasContactLink,
      hasMailtoLink,
      hasTelLink,
      hasFormTag,
      hasViewportMeta,
      hasResponsiveSignals,
      ctaKeywordHits,
      trustSignalHits,
      hasPricingOrScopeSignal,
      hasFaqSignal,
      hasTestimonialOrProofSignal,
      hasUkLocalSignal,
      hasAboveFoldCtaSignal,
      hasEarlyHeroButton,
    };
  });
}

function evaluatePageAudit(
  raw: RawConversionPageData,
  telemetryViews: number,
  telemetryCtaClicks: number
): ConversionPageAuditItem {
  const frictionFlags: string[] = [];

  // 1. CTA Visibility
  let ctaVisScore = 30;
  const ctaVisEvidence: string[] = [];
  if (raw.hasBookAppointmentLink) {
    ctaVisScore += 32;
    ctaVisEvidence.push('links to /book-appointment/');
  }
  if (raw.hasContactLink) {
    ctaVisScore += 18;
    ctaVisEvidence.push('links to /contact/');
  }
  if (raw.ctaKeywordHits >= 3) {
    ctaVisScore += 20;
    ctaVisEvidence.push(`${raw.ctaKeywordHits} CTA phrases detected`);
  } else if (raw.ctaKeywordHits >= 1) {
    ctaVisScore += 10;
    ctaVisEvidence.push(`${raw.ctaKeywordHits} CTA phrase detected`);
  } else {
    ctaVisEvidence.push('no clear action phrase detected in extracted text');
    frictionFlags.push('Low visible CTA phrasing in page content');
  }
  const ctaVisibility: ConversionCheckScore = {
    score: clampScore(ctaVisScore),
    status: statusForScore(clampScore(ctaVisScore)),
    evidence: ctaVisEvidence.join('; '),
  };

  // 2. CTA Placement
  let ctaPlaceScore = 35;
  const ctaPlaceEvidence: string[] = [];
  if (raw.hasAboveFoldCtaSignal) {
    ctaPlaceScore += 35;
    ctaPlaceEvidence.push('early body HTML contains booking/contact action');
  } else {
    ctaPlaceEvidence.push('no booking/contact CTA found in early body HTML');
    if (raw.pageType === 'home' || raw.pageType === 'service') {
      frictionFlags.push('No early above-the-fold conversion link detected');
    }
  }
  if (raw.hasEarlyHeroButton) {
    ctaPlaceScore += 22;
    ctaPlaceEvidence.push('styled action button/link appears in opening HTML');
  }
  if (raw.pageType === 'blog' && raw.hasBookAppointmentLink) {
    ctaPlaceScore += 8;
    ctaPlaceEvidence.push('guide connects readers to consultation booking');
  }
  const ctaPlacement: ConversionCheckScore = {
    score: clampScore(ctaPlaceScore),
    status: statusForScore(clampScore(ctaPlaceScore)),
    evidence: ctaPlaceEvidence.join('; '),
  };

  // 3. Contact Accessibility
  let contactAccScore = 25;
  const contactEvidence: string[] = [];
  if (raw.hasMailtoLink) {
    contactAccScore += 35;
    contactEvidence.push('direct email (wpcarepoint@gmail.com / mailto:) present');
  }
  if (raw.hasContactLink || raw.routePath === '/contact/') {
    contactAccScore += 20;
    contactEvidence.push('/contact/ route reachable');
  }
  if (raw.hasBookAppointmentLink || raw.routePath === '/book-appointment/') {
    contactAccScore += 20;
    contactEvidence.push('/book-appointment/ scheduler reachable');
  }
  if (raw.hasTelLink) {
    contactEvidence.push('telephone link present');
  }
  if (!raw.hasMailtoLink && !raw.hasContactLink && !raw.hasBookAppointmentLink) {
    frictionFlags.push('Missing direct contact or booking link');
  }
  const contactAccessibility: ConversionCheckScore = {
    score: clampScore(contactAccScore),
    status: statusForScore(clampScore(contactAccScore)),
    evidence: contactEvidence.length ? contactEvidence.join('; ') : 'no contact link detected in extracted HTML',
  };

  // 4. Consultation Opportunity
  let consultScore = 25;
  const consultEvidence: string[] = [];
  if (raw.routePath === '/book-appointment/') {
    consultScore = 92;
    consultEvidence.push('dedicated Europe/London consultation booking page');
  } else if (raw.hasBookAppointmentLink) {
    consultScore = raw.ctaKeywordHits >= 2 ? 86 : 78;
    consultEvidence.push('direct path to /book-appointment/ included');
  } else if (raw.pageType === 'service' || raw.pageType === 'home') {
    consultScore = 42;
    consultEvidence.push('no /book-appointment/ link detected on high-intent page');
    frictionFlags.push('High-intent page lacks direct consultation link');
  } else if (raw.pageType === 'blog') {
    consultScore = raw.hasContactLink ? 58 : 38;
    consultEvidence.push('informational guide without direct booking link');
  } else {
    consultScore = raw.hasContactLink ? 64 : 45;
    consultEvidence.push('secondary route with limited consultation prompting');
  }
  const consultationOpportunity: ConversionCheckScore = {
    score: clampScore(consultScore),
    status: statusForScore(clampScore(consultScore)),
    evidence: consultEvidence.join('; '),
  };

  // 5. Service Conversion Structure
  let structScore = 45;
  const structEvidence: string[] = [];
  if (raw.h1Count === 1) {
    structScore += 18;
    structEvidence.push('single clear H1');
  } else if (raw.h1Count === 0) {
    structScore -= 10;
    structEvidence.push('no static H1 detected in HTML');
  }
  if (raw.h2Count >= 3) {
    structScore += 15;
    structEvidence.push(`${raw.h2Count} H2 sections`);
  } else if (raw.h2Count >= 1) {
    structScore += 8;
    structEvidence.push(`${raw.h2Count} H2 section(s)`);
  }
  if (raw.hasPricingOrScopeSignal) {
    structScore += 12;
    structEvidence.push('scope/pricing language present');
  } else if (raw.pageType === 'service') {
    frictionFlags.push('Service page lacks clear pricing or scope framing');
  }
  if (raw.hasFaqSignal) {
    structScore += 10;
    structEvidence.push('FAQ / objection-handling text present');
  }
  if (raw.wordCount < 160 && raw.pageType === 'service') {
    structScore -= 12;
    structEvidence.push(`short extracted copy (${raw.wordCount} words)`);
    frictionFlags.push('Thin static copy for a service conversion page');
  } else {
    structEvidence.push(`${raw.wordCount} extracted words`);
  }
  const serviceConversionStructure: ConversionCheckScore = {
    score: clampScore(structScore),
    status: statusForScore(clampScore(structScore)),
    evidence: structEvidence.join('; '),
  };

  // 6. Trust Signals
  let trustScore = 28;
  const trustEvidence: string[] = [];
  if (raw.hasUkLocalSignal) {
    trustScore += 24;
    trustEvidence.push('UK/Surrey location grounding present');
  }
  if (raw.hasTestimonialOrProofSignal) {
    trustScore += 26;
    trustEvidence.push('portfolio/review/proof references present');
  } else if (raw.pageType === 'service' || raw.pageType === 'home') {
    frictionFlags.push('No visible client proof or portfolio cue detected');
  }
  if (raw.trustSignalHits >= 5) {
    trustScore += 22;
    trustEvidence.push(`${raw.trustSignalHits} credibility term hits`);
  } else if (raw.trustSignalHits >= 2) {
    trustScore += 12;
    trustEvidence.push(`${raw.trustSignalHits} credibility term hits`);
  }
  const trustSignals: ConversionCheckScore = {
    score: clampScore(trustScore),
    status: statusForScore(clampScore(trustScore)),
    evidence: trustEvidence.length ? trustEvidence.join('; ') : 'limited trust markers detected',
  };

  // 7. Contact Form Usability (honest Owner Decision #54 handling)
  let formScore = 50;
  let formEvidence = '';
  if (raw.routePath === '/contact/') {
    if (raw.hasFormTag) {
      formScore = 82;
      formEvidence = 'HTML <form> detected on /contact/';
    } else {
      formScore = 58;
      formEvidence =
        'Email-only contact page (wpcarepoint@gmail.com) per Owner Decision #54 — no backend contact form exists; visitors rely on mailto: or /book-appointment/.';
      frictionFlags.push('Email-only /contact/ page (no embedded enquiry form per Owner Decision #54)');
    }
  } else if (raw.routePath === '/book-appointment/') {
    formScore = raw.hasFormTag ? 90 : 78;
    formEvidence = 'Consultation booking interface routes submissions directly into local workspace appointments.';
  } else if (raw.hasFormTag) {
    formScore = 76;
    formEvidence = 'HTML <form> element present on page';
  } else {
    formScore = raw.hasBookAppointmentLink || raw.hasMailtoLink ? 70 : 48;
    formEvidence =
      raw.hasBookAppointmentLink || raw.hasMailtoLink
        ? 'No inline form; directs visitors to /book-appointment/ or email-only /contact/.'
        : 'No inline form and no obvious enquiry destination.';
  }
  const contactFormUsability: ConversionCheckScore = {
    score: clampScore(formScore),
    status: statusForScore(clampScore(formScore)),
    evidence: formEvidence,
  };

  // 8. Mobile Conversion Experience
  let mobileScore = 40;
  const mobileEvidence: string[] = [];
  if (raw.hasViewportMeta) {
    mobileScore += 30;
    mobileEvidence.push('viewport meta tag present');
  } else if (raw.html.length > 0 && raw.html.includes('<html')) {
    mobileEvidence.push('viewport meta not detected in static HTML');
    frictionFlags.push('Missing viewport meta in static HTML');
  } else {
    mobileScore += 20;
    mobileEvidence.push('rendered via shared React SPA shell (inherits global viewport)');
  }
  if (raw.hasResponsiveSignals) {
    mobileScore += 20;
    mobileEvidence.push('responsive layout classes detected');
  }
  if (raw.hasMailtoLink || raw.hasBookAppointmentLink) {
    mobileScore += 10;
    mobileEvidence.push('tap-friendly booking/email links present');
  }
  const mobileConversionExperience: ConversionCheckScore = {
    score: clampScore(mobileScore),
    status: statusForScore(clampScore(mobileScore)),
    evidence: mobileEvidence.join('; '),
  };

  const overallConversionHeuristic = clampScore(
    ctaVisibility.score * 0.16 +
      ctaPlacement.score * 0.14 +
      contactAccessibility.score * 0.12 +
      consultationOpportunity.score * 0.14 +
      serviceConversionStructure.score * 0.14 +
      trustSignals.score * 0.12 +
      contactFormUsability.score * 0.08 +
      mobileConversionExperience.score * 0.1
  );

  return {
    routePath: raw.routePath,
    pageType: raw.pageType,
    title: raw.title,
    ctaVisibility,
    ctaPlacement,
    contactAccessibility,
    consultationOpportunity,
    serviceConversionStructure,
    trustSignals,
    contactFormUsability,
    mobileConversionExperience,
    overallConversionHeuristic,
    frictionFlags: Array.from(new Set(frictionFlags)),
    verifiedCtaClicks: telemetryCtaClicks,
    verifiedPageViews: telemetryViews,
    disclaimer: HEURISTIC_DISCLAIMER,
  };
}

function normalizeRouteKey(routePath: string): string {
  const clean = (routePath || '').trim().split('?')[0].split('#')[0];
  if (!clean) return '/';
  if (clean === '/') return '/';
  return clean.endsWith('/') ? clean : `${clean}/`;
}

function buildConversionRecommendations(
  audits: ConversionPageAuditItem[],
  proposals: AdvisorApprovalProposal[]
): ConversionRecommendationItem[] {
  const items: ConversionRecommendationItem[] = [];

  const isQueuedForRoute = (routePath: string, titleToken: string): { queued: boolean; proposalId?: string } => {
    const token = titleToken.toLowerCase();
    const match = proposals.find((p) => {
      if (p.status === 'rejected' || p.status === 'dismissed') return false;
      const target =
        p.seoDraft?.routePath ||
        p.improvementDraft?.targetPath ||
        '';
      const label = (p.improvementDraft?.action || p.seoDraft?.pageLabel || p.whyRecommended || '').toLowerCase();
      return normalizeRouteKey(target) === routePath && (label.includes(token) || label.includes('conversion'));
    });
    return { queued: Boolean(match), proposalId: match?.id };
  };

  // Homepage CTA
  const home = audits.find((a) => a.routePath === '/');
  if (home) {
    const queued = isQueuedForRoute('/', 'homepage');
    items.push({
      id: 'conv-rec-homepage-cta',
      category: 'homepage_cta',
      targetRoute: '/',
      priority: home.ctaPlacement.score < 70 || home.overallConversionHeuristic < 75 ? 'high' : 'medium',
      title: 'Strengthen homepage primary consultation CTA & UK proof pairing',
      evidence: [
        `Homepage heuristic score: ${home.overallConversionHeuristic}/100`,
        `CTA placement: ${home.ctaPlacement.score}/100 (${home.ctaPlacement.evidence})`,
        `Verified telemetry on /: ${home.verifiedPageViews} views, ${home.verifiedCtaClicks} CTA clicks (session total)`,
      ],
      aiInterpretation:
        'Pairing the opening WordPress value proposition with one clear consultation CTA and concise Surrey/UK trust proof typically reduces decision friction for first-time visitors.',
      recommendedChange:
        'Ensure the hero displays a single high-contrast "Book a Consultation" button linking to /book-appointment/ alongside a secondary "Explore Care Plans" link and clear UK-based response expectation.',
      alreadyInQueue: queued.queued,
      linkedProposalId: queued.proposalId,
    });
  }

  // Contact page (honest Owner Decision #54 note)
  const contact = audits.find((a) => a.routePath === '/contact/');
  if (contact) {
    const queued = isQueuedForRoute('/contact/', 'contact');
    items.push({
      id: 'conv-rec-contact-form',
      category: 'contact_form',
      targetRoute: '/contact/',
      priority: 'high',
      title: 'Improve email-only /contact/ conversion clarity without changing Decision #54',
      evidence: [
        `/contact/ currently operates email-only (wpcarepoint@gmail.com) per Owner Decision #54 — no backend contact form exists.`,
        `Contact form usability check: ${contact.contactFormUsability.score}/100 (${contact.contactFormUsability.evidence})`,
      ],
      aiInterpretation:
        'Email-only contact pages lose prospects who prefer structured scoping or quick scheduling on mobile. Routing unsure visitors to /book-appointment/ preserves Decision #54 while giving structured lead capture.',
      recommendedChange:
        'Keep wpcarepoint@gmail.com prominent, add a short "What to include in your email" checklist (site URL, issue, timeline), and surface a primary CTA card to /book-appointment/ for guided scoping.',
      alreadyInQueue: queued.queued,
      linkedProposalId: queued.proposalId,
    });
  }

  // Consultation page
  const booking = audits.find((a) => a.routePath === '/book-appointment/');
  if (booking) {
    const queued = isQueuedForRoute('/book-appointment/', 'consultation');
    items.push({
      id: 'conv-rec-consultation',
      category: 'consultation',
      targetRoute: '/book-appointment/',
      priority: 'medium',
      title: 'Reduce booking friction & reinforce expectations on /book-appointment/',
      evidence: [
        `Consultation opportunity score: ${booking.consultationOpportunity.score}/100`,
        `Trust signals score: ${booking.trustSignals.score}/100 (${booking.trustSignals.evidence})`,
      ],
      aiInterpretation:
        'Clarifying session duration, written-scoping option, and zero-obligation tone next to the time-slot picker improves completion confidence for busy UK SMB owners.',
      recommendedChange:
        'Display a compact 3-step summary ("Pick a UK time → Share your site URL → Receive practical next steps") and confirm Europe/London timezone clearly above the submit button.',
      alreadyInQueue: queued.queued,
      linkedProposalId: queued.proposalId,
    });
  }

  // Weakest service pages
  const weakServices = audits
    .filter((a) => a.pageType === 'service')
    .sort((a, b) => a.overallConversionHeuristic - b.overallConversionHeuristic)
    .slice(0, 3);
  for (const svc of weakServices) {
    const queued = isQueuedForRoute(svc.routePath, svc.routePath);
    items.push({
      id: `conv-rec-svc-${svc.routePath.replace(/[^a-z0-9]+/gi, '-')}`,
      category: 'service_page',
      targetRoute: svc.routePath,
      priority: svc.overallConversionHeuristic < 65 ? 'critical' : 'high',
      title: `Tighten conversion flow on ${svc.routePath}`,
      evidence: [
        `Heuristic conversion score: ${svc.overallConversionHeuristic}/100`,
        `Structure: ${svc.serviceConversionStructure.score}/100 (${svc.serviceConversionStructure.evidence})`,
        `Trust signals: ${svc.trustSignals.score}/100 (${svc.trustSignals.evidence})`,
        ...(svc.frictionFlags.slice(0, 2)),
      ],
      aiInterpretation:
        'Service pages that answer scope, deliverables, typical UK business fit, and the exact next step help qualified prospects choose WPCarePoint without leaving to research further.',
      recommendedChange:
        'Add a mid-page scoping callout ("Not sure which plan fits? Book a quick UK review"), reinforce deliverables + FAQ objection handling, and link directly to /book-appointment/.',
      alreadyInQueue: queued.queued,
      linkedProposalId: queued.proposalId,
    });
  }

  // Lead capture on blog guides
  const weakBlogs = audits
    .filter((a) => a.pageType === 'blog' && a.consultationOpportunity.score < 70)
    .sort((a, b) => a.overallConversionHeuristic - b.overallConversionHeuristic)
    .slice(0, 2);
  for (const blog of weakBlogs) {
    const queued = isQueuedForRoute(blog.routePath, 'lead capture');
    items.push({
      id: `conv-rec-blog-${blog.routePath.replace(/[^a-z0-9]+/gi, '-')}`,
      category: 'lead_capture',
      targetRoute: blog.routePath,
      priority: 'medium',
      title: `Add contextual consultation CTA to guide ${blog.routePath}`,
      evidence: [
        `Guide consultation score: ${blog.consultationOpportunity.score}/100 (${blog.consultationOpportunity.evidence})`,
        `Verified views recorded: ${blog.verifiedPageViews}`,
      ],
      aiInterpretation:
        'Readers solving WordPress security, speed, or maintenance problems are often one step from hiring help. A relevant end-of-article callout bridges informational traffic to enquiries.',
      recommendedChange:
        'Insert a concise contextual box linking to the matching service page and /book-appointment/ without disrupting reading flow.',
      alreadyInQueue: queued.queued,
      linkedProposalId: queued.proposalId,
    });
  }

  // Trust signals recommendation
  const lowestTrust = [...audits]
    .filter((a) => a.pageType === 'service' || a.pageType === 'home')
    .sort((a, b) => a.trustSignals.score - b.trustSignals.score)[0];
  if (lowestTrust) {
    const queued = isQueuedForRoute(lowestTrust.routePath, 'trust');
    items.push({
      id: 'conv-rec-trust-signals',
      category: 'trust_signals',
      targetRoute: lowestTrust.routePath,
      priority: lowestTrust.trustSignals.score < 65 ? 'high' : 'medium',
      title: `Surface verifiable trust & UK proof signals on ${lowestTrust.routePath}`,
      evidence: [
        `Lowest high-intent trust score: ${lowestTrust.trustSignals.score}/100 on ${lowestTrust.routePath}`,
        `Evidence: ${lowestTrust.trustSignals.evidence}`,
      ],
      aiInterpretation:
        'High-intent UK visitors check proof of real delivery (verified portfolio links, transparent deliverables, Nutfield Surrey presence) before initiating contact.',
      recommendedChange:
        'Highlight verified portfolio references, transparent care plan scope, and realistic support response commitments using existing owner-approved proof only (no invented testimonials).',
      alreadyInQueue: queued.queued,
      linkedProposalId: queued.proposalId,
    });
  }

  // Mobile UX recommendation
  const mobileWeak = [...audits]
    .sort((a, b) => a.mobileConversionExperience.score - b.mobileConversionExperience.score)[0];
  if (mobileWeak) {
    const queued = isQueuedForRoute(mobileWeak.routePath, 'mobile');
    items.push({
      id: 'conv-rec-mobile-ux',
      category: 'mobile_ux',
      targetRoute: mobileWeak.routePath,
      priority: mobileWeak.mobileConversionExperience.score < 65 ? 'high' : 'medium',
      title: `Review mobile tap targets & CTA reach on ${mobileWeak.routePath}`,
      evidence: [
        `Mobile heuristic score: ${mobileWeak.mobileConversionExperience.score}/100 (${mobileWeak.mobileConversionExperience.evidence})`,
      ],
      aiInterpretation:
        'Mobile visitors benefit from comfortable tap targets, concise above-the-fold copy, and an unobstructed link to email or book without excessive scrolling.',
      recommendedChange:
        'Verify primary buttons meet 44px minimum touch height, reduce opening paragraph height on narrow screens, and test booking/email links cleanly on 390px viewports.',
      alreadyInQueue: queued.queued,
      linkedProposalId: queued.proposalId,
    });
  }

  return items;
}

function buildLeadAnalyticsAndPipeline(
  leads: ClientLeadDoc[],
  appointments: AppointmentDoc[]
): {
  pipeline: ConversionIntelligenceSnapshot['leadPipeline'];
  analytics: ConversionAnalyticsSummary;
  upcomingFollowUps: ConversionUpcomingFollowUpItem[];
  recentLeadActivity: ConversionRecentLeadActivityItem[];
} {
  const todayIso = getTodayUkIsoDate();

  let newCount = 0;
  let qualifiedCount = 0;
  let proposalCount = 0;
  let wonCount = 0;
  let archivedCount = 0;
  let highPriorityCount = 0;
  let outstandingFollowUps = 0;
  let overdueFollowUps = 0;

  const sourceCounts = new Map<LeadSourceCategory, number>();
  for (const cat of LEAD_SOURCE_CATEGORIES) {
    sourceCounts.set(cat, 0);
  }

  const priorityCounts: Record<'high' | 'medium' | 'low', number> = {
    high: 0,
    medium: 0,
    low: 0,
  };

  const landingPageCounts = new Map<string, number>();
  const monthlyMap = new Map<string, { enquiries: number; consultations: number }>();

  const upcomingFollowUps: ConversionUpcomingFollowUpItem[] = [];
  const recentLeadActivity: ConversionRecentLeadActivityItem[] = [];

  for (const lead of leads) {
    if (lead.status === 'new') newCount += 1;
    else if (lead.status === 'qualified') qualifiedCount += 1;
    else if (lead.status === 'proposal') proposalCount += 1;
    else if (lead.status === 'won') wonCount += 1;
    else if (lead.status === 'archived') archivedCount += 1;

    const prio: 'high' | 'medium' | 'low' =
      lead.priority === 'high' || lead.priority === 'low' ? lead.priority : 'medium';
    priorityCounts[prio] += 1;
    if (prio === 'high' && lead.status !== 'archived' && lead.status !== 'won') {
      highPriorityCount += 1;
    }

    // Strict attribution: missing source stays strictly 'unknown'
    const rawCat = lead.attribution?.sourceCategory;
    const cat: LeadSourceCategory =
      rawCat && LEAD_SOURCE_CATEGORIES.includes(rawCat) ? rawCat : 'unknown';
    sourceCounts.set(cat, (sourceCounts.get(cat) || 0) + 1);

    const landing = lead.attribution?.landingPage?.trim();
    if (landing && landing.startsWith('/')) {
      const normalized = normalizeRouteKey(landing);
      landingPageCounts.set(normalized, (landingPageCounts.get(normalized) || 0) + 1);
    }

    if (lead.createdAt && lead.createdAt.length >= 7) {
      const monthKey = lead.createdAt.slice(0, 7);
      const bucket = monthlyMap.get(monthKey) || { enquiries: 0, consultations: 0 };
      bucket.enquiries += 1;
      monthlyMap.set(monthKey, bucket);
    }

    // Collect structured follow-ups
    const activeLead = lead.status !== 'archived' && lead.status !== 'won';
    const followUps = Array.isArray(lead.followUps) ? lead.followUps : [];
    let hasStructuredScheduled = false;
    for (const fu of followUps) {
      if (fu.status === 'scheduled') {
        hasStructuredScheduled = true;
        const dateOnly = fu.scheduledAtIso.slice(0, 10);
        const isOverdue = Boolean(dateOnly && dateOnly < todayIso);
        if (activeLead) {
          outstandingFollowUps += 1;
          if (isOverdue) overdueFollowUps += 1;
          upcomingFollowUps.push({
            leadId: lead.id,
            clientName: lead.clientName,
            company: lead.company,
            serviceInterest: lead.serviceInterest,
            leadStatus: lead.status,
            priority: prio,
            followUpId: fu.id,
            scheduledDate: dateOnly,
            status: fu.status,
            channel: fu.channel,
            summary: fu.summary,
            isOverdue,
          });
        }
      }
    }

    // Legacy followUpDate support when no structured scheduled follow-up exists
    if (activeLead && !hasStructuredScheduled && lead.followUpDate && lead.followUpDate.trim()) {
      const dateOnly = lead.followUpDate.trim().slice(0, 10);
      const isOverdue = /^\d{4}-\d{2}-\d{2}$/.test(dateOnly) && dateOnly < todayIso;
      outstandingFollowUps += 1;
      if (isOverdue) overdueFollowUps += 1;
      upcomingFollowUps.push({
        leadId: lead.id,
        clientName: lead.clientName,
        company: lead.company,
        serviceInterest: lead.serviceInterest,
        leadStatus: lead.status,
        priority: prio,
        scheduledDate: dateOnly,
        status: lead.followUpStatus || 'scheduled',
        summary: lead.nextAction || 'Follow up with lead',
        isOverdue,
      });
    }

    // Collect activity timeline entries
    const events = Array.isArray(lead.activityLog) ? lead.activityLog : [];
    for (const ev of events) {
      recentLeadActivity.push({
        leadId: lead.id,
        clientName: lead.clientName,
        timestampIso: ev.timestampIso,
        actor: ev.actor,
        type: ev.type,
        summary: ev.summary,
      });
    }
  }

  let convertedAppointments = 0;
  for (const apt of appointments) {
    if (apt.convertedLeadId) convertedAppointments += 1;
    if (apt.createdAt && apt.createdAt.length >= 7) {
      const monthKey = apt.createdAt.slice(0, 7);
      const bucket = monthlyMap.get(monthKey) || { enquiries: 0, consultations: 0 };
      bucket.consultations += 1;
      monthlyMap.set(monthKey, bucket);
    }
  }

  upcomingFollowUps.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  recentLeadActivity.sort((a, b) => b.timestampIso.localeCompare(a.timestampIso));

  const totalLeads = leads.length;
  const sourceBreakdown: LeadSourceBreakdownItem[] = LEAD_SOURCE_CATEGORIES.map((cat) => {
    const count = sourceCounts.get(cat) || 0;
    return {
      sourceCategory: cat,
      label: LEAD_SOURCE_LABELS[cat],
      count,
      percentage: totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0,
      verified: cat !== 'unknown',
    };
  });

  const statusDistribution = [
    { status: 'new', label: LEAD_STATUS_META.new.label, count: newCount },
    { status: 'qualified', label: LEAD_STATUS_META.qualified.label, count: qualifiedCount },
    { status: 'proposal', label: LEAD_STATUS_META.proposal.label, count: proposalCount },
    { status: 'won', label: LEAD_STATUS_META.won.label, count: wonCount },
    { status: 'archived', label: LEAD_STATUS_META.archived.label, count: archivedCount },
  ];

  const priorityDistribution = [
    { priority: 'high', label: 'High Priority', count: priorityCounts.high },
    { priority: 'medium', label: 'Medium Priority', count: priorityCounts.medium },
    { priority: 'low', label: 'Low Priority', count: priorityCounts.low },
  ];

  const landingPagesGeneratingEnquiries = Array.from(landingPageCounts.entries())
    .map(([routePath, count]) => ({ routePath, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const monthlyTrends = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([monthKey, counts]) => ({
      monthKey,
      enquiries: counts.enquiries,
      consultations: counts.consultations,
    }));

  return {
    pipeline: {
      totalLeads,
      newCount,
      qualifiedCount,
      proposalCount,
      wonCount,
      archivedCount,
      highPriorityCount,
      outstandingFollowUps,
      overdueFollowUps,
      totalAppointments: appointments.length,
      convertedAppointments,
    },
    analytics: {
      enquiriesTotal: totalLeads,
      consultationRequestsTotal: appointments.length,
      convertedAppointmentsTotal: convertedAppointments,
      sourceBreakdown,
      statusDistribution,
      priorityDistribution,
      landingPagesGeneratingEnquiries,
      monthlyTrends,
      actualMeasurementsNote: ACTUAL_MEASUREMENTS_NOTE,
      estimatedOpportunitiesNote: ESTIMATED_OPPORTUNITIES_NOTE,
    },
    upcomingFollowUps: upcomingFollowUps.slice(0, 25),
    recentLeadActivity: recentLeadActivity.slice(0, 30),
  };
}

function buildGrowthRecommendations(input: {
  audits: ConversionPageAuditItem[];
  pipeline: ConversionIntelligenceSnapshot['leadPipeline'];
  analytics: ConversionAnalyticsSummary;
  contentStrategy: ContentStrategySnapshot;
  ukLocalResearch: UkLocalKeywordResearchReport | null;
}): GrowthRecommendationItem[] {
  const recs: GrowthRecommendationItem[] = [];

  // 1. High-potential service page
  const topService = input.audits
    .filter((a) => a.pageType === 'service')
    .sort((a, b) => b.verifiedPageViews - a.verifiedPageViews || a.overallConversionHeuristic - b.overallConversionHeuristic)[0];
  if (topService) {
    recs.push({
      id: 'growth-high-potential-service',
      area: 'high_potential_service',
      priority: 'high',
      title: `Prioritise conversion tuning on ${topService.routePath}`,
      targetRoute: topService.routePath,
      evidence: [
        `Heuristic conversion score: ${topService.overallConversionHeuristic}/100`,
        `Recorded local telemetry views: ${topService.verifiedPageViews}`,
        `Missing/weak cues: ${topService.frictionFlags.slice(0, 2).join('; ') || 'none flagged'}`,
      ],
      aiInterpretation:
        'Commercial service pages carry the shortest distance to an enquiry; tightening proof, deliverables, and consultation prompts here typically yields clearer lead intent than adding unrelated pages.',
      suggestedAction:
        'Queue a conversion improvement proposal for this service page via the AI Recommendations view and verify changes after approval.',
    });
  }

  // 2. Lead-generation content opportunity from Content Strategy
  const topGap = input.contentStrategy.contentGaps
    .filter((g) => g.businessValue === 'High')
    .slice(0, 1)[0];
  if (topGap) {
    recs.push({
      id: 'growth-lead-gen-content',
      area: 'lead_gen_content',
      priority: topGap.priority,
      title: `Turn content gap "${topGap.topic}" into a lead-gen brief`,
      targetRoute: topGap.suggestedTargetRoute,
      evidence: [
        `Source: ${topGap.source} (${topGap.region}, ${topGap.businessValue} business value)`,
        ...(topGap.competitorEvidence.slice(0, 2)),
      ],
      aiInterpretation: topGap.aiInterpretation,
      suggestedAction:
        'Create an editable Content Brief inside Content Strategy and include a direct CTA linking readers to /book-appointment/.',
    });
  }

  // 3. Weak conversion journey
  const weakestRoute = [...input.audits]
    .filter((a) => a.pageType === 'home' || a.pageType === 'service' || a.pageType === 'contact')
    .sort((a, b) => a.overallConversionHeuristic - b.overallConversionHeuristic)[0];
  if (weakestRoute) {
    recs.push({
      id: 'growth-weak-journey',
      area: 'weak_journey',
      priority: weakestRoute.overallConversionHeuristic < 65 ? 'critical' : 'high',
      title: `Close conversion journey gap on ${weakestRoute.routePath}`,
      targetRoute: weakestRoute.routePath,
      evidence: [
        `Lowest high-intent conversion heuristic: ${weakestRoute.overallConversionHeuristic}/100`,
        `CTA visibility: ${weakestRoute.ctaVisibility.score}/100; Consultation access: ${weakestRoute.consultationOpportunity.score}/100`,
      ],
      aiInterpretation:
        'Weak journeys interrupt buyers between understanding the problem and booking help. Fixing the lowest-scoring high-intent page removes the largest structural bottleneck.',
      suggestedAction:
        'Ensure one obvious primary action (/book-appointment/) and one low-friction secondary action (wpcarepoint@gmail.com) are visible without hunting.',
    });
  }

  // 4. CTA & attribution hygiene
  const unknownSource = input.analytics.sourceBreakdown.find((s) => s.sourceCategory === 'unknown');
  if (input.pipeline.totalLeads === 0) {
    recs.push({
      id: 'growth-lead-tracking-baseline',
      area: 'followup_process',
      priority: 'medium',
      title: 'Log incoming enquiries with explicit source attribution',
      evidence: [
        '0 lead records currently stored in the local workspace.',
        `${input.pipeline.totalAppointments} consultation request(s) stored.`,
      ],
      aiInterpretation:
        'Recording landing page, source category, and follow-up dates from day one builds accurate attribution without ever needing invasive tracking or guesswork.',
      suggestedAction:
        'Whenever adding a lead manually or converting a consultation booking, record priority, landing page, and confirmed source category (keep Unknown if unconfirmed).',
    });
  } else if (unknownSource && unknownSource.count > 0) {
    recs.push({
      id: 'growth-attribution-gap',
      area: 'followup_process',
      priority: 'medium',
      title: `${unknownSource.count} stored lead(s) have unrecorded attribution`,
      evidence: [
        `${unknownSource.count} of ${input.pipeline.totalLeads} leads (${unknownSource.percentage}%) are currently marked "Unknown (Not Recorded)".`,
        'WPCarePoint never guesses missing lead sources.',
      ],
      aiInterpretation:
        'Asking how new clients found WPCarePoint during discovery calls and recording confirmed UTM/landing URLs steadily improves channel visibility.',
      suggestedAction:
        'Confirm source category during qualification calls and update the lead record in the Leads tab.',
    });
  }

  // 5. Overdue follow-up process improvement
  if (input.pipeline.overdueFollowUps > 0) {
    recs.push({
      id: 'growth-overdue-followups',
      area: 'followup_process',
      priority: 'critical',
      title: `Review ${input.pipeline.overdueFollowUps} overdue lead follow-up(s)`,
      evidence: [
        `${input.pipeline.overdueFollowUps} scheduled follow-up(s) are past today's UK date (${getTodayUkIsoDate()}).`,
        `${input.pipeline.highPriorityCount} active high-priority lead(s) currently open.`,
      ],
      aiInterpretation:
        'Timely manual follow-ups keep qualified WordPress enquiries warm without sending automated emails.',
      suggestedAction:
        'Open the Follow-ups view, review each overdue lead, and manually email or reschedule the next touchpoint.',
    });
  }

  // 6. UK / Surrey regional opportunity
  const surreyQueries = input.ukLocalResearch?.regionalSearchQueries
    ?.filter((q) => q.region.toLowerCase().includes('surrey'))
    .slice(0, 2) || [];
  if (surreyQueries.length > 0) {
    recs.push({
      id: 'growth-uk-surrey-opportunity',
      area: 'uk_surrey_opportunity',
      priority: 'high',
      title: 'Connect Surrey local intent queries directly to service conversion CTAs',
      targetRoute: '/services/',
      evidence: surreyQueries.map(
        (q) => `UK research query: "${q.query}" (${q.region} · ${q.intent})`
      ),
      aiInterpretation:
        'Local Surrey and England commercial searches often favour agencies with visible local presence (Nutfield, RH1 4HW), clear service scope, and direct UK-timezone booking.',
      suggestedAction:
        'Pair Surrey/UK service copy updates with /book-appointment/ Europe/London slot links and route changes through the approval queue.',
    });
  }

  return recs;
}

export function buildConversionIntelligenceSnapshot(input: {
  rootDir: string;
  seoPages: PageSeoDoc[];
  blogPosts: BlogArticleDoc[];
  services: ServiceTrackDoc[];
  leads: ClientLeadDoc[];
  appointments: AppointmentDoc[];
  telemetry: TelemetrySnapshot;
  proposals: AdvisorApprovalProposal[];
  contentStrategy: ContentStrategySnapshot;
  ukLocalResearch: UkLocalKeywordResearchReport | null;
}): ConversionIntelligenceSnapshot {
  const rawPages = loadRawRouteData({
    rootDir: input.rootDir,
    seoPages: input.seoPages,
    blogPosts: input.blogPosts,
    services: input.services,
  });

  const routeViewsMap = new Map<string, number>();
  for (const stat of input.telemetry.topRoutes || []) {
    routeViewsMap.set(normalizeRouteKey(stat.path), stat.views);
  }

  // Total CTA clicks are tracked site-wide in TelemetrySnapshot without per-route breakdown;
  // show 0 per route rather than inventing per-route click attribution.
  const pageAudits = rawPages.map((raw) =>
    evaluatePageAudit(raw, routeViewsMap.get(raw.routePath) || 0, 0)
  );

  const recommendations = buildConversionRecommendations(pageAudits, input.proposals);
  const { pipeline, analytics, upcomingFollowUps, recentLeadActivity } =
    buildLeadAnalyticsAndPipeline(input.leads || [], input.appointments || []);

  const growthRecommendations = buildGrowthRecommendations({
    audits: pageAudits,
    pipeline,
    analytics,
    contentStrategy: input.contentStrategy,
    ukLocalResearch: input.ukLocalResearch,
  });

  return {
    generatedAtIso: new Date().toISOString(),
    pagesAudited: pageAudits.length,
    pageAudits,
    recommendations,
    leadPipeline: pipeline,
    analytics,
    growthRecommendations,
    upcomingFollowUps,
    recentLeadActivity,
    dataIntegrityNotice: DATA_INTEGRITY_NOTICE,
  };
}
