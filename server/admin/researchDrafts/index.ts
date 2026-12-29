import { RESEARCH_DRAFTS_PART_1 } from './articlesPart1.ts';
import { RESEARCH_DRAFTS_PART_2 } from './articlesPart2.ts';
import type { ResearchBlogDraftSpec } from './types.ts';

export const ALL_RESEARCH_DRAFTS: ResearchBlogDraftSpec[] = [
  ...RESEARCH_DRAFTS_PART_1,
  ...RESEARCH_DRAFTS_PART_2,
];

export type { ResearchBlogDraftSpec, ResearchBlogDraftResearch } from './types.ts';
