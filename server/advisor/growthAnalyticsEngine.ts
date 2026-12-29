import type { AppointmentDoc, ClientLeadDoc } from '../../src/lib/adminTypes.ts';
import type {
  BiAcquisitionSourceRow,
  BiCareBotAnalytics,
  BiConsultationBreakdown,
  BiCustomerConversionSummary,
  BiFunnelStage,
  BiGrowthAnalyticsPayload,
  BiGrowthChannelCategory,
  BiGrowthInsight,
  BiGrowthKpi,
  BiPeriodPreset,
  BiProviderStatusItem,
  BiServicePerformanceRow,
  BiTrendBucket,
  BiUtmCampaignRow,
  GoogleSearchConsoleState,
  TelemetrySnapshot,
} from '../../src/types/aiAdvisor.ts';
import type { CareBotLeadRecord } from '../carebot/types.ts';
import { escapeCsvCell, resolveBiDateWindow } from './businessIntelligenceEngine.ts';

export interface GrowthAnalyticsInput {
  leads: ClientLeadDoc[];
  appointments: AppointmentDoc[];
  carebotLeads: CareBotLeadRecord[];
  telemetry: TelemetrySnapshot | null;
  searchConsole: GoogleSearchConsoleState;
}

const CHANNEL_LABELS: Record<BiGrowthChannelCategory, string> = {
  organic_search: 'Organic Search',
  direct: 'Direct Traffic',
  referral: 'Referral Traffic',
  paid_campaign: 'Paid Campaigns',
  social_media: 'Social Media',
  email_campaign: 'Email Campaigns',
  contact_form: 'Email / Contact Enquiry',
  consultation: 'Consultation Booking Page',
  other: 'Other Recorded Source',
  unknown: 'Unknown / Not Recorded',
};

const PAID_MEDIUM_TOKENS = ['cpc', 'ppc', 'paid', 'paidsearch', 'paid_search', 'paid-social', 'paid_social', 'sem', 'display', 'ads', 'adwords', 'cpm'];
const SOCIAL_TOKENS = ['social', 'linkedin', 'facebook', 'instagram', 'twitter', 'tiktok', 'youtube', 'reddit', 'meta', 'fb', 'ig'];
const EMAIL_TOKENS = ['email', 'newsletter', 'edm', 'mail'];

const PRIVACY_NOTICE =
  'Privacy protection active: personal contact details (names, emails, company names, URLs, and notes) are excluded from all Business Intelligence analytics responses and CSV exports.';

const DEDUP_NOTE =
  'Unique Enquiries = CRM leads + CareBot enquiries + consultation bookings NOT already linked to a CRM lead via convertedLeadId. Converted consultations are counted once.';

function parseMs(iso: string | null | undefined): number | null {
  if (!iso || typeof iso !== 'string') return null;
  const trimmed = iso.trim();
  if (!trimmed) return null;
  const ms = Date.parse(trimmed);
  return Number.isFinite(ms) ? ms : null;
}

function inRange(
  iso: string | null | undefined,
  startMs: number | null,
  endMs: number | null
): { included: boolean; undated: boolean; ms: number | null } {
  const ms = parseMs(iso);
  if (ms === null) {
    return { included: startMs === null && endMs === null, undated: true, ms: null };
  }
  if (startMs !== null && ms < startMs) return { included: false, undated: false, ms };
  if (endMs !== null && ms > endMs) return { included: false, undated: false, ms };
  return { included: true, undated: false, ms };
}

function pct(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return null;
  }
  return Math.round((numerator / denominator) * 1000) / 10;
}

function safeDelta(
  current: number,
  previous: number | null,
  comparisonAvailable: boolean
): {
  comparisonAvailable: boolean;
  previousValue: number | null;
  absoluteDelta: number | null;
  percentageDelta: number | null;
  comparisonNote: string;
} {
  if (!comparisonAvailable || previous === null) {
    return {
      comparisonAvailable: false,
      previousValue: null,
      absoluteDelta: null,
      percentageDelta: null,
      comparisonNote: 'Comparison unavailable for selected period or insufficient history.',
    };
  }
  const abs = current - previous;
  if (previous === 0) {
    return {
      comparisonAvailable: true,
      previousValue: 0,
      absoluteDelta: abs,
      percentageDelta: null,
      comparisonNote:
        current === 0
          ? 'Unchanged (0 in both periods).'
          : 'Previous period was 0 — percentage change undefined.',
    };
  }
  const percentageDelta = Math.round(((current - previous) / previous) * 1000) / 10;
  return {
    comparisonAvailable: true,
    previousValue: previous,
    absoluteDelta: abs,
    percentageDelta,
    comparisonNote: `${abs >= 0 ? '+' : ''}${abs} (${percentageDelta >= 0 ? '+' : ''}${percentageDelta}%) vs previous equivalent period.`,
  };
}

interface RawAttribution {
  sourceCategory?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

/**
 * Classifies recorded attribution strictly without guessing.
 * Missing or empty attribution ALWAYS maps to 'unknown', never 'organic_search'.
 */
export function classifyGrowthChannel(attr?: RawAttribution | null): BiGrowthChannelCategory {
  if (!attr || typeof attr !== 'object') return 'unknown';

  const medium = (attr.utmMedium || '').trim().toLowerCase();
  const source = (attr.utmSource || '').trim().toLowerCase();
  const cat = (attr.sourceCategory || '').trim().toLowerCase();

  // Check explicit UTM medium/source first (only when genuinely recorded)
  if (medium || source) {
    if (PAID_MEDIUM_TOKENS.some((t) => medium === t || medium.includes(t))) {
      return 'paid_campaign';
    }
    if (EMAIL_TOKENS.some((t) => medium === t || medium.includes(t) || source === t)) {
      return 'email_campaign';
    }
    if (
      SOCIAL_TOKENS.some(
        (t) =>
          medium === t ||
          medium.includes('social') ||
          source === t ||
          source.includes(t)
      )
    ) {
      return 'social_media';
    }
  }

  switch (cat) {
    case 'organic_search':
      return 'organic_search';
    case 'direct':
      return 'direct';
    case 'referral':
      return 'referral';
    case 'contact_form':
      return 'contact_form';
    case 'consultation':
      return 'consultation';
    case 'campaign':
      return 'other';
    case 'unknown':
    case '':
      return source || medium ? 'other' : 'unknown';
    default:
      return 'other';
  }
}

export function normalizeServiceBucket(raw?: string | null): { key: string; label: string } {
  const clean = (raw || '').trim().toLowerCase();
  if (!clean) {
    return { key: 'unspecified', label: 'Unspecified' };
  }
  if (/emergency|malware|hack|urgent|quick.?fix|fatal|repair|outage|security|triage/.test(clean)) {
    return { key: 'emergency_support', label: 'Emergency WordPress Support' };
  }
  if (/redesign|improv|revamp|rebuild|migration|migrate|refresh|upgrade/.test(clean)) {
    return { key: 'wp_redesign', label: 'WordPress Redesign & Improvements' };
  }
  if (/seo|speed|cwv|vitals|optimi|performance|aio|geo|search/.test(clean)) {
    return { key: 'wp_seo_speed', label: 'WordPress SEO & Speed Optimisation' };
  }
  if (/care|maint|support|backup|update|monitor|retainer/.test(clean)) {
    return { key: 'wp_maintenance', label: 'WordPress Maintenance & Support' };
  }
  if (/woo|ecommerce|e-commerce|shop|store|stripe|checkout/.test(clean)) {
    return { key: 'ecommerce', label: 'eCommerce & WooCommerce' };
  }
  if (/ai\b|automation|workflow|crm|api|hubspot|xero|bot/.test(clean)) {
    return { key: 'ai_automation', label: 'AI & Business Automation' };
  }
  if (/wordpress|design|develop|website|build|block|gutenberg|react|next/.test(clean)) {
    return { key: 'wp_design_dev', label: 'WordPress Design & Development' };
  }
  return { key: 'other', label: 'Other Recorded Services' };
}

function makeUtmKey(attr?: RawAttribution | null): string | null {
  if (!attr) return null;
  const s = (attr.utmSource || '').trim().toLowerCase();
  const m = (attr.utmMedium || '').trim().toLowerCase();
  const c = (attr.utmCampaign || '').trim().toLowerCase();
  if (!s && !m && !c) return null;
  return `${s || '(none)'}|${m || '(none)'}|${c || '(none)'}`;
}

function buildTrendBuckets(
  startMs: number | null,
  endMs: number | null,
  leads: ClientLeadDoc[],
  appointments: AppointmentDoc[],
  carebotLeads: CareBotLeadRecord[],
  linkedAppointmentIds: Set<string>
): { granularity: 'daily' | 'weekly'; buckets: BiTrendBucket[] } {
  const dayMs = 86_400_000;

  let effectiveStartMs = startMs;
  let effectiveEndMs = endMs;

  if (effectiveStartMs === null || effectiveEndMs === null) {
    const timestamps: number[] = [];
    for (const l of leads) {
      const ms = parseMs(l.createdAt);
      if (ms !== null) timestamps.push(ms);
    }
    for (const a of appointments) {
      const ms = parseMs(a.createdAt);
      if (ms !== null) timestamps.push(ms);
    }
    for (const c of carebotLeads) {
      const ms = parseMs(c.receivedAt);
      if (ms !== null) timestamps.push(ms);
    }
    if (timestamps.length === 0) {
      return { granularity: 'daily', buckets: [] };
    }
    effectiveStartMs = Math.min(...timestamps);
    effectiveEndMs = Math.max(...timestamps);
  }

  const startDayUtc = Date.UTC(
    new Date(effectiveStartMs).getUTCFullYear(),
    new Date(effectiveStartMs).getUTCMonth(),
    new Date(effectiveStartMs).getUTCDate()
  );
  const endDayUtc = Date.UTC(
    new Date(effectiveEndMs).getUTCFullYear(),
    new Date(effectiveEndMs).getUTCMonth(),
    new Date(effectiveEndMs).getUTCDate()
  );
  const totalDays = Math.max(1, Math.floor((endDayUtc - startDayUtc) / dayMs) + 1);
  const granularity: 'daily' | 'weekly' = totalDays > 92 ? 'weekly' : 'daily';
  const stepMs = granularity === 'weekly' ? 7 * dayMs : dayMs;

  const bucketMap = new Map<number, BiTrendBucket>();
  const orderedKeys: number[] = [];

  // Guard maximum buckets to avoid huge payloads on pathological custom spans
  const maxBuckets = 104;
  let cursor = startDayUtc;
  let count = 0;
  while (cursor <= endDayUtc && count < maxBuckets) {
    const iso = new Date(cursor).toISOString().slice(0, 10);
    const label =
      granularity === 'weekly'
        ? `Wk ${iso.slice(5)}`
        : new Date(cursor).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            timeZone: 'UTC',
          });
    bucketMap.set(cursor, {
      dateKey: iso,
      label,
      uniqueEnquiries: 0,
      crmLeads: 0,
      consultations: 0,
      carebotEnquiries: 0,
      completedConsultations: 0,
      wonLeads: 0,
    });
    orderedKeys.push(cursor);
    cursor += stepMs;
    count += 1;
  }

  const resolveBucket = (ms: number | null): BiTrendBucket | null => {
    if (ms === null || orderedKeys.length === 0) return null;
    const offset = Math.floor((ms - startDayUtc) / stepMs);
    if (offset < 0) return null;
    const key = orderedKeys[Math.min(offset, orderedKeys.length - 1)];
    return bucketMap.get(key) || null;
  };

  for (const l of leads) {
    const b = resolveBucket(parseMs(l.createdAt));
    if (!b) continue;
    b.crmLeads += 1;
    b.uniqueEnquiries += 1;
    if (l.status === 'won') b.wonLeads += 1;
  }
  for (const a of appointments) {
    const b = resolveBucket(parseMs(a.createdAt));
    if (!b) continue;
    if (a.status !== 'cancelled') {
      b.consultations += 1;
      if (!linkedAppointmentIds.has(a.id)) {
        b.uniqueEnquiries += 1;
      }
    }
    if (a.status === 'completed') {
      b.completedConsultations += 1;
    }
  }
  for (const c of carebotLeads) {
    const b = resolveBucket(parseMs(c.receivedAt));
    if (!b) continue;
    b.carebotEnquiries += 1;
    b.uniqueEnquiries += 1;
  }

  return {
    granularity,
    buckets: orderedKeys.map((k) => bucketMap.get(k)!),
  };
}

export function buildGrowthAnalytics(
  input: GrowthAnalyticsInput,
  options: {
    period: BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }
): BiGrowthAnalyticsPayload {
  const win = resolveBiDateWindow(options);
  const generatedAtIso = new Date().toISOString();

  const leads = Array.isArray(input.leads) ? input.leads : [];
  const appointments = Array.isArray(input.appointments) ? input.appointments : [];
  const carebotLeads = Array.isArray(input.carebotLeads) ? input.carebotLeads : [];

  const leadIdSet = new Set(leads.map((l) => l.id));
  const linkedAppointmentIds = new Set(
    appointments
      .filter((a) => Boolean(a.convertedLeadId && leadIdSet.has(a.convertedLeadId)))
      .map((a) => a.id)
  );

  // Filter current period
  let undatedExcluded = 0;
  const leadsCurr: ClientLeadDoc[] = [];
  const leadsPrev: ClientLeadDoc[] = [];
  for (const l of leads) {
    const c = inRange(l.createdAt, win.startMs, win.endMs);
    if (c.undated) undatedExcluded += 1;
    if (c.included) leadsCurr.push(l);
    if (win.comparisonAvailable) {
      const p = inRange(l.createdAt, win.prevStartMs, win.prevEndMs);
      if (p.included) leadsPrev.push(l);
    }
  }

  const aptsCurr: AppointmentDoc[] = [];
  const aptsPrev: AppointmentDoc[] = [];
  for (const a of appointments) {
    const c = inRange(a.createdAt, win.startMs, win.endMs);
    if (c.undated) undatedExcluded += 1;
    if (c.included) aptsCurr.push(a);
    if (win.comparisonAvailable) {
      const p = inRange(a.createdAt, win.prevStartMs, win.prevEndMs);
      if (p.included) aptsPrev.push(a);
    }
  }

  const botCurr: CareBotLeadRecord[] = [];
  const botPrev: CareBotLeadRecord[] = [];
  for (const b of carebotLeads) {
    const c = inRange(b.receivedAt, win.startMs, win.endMs);
    if (c.undated) undatedExcluded += 1;
    if (c.included) botCurr.push(b);
    if (win.comparisonAvailable) {
      const p = inRange(b.receivedAt, win.prevStartMs, win.prevEndMs);
      if (p.included) botPrev.push(b);
    }
  }

  const unlinkedAptsCurr = aptsCurr.filter(
    (a) => a.status !== 'cancelled' && !linkedAppointmentIds.has(a.id)
  );
  const unlinkedAptsPrev = aptsPrev.filter(
    (a) => a.status !== 'cancelled' && !linkedAppointmentIds.has(a.id)
  );

  const nonCancelledAptsCurr = aptsCurr.filter((a) => a.status !== 'cancelled');
  const nonCancelledAptsPrev = aptsPrev.filter((a) => a.status !== 'cancelled');

  const uniqueEnquiriesCurr = leadsCurr.length + botCurr.length + unlinkedAptsCurr.length;
  const uniqueEnquiriesPrev = leadsPrev.length + botPrev.length + unlinkedAptsPrev.length;

  const qualifiedLeadsCurr = leadsCurr.filter(
    (l) => l.status === 'qualified' || l.status === 'proposal' || l.status === 'won'
  ).length;
  const qualifiedLeadsPrev = leadsPrev.filter(
    (l) => l.status === 'qualified' || l.status === 'proposal' || l.status === 'won'
  ).length;

  const wonLeadsCurr = leadsCurr.filter((l) => l.status === 'won').length;
  const wonLeadsPrev = leadsPrev.filter((l) => l.status === 'won').length;

  const hasPreviousData =
    leadsPrev.length > 0 || aptsPrev.length > 0 || botPrev.length > 0;
  const effectiveComparison = win.comparisonAvailable && hasPreviousData;
  const comparisonReason = !win.comparisonAvailable
    ? win.comparisonReason
    : !hasPreviousData
      ? 'No records exist in the previous equivalent period — comparisons suppressed rather than fabricated.'
      : win.comparisonReason;

  // Conversion rate: CRM Won / Total CRM Leads (explicit denominator, never invented)
  const leadWonRatePct = pct(wonLeadsCurr, leadsCurr.length);

  const kpis: BiGrowthKpi[] = [
    {
      id: 'unique_enquiries',
      title: 'Total Enquiries (Deduplicated)',
      value: uniqueEnquiriesCurr,
      displayValue: String(uniqueEnquiriesCurr),
      formula: 'CRM leads + CareBot enquiries + unlinked non-cancelled bookings',
      dataSource: 'Workspace Store + CareBot Store',
      dataKind: 'verified',
      ...safeDelta(uniqueEnquiriesCurr, uniqueEnquiriesPrev, effectiveComparison),
    },
    {
      id: 'consultation_bookings',
      title: 'Consultation Bookings',
      value: nonCancelledAptsCurr.length,
      displayValue: String(nonCancelledAptsCurr.length),
      formula: 'Confirmed + Rescheduled + Completed bookings (excludes Cancelled)',
      dataSource: 'Workspace Appointments Store',
      dataKind: 'verified',
      ...safeDelta(nonCancelledAptsCurr.length, nonCancelledAptsPrev.length, effectiveComparison),
      note:
        aptsCurr.length !== nonCancelledAptsCurr.length
          ? `${aptsCurr.length - nonCancelledAptsCurr.length} cancelled booking(s) excluded from active total.`
          : undefined,
    },
    {
      id: 'carebot_enquiries',
      title: 'CareBot Enquiries',
      value: botCurr.length,
      displayValue: String(botCurr.length),
      formula: 'Submitted CareBot scoping enquiries within selected period',
      dataSource: 'CareBot Knowledge Store (max 40 retained)',
      dataKind: 'local_activity',
      ...safeDelta(botCurr.length, botPrev.length, effectiveComparison),
    },
    {
      id: 'qualified_leads',
      title: 'Qualified Leads',
      value: qualifiedLeadsCurr,
      displayValue: String(qualifiedLeadsCurr),
      formula: 'CRM leads in qualified, proposal, or won status',
      dataSource: 'Workspace Leads Store',
      dataKind: 'verified',
      ...safeDelta(qualifiedLeadsCurr, qualifiedLeadsPrev, effectiveComparison),
    },
    {
      id: 'new_customer_registrations',
      title: 'New Customer Registrations',
      value: null,
      displayValue: 'Unavailable',
      formula: 'public.customer_profiles created in period (server read required)',
      dataSource: 'Supabase Customer Accounts (Not Connected)',
      dataKind: 'unavailable',
      comparisonAvailable: false,
      previousValue: null,
      absoluteDelta: null,
      percentageDelta: null,
      comparisonNote: 'Server-side Supabase credentials are not configured in this environment.',
    },
    {
      id: 'converted_customers_crm',
      title: 'Converted Customers (CRM Won)',
      value: wonLeadsCurr,
      displayValue: String(wonLeadsCurr),
      formula: 'CRM leads explicitly marked status = "won" in period',
      dataSource: 'Workspace Leads Store',
      dataKind: 'verified',
      ...safeDelta(wonLeadsCurr, wonLeadsPrev, effectiveComparison),
      note: 'Represents CRM pipeline wins, not verified invoice payments.',
    },
    {
      id: 'verified_revenue',
      title: 'Verified Revenue (GBP)',
      value: null,
      displayValue: 'Unavailable',
      formula: 'Confirmed paid invoices / billing records (no billing integration)',
      dataSource: 'Billing / Payment Provider (Not Connected)',
      dataKind: 'unavailable',
      comparisonAvailable: false,
      previousValue: null,
      absoluteDelta: null,
      percentageDelta: null,
      comparisonNote: 'No Stripe or invoicing ledger is connected. Revenue is never estimated.',
    },
    {
      id: 'crm_conversion_rate',
      title: 'Lead-to-Won Rate',
      value: leadWonRatePct,
      displayValue: leadWonRatePct !== null ? `${leadWonRatePct}%` : 'N/A',
      formula: '(CRM leads marked "won" ÷ Total CRM leads in period) × 100',
      dataSource: 'Workspace Leads Store',
      dataKind: leadsCurr.length > 0 ? 'verified' : 'unavailable',
      comparisonAvailable: false,
      previousValue: null,
      absoluteDelta: null,
      percentageDelta: null,
      comparisonNote:
        leadsCurr.length > 0
          ? `${wonLeadsCurr} won out of ${leadsCurr.length} CRM lead(s) created in this period.`
          : 'No CRM leads created in this period (denominator is 0).',
    },
  ];

  // Acquisition sources & UTM campaigns (deduplicated across enquiries)
  const sourceMap = new Map<
    BiGrowthChannelCategory,
    { leads: number; consultations: number; carebotEnquiries: number; wonLeads: number }
  >();
  const ensureSource = (cat: BiGrowthChannelCategory) => {
    if (!sourceMap.has(cat)) {
      sourceMap.set(cat, { leads: 0, consultations: 0, carebotEnquiries: 0, wonLeads: 0 });
    }
    return sourceMap.get(cat)!;
  };

  const utmMap = new Map<string, BiUtmCampaignRow>();
  const recordUtm = (
    attr: RawAttribution | null | undefined,
    kind: 'lead' | 'consultation' | 'carebot',
    isWon = false
  ) => {
    const key = makeUtmKey(attr);
    if (!key) return;
    const [utmSource, utmMedium, utmCampaign] = key.split('|');
    if (!utmMap.has(key)) {
      utmMap.set(key, {
        utmSource,
        utmMedium,
        utmCampaign,
        enquiries: 0,
        leads: 0,
        consultations: 0,
        carebotEnquiries: 0,
        wonLeads: 0,
      });
    }
    const row = utmMap.get(key)!;
    row.enquiries += 1;
    if (kind === 'lead') row.leads += 1;
    if (kind === 'consultation') row.consultations += 1;
    if (kind === 'carebot') row.carebotEnquiries += 1;
    if (isWon) row.wonLeads += 1;
  };

  for (const l of leadsCurr) {
    const ch = classifyGrowthChannel(l.attribution);
    const bucket = ensureSource(ch);
    bucket.leads += 1;
    if (l.status === 'won') bucket.wonLeads += 1;
    recordUtm(l.attribution, 'lead', l.status === 'won');
  }
  for (const a of unlinkedAptsCurr) {
    const ch = classifyGrowthChannel(a.attribution);
    ensureSource(ch).consultations += 1;
    recordUtm(a.attribution, 'consultation');
  }
  for (const b of botCurr) {
    const ch = classifyGrowthChannel(b.attribution);
    ensureSource(ch).carebotEnquiries += 1;
    recordUtm(b.attribution, 'carebot');
  }

  const acquisitionSources: BiAcquisitionSourceRow[] = Array.from(sourceMap.entries())
    .map(([category, v]) => {
      const enquiries = v.leads + v.consultations + v.carebotEnquiries;
      return {
        category,
        label: CHANNEL_LABELS[category],
        enquiries,
        leads: v.leads,
        consultations: v.consultations,
        carebotEnquiries: v.carebotEnquiries,
        wonLeads: v.wonLeads,
        sharePct: pct(enquiries, uniqueEnquiriesCurr) ?? 0,
        verified: category !== 'unknown',
      };
    })
    .sort((a, b) => b.enquiries - a.enquiries);

  const utmCampaigns = Array.from(utmMap.values()).sort((a, b) => b.enquiries - a.enquiries);

  // Service Performance
  const svcMap = new Map<
    string,
    {
      serviceLabel: string;
      crmLeads: number;
      consultations: number;
      completedConsultations: number;
      carebotEnquiries: number;
      wonLeads: number;
      unlinkedConsultations: number;
    }
  >();
  const ensureSvc = (raw?: string | null) => {
    const norm = normalizeServiceBucket(raw);
    if (!svcMap.has(norm.key)) {
      svcMap.set(norm.key, {
        serviceLabel: norm.label,
        crmLeads: 0,
        consultations: 0,
        completedConsultations: 0,
        carebotEnquiries: 0,
        wonLeads: 0,
        unlinkedConsultations: 0,
      });
    }
    return svcMap.get(norm.key)!;
  };

  for (const l of leadsCurr) {
    const s = ensureSvc(l.serviceInterest);
    s.crmLeads += 1;
    if (l.status === 'won') s.wonLeads += 1;
  }
  for (const a of nonCancelledAptsCurr) {
    const s = ensureSvc(a.serviceInterest);
    s.consultations += 1;
    if (a.status === 'completed') s.completedConsultations += 1;
    if (!linkedAppointmentIds.has(a.id)) s.unlinkedConsultations += 1;
  }
  for (const b of botCurr) {
    ensureSvc(b.service).carebotEnquiries += 1;
  }

  const servicePerformance: BiServicePerformanceRow[] = Array.from(svcMap.entries())
    .map(([serviceKey, v]) => {
      const totalEnquiries = v.crmLeads + v.carebotEnquiries + v.unlinkedConsultations;
      return {
        serviceKey,
        serviceLabel: v.serviceLabel,
        totalEnquiries,
        crmLeads: v.crmLeads,
        consultations: v.consultations,
        completedConsultations: v.completedConsultations,
        carebotEnquiries: v.carebotEnquiries,
        wonLeads: v.wonLeads,
        bookingRatePct: pct(v.consultations, totalEnquiries),
      };
    })
    .sort((a, b) => b.totalEnquiries - a.totalEnquiries);

  // Consultation Breakdown
  const aptChannelMap = new Map<string, number>();
  const aptSourceMap = new Map<BiGrowthChannelCategory, number>();
  const aptServiceMap = new Map<string, number>();
  let confirmed = 0;
  let rescheduled = 0;
  let completed = 0;
  let cancelled = 0;
  let linkedToLead = 0;
  for (const a of aptsCurr) {
    if (a.status === 'confirmed') confirmed += 1;
    else if (a.status === 'rescheduled') rescheduled += 1;
    else if (a.status === 'completed') completed += 1;
    else if (a.status === 'cancelled') cancelled += 1;

    if (linkedAppointmentIds.has(a.id)) linkedToLead += 1;

    const chan = a.meetingChannel || 'Unspecified';
    aptChannelMap.set(chan, (aptChannelMap.get(chan) || 0) + 1);

    const ch = classifyGrowthChannel(a.attribution);
    aptSourceMap.set(ch, (aptSourceMap.get(ch) || 0) + 1);

    const svc = normalizeServiceBucket(a.serviceInterest).label;
    aptServiceMap.set(svc, (aptServiceMap.get(svc) || 0) + 1);
  }

  const consultations: BiConsultationBreakdown = {
    totalInPeriod: aptsCurr.length,
    confirmed,
    rescheduled,
    completed,
    cancelled,
    linkedToLead,
    unlinkedCount: aptsCurr.length - linkedToLead,
    statusNote:
      'Bookings are created with status "confirmed" upon slot reservation; there is no separate unconfirmed "requested" state in the current booking schema. Rescheduled, completed, and cancelled statuses are tracked distinctly.',
    byChannel: Array.from(aptChannelMap.entries())
      .map(([channel, count]) => ({ channel, count }))
      .sort((a, b) => b.count - a.count),
    bySource: Array.from(aptSourceMap.entries())
      .map(([category, count]) => ({ category, label: CHANNEL_LABELS[category], count }))
      .sort((a, b) => b.count - a.count),
    byService: Array.from(aptServiceMap.entries())
      .map(([serviceLabel, count]) => ({ serviceLabel, count }))
      .sort((a, b) => b.count - a.count),
  };

  // CareBot Analytics
  const botSvcMap = new Map<string, number>();
  const botSrcMap = new Map<BiGrowthChannelCategory, number>();
  for (const b of botCurr) {
    const svc = normalizeServiceBucket(b.service).label;
    botSvcMap.set(svc, (botSvcMap.get(svc) || 0) + 1);
    const ch = classifyGrowthChannel(b.attribution);
    botSrcMap.set(ch, (botSrcMap.get(ch) || 0) + 1);
  }

  // Only count CareBot -> CRM links when explicitly tagged via source/utmSource (never guess by email/name!)
  const carebotLinkedLeads = leadsCurr.filter(
    (l) =>
      (l.source || '').trim().toLowerCase() === 'carebot' ||
      (l.attribution?.utmSource || '').trim().toLowerCase() === 'carebot'
  );
  const carebotLeadIds = new Set(carebotLinkedLeads.map((l) => l.id));
  const carebotLinkedConsultations = appointments.filter(
    (a) => Boolean(a.convertedLeadId && carebotLeadIds.has(a.convertedLeadId))
  ).length;

  const carebot: BiCareBotAnalytics = {
    totalInPeriod: botCurr.length,
    totalRetainedRecords: carebotLeads.length,
    retentionCapNote:
      'CareBot knowledge-index.json retains up to the 40 most recent scoping enquiries. Older CareBot records outside that cap are not available locally.',
    byService: Array.from(botSvcMap.entries())
      .map(([serviceLabel, count]) => ({ serviceLabel, count }))
      .sort((a, b) => b.count - a.count),
    bySource: Array.from(botSrcMap.entries())
      .map(([category, count]) => ({ category, label: CHANNEL_LABELS[category], count }))
      .sort((a, b) => b.count - a.count),
    linkedConsultations: carebotLinkedConsultations,
    followUpStatusNote:
      'Follow-up status is tracked inside the CRM Leads store only. CareBot enquiries are linked strictly via explicit source="carebot" or utmSource="carebot" — never matched by name or fuzzy email.',
    topChatTopicsCumulative: input.telemetry?.topCarebotTopics || [],
  };

  // Customer Conversion Summary
  const qualifiedOnlyCount = leadsCurr.filter((l) => l.status === 'qualified').length;
  const proposalCount = leadsCurr.filter((l) => l.status === 'proposal').length;
  const wonFromConsultation = leadsCurr.filter(
    (l) =>
      l.status === 'won' &&
      (l.attribution?.sourceCategory === 'consultation' ||
        appointments.some((a) => a.convertedLeadId === l.id))
  ).length;
  const wonFromCareBot = leadsCurr.filter(
    (l) =>
      l.status === 'won' &&
      ((l.source || '').trim().toLowerCase() === 'carebot' ||
        (l.attribution?.utmSource || '').trim().toLowerCase() === 'carebot')
  ).length;

  const customerConversion: BiCustomerConversionSummary = {
    supabaseProfilesStatus: 'not_configured_server',
    newCustomerRegistrations: null,
    convertedCrmWonLeads: wonLeadsCurr,
    verifiedRevenueGbp: null,
    qualifiedLeads: qualifiedOnlyCount,
    proposalLeads: proposalCount,
    customersFromConsultationLink: wonFromConsultation,
    customersFromCareBotSource: wonFromCareBot,
    linkingMethodologyNote:
      'Customer conversions are linked strictly using explicit CRM record relationships (appointment.convertedLeadId -> lead.id or explicit source/utmSource tags). Anonymous visitors and unmatched enquiries are never merged by name or email similarity.',
  };

  // Conversion Funnel (honest scopes + explicit denominators)
  const tel = input.telemetry;
  const totalViews = tel && tel.totalViews > 0 ? tel.totalViews : null;
  const engagementCount = tel
    ? (tel.conversionEvents || [])
        .filter((e) => e.event === 'hero_primary_cta' || e.event === 'service_cta')
        .reduce((sum, e) => sum + e.count, 0)
    : null;
  const hasTelemetryEvents = tel !== null && totalViews !== null;

  const funnel: BiFunnelStage[] = [
    {
      id: 'visitors_views',
      label: 'Website Page Views (Cumulative)',
      value: totalViews,
      available: hasTelemetryEvents,
      dataScope: hasTelemetryEvents ? 'cumulative_telemetry' : 'unavailable',
      denominatorLabel: 'Base stage (not date-filtered)',
      denominatorValue: null,
      ratePct: null,
      note: hasTelemetryEvents
        ? 'Lifetime first-party beacon pageviews (not unique visitors and not segmented by date range).'
        : 'No pageview telemetry recorded yet.',
    },
    {
      id: 'service_engagement',
      label: 'Service / Hero CTA Clicks (Cumulative)',
      value: engagementCount,
      available: hasTelemetryEvents && engagementCount !== null,
      dataScope: hasTelemetryEvents ? 'cumulative_telemetry' : 'unavailable',
      denominatorLabel: 'Cumulative page views',
      denominatorValue: totalViews,
      ratePct:
        hasTelemetryEvents && engagementCount !== null && totalViews
          ? pct(engagementCount, totalViews)
          : null,
      note: 'Combined hero_primary_cta and service_cta beacon events (cumulative lifetime, not date-filtered).',
    },
    {
      id: 'enquiry_submitted',
      label: 'Unique Enquiries Recorded',
      value: uniqueEnquiriesCurr,
      available: true,
      dataScope: 'date_filtered',
      denominatorLabel: 'Not computed against cumulative views',
      denominatorValue: null,
      ratePct: null,
      note: 'Date-filtered deduplicated union of CRM leads, CareBot enquiries, and unlinked non-cancelled bookings. Intentionally not divided by lifetime views to avoid misleading rates.',
    },
    {
      id: 'consultation_booked',
      label: 'Consultation Booked',
      value: nonCancelledAptsCurr.length,
      available: true,
      dataScope: 'date_filtered',
      denominatorLabel: 'Unique enquiries in period',
      denominatorValue: uniqueEnquiriesCurr,
      ratePct: pct(nonCancelledAptsCurr.length, uniqueEnquiriesCurr),
      note: 'Non-cancelled bookings created in the selected period.',
    },
    {
      id: 'consultation_completed',
      label: 'Consultation Completed',
      value: completed,
      available: true,
      dataScope: 'date_filtered',
      denominatorLabel: 'Active consultation bookings in period',
      denominatorValue: nonCancelledAptsCurr.length,
      ratePct: pct(completed, nonCancelledAptsCurr.length),
      note: 'Bookings explicitly updated to status "completed".',
    },
    {
      id: 'customer_acquired',
      label: 'Customer Won (CRM)',
      value: wonLeadsCurr,
      available: true,
      dataScope: 'date_filtered',
      denominatorLabel: 'CRM leads created in period',
      denominatorValue: leadsCurr.length,
      ratePct: pct(wonLeadsCurr, leadsCurr.length),
      note: 'CRM pipeline wins only; verified billing customers & Supabase registrations remain unavailable until configured.',
    },
  ];

  // Trend series
  const { granularity, buckets: trend } = buildTrendBuckets(
    win.startMs,
    win.endMs,
    leadsCurr,
    aptsCurr,
    botCurr,
    linkedAppointmentIds
  );

  // Provider configuration status
  const gscConnected = input.searchConsole.status === 'connected';
  const providerStatuses: BiProviderStatusItem[] = [
    {
      id: 'search_console',
      label: 'Google Search Console',
      status: gscConnected ? 'connected' : 'not_configured',
      detail: gscConnected
        ? 'Connected via server-side credentials — verified clicks & impressions available in SEO & Content.'
        : 'Not configured on server. Clicks, impressions, rankings, and organic search volume are withheld.',
    },
    {
      id: 'supabase_profiles',
      label: 'Customer Accounts (Supabase)',
      status: 'not_configured',
      detail:
        'Server-side Supabase access is not configured. New customer registration counts and cross-table profile links are marked Unavailable.',
    },
    {
      id: 'verified_revenue',
      label: 'Billing / Verified Revenue',
      status: 'not_configured',
      detail:
        'No Stripe or accounting ledger is connected. Revenue figures are withheld rather than estimated from CRM leads.',
    },
    {
      id: 'visitor_telemetry',
      label: 'First-Party Visitor Telemetry',
      status: tel && tel.totalViews > 0 ? 'local_only' : 'not_configured',
      detail:
        tel && tel.totalViews > 0
          ? `${tel.totalViews} lifetime beacon pageview(s) stored locally (no daily history buckets).`
          : 'No beacon telemetry collected yet in server/.cache/visitor-telemetry.json.',
    },
  ];

  // Deterministic Evidence-Based Insights (Fact / Interpretation / Action clearly separated)
  const insights: BiGrowthInsight[] = [];
  const unknownRow = acquisitionSources.find((r) => r.category === 'unknown');
  if (unknownRow && unknownRow.enquiries > 0 && uniqueEnquiriesCurr > 0) {
    const unknownPct = pct(unknownRow.enquiries, uniqueEnquiriesCurr) ?? 0;
    if (unknownPct >= 25) {
      insights.push({
        id: 'insight-missing-attribution',
        title: 'High share of enquiries missing attribution',
        severity: 'attention',
        observedFact: `${unknownRow.enquiries} of ${uniqueEnquiriesCurr} unique enquiry record(s) (${unknownPct}%) have source "Unknown / Not Recorded".`,
        interpretation:
          'When attribution is absent, channel effectiveness and campaign ROI cannot be evaluated accurately.',
        recommendedAction:
          'Verify referrer/UTM capture on public entry routes and record confirmed sources manually when qualifying enquiries. Never back-fill missing sources as organic.',
        supportingMetric: `${unknownPct}% Unknown attribution (${unknownRow.enquiries}/${uniqueEnquiriesCurr})`,
        dateRangeLabel: win.periodLabel,
        dataKind: 'verified',
      });
    }
  }

  if (servicePerformance.length > 0 && servicePerformance[0].totalEnquiries > 0) {
    const top = servicePerformance[0];
    insights.push({
      id: 'insight-top-service',
      title: `Highest recorded demand: ${top.serviceLabel}`,
      severity: 'info',
      observedFact: `${top.serviceLabel} recorded ${top.totalEnquiries} enquiry item(s) (${top.crmLeads} CRM, ${top.consultations} booking(s), ${top.carebotEnquiries} CareBot).`,
      interpretation:
        'This service area currently represents the largest share of captured enquiry demand in the selected period.',
      recommendedAction:
        'Inspect whether this service page has clear next-step CTAs into /book-appointment/ and verify follow-up SLA coverage.',
      supportingMetric: `${top.totalEnquiries} total enquiries`,
      dateRangeLabel: win.periodLabel,
      dataKind: 'verified',
    });
  }

  if (effectiveComparison && uniqueEnquiriesPrev > 0) {
    const deltaPct = Math.round(((uniqueEnquiriesCurr - uniqueEnquiriesPrev) / uniqueEnquiriesPrev) * 1000) / 10;
    insights.push({
      id: 'insight-enquiry-trend',
      title:
        deltaPct >= 0
          ? `Recorded enquiries up ${deltaPct}% vs previous period`
          : `Recorded enquiries down ${Math.abs(deltaPct)}% vs previous period`,
      severity: deltaPct < -25 ? 'attention' : deltaPct > 0 ? 'positive' : 'info',
      observedFact: `${uniqueEnquiriesCurr} unique enquiry record(s) in ${win.periodLabel} vs ${uniqueEnquiriesPrev} in the immediately preceding equivalent period.`,
      interpretation:
        deltaPct < -25
          ? 'A notable drop in recorded enquiries may reflect seasonality, lower campaign activity, or a tracking interruption.'
          : deltaPct > 0
            ? 'Higher recorded enquiry volume indicates increased captured demand compared with the prior window.'
            : 'Enquiry volume is steady relative to the preceding window.',
      recommendedAction:
        deltaPct < -25
          ? 'Check /book-appointment/ and CareBot submission health, and verify active acquisition campaigns.'
          : 'Continue logging confirmed sources and review booking-to-completion rates.',
      supportingMetric: `${uniqueEnquiriesCurr} vs ${uniqueEnquiriesPrev} (${deltaPct >= 0 ? '+' : ''}${deltaPct}%)`,
      dateRangeLabel: win.periodLabel,
      dataKind: 'verified',
    });
  }

  if (cancelled > 0 && aptsCurr.length > 0) {
    const cancelPct = pct(cancelled, aptsCurr.length) ?? 0;
    if (cancelPct >= 20) {
      insights.push({
        id: 'insight-booking-cancellations',
        title: `Consultation cancellation rate at ${cancelPct}%`,
        severity: 'attention',
        observedFact: `${cancelled} of ${aptsCurr.length} booking(s) created in ${win.periodLabel} have status "cancelled".`,
        interpretation:
          'Elevated cancellations reduce effective engineering call capacity and can signal unclear scoping expectations before booking.',
        recommendedAction:
          'Review booking confirmation expectations and follow up with prospects via written scoping email where appropriate.',
        supportingMetric: `${cancelled}/${aptsCurr.length} cancelled (${cancelPct}%)`,
        dateRangeLabel: win.periodLabel,
        dataKind: 'verified',
      });
    }
  }

  if (uniqueEnquiriesCurr === 0) {
    insights.push({
      id: 'insight-empty-window',
      title: 'No enquiry records captured in selected period',
      severity: 'info',
      observedFact: `0 CRM leads, 0 consultation bookings, and 0 CareBot enquiries were recorded within "${win.periodLabel}".`,
      interpretation:
        'Either no customer enquiries occurred in this window, or existing historical activity sits outside the selected dates.',
      recommendedAction:
        'Try switching to "Last 90 Days" or "All Records" to inspect older workspace activity, or confirm public booking/CareBot endpoints are receiving live submissions.',
      supportingMetric: '0 enquiries',
      dateRangeLabel: win.periodLabel,
      dataKind: 'verified',
    });
  }

  if (!gscConnected) {
    insights.push({
      id: 'insight-missing-providers',
      title: 'External analytics & billing integrations not configured',
      severity: 'info',
      observedFact:
        'Google Search Console, server-side Supabase profile analytics, and billing/revenue records are not configured in this environment.',
      interpretation:
        'Search visibility, account registrations, and verified paid revenue cannot be reported until authorised credentials are provided.',
      recommendedAction:
        'Keep unavailable metrics explicitly labelled rather than substituting estimates. Configure server-side provider secrets when ready.',
      supportingMetric: '3 external sources unconfigured',
      dateRangeLabel: win.periodLabel,
      dataKind: 'unavailable',
    });
  }

  const dataLimitations: string[] = [
    'First-party visitor telemetry stores lifetime cumulative counters only (no per-day breakdown), so pageview/CTA funnel stages are labelled cumulative rather than date-filtered.',
    'CareBot retains up to the 40 most recent scoping enquiries locally; older submissions are outside the retained slice.',
    'Server-side Supabase customer account counts and verified paid revenue are unavailable until authorised server credentials/billing feeds are connected.',
    'Email-only /contact/ enquiries (Owner Decision #54) cannot be automatically counted unless manually logged in Leads CRM.',
  ];
  if (undatedExcluded > 0) {
    dataLimitations.push(
      `${undatedExcluded} record(s) with missing or invalid timestamps were excluded from date-bounded totals.`
    );
  }

  return {
    generatedAtIso,
    periodPreset: win.periodPreset,
    periodLabel: win.periodLabel,
    startDateIso: win.startDateIso,
    endDateIso: win.endDateIso,
    comparisonAvailable: effectiveComparison,
    comparisonReason,
    previousStartDateIso: win.prevStartDateIso,
    previousEndDateIso: win.prevEndDateIso,
    granularity,
    deduplicationNote: DEDUP_NOTE,
    privacyNotice: PRIVACY_NOTICE,
    kpis,
    trend,
    acquisitionSources,
    utmCampaigns,
    servicePerformance,
    consultations,
    carebot,
    customerConversion,
    funnel,
    insights,
    providerStatuses,
    dataLimitations,
    undatedRecordsExcluded: undatedExcluded,
  };
}

export function serializeGrowthAnalyticsToCsv(
  data: BiGrowthAnalyticsPayload
): { filename: string; csv: string } {
  const datePart = data.generatedAtIso.slice(0, 10);
  const filename = `wpcarepoint-growth-analytics-${data.periodPreset}-${datePart}.csv`;
  const lines: string[] = [];

  lines.push(
    ['Section', 'Label', 'Value', 'Secondary', 'Tertiary', 'Data Kind', 'Notes']
      .map(escapeCsvCell)
      .join(',')
  );

  lines.push(
    ['Meta', 'Period', data.periodLabel, data.startDateIso || '', data.endDateIso || '', 'verified', data.comparisonReason]
      .map(escapeCsvCell)
      .join(',')
  );
  lines.push(
    ['Meta', 'Deduplication Rule', data.deduplicationNote, '', '', 'verified', data.privacyNotice]
      .map(escapeCsvCell)
      .join(',')
  );

  for (const kpi of data.kpis) {
    lines.push(
      [
        'KPI',
        kpi.title,
        kpi.displayValue,
        kpi.previousValue === null ? '' : String(kpi.previousValue),
        kpi.percentageDelta === null ? '' : `${kpi.percentageDelta}%`,
        kpi.dataKind,
        `${kpi.formula} | ${kpi.comparisonNote}`,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const s of data.acquisitionSources) {
    lines.push(
      [
        'Acquisition Source',
        s.label,
        String(s.enquiries),
        `${s.sharePct}%`,
        `CRM:${s.leads} Bookings:${s.consultations} CareBot:${s.carebotEnquiries} Won:${s.wonLeads}`,
        s.verified ? 'verified' : 'unavailable',
        s.verified ? 'Recorded attribution' : 'Missing attribution kept strictly Unknown',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const u of data.utmCampaigns) {
    lines.push(
      [
        'UTM Campaign',
        `${u.utmSource} / ${u.utmMedium} / ${u.utmCampaign}`,
        String(u.enquiries),
        `Won:${u.wonLeads}`,
        `CRM:${u.leads} Bookings:${u.consultations} CareBot:${u.carebotEnquiries}`,
        'verified',
        'Explicit UTM parameters',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const svc of data.servicePerformance) {
    lines.push(
      [
        'Service Performance',
        svc.serviceLabel,
        String(svc.totalEnquiries),
        svc.bookingRatePct === null ? 'N/A' : `${svc.bookingRatePct}%`,
        `CRM:${svc.crmLeads} Bookings:${svc.consultations} Completed:${svc.completedConsultations} CareBot:${svc.carebotEnquiries} Won:${svc.wonLeads}`,
        'verified',
        'Deduplicated service demand',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  lines.push(
    ['Consultations', 'Confirmed', String(data.consultations.confirmed), '', '', 'verified', data.consultations.statusNote]
      .map(escapeCsvCell)
      .join(',')
  );
  lines.push(
    ['Consultations', 'Rescheduled', String(data.consultations.rescheduled), '', '', 'verified', '']
      .map(escapeCsvCell)
      .join(',')
  );
  lines.push(
    ['Consultations', 'Completed', String(data.consultations.completed), '', '', 'verified', '']
      .map(escapeCsvCell)
      .join(',')
  );
  lines.push(
    ['Consultations', 'Cancelled', String(data.consultations.cancelled), '', '', 'verified', '']
      .map(escapeCsvCell)
      .join(',')
  );

  for (const f of data.funnel) {
    lines.push(
      [
        'Conversion Funnel',
        f.label,
        f.value === null ? 'Unavailable' : String(f.value),
        f.ratePct === null ? 'N/A' : `${f.ratePct}%`,
        f.denominatorLabel,
        f.available ? (f.dataScope === 'cumulative_telemetry' ? 'local_activity' : 'verified') : 'unavailable',
        f.note,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const t of data.trend) {
    lines.push(
      [
        `Trend (${data.granularity})`,
        t.dateKey,
        String(t.uniqueEnquiries),
        `Bookings:${t.consultations}`,
        `CRM:${t.crmLeads} CareBot:${t.carebotEnquiries} Completed:${t.completedConsultations} Won:${t.wonLeads}`,
        'verified',
        '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const ins of data.insights) {
    lines.push(
      ['Insight', ins.title, ins.observedFact, ins.interpretation, ins.recommendedAction, ins.dataKind, ins.supportingMetric]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const lim of data.dataLimitations) {
    lines.push(
      ['Data Limitation', lim, '', '', '', 'verified', '']
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return { filename, csv: `\uFEFF${lines.join('\r\n')}` };
}
