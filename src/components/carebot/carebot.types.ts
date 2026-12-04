export type CareBotRegionCode = 'uk';

export type CareBotLanguage = 'en';

export interface CareBotCitation {
  title: string;
  routePath: string;
  url: string;
}

export interface CareBotHandoverDetails {
  email: string;
  contactPath: string;
  consultationUrl: string;
  note: string;
}

export interface CareBotMessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  citations?: CareBotCitation[];
  suggestedFollowUps?: string[];
  offerLeadCapture?: boolean;
  offerHumanHandover?: boolean;
  blockedBySecurityPolicy?: boolean;
  handoverDetails?: CareBotHandoverDetails;
  isError?: boolean;
  retryPayload?: string;
}

export interface CareBotPublicStatus {
  service: 'CareBot AI';
  online: boolean;
  aiConfigured: boolean;
  region: CareBotRegionCode;
  supportedRegions: CareBotRegionCode[];
  supportedLanguages: CareBotLanguage[];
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
  sources: Array<{
    id: string;
    label: string;
    description: string;
    enabled: boolean;
    configured: boolean;
    lastSyncedAt: string | null;
    documentCount: number;
    lastError: string | null;
  }>;
  documents: Array<{
    id: string;
    sourceId: string;
    region: string;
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
  syncJobs: Array<{
    jobId: string;
    trigger: string;
    startedAt: string;
    finishedAt: string;
    status: string;
    discoveredCount: number;
    addedCount: number;
    updatedCount: number;
    unchangedCount: number;
    removedCount: number;
    embeddedChunksCount: number;
    errorMessage?: string;
  }>;
  recentLeadCount: number;
}
