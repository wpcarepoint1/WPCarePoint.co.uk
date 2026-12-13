import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  BRAND_INFO,
  CARE_PLAN_TIERS,
  CORE_SERVICE_TRACKS,
  FIVERR_PORTFOLIO_SHOWCASE,
  FIVERR_PROOF_LINKS,
  HOMEPAGE_FAQS,
  type CarePlanTier,
  type CoreServiceTrack,
  type FaqEntry,
  type PortfolioShowcaseItem,
} from '../data/homepageData';
import {
  CAREBOT_COPY,
  CAREBOT_QUICK_QUESTIONS,
} from '../components/carebot/carebot.config';
import type {
  BlogArticleDoc,
  CareBotConfigDoc,
  CarePlanDoc,
  FaqItemDoc,
  PageSeoDoc,
  PortfolioItemDoc,
  ServiceTrackDoc,
  SiteSettingsDoc,
} from '../lib/adminTypes';
import type { ParsedBlogPost } from '../lib/markdownParser';
import { registerPageSeoOverrides } from '../utils/routeSeo';

export interface LiveSiteContent {
  brand: {
    name: string;
    positioning: string;
    heroHeadline: string;
    tagline: string;
    email: string;
    address: string;
    channelNote: string;
    announcementEnabled: boolean;
    announcementText: string;
    announcementHref: string;
    fiverrProfileUrl: string;
    fiverrPortfolioUrl: string;
  };
  services: CoreServiceTrack[];
  carePlans: CarePlanTier[];
  faqs: FaqEntry[];
  portfolio: PortfolioShowcaseItem[];
  seoPages: PageSeoDoc[];
  blogPosts: ParsedBlogPost[];
  carebot: {
    enabled: boolean;
    launcherLabel: string;
    launcherSubLabel: string;
    welcomeMessage: string;
    quickPrompts: string[];
    customNotes: string;
  };
  source: 'defaults' | 'firestore';
  ensureBlogPostsLoaded: () => Promise<ParsedBlogPost[]>;
  refreshSiteContent: () => Promise<void>;
  applySiteSettingsOverride: (doc: SiteSettingsDoc) => void;
  applyServicesOverride: (docs: ServiceTrackDoc[]) => void;
  applyCarePlansOverride: (docs: CarePlanDoc[]) => void;
  applyFaqsOverride: (docs: FaqItemDoc[]) => void;
  applyPortfolioOverride: (docs: PortfolioItemDoc[]) => void;
  applyCareBotOverride: (doc: CareBotConfigDoc) => void;
  applySeoPagesOverride: (docs: PageSeoDoc[]) => void;
  applyBlogPostsOverride: (docs: BlogArticleDoc[]) => void;
}

const DEFAULT_BRAND: LiveSiteContent['brand'] = {
  name: BRAND_INFO.name,
  positioning: BRAND_INFO.positioning,
  heroHeadline: BRAND_INFO.heroHeadline,
  tagline: BRAND_INFO.tagline,
  email: BRAND_INFO.email,
  address: BRAND_INFO.address,
  channelNote: BRAND_INFO.channelNote,
  announcementEnabled: false,
  announcementText: '',
  announcementHref: '/contact/',
  fiverrProfileUrl: FIVERR_PROOF_LINKS.profileUrl,
  fiverrPortfolioUrl: FIVERR_PROOF_LINKS.portfolioUrl,
};

const DEFAULT_CAREBOT: LiveSiteContent['carebot'] = {
  enabled: true,
  launcherLabel: 'CareBot AI',
  launcherSubLabel: 'Ask CareBot',
  welcomeMessage: CAREBOT_COPY.welcomeMessage,
  quickPrompts: CAREBOT_QUICK_QUESTIONS.slice(0, 7),
  customNotes: '',
};

const DEFAULT_PORTFOLIO: PortfolioShowcaseItem[] = [FIVERR_PORTFOLIO_SHOWCASE];

interface FirestoreRestValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  arrayValue?: { values?: FirestoreRestValue[] };
}

interface FirestoreRestDoc {
  name: string;
  fields?: Record<string, FirestoreRestValue>;
}

const strVal = (
  fields: Record<string, FirestoreRestValue> | undefined,
  key: string,
  fallback = ''
): string => {
  const v = fields?.[key]?.stringValue;
  return typeof v === 'string' ? v : fallback;
};

const boolVal = (
  fields: Record<string, FirestoreRestValue> | undefined,
  key: string,
  fallback = false
): boolean => {
  const v = fields?.[key]?.booleanValue;
  return typeof v === 'boolean' ? v : fallback;
};

const numVal = (
  fields: Record<string, FirestoreRestValue> | undefined,
  key: string,
  fallback = 0
): number => {
  const field = fields?.[key];
  if (typeof field?.doubleValue === 'number') return field.doubleValue;
  if (typeof field?.integerValue === 'string') {
    const parsed = Number(field.integerValue);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
};

const arrVal = (
  fields: Record<string, FirestoreRestValue> | undefined,
  key: string
): string[] => {
  const vals = fields?.[key]?.arrayValue?.values;
  if (!Array.isArray(vals)) return [];
  return vals
    .map((item) => (typeof item.stringValue === 'string' ? item.stringValue : ''))
    .filter(Boolean);
};

const docIdFromName = (name: string): string => {
  const parts = name.split('/');
  return parts[parts.length - 1] || name;
};

const REST_BASE = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
  firebaseConfig.projectId
)}/databases/${encodeURIComponent(firebaseConfig.firestoreDatabaseId)}/documents`;

async function fetchJsonSilent<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, {
      method: init?.method || 'GET',
      headers: { Accept: 'application/json', ...(init?.headers || {}) },
      body: init?.body,
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

const isLocalQaHost = (): boolean => {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  return host === '127.0.0.1' || host === 'localhost';
};

const EMPTY_BLOG_POSTS: ParsedBlogPost[] = [];

const SiteContentContext = createContext<LiveSiteContent>({
  brand: DEFAULT_BRAND,
  services: CORE_SERVICE_TRACKS,
  carePlans: CARE_PLAN_TIERS,
  faqs: HOMEPAGE_FAQS,
  portfolio: DEFAULT_PORTFOLIO,
  seoPages: [],
  blogPosts: EMPTY_BLOG_POSTS,
  carebot: DEFAULT_CAREBOT,
  source: 'defaults',
  ensureBlogPostsLoaded: async () => EMPTY_BLOG_POSTS,
  refreshSiteContent: async () => undefined,
  applySiteSettingsOverride: () => undefined,
  applyServicesOverride: () => undefined,
  applyCarePlansOverride: () => undefined,
  applyFaqsOverride: () => undefined,
  applyPortfolioOverride: () => undefined,
  applyCareBotOverride: () => undefined,
  applySeoPagesOverride: () => undefined,
  applyBlogPostsOverride: () => undefined,
});

export function SiteContentProvider({
  children,
  initialBlogPosts = EMPTY_BLOG_POSTS,
}: {
  children: ReactNode;
  initialBlogPosts?: ParsedBlogPost[];
}) {
  const [brand, setBrand] = useState<LiveSiteContent['brand']>(DEFAULT_BRAND);
  const [services, setServices] = useState<CoreServiceTrack[]>(CORE_SERVICE_TRACKS);
  const [carePlans, setCarePlans] = useState<CarePlanTier[]>(CARE_PLAN_TIERS);
  const [faqs, setFaqs] = useState<FaqEntry[]>(HOMEPAGE_FAQS);
  const [portfolio, setPortfolio] = useState<PortfolioShowcaseItem[]>(DEFAULT_PORTFOLIO);
  const [seoPages, setSeoPages] = useState<PageSeoDoc[]>([]);
  const [blogPosts, setBlogPosts] = useState<ParsedBlogPost[]>(initialBlogPosts);
  const [carebot, setCarebot] = useState<LiveSiteContent['carebot']>(DEFAULT_CAREBOT);
  const [source, setSource] = useState<'defaults' | 'firestore'>('defaults');

  const applySiteSettingsOverride = useCallback((doc: SiteSettingsDoc) => {
    setBrand({
      name: doc.name || DEFAULT_BRAND.name,
      positioning: doc.positioning || DEFAULT_BRAND.positioning,
      heroHeadline: doc.heroHeadline || DEFAULT_BRAND.heroHeadline,
      tagline: doc.tagline || DEFAULT_BRAND.tagline,
      email: doc.email || DEFAULT_BRAND.email,
      address: doc.address || DEFAULT_BRAND.address,
      channelNote: doc.channelNote ?? DEFAULT_BRAND.channelNote,
      announcementEnabled: Boolean(doc.announcementEnabled),
      announcementText: doc.announcementText || '',
      announcementHref: doc.announcementHref || '/contact/',
      fiverrProfileUrl: doc.fiverrProfileUrl || DEFAULT_BRAND.fiverrProfileUrl,
      fiverrPortfolioUrl: doc.fiverrPortfolioUrl || DEFAULT_BRAND.fiverrPortfolioUrl,
    });
    setSource('firestore');
  }, []);

  const applyServicesOverride = useCallback((docs: ServiceTrackDoc[]) => {
    const visible = docs
      .filter((d) => d.visible)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    if (visible.length === 0) return;
    setServices(
      visible.map((d) => {
        const cleanRoute = d.routePath ? d.routePath.trim() : '';
        const derivedSlug =
          cleanRoute.startsWith('/services/') && cleanRoute.length > '/services/'.length
            ? cleanRoute.slice('/services/'.length).replace(/\/+$/, '')
            : d.id;
        return {
          id: d.id,
          index: d.index,
          title: d.title,
          subtitle: d.subtitle,
          description: d.description,
          standards: d.standards,
          deliverables: d.deliverables,
          routePath: cleanRoute || undefined,
          serviceSlug: derivedSlug || undefined,
          anchorId: d.anchorId || d.id,
        };
      })
    );
    setSource('firestore');
  }, []);

  const applyCarePlansOverride = useCallback((docs: CarePlanDoc[]) => {
    const visible = docs
      .filter((d) => d.visible)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    if (visible.length === 0) return;
    setCarePlans(
      visible.map((d, idx) => ({
        id:
          d.id === 'essential' || d.id === 'advanced' || d.id === 'elite'
            ? d.id
            : idx === 0
            ? 'essential'
            : idx === 1
            ? 'advanced'
            : 'elite',
        name: d.name,
        audience: d.audience,
        pricingLabel: d.pricingLabel,
        summary: d.summary,
        highlights: d.highlights,
        highlighted: Boolean(d.highlighted),
      }))
    );
    setSource('firestore');
  }, []);

  const applyFaqsOverride = useCallback((docs: FaqItemDoc[]) => {
    const visible = docs
      .filter((d) => d.visible)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    if (visible.length === 0) return;
    setFaqs(
      visible.map((d) => ({
        id: d.id,
        question: d.question,
        answer: d.answer,
      }))
    );
    setSource('firestore');
  }, []);

  const applyPortfolioOverride = useCallback((docs: PortfolioItemDoc[]) => {
    const visible = docs
      .filter((d) => d.visible)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    if (visible.length === 0) return;
    setPortfolio(
      visible.map((d) => ({
        id: d.id,
        eyebrow: d.eyebrow,
        scope: d.scope,
        title: d.title,
        summary: d.summary,
        serviceTracks: d.serviceTracks,
        externalLabel: d.externalLabel || 'View Project',
        externalUrl: d.externalUrl,
        imageUrl: d.imageUrl || BRAND_INFO.portfolioImageUrl,
        imageAlt: d.imageAlt || d.title,
      }))
    );
    setSource('firestore');
  }, []);

  const applyCareBotOverride = useCallback((doc: CareBotConfigDoc) => {
    setCarebot({
      enabled: Boolean(doc.enabled),
      launcherLabel: doc.launcherLabel || DEFAULT_CAREBOT.launcherLabel,
      launcherSubLabel: doc.launcherSubLabel || DEFAULT_CAREBOT.launcherSubLabel,
      welcomeMessage: doc.welcomeMessage || DEFAULT_CAREBOT.welcomeMessage,
      quickPrompts:
        doc.quickPrompts && doc.quickPrompts.length > 0
          ? doc.quickPrompts
          : DEFAULT_CAREBOT.quickPrompts,
      customNotes: doc.customNotes || '',
    });
    setSource('firestore');
  }, []);

  const applySeoPagesOverride = useCallback((docs: PageSeoDoc[]) => {
    setSeoPages(docs);
    registerPageSeoOverrides(docs);
    if (docs.length > 0) {
      setSource('firestore');
    }
  }, []);

  const ensureBlogPostsLoaded = useCallback(async (): Promise<ParsedBlogPost[]> => {
    const mod = await import('../lib/blogContent');
    const merged = mod.getMergedBlogPosts();
    setBlogPosts((prev) => (prev.length === merged.length ? prev : merged));
    return merged;
  }, []);

  const applyBlogPostsOverride = useCallback((docs: BlogArticleDoc[]) => {
    void import('../lib/blogContent').then(({ registerLiveBlogArticles }) => {
      const merged = registerLiveBlogArticles(docs);
      setBlogPosts(merged);
      if (docs.some((d) => d.status === 'published')) {
        setSource('firestore');
      }
    });
  }, []);

  const refreshSiteContent = useCallback(async () => {
    const [brandRes, servicesRes, plansRes, faqsRes, portfolioRes, botRes, seoRes, blogRes] =
      await Promise.all([
        fetchJsonSilent<FirestoreRestDoc>(`${REST_BASE}/siteSettings/brand`),
        fetchJsonSilent<{ documents?: FirestoreRestDoc[] }>(
          `${REST_BASE}/services?pageSize=25`
        ),
        fetchJsonSilent<{ documents?: FirestoreRestDoc[] }>(
          `${REST_BASE}/carePlans?pageSize=12`
        ),
        fetchJsonSilent<{ documents?: FirestoreRestDoc[] }>(
          `${REST_BASE}/faqs?pageSize=40`
        ),
        fetchJsonSilent<{ documents?: FirestoreRestDoc[] }>(
          `${REST_BASE}/portfolio?pageSize=20`
        ),
        fetchJsonSilent<FirestoreRestDoc>(`${REST_BASE}/carebotConfig/uk`),
        fetchJsonSilent<{ documents?: FirestoreRestDoc[] }>(
          `${REST_BASE}/seoPages?pageSize=60`
        ),
        fetchJsonSilent<Array<{ document?: FirestoreRestDoc }>>(
          `${REST_BASE}:runQuery`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              structuredQuery: {
                from: [{ collectionId: 'blogPosts' }],
                where: {
                  fieldFilter: {
                    field: { fieldPath: 'status' },
                    op: 'EQUAL',
                    value: { stringValue: 'published' },
                  },
                },
                limit: 60,
              },
            }),
          }
        ),
      ]);

    if (brandRes?.fields) {
      const f = brandRes.fields;
      applySiteSettingsOverride({
        name: strVal(f, 'name', DEFAULT_BRAND.name),
        positioning: strVal(f, 'positioning', DEFAULT_BRAND.positioning),
        heroHeadline: strVal(f, 'heroHeadline', DEFAULT_BRAND.heroHeadline),
        tagline: strVal(f, 'tagline', DEFAULT_BRAND.tagline),
        email: strVal(f, 'email', DEFAULT_BRAND.email),
        address: strVal(f, 'address', DEFAULT_BRAND.address),
        channelNote: strVal(f, 'channelNote', DEFAULT_BRAND.channelNote),
        announcementEnabled: boolVal(f, 'announcementEnabled', false),
        announcementText: strVal(f, 'announcementText', ''),
        announcementHref: strVal(f, 'announcementHref', '/contact/'),
        fiverrProfileUrl: strVal(f, 'fiverrProfileUrl', DEFAULT_BRAND.fiverrProfileUrl),
        fiverrPortfolioUrl: strVal(
          f,
          'fiverrPortfolioUrl',
          DEFAULT_BRAND.fiverrPortfolioUrl
        ),
        updatedAt: strVal(f, 'updatedAt', ''),
        updatedBy: strVal(f, 'updatedBy', ''),
      });
    }

    if (servicesRes?.documents && servicesRes.documents.length > 0) {
      applyServicesOverride(
        servicesRes.documents.map((d) => ({
          id: docIdFromName(d.name),
          index: strVal(d.fields, 'index', '01.'),
          title: strVal(d.fields, 'title', ''),
          subtitle: strVal(d.fields, 'subtitle', ''),
          description: strVal(d.fields, 'description', ''),
          standards: strVal(d.fields, 'standards', ''),
          deliverables: arrVal(d.fields, 'deliverables'),
          routePath: strVal(d.fields, 'routePath', ''),
          anchorId: strVal(d.fields, 'anchorId', docIdFromName(d.name)),
          visible: boolVal(d.fields, 'visible', true),
          sortOrder: numVal(d.fields, 'sortOrder', 0),
          updatedAt: strVal(d.fields, 'updatedAt', ''),
          updatedBy: strVal(d.fields, 'updatedBy', ''),
        }))
      );
    }

    if (plansRes?.documents && plansRes.documents.length > 0) {
      applyCarePlansOverride(
        plansRes.documents.map((d) => ({
          id: docIdFromName(d.name),
          name: strVal(d.fields, 'name', ''),
          audience: strVal(d.fields, 'audience', ''),
          pricingLabel: strVal(d.fields, 'pricingLabel', 'Enquire for Pricing'),
          summary: strVal(d.fields, 'summary', ''),
          highlights: arrVal(d.fields, 'highlights'),
          highlighted: boolVal(d.fields, 'highlighted', false),
          visible: boolVal(d.fields, 'visible', true),
          sortOrder: numVal(d.fields, 'sortOrder', 0),
          updatedAt: strVal(d.fields, 'updatedAt', ''),
          updatedBy: strVal(d.fields, 'updatedBy', ''),
        }))
      );
    }

    if (faqsRes?.documents && faqsRes.documents.length > 0) {
      applyFaqsOverride(
        faqsRes.documents.map((d) => ({
          id: docIdFromName(d.name),
          question: strVal(d.fields, 'question', ''),
          answer: strVal(d.fields, 'answer', ''),
          category: strVal(d.fields, 'category', 'General'),
          visible: boolVal(d.fields, 'visible', true),
          sortOrder: numVal(d.fields, 'sortOrder', 0),
          updatedAt: strVal(d.fields, 'updatedAt', ''),
          updatedBy: strVal(d.fields, 'updatedBy', ''),
        }))
      );
    }

    if (portfolioRes?.documents && portfolioRes.documents.length > 0) {
      applyPortfolioOverride(
        portfolioRes.documents.map((d) => ({
          id: docIdFromName(d.name),
          eyebrow: strVal(d.fields, 'eyebrow', ''),
          scope: strVal(d.fields, 'scope', ''),
          title: strVal(d.fields, 'title', ''),
          summary: strVal(d.fields, 'summary', ''),
          serviceTracks: arrVal(d.fields, 'serviceTracks'),
          externalLabel: strVal(d.fields, 'externalLabel', 'View Project'),
          externalUrl: strVal(d.fields, 'externalUrl', FIVERR_PROOF_LINKS.portfolioUrl),
          imageUrl: strVal(d.fields, 'imageUrl', BRAND_INFO.portfolioImageUrl),
          imageAlt: strVal(d.fields, 'imageAlt', ''),
          visible: boolVal(d.fields, 'visible', true),
          sortOrder: numVal(d.fields, 'sortOrder', 0),
          updatedAt: strVal(d.fields, 'updatedAt', ''),
          updatedBy: strVal(d.fields, 'updatedBy', ''),
        }))
      );
    }

    if (botRes?.fields) {
      applyCareBotOverride({
        enabled: boolVal(botRes.fields, 'enabled', true),
        launcherLabel: strVal(botRes.fields, 'launcherLabel', 'CareBot AI'),
        launcherSubLabel: strVal(botRes.fields, 'launcherSubLabel', 'Ask CareBot'),
        welcomeMessage: strVal(
          botRes.fields,
          'welcomeMessage',
          DEFAULT_CAREBOT.welcomeMessage
        ),
        quickPrompts: arrVal(botRes.fields, 'quickPrompts'),
        customNotes: strVal(botRes.fields, 'customNotes', ''),
        updatedAt: strVal(botRes.fields, 'updatedAt', ''),
        updatedBy: strVal(botRes.fields, 'updatedBy', ''),
      });
    }

    if (seoRes?.documents && seoRes.documents.length > 0) {
      applySeoPagesOverride(
        seoRes.documents.map((d) => ({
          id: docIdFromName(d.name),
          routePath: strVal(d.fields, 'routePath', '/'),
          pageLabel: strVal(d.fields, 'pageLabel', ''),
          metaTitle: strVal(d.fields, 'metaTitle', ''),
          metaDescription: strVal(d.fields, 'metaDescription', ''),
          ogTitle: strVal(d.fields, 'ogTitle', ''),
          ogDescription: strVal(d.fields, 'ogDescription', ''),
          robotsIndex: boolVal(d.fields, 'robotsIndex', true),
          schemaType: strVal(d.fields, 'schemaType', 'WebPage'),
          updatedAt: strVal(d.fields, 'updatedAt', ''),
          updatedBy: strVal(d.fields, 'updatedBy', ''),
        }))
      );
    }

    if (Array.isArray(blogRes)) {
      const docs = blogRes
        .map((row) => row.document)
        .filter((d): d is FirestoreRestDoc => Boolean(d?.fields))
        .map(
          (d): BlogArticleDoc => ({
            id: docIdFromName(d.name),
            slug: strVal(d.fields, 'slug', docIdFromName(d.name)),
            title: strVal(d.fields, 'title', ''),
            metaTitle: strVal(d.fields, 'metaTitle', ''),
            description: strVal(d.fields, 'description', ''),
            summaryAnswer: strVal(d.fields, 'summaryAnswer', ''),
            category: strVal(d.fields, 'category', 'Technical Guide'),
            datePublished: strVal(d.fields, 'datePublished', '2026-12-08'),
            dateModified: strVal(d.fields, 'dateModified', '2026-12-08'),
            readingTime: strVal(d.fields, 'readingTime', '6 min read'),
            author: strVal(d.fields, 'author', 'WPCarePoint Engineering Team'),
            relatedServicePath: strVal(d.fields, 'relatedServicePath', '/services/'),
            relatedServiceLabel: strVal(d.fields, 'relatedServiceLabel', 'Explore Services'),
            companionPostPath: strVal(d.fields, 'companionPostPath', ''),
            companionPostLabel: strVal(d.fields, 'companionPostLabel', ''),
            bodyMarkdown: strVal(d.fields, 'bodyMarkdown', ''),
            status:
              strVal(d.fields, 'status', 'draft') === 'published'
                ? 'published'
                : 'draft',
            isBuiltInOverride: boolVal(d.fields, 'isBuiltInOverride', false),
            updatedAt: strVal(d.fields, 'updatedAt', ''),
            updatedBy: strVal(d.fields, 'updatedBy', ''),
          })
        );
      if (docs.length > 0) {
        applyBlogPostsOverride(docs);
      }
    }
  }, [
    applyBlogPostsOverride,
    applyCareBotOverride,
    applyCarePlansOverride,
    applyFaqsOverride,
    applyPortfolioOverride,
    applySeoPagesOverride,
    applyServicesOverride,
    applySiteSettingsOverride,
  ]);

  // Deferred idle sync on live hosts so FCP/LCP/PSI stay 100/100 with zero Firebase SDK weight
  useEffect(() => {
    if (typeof window === 'undefined' || isLocalQaHost()) return;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => {
        void refreshSiteContent();
      }, { timeout: 3000 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => {
      void refreshSiteContent();
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [refreshSiteContent]);

  const value = useMemo<LiveSiteContent>(
    () => ({
      brand,
      services,
      carePlans,
      faqs,
      portfolio,
      seoPages,
      blogPosts,
      carebot,
      source,
      ensureBlogPostsLoaded,
      refreshSiteContent,
      applySiteSettingsOverride,
      applyServicesOverride,
      applyCarePlansOverride,
      applyFaqsOverride,
      applyPortfolioOverride,
      applyCareBotOverride,
      applySeoPagesOverride,
      applyBlogPostsOverride,
    }),
    [
      brand,
      services,
      carePlans,
      faqs,
      portfolio,
      seoPages,
      blogPosts,
      carebot,
      source,
      ensureBlogPostsLoaded,
      refreshSiteContent,
      applySiteSettingsOverride,
      applyServicesOverride,
      applyCarePlansOverride,
      applyFaqsOverride,
      applyPortfolioOverride,
      applyCareBotOverride,
      applySeoPagesOverride,
      applyBlogPostsOverride,
    ]
  );

  return (
    <SiteContentContext.Provider value={value}>
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent(): LiveSiteContent {
  return useContext(SiteContentContext);
}
