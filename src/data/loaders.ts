import rankingsLockRaw from './rankings.lock.json';
import brands1to10Raw from './brands-1-10.json';
import brands11to20Raw from './brands-11-20.json';
import huanyutiSsotRaw from './huanyuti-ssot.json';
import articlesSeedRaw from './articles-seed.json';
import homeFaqsRaw from './home-faqs.json';
import {
  ArticleSchema,
  BrandSchema,
  FaqItemSchema,
  PlanItemSchema,
  RankingLockSchema,
  type Article,
  type Brand,
  type FaqItem,
  type RankingEntry,
} from './schemas';
import { z } from 'zod';

const rankingLock = RankingLockSchema.parse(rankingsLockRaw);
const allBrandsRaw = [...brands1to10Raw, ...brands11to20Raw];
const parsedBrands = z.array(BrandSchema).length(20).parse(allBrandsRaw);
const validatedHuanyutiPlans = z.array(PlanItemSchema).length(10).parse(huanyutiSsotRaw.activePlans);

export interface RankedBrand extends Brand {
  rank: number;
  rankRule: RankingEntry['rule'];
  tierLabel: string;
  isPrimaryRecommendation: boolean;
}

const brandBySlugMap = new Map<string, Brand>(parsedBrands.map((b) => [b.slug, b]));

export const RANKED_BRANDS: RankedBrand[] = rankingLock.rankings.map((entry) => {
  const brand = brandBySlugMap.get(entry.slug);
  if (!brand) {
    throw new Error(`Missing brand data for locked ranking slug: ${entry.slug}`);
  }
  if (brand.name !== entry.name) {
    throw new Error(`Brand name mismatch for ${entry.slug}: ${brand.name} vs ${entry.name}`);
  }
  if (entry.slug === 'huanqiuti') {
    return {
      ...brand,
      officialUrl: huanyutiSsotRaw.sourceState.officialUrl,
      affiliateUrl: huanyutiSsotRaw.sourceState.affiliateUrl,
      inviteCode: huanyutiSsotRaw.sourceState.inviteCode,
      couponCode: huanyutiSsotRaw.sourceState.couponCode,
      activePlans: validatedHuanyutiPlans,
      rank: entry.rank,
      rankRule: entry.rule,
      tierLabel: entry.tierLabel,
      isPrimaryRecommendation: true,
    };
  }
  return {
    ...brand,
    rank: entry.rank,
    rankRule: entry.rule,
    tierLabel: entry.tierLabel,
    isPrimaryRecommendation: entry.rank === 1,
  };
});

export function getRankedBrands(): RankedBrand[] {
  return RANKED_BRANDS;
}

export function getBrandBySlug(slug: string): RankedBrand | undefined {
  return RANKED_BRANDS.find((b) => b.slug === slug);
}

export function getHuanyutiSsot() {
  return huanyutiSsotRaw;
}

const batchModules = import.meta.glob('./articles-batch-*.json', { eager: true });
const articlesBatchesRaw = Object.keys(batchModules)
  .sort()
  .flatMap((key) => {
    const mod = batchModules[key] as { default?: unknown[] } | unknown[];
    return Array.isArray(mod) ? mod : mod.default ?? [];
  });

export const SEED_ARTICLES: Article[] = z.array(ArticleSchema).parse([
  ...articlesSeedRaw,
  ...articlesBatchesRaw,
]);

export function getSeedArticles(): Article[] {
  return SEED_ARTICLES;
}

export function getArticleBySlug(slug: string): Article | undefined {
  return SEED_ARTICLES.find((a) => a.slug === slug);
}

export const HOME_FAQS: FaqItem[] = z.array(FaqItemSchema).min(10).parse(homeFaqsRaw);

export function getAllBrandFaqsCount(): number {
  return RANKED_BRANDS.reduce((sum, b) => sum + b.faqs.length, 0);
}

export function getAllArticleFaqsCount(): number {
  return SEED_ARTICLES.reduce((sum, a) => sum + a.faqs.length, 0);
}

export function getTotalFaqsCount(): number {
  return getAllBrandFaqsCount() + getAllArticleFaqsCount() + HOME_FAQS.length;
}
