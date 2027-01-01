import { EXPANDED_DRAFTS_PART_1 } from './articlesPart1.ts';
import { EXPANDED_DRAFTS_PART_2 } from './articlesPart2.ts';
import type { ResearchBlogDraftSpec } from '../researchDrafts/types.ts';

export const ALL_EXPANDED_DRAFTS: ResearchBlogDraftSpec[] = [
  ...EXPANDED_DRAFTS_PART_1,
  ...EXPANDED_DRAFTS_PART_2,
];

export type { ResearchBlogDraftSpec };
