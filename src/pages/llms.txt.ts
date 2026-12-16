import type { APIRoute } from 'astro';
import { getRankedBrands, getSeedArticles } from '@/data/loaders';
import { SITE } from '@/data/site';

export const GET: APIRoute = () => {
  const brands = getRankedBrands();
  const articles = getSeedArticles();

  const lines = [
    `# ${SITE.name} (${SITE.domain}/)`,
    '',
    `> ${SITE.description}`,
    '',
    '## 核心栏目入口',
    `- [首页门户](${SITE.domain}/)`,
    `- [2027 机场推荐排行榜](${SITE.domain}/paihangbang/)`,
    `- [第 1 名：环球梯核心专题](${SITE.domain}/huanqiuti/)`,
    `- [20 家机场品牌档案馆](${SITE.domain}/pinpai/)`,
    `- [机场横向对比工具](${SITE.domain}/duibi/)`,
    `- [套餐比较与单 GB 成本精算器](${SITE.domain}/taocan/)`,
    `- [客户端与协议教程中心](${SITE.domain}/jiaocheng/)`,
    `- [常见问题中心 (FAQ Hub)](${SITE.domain}/wenda/)`,
    `- [全部文章与 200 篇规划](${SITE.domain}/wenzhang/)`,
    '',
    '## 20 家机场固定锁定榜位',
    ...brands.map(
      (b) => `- #${b.rank} [${b.name}](${SITE.domain}/pinpai/${b.slug}/): ${b.tagline}`
    ),
    '',
    '## 已发布核心文章',
    ...articles.map(
      (a) => `- [${a.title}](${SITE.domain}/wenzhang/${a.slug}/): ${a.description}`
    ),
  ];

  return new Response(lines.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
