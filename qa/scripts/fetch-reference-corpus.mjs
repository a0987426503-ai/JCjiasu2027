import fs from 'node:fs';
import path from 'node:path';

const CORPUS_DIR = path.resolve('qa/reference-corpus');
fs.mkdirSync(CORPUS_DIR, { recursive: true });

function stripHtml(html) {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ');
  return withoutScripts
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMain(html) {
  const mainMatch = html.match(/<main[\s\S]*?<\/main>/i);
  return mainMatch ? mainMatch[0] : html;
}

function extractParagraphs(html) {
  const mainHtml = extractMain(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const blocks = [...mainHtml.matchAll(/<(p|li|h1|h2|h3|h4|dt|dd|summary|blockquote)[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map((m) => stripHtml(m[2]))
    .filter((t) => t.length >= 12);
  return [...new Set(blocks)];
}

function extractHeadings(html) {
  const mainHtml = extractMain(html);
  return [...mainHtml.matchAll(/<(h1|h2|h3)[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map((m) => ({ tag: m[1].toLowerCase(), text: stripHtml(m[2]) }))
    .filter((h) => h.text.length > 0);
}

function extractFaqsFromJsonLd(html) {
  const faqs = [];
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1]);
      const items = Array.isArray(data) ? data : data['@graph'] ? data['@graph'] : [data];
      for (const item of items) {
        if (item && item['@type'] === 'FAQPage' && Array.isArray(item.mainEntity)) {
          for (const q of item.mainEntity) {
            if (q?.name && q?.acceptedAnswer?.text) {
              faqs.push({
                question: String(q.name).trim(),
                answer: stripHtml(String(q.acceptedAnswer.text)),
              });
            }
          }
        }
      }
    } catch {
      // ignore malformed JSON-LD blocks
    }
  }
  return faqs;
}

function analyzeShell(html) {
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]?.trim() || '';
  const navs = [...html.matchAll(/<nav[\s\S]*?<\/nav>/gi)].map((m) =>
    [...m[0].matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map((a) => ({
      href: a[1],
      text: stripHtml(a[2]),
    }))
  );
  const footers = [...html.matchAll(/<footer[\s\S]*?<\/footer>/gi)].map((m) => stripHtml(m[0]));
  const stylesheets = [...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"']+)["']/gi)].map(
    (m) => m[1]
  );
  const colors = [...new Set(html.match(/#[0-9a-fA-F]{3,8}\b/g) || [])].slice(0, 30);
  return { title, navs, footerSnippet: footers.join(' ').slice(0, 800), stylesheets, colors };
}

async function fetchWithRetry(url, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      const text = await res.text();
      return { ok: res.ok, status: res.status, text };
    } catch (err) {
      if (i === retries) return { ok: false, status: 0, error: err.message };
      await new Promise((r) => setTimeout(r, 400));
    }
  }
}

async function mapConcurrent(items, limit, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const cur = idx++;
      results[cur] = await fn(items[cur], cur);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

async function main() {
  const sites = [
    { name: 'jichangcc2027', base: 'https://jichangcc2027.click' },
    { name: 'tizijiasu2027', base: 'https://tizijiasu2027.top' },
  ];

  const documents = [];
  const summary = {
    generatedAt: new Date().toISOString(),
    sites: {},
  };

  for (const site of sites) {
    const urls = JSON.parse(fs.readFileSync(path.join(CORPUS_DIR, `${site.name}__urls.json`), 'utf8'));
    const indexHtml = fs.readFileSync(path.join(CORPUS_DIR, `${site.name}__index.html`), 'utf8');
    const shell = analyzeShell(indexHtml);
    const nonArticles = urls.filter((u) => !u.includes('/articles/'));

    let okCount = 0;
    let failCount = 0;
    const failures = [];

    const fetched = await mapConcurrent(urls, 10, async (url) => {
      const res = await fetchWithRetry(url);
      if (!res.ok) {
        failCount++;
        failures.push({ url, status: res.status, error: res.error || 'HTTP error' });
        return null;
      }
      okCount++;
      const title = (res.text.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]?.trim() || '';
      const desc =
        (res.text.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) || [])[1] || '';
      const h1 = stripHtml((res.text.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '');
      const headings = extractHeadings(res.text);
      const paragraphs = extractParagraphs(res.text);
      const faqs = extractFaqsFromJsonLd(res.text);
      const plainText = stripHtml(extractMain(res.text));

      return {
        site: site.name,
        url,
        path: new URL(url).pathname,
        title,
        description: desc,
        h1,
        headings,
        paragraphs,
        faqs,
        textLength: plainText.length,
        plainText,
      };
    });

    for (const doc of fetched) {
      if (doc) documents.push(doc);
    }

    summary.sites[site.name] = {
      base: site.base,
      sitemapUrlCount: urls.length,
      fetchedOkCount: okCount,
      failedCount: failCount,
      failures,
      nonArticlePaths: nonArticles.map((u) => new URL(u).pathname),
      shell,
    };
  }

  fs.writeFileSync(path.join(CORPUS_DIR, 'corpus.json'), JSON.stringify(documents, null, 2), 'utf8');
  fs.writeFileSync(path.join(CORPUS_DIR, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8');

  console.log('Saved corpus documents:', documents.length);
  for (const [k, v] of Object.entries(summary.sites)) {
    console.log(k, 'sitemap:', v.sitemapUrlCount, 'ok:', v.fetchedOkCount, 'fail:', v.failedCount);
    console.log(k, 'nonArticlePaths:', v.nonArticlePaths.join(', '));
    console.log(k, 'navs:', JSON.stringify(v.shell.navs));
  }
}

main();
