import type { APIRoute } from 'astro';
import { getHuanyutiSsot, getRankedBrands, getSeedArticles, HOME_FAQS } from '@/data/loaders';
import { SITE } from '@/data/site';

export const GET: APIRoute = () => {
  const brands = getRankedBrands();
  const articles = getSeedArticles();
  const ssot = getHuanyutiSsot();

  const sections: string[] = [
    `# ${SITE.name} — 完整知识索引 (llms-full.txt)`,
    '',
    `正式域名：${SITE.domain}/`,
    `核心声明：${ssot.ssotPolicy.enforcement}`,
    '',
    '## 一、20 家核心品牌档案与固定顺位',
    '',
  ];

  for (const b of brands) {
    sections.push(`### #${b.rank} ${b.name} (${SITE.domain}/pinpai/${b.slug}/)`);
    sections.push(`- 梯队归属：${b.tierSummary}`);
    sections.push(`- 线路与协议：${b.lineType || '-'} / ${(b.protocols || []).join(', ')}`);
    sections.push(`- 核心概述：${b.editorialSummary}`);
    sections.push(`- 适用场景：${b.recommendedScenarios.join('、')}`);
    if (b.officialUrl) sections.push(`- 独立官网主域：${b.officialUrl}`);
    if (b.couponCode) sections.push(`- 专属优惠码：${b.couponCode}`);
    if (b.affiliateUrl) sections.push(`- 原始推广入口：${b.affiliateUrl}`);
    if (b.activePlans.length > 0) {
      sections.push(`- 归档参考套餐（${b.activePlans.length} 档，归档日期 ${ssot.sourceState.archiveDate}）：`);
      for (const p of b.activePlans) {
        sections.push(`  - ${p.name}: ¥${p.priceCny} / ${p.trafficGb}GB (${p.billingCycle})`);
      }
    }
    sections.push(`- 问答摘要：`);
    for (const f of b.faqs.slice(0, 3)) {
      sections.push(`  - Q: ${f.question}`);
      sections.push(`    A: ${f.answer}`);
    }
    sections.push('');
  }

  sections.push('## 二、已上线核心文章摘要', '');
  for (const a of articles) {
    sections.push(`### ${a.title} (${SITE.domain}/wenzhang/${a.slug}/)`);
    sections.push(`- 主关键词：${a.primaryKeyword} | 栏目：${a.category}`);
    sections.push(`- Answer-First 结论：${a.answerFirst}`);
    sections.push('');
  }

  sections.push('## 三、首页核心 FAQ', '');
  for (const f of HOME_FAQS) {
    sections.push(`- Q: ${f.question}`);
    sections.push(`  A: ${f.answer}`);
  }

  return new Response(sections.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
