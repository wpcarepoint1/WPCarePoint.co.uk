export type RegionCode = 'uk';

export type SupportedLanguage = 'en';

export type KnowledgeSourceId =
  | 'website-pages'
  | 'website-llms-reference'
  | 'wordpress-rest-api'
  | 'wordpress-webhook';

export interface RegionalSiteConfig {
  code: RegionCode;
  domain: string;
  label: string;
  countryName: string;
  defaultLanguage: SupportedLanguage;
  supportedLanguages: SupportedLanguage[];
  currency: string;
  contactEmail: string;
  contactPagePath: string;
  consultationPagePath: string;
  consultationUrl: string;
  address: string | null;
  verifiedContact: boolean;
  verifiedOfficeAddress: boolean;
  verifiedPricingModel: 'enquire' | 'unverified';
  bookingNotes: string;
}

export interface KnowledgeDocument {
  id: string;
  sourceId: KnowledgeSourceId;
  region: RegionCode | 'global';
  routePath: string;
  canonicalUrl: string;
  title: string;
  category: string;
  language: SupportedLanguage;
  content: string;
  contentHash: string;
  updatedAt: string;
  published: boolean;
}

export interface KnowledgeChunk {
  id: string;
  documentId: string;
  sourceId: KnowledgeSourceId;
  region: RegionCode | 'global';
  routePath: string;
  canonicalUrl: string;
  title: string;
  category: string;
  text: string;
  chunkHash: string;
  embedding: number[] | null;
  embeddingModel: string | null;
}

export interface KnowledgeSourceState {
  id: KnowledgeSourceId;
  label: string;
  description: string;
  enabled: boolean;
  configured: boolean;
  lastSyncedAt: string | null;
  documentCount: number;
  lastError: string | null;
}

export interface SyncJobRecord {
  jobId: string;
  trigger: 'startup' | 'scheduled' | 'manual' | 'webhook';
  startedAt: string;
  finishedAt: string;
  status: 'succeeded' | 'partial' | 'failed';
  discoveredCount: number;
  addedCount: number;
  updatedCount: number;
  unchangedCount: number;
  removedCount: number;
  embeddedChunksCount: number;
  errorMessage?: string;
}

export interface CareBotHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface CareBotCitation {
  title: string;
  routePath: string;
  url: string;
}

export interface CareBotChatRequest {
  message: string;
  history?: CareBotHistoryTurn[];
  region?: RegionCode;
  language?: SupportedLanguage | 'auto';
  currentPath?: string;
}

export interface CareBotChatResponse {
  reply: string;
  detectedLanguage: SupportedLanguage;
  region: RegionCode;
  citations: CareBotCitation[];
  suggestedFollowUps: string[];
  offerLeadCapture: boolean;
  offerHumanHandover: boolean;
  blockedBySecurityPolicy?: boolean;
  handoverDetails: {
    email: string;
    contactPath: string;
    consultationUrl: string;
    note: string;
  };
}

export interface CareBotLeadAttribution {
  sourceCategory: string;
  landingPage?: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
}

export interface CareBotLeadRequest {
  name: string;
  email: string;
  websiteUrl?: string;
  service: string;
  description: string;
  consent: boolean;
  region?: RegionCode;
  conversationSummary?: string;
  attribution?: CareBotLeadAttribution;
}

export interface CareBotLeadRecord {
  reference: string;
  receivedAt: string;
  region: RegionCode;
  name: string;
  email: string;
  websiteUrl: string;
  service: string;
  descriptionLength: number;
  attribution?: CareBotLeadAttribution;
}

export interface CareBotStatusResponse {
  service: 'CareBot AI';
  online: boolean;
  aiConfigured: boolean;
  region: RegionCode;
  supportedRegions: RegionCode[];
  supportedLanguages: SupportedLanguage[];
  indexReady: boolean;
  indexedPageCount: number;
  indexedChunkCount: number;
  embeddedChunkCount: number;
  lastSyncedAt: string | null;
  scheduledSyncIntervalMs: number;
}

export interface CareBotAdminOverview {
  lastSyncedAt: string | null;
  scheduledSyncIntervalMs: number;
  aiConfigured: boolean;
  totalDocuments: number;
  totalChunks: number;
  embeddedChunks: number;
  excludedPaths: string[];
  sources: KnowledgeSourceState[];
  documents: Array<{
    id: string;
    sourceId: KnowledgeSourceId;
    region: RegionCode | 'global';
    routePath: string;
    canonicalUrl: string;
    title: string;
    category: string;
    contentHash: string;
    updatedAt: string;
    excluded: boolean;
    chunkCount: number;
    embeddedCount: number;
  }>;
  syncJobs: SyncJobRecord[];
  recentLeadCount: number;
}
