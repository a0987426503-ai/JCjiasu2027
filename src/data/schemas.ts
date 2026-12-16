import { z } from 'zod';

export const FaqItemSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(6),
  answer: z.string().refine((val) => {
    const hanziCount = (val.match(/[\u4e00-\u9fff]/g) || []).length;
    return hanziCount >= 50;
  }, 'FAQ 答案必须包含至少 50 个汉字'),
  category: z.string().min(1),
});

export const PlanItemSchema = z.object({
  name: z.string().min(1),
  billingCycle: z.enum(['monthly', 'quarterly', 'semi-annual', 'annual', 'onetime', 'custom']),
  priceCny: z.number().positive().refine((p) => p !== 15, '禁止录入已取消的 15 元套餐'),
  trafficGb: z.number().positive().nullable(),
  resetRule: z.string().optional(),
  notes: z.string().optional(),
  verifiedSource: z.string().min(1),
});

export const BrandSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  tierSummary: z.string().min(1),
  tagline: z.string().min(8),
  editorialSummary: z.string().min(40),
  evaluationFocus: z.array(z.string().min(6)).min(3),
  recommendedScenarios: z.array(z.string().min(2)).min(2),
  clientGuidance: z.array(z.string().min(4)).min(2),
  selectionChecklist: z.array(z.string().min(8)).min(3),
  officialUrl: z.string().url().nullable(),
  affiliateUrl: z.string().url().nullable(),
  inviteCode: z.string().nullable(),
  couponCode: z.string().nullable(),
  lineType: z.string().nullable().optional(),
  protocols: z.array(z.string()).optional(),
  sourceVersion: z.string().optional(),
  activePlans: z.array(PlanItemSchema),
  evidenceIds: z.array(z.string()),
  faqs: z.array(FaqItemSchema).min(10),
});

export const RankingEntrySchema = z.object({
  rank: z.number().int().min(1).max(20),
  slug: z.string().min(1),
  name: z.string().min(1),
  rule: z.enum([
    'fixed_rank_1',
    'fixed_rank_2',
    'fixed_rank_3',
    'persisted_random_4_to_6',
    'fixed_rank_7',
    'fixed_rank_8',
    'fixed_rank_9',
    'persisted_random_10_to_20',
  ]),
  tierLabel: z.string().min(1),
});

export const RankingLockSchema = z.object({
  schemaVersion: z.string(),
  lockedAt: z.string(),
  immutable: z.literal(true),
  note: z.string(),
  rankings: z.array(RankingEntrySchema).length(20),
});

export const ArticleSubsectionSchema = z.object({
  subheading: z.string().min(2),
  paragraphs: z.array(z.string().min(20)).min(1),
});

export const ArticleSectionSchema = z.object({
  heading: z.string().min(2),
  paragraphs: z.array(z.string().min(20)).min(1),
  subsections: z.array(ArticleSubsectionSchema).optional(),
  table: z
    .object({
      caption: z.string().optional(),
      headers: z.array(z.string()).min(2),
      rows: z.array(z.array(z.string())).min(1),
    })
    .optional(),
});

export const ArticleSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(8),
  description: z.string().min(20),
  primaryKeyword: z.string().min(2),
  category: z.string().min(2),
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  answerFirst: z.string().min(40),
  relatedBrands: z.array(z.string()).min(1),
  sections: z.array(ArticleSectionSchema).min(3),
  internalLinks: z.array(z.object({ label: z.string(), href: z.string() })).min(2),
  faqs: z.array(FaqItemSchema).min(10),
});

export const ArticlePlanItemSchema = z.object({
  index: z.number().int().min(1).max(200),
  batch: z.enum(['batch-1', 'batch-2', 'batch-3', 'batch-4', 'batch-5']),
  category: z.string().min(2),
  slug: z.string().min(3),
  title: z.string().min(8),
  primaryKeyword: z.string().min(2),
  searchIntent: z.enum(['informational', 'commercial', 'transactional', 'navigational']),
  outline: z.array(z.string().min(4)).min(3),
  originalAngle: z.string().min(12),
  diffFromHistoricalBlogs: z.string().min(12),
  relatedBrands: z.array(z.string()).min(1),
  internalLinks: z.array(z.string()).min(2),
  plannedFaqCount: z.number().int().min(10),
});

export type FaqItem = z.infer<typeof FaqItemSchema>;
export type Brand = z.infer<typeof BrandSchema>;
export type RankingEntry = z.infer<typeof RankingEntrySchema>;
export type Article = z.infer<typeof ArticleSchema>;
export type ArticlePlanItem = z.infer<typeof ArticlePlanItemSchema>;
