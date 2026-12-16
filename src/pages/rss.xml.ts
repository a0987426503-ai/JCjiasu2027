import type { APIRoute } from 'astro';
import { getSeedArticles } from '@/data/loaders';
import { SITE } from '@/data/site';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = () => {
  const articles = getSeedArticles();
  const itemsXml = articles
    .map((a) => {
      const link = `${SITE.domain}/wenzhang/${a.slug}/`;
      return `    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${new Date(a.publishedAt + 'T00:00:00Z').toUTCString()}</pubDate>
      <description>${escapeXml(a.description)}</description>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(SITE.name)}</title>
    <link>${SITE.domain}/</link>
    <description>${escapeXml(SITE.description)}</description>
    <language>zh-CN</language>
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
