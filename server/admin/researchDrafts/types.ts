export interface ResearchBlogDraftResearch {
  topicArea: string;
  targetAudience: string;
  searchIntent: 'Informational' | 'Commercial Investigation' | 'Problem-Solving / Informational';
  commercialRelevance: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  longTailKeywords: string[];
  questionKeywords: string[];
  semanticPhrases: string[];
  ukContextNote: string;
  snippetOpportunity: string;
  metricsStatus: string;
  competitorUrls: string[];
  contentGaps: string[];
  differentiationStrategy: string;
  officialSources: string[];
  internalLinks: string[];
}

export interface ResearchBlogDraftSpec {
  order: number;
  slug: string;
  title: string;
  metaTitle: string;
  description: string;
  excerpt: string;
  summaryAnswer: string;
  category: string;
  tags: string[];
  ogTitle: string;
  ogDescription: string;
  canonicalUrl: string;
  datePublished: string;
  dateModified: string;
  author: string;
  relatedServicePath: string;
  relatedServiceLabel: string;
  companionPostPath: string;
  companionPostLabel: string;
  sourceImageRelativePath: string;
  sourceImageOrigin: 'generated_p279' | 'existing_brand_asset';
  featuredImageAlt: string;
  bodyMarkdown: string;
  research: ResearchBlogDraftResearch;
}
