import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve('dist');
const REPORT_JSON = path.resolve('qa/reports/qa-summary.json');

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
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

function main() {
  const results = {
    generatedAt: new Date().toISOString(),
    checks: {},
    errors: [],
  };

  function record(name, pass, detail) {
    results.checks[name] = { pass, detail };
    if (!pass) results.errors.push(`[${name}] ${detail}`);
  }

  // 1. Ranking Lock Check
  const lock = JSON.parse(fs.readFileSync('src/data/rankings.lock.json', 'utf8'));
  const expected20 = new Set([
    '环球梯', '大佬云', '云界线', '神行加速', '榴莲云', '闪电鼠',
    '闪跃', '极连云', '光速云', '隐形人', '暮光加速', '灵动云',
    '光年梯', '飞V', '可信云', '浪网', '梯子云', '快狸', '边缘节点', '速界',
  ]);
  const rList = lock.rankings || [];
  const namesSet = new Set(rList.map((r) => r.name));
  const tier46Ok = rList.slice(3, 6).every((r) => ['神行加速', '榴莲云', '闪电鼠'].includes(r.name));
  const fixedOk =
    rList.length === 20 &&
    namesSet.size === 20 &&
    [...expected20].every((n) => namesSet.has(n)) &&
    rList[0]?.name === '环球梯' &&
    rList[1]?.name === '大佬云' &&
    rList[2]?.name === '云界线' &&
    tier46Ok &&
    rList[6]?.name === '闪跃' &&
    rList[7]?.name === '极连云' &&
    rList[8]?.name === '光速云';

  record('ranking_lock_integrity', fixedOk, fixedOk ? '20 brands locked accurately' : 'Ranking lock violated');

  // 2. Brands & Huanyuti SSOT Check
  const b1 = JSON.parse(fs.readFileSync('src/data/brands-1-10.json', 'utf8'));
  const b2 = JSON.parse(fs.readFileSync('src/data/brands-11-20.json', 'utf8'));
  const brands = [...b1, ...b2];
  const ssot = JSON.parse(fs.readFileSync('src/data/huanyuti-ssot.json', 'utf8'));
  const seeds = JSON.parse(fs.readFileSync('src/data/articles-seed.json', 'utf8'));
  const batchFiles = fs
    .readdirSync('src/data')
    .filter((name) => /^articles-batch-\d+\.json$/.test(name))
    .sort();
  const batchArticles = batchFiles.flatMap((name) =>
    JSON.parse(fs.readFileSync(path.join('src/data', name), 'utf8'))
  );
  const publishedArticles = [...seeds, ...batchArticles];
  const homeFaqs = JSON.parse(fs.readFileSync('src/data/home-faqs.json', 'utf8'));
  const plan = JSON.parse(fs.readFileSync('src/data/articles-plan.json', 'utf8'));

  const no15InPlans =
    !ssot.activePlans.some((p) => p.priceCny === 15) &&
    !brands.some((b) => (b.activePlans || []).some((p) => p.priceCny === 15));
  const ssotRestoredOk =
    ssot.activePlans.length === 10 &&
    ssot.sourceState.couponCode === 'HQ66' &&
    ssot.sourceState.affiliateUrl === 'https://123pps01.huanqiutiaff.com/#/?code=j5VBUvw0' &&
    ssot.sourceState.inviteCode === 'j5VBUvw0' &&
    ssot.sourceState.officialUrl === null &&
    ssot.summaryMetrics?.minMonthlyCny === 19 &&
    ssot.summaryMetrics?.minMonthlyTrafficGb === 110 &&
    ssot.summaryMetrics?.studentAnnualCny === 96;
  record('huanyuti_15_cny_redline_data', no15InPlans, 'Zero 15-CNY entries in activePlans');
  record(
    'huanyuti_ssot_restored_integrity',
    ssotRestoredOk,
    ssotRestoredOk
      ? 'SSOT restored: 10 plans (min ¥19/110GB, student ¥96/yr), HQ66, exact #/?code=j5VBUvw0, officialUrl=null'
      : 'SSOT restoration mismatch'
  );

  // FAQ length check (>= 50 hanzi) & Article uniqueness
  const allFaqs = [
    ...brands.flatMap((b) => b.faqs.map((f) => ({ src: b.slug, ...f }))),
    ...publishedArticles.flatMap((a) => a.faqs.map((f) => ({ src: a.slug, ...f }))),
    ...homeFaqs.map((f) => ({ src: 'home', ...f })),
  ];
  const shortFaqs = allFaqs.filter((f) => (f.answer.match(/[\u4e00-\u9fff]/g) || []).length < 50);
  const brandMin10 = brands.every((b) => b.faqs.length >= 10);
  const articleMin10 = publishedArticles.every((a) => a.faqs.length >= 10);
  record(
    'faq_source_quality',
    shortFaqs.length === 0 && brandMin10 && articleMin10 && homeFaqs.length >= 10,
    `Total FAQs: ${allFaqs.length} (brands=${brands.reduce((s, b) => s + b.faqs.length, 0)}, articles=${publishedArticles.reduce((s, a) => s + a.faqs.length, 0)}, home=${homeFaqs.length}); short(<50 hanzi)=${shortFaqs.length}`
  );
  const articleSlugSet = new Set(publishedArticles.map((a) => a.slug));
  const articleTitleSet = new Set(publishedArticles.map((a) => a.title));
  const articleKwSet = new Set(publishedArticles.map((a) => a.primaryKeyword));
  const articlesUniqueOk =
    articleSlugSet.size === publishedArticles.length &&
    articleTitleSet.size === publishedArticles.length &&
    articleKwSet.size === publishedArticles.length;
  record(
    'published_articles_uniqueness',
    articlesUniqueOk,
    `Published=${publishedArticles.length} (seed=${seeds.length}, batches=${batchArticles.length}); uniqueSlugs=${articleSlugSet.size}, uniqueTitles=${articleTitleSet.size}, uniqueKeywords=${articleKwSet.size}`
  );
  record('article_plan_200', plan.length === 200, `Planned articles: ${plan.length}`);

  // 3. Built dist/ verification
  const distExists = fs.existsSync(DIST_DIR);
  record('dist_exists', distExists, distExists ? 'dist/ exists' : 'dist/ missing');
  if (!distExists) {
    fs.writeFileSync(REPORT_JSON, JSON.stringify(results, null, 2));
    process.exit(1);
  }

  const allFiles = walkFiles(DIST_DIR);
  const htmlFiles = allFiles.filter((f) => f.endsWith('.html'));

  // Machine endpoints
  const requiredEndpoints = [
    'robots.txt',
    'sitemap-index.xml',
    'sitemap-0.xml',
    'rss.xml',
    'llms.txt',
    'llms-full.txt',
    '404.html',
    'pagefind/pagefind.js',
  ];
  const missingEndpoints = requiredEndpoints.filter((ep) => !fs.existsSync(path.join(DIST_DIR, ep)));
  record(
    'machine_endpoints',
    missingEndpoints.length === 0,
    missingEndpoints.length === 0 ? 'All machine & search endpoints generated' : `Missing: ${missingEndpoints.join(', ')}`
  );

  // Scan built HTML pages
  const footerViolations = [];
  const telegramViolations = [];
  const canonicalMissing = [];
  const noindexViolations = [];
  const leakViolations = [];
  const part65Violations = [];
  const faqParityFailures = [];
  const brokenInternalLinks = [];
  const adjacency = new Map();
  const bannedAuditPhrases = [
    '待核实',
    '尚未核实',
    '资料缺失',
    '证据不足',
    '未知',
    '不确定',
    '尚未确认',
    '信息不完整',
    '无法确认',
    '待验证',
    '内部审核中',
  ];

  const indexableUrlSet = new Set();

  for (const file of htmlFiles) {
    const rel = '/' + path.relative(DIST_DIR, file).replace(/\\/g, '/');
    const canonicalPath = rel === '/index.html' ? '/' : rel.replace(/index\.html$/, '');
    const html = fs.readFileSync(file, 'utf8');

    // Footer & Header check for RSS/Sitemap/Telegram
    const footerMatch = html.match(/<footer[\s\S]*?<\/footer>/i);
    if (footerMatch) {
      const fHtml = footerMatch[0];
      if (/rss\.xml|sitemap/i.test(fHtml) || /\bRSS\b|\bSitemap\b/i.test(stripTags(fHtml))) {
        footerViolations.push(`${rel}: RSS/Sitemap reference inside footer`);
      }
      const sectionCount = (fHtml.match(/data-footer-section/g) || []).length;
      if (sectionCount < 7) {
        footerViolations.push(`${rel}: footer sections=${sectionCount} (<7)`);
      }
    }

    // Global prohibited Telegram channel/account check & zero Telegram anywhere in footer or contact
    const hasTelegramHandleOrLink = /t\.me\/|telegram\.me|tg:\/\/|联系[^<]{0,20}telegram|telegram[^<]{0,20}(?:账号|频道|群|合作)/i.test(html);
    const footerHasTelegram = footerMatch && /telegram/i.test(footerMatch[0]);
    const contactHasTelegram = rel.includes('lianxi') && /telegram/i.test(html);
    if (hasTelegramHandleOrLink || footerHasTelegram || contactHasTelegram) {
      telegramViolations.push(`${rel}: Prohibited Telegram account/channel reference found`);
    }

    // Leak check (local paths & internal status fields)
    if (/d:\\|c:\\users\\|administrator|pending_verification|awaiting_user_latest_file|task 01/i.test(html)) {
      leakViolations.push(`${rel}: Internal workflow or local path leaked`);
    }

    // Part 6.5 audit phrasing check on visible HTML text
    const visiblePlain = stripTags(html);
    for (const phrase of bannedAuditPhrases) {
      if (visiblePlain.includes(phrase)) {
        part65Violations.push(`${rel}: contains '${phrase}'`);
      }
    }

    // Canonical & noindex check
    const isExcludedFromIndex = rel.endsWith('/404.html') || rel === '/sousuo/index.html';
    if (isExcludedFromIndex) {
      if (!/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html)) {
        noindexViolations.push(`${rel}: expected noindex meta tag`);
      }
    } else {
      const hasCanonical = /<link[^>]+rel=["']canonical["'][^>]+href=["']https:\/\/jichangjiasu2027\.homes\/[^"']*["']/i.test(
        html
      );
      if (!hasCanonical) canonicalMissing.push(rel);
      if (/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html)) {
        noindexViolations.push(`${rel}: unexpected noindex on indexable page`);
      }
      indexableUrlSet.add(`https://jichangjiasu2027.homes${canonicalPath}`);
    }

    // 1:1 FAQ parity check
    const visibleQuestions = [...html.matchAll(/data-faq-question[^>]*>([\s\S]*?)<\/[^>]+>/gi)].map((m) =>
      stripTags(m[1])
    );
    const visibleAnswers = [...html.matchAll(/data-faq-answer[^>]*>([\s\S]*?)<\/[^>]+>/gi)].map((m) =>
      stripTags(m[1])
    );
    const ldFaqs = [];
    for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const parsed = JSON.parse(m[1]);
        const nodes = parsed['@graph'] ? parsed['@graph'] : [parsed];
        for (const node of nodes) {
          if (node?.['@type'] === 'FAQPage' && Array.isArray(node.mainEntity)) {
            for (const q of node.mainEntity) {
              ldFaqs.push({ q: stripTags(q.name || ''), a: stripTags(q.acceptedAnswer?.text || '') });
            }
          }
        }
      } catch {
        faqParityFailures.push(`${rel}: Invalid JSON-LD syntax`);
      }
    }
    if (visibleQuestions.length > 0 || ldFaqs.length > 0) {
      if (visibleQuestions.length !== ldFaqs.length || visibleAnswers.length !== ldFaqs.length) {
        faqParityFailures.push(
          `${rel}: visibleQ=${visibleQuestions.length}, visibleA=${visibleAnswers.length}, ld=${ldFaqs.length}`
        );
      } else {
        for (let i = 0; i < ldFaqs.length; i++) {
          if (visibleQuestions[i] !== ldFaqs[i].q || visibleAnswers[i] !== ldFaqs[i].a) {
            faqParityFailures.push(`${rel}: FAQ item ${i} text mismatch between DOM and JSON-LD`);
          }
        }
      }
    }

    // Internal link check & adjacency graph (ignore inline <script> blocks)
    const outLinks = new Set();
    const htmlWithoutScripts = html.replace(/<script[\s\S]*?<\/script>/gi, ' ');
    for (const m of htmlWithoutScripts.matchAll(/<a[^>]+href=["'](\/[^"'#?]*)(?:[#?][^"']*)?["']/gi)) {
      const target = m[1];
      if (target.startsWith('/_astro/') || target.startsWith('/favicon') || target.startsWith('/apple-touch')) continue;
      if (target === '/rss.xml' || target.includes('sitemap')) {
        footerViolations.push(`${rel}: Visible link to ${target}`);
      }
      const candidate =
        target === '/'
          ? path.join(DIST_DIR, 'index.html')
          : target.endsWith('.html')
            ? path.join(DIST_DIR, target.slice(1))
            : path.join(DIST_DIR, target.slice(1), 'index.html');
      if (!fs.existsSync(candidate)) {
        brokenInternalLinks.push(`${rel} -> ${target}`);
      } else {
        outLinks.add(target);
      }
    }
    adjacency.set(canonicalPath, outLinks);
  }

  // BFS orphan page check starting from '/'
  const visited = new Set(['/']);
  const queue = ['/'];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const nxt of adjacency.get(cur) || []) {
      if (!visited.has(nxt)) {
        visited.add(nxt);
        queue.push(nxt);
      }
    }
  }
  const orphanPages = [...indexableUrlSet]
    .map((u) => new URL(u).pathname)
    .filter((p) => !visited.has(p));

  // Bing Sitemap Bidirectional Set Verification
  const sitemapIndexXml = fs.readFileSync(path.join(DIST_DIR, 'sitemap-index.xml'), 'utf8');
  const childSitemaps = [...sitemapIndexXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  const sitemapUrlsRaw = [];
  for (const childUrl of childSitemaps) {
    const childFile = path.join(DIST_DIR, new URL(childUrl).pathname.slice(1));
    if (fs.existsSync(childFile)) {
      const xml = fs.readFileSync(childFile, 'utf8');
      for (const m of xml.matchAll(/<loc>(.*?)<\/loc>/g)) {
        sitemapUrlsRaw.push(m[1]);
      }
    }
  }
  const sitemapUrlSet = new Set(sitemapUrlsRaw);
  const sitemapDupes = sitemapUrlsRaw.length - sitemapUrlSet.size;
  const missingInSitemap = [...indexableUrlSet].filter((u) => !sitemapUrlSet.has(u));
  const extraInSitemap = [...sitemapUrlSet].filter((u) => !indexableUrlSet.has(u));
  const invalidDomainInSitemap = [...sitemapUrlSet].filter((u) => !u.startsWith('https://jichangjiasu2027.homes/'));

  // Ranking order on /paihangbang/index.html
  const rankPagePath = path.join(DIST_DIR, 'paihangbang/index.html');
  let rankHtmlOk = false;
  if (fs.existsSync(rankPagePath)) {
    const rankHtml = fs.readFileSync(rankPagePath, 'utf8');
    let lastIdx = -1;
    rankHtmlOk = true;
    for (const r of rList) {
      const marker = `data-rank-entry="${r.rank}:${r.slug}"`;
      const idx = rankHtml.indexOf(marker);
      if (idx <= lastIdx) {
        rankHtmlOk = false;
        break;
      }
      lastIdx = idx;
    }
  }

  // Verify all 20 active brands have restored affiliateUrl, inviteCode, lineType, protocols, activePlans
  const all20AffOk = brands.every((b) => {
    if (b.slug === 'huanqiuti') return true; // sourced from ssot
    return (
      typeof b.affiliateUrl === 'string' &&
      b.affiliateUrl.includes('#/?code=') &&
      typeof b.inviteCode === 'string' &&
      b.inviteCode.length > 0 &&
      typeof b.lineType === 'string' &&
      Array.isArray(b.protocols) &&
      b.protocols.length > 0 &&
      Array.isArray(b.activePlans) &&
      b.activePlans.length > 0
    );
  });
  const totalPlansAcross20 =
    ssot.activePlans.length +
    brands.filter((b) => b.slug !== 'huanqiuti').reduce((s, b) => s + (b.activePlans?.length || 0), 0);
  record(
    'all_20_brands_restored_integrity',
    all20AffOk && totalPlansAcross20 === 78,
    `20/20 brands restored with affiliateUrl/Hash/inviteCode/lineType/protocols; total plans=${totalPlansAcross20}`
  );

  // Check Huanyuti promo URL, rel attributes, HQ66 & disclosure across core pages
  const promoTargetPages = [
    'index.html',
    'paihangbang/index.html',
    'huanqiuti/index.html',
    'pinpai/huanqiuti/index.html',
    'taocan/index.html',
  ];
  const promoViolations = [];
  for (const p of promoTargetPages) {
    const html = fs.readFileSync(path.join(DIST_DIR, p), 'utf8');
    if (!html.includes('https://123pps01.huanqiutiaff.com/#/?code=j5VBUvw0')) {
      promoViolations.push(`${p}: missing exact Huanyuti affiliateUrl with hash/code`);
    }
    if (!html.includes('rel="nofollow sponsored noopener noreferrer"')) {
      promoViolations.push(`${p}: missing sponsored noopener noreferrer rel attribute`);
    }
    if (!html.includes('HQ66')) {
      promoViolations.push(`${p}: missing HQ66 coupon code`);
    }
    if (!html.includes('含推广链接，通过链接注册可能为本站带来佣金')) {
      promoViolations.push(`${p}: missing commercial disclosure text`);
    }
  }
  record(
    'huanyuti_promo_and_disclosure_all_pages',
    promoViolations.length === 0,
    promoViolations.length === 0 ? 'All 5 Huanyuti conversion pages expose exact affiliateUrl, rel, HQ66 & disclosure' : promoViolations.join('; ')
  );

  // Verify all 20 brand detail pages render their exact affiliateUrl, rel, couponCode (if present) & disclosure
  const brandPagePromoViolations = [];
  for (const b of brands) {
    const aff = b.slug === 'huanqiuti' ? ssot.sourceState.affiliateUrl : b.affiliateUrl;
    const coup = b.slug === 'huanqiuti' ? ssot.sourceState.couponCode : b.couponCode;
    const htmlPath = path.join(DIST_DIR, `pinpai/${b.slug}/index.html`);
    if (!fs.existsSync(htmlPath)) {
      brandPagePromoViolations.push(`missing /pinpai/${b.slug}/index.html`);
      continue;
    }
    const html = fs.readFileSync(htmlPath, 'utf8');
    if (!html.includes(aff)) brandPagePromoViolations.push(`${b.slug}: missing exact affiliateUrl`);
    if (!html.includes('rel="nofollow sponsored noopener noreferrer"')) {
      brandPagePromoViolations.push(`${b.slug}: missing sponsored rel`);
    }
    if (coup && !html.includes(coup)) brandPagePromoViolations.push(`${b.slug}: missing coupon ${coup}`);
    if (!html.includes('含推广链接，通过链接注册可能为本站带来佣金')) {
      brandPagePromoViolations.push(`${b.slug}: missing disclosure`);
    }
  }
  record(
    'all_20_brand_pages_promo_and_disclosure',
    brandPagePromoViolations.length === 0,
    brandPagePromoViolations.length === 0
      ? 'All 20 /pinpai/[slug]/ pages render exact affiliateUrl, rel, coupon & disclosure'
      : brandPagePromoViolations.join('; ')
  );

  // Check built HTML JSON-LD for any 15-CNY Offer/Price
  const price15InLd = htmlFiles.some((f) => {
    const html = fs.readFileSync(f, 'utf8');
    return /"@type"\s*:\s*"Offer"[\s\S]{0,200}"price"\s*:\s*"?15(\.00)?"?/i.test(html);
  });

  record(
    'footer_zero_rss_sitemap_min7_sections',
    footerViolations.length === 0,
    footerViolations.length === 0 ? 'All footers >= 7 sections and 0 RSS/Sitemap links' : footerViolations.join('; ')
  );
  record(
    'zero_prohibited_telegram',
    telegramViolations.length === 0,
    telegramViolations.length === 0 ? 'Zero Telegram references' : telegramViolations.join('; ')
  );
  record(
    'zero_internal_leaks',
    leakViolations.length === 0,
    leakViolations.length === 0 ? 'Zero local path or audit leaks' : leakViolations.join('; ')
  );
  record(
    'part_6_5_positive_copy',
    part65Violations.length === 0,
    part65Violations.length === 0 ? 'Zero prohibited internal audit wording in visible HTML' : part65Violations.join('; ')
  );
  record(
    'canonical_and_noindex',
    canonicalMissing.length === 0 && noindexViolations.length === 0,
    canonicalMissing.length === 0 && noindexViolations.length === 0
      ? `All ${indexableUrlSet.size} indexable pages have canonical; 404 & /sousuo/ have noindex`
      : [...canonicalMissing, ...noindexViolations].join('; ')
  );
  record(
    'faq_1_to_1_jsonld_parity',
    faqParityFailures.length === 0,
    faqParityFailures.length === 0 ? '100% 1:1 DOM vs FAQPage JSON-LD match' : faqParityFailures.join('; ')
  );
  record(
    'internal_links_and_zero_orphans',
    brokenInternalLinks.length === 0 && orphanPages.length === 0,
    brokenInternalLinks.length === 0 && orphanPages.length === 0
      ? `Zero broken links and 0 orphan pages across ${indexableUrlSet.size} indexable URLs`
      : `broken=${brokenInternalLinks.length}, orphans=${orphanPages.join(',')}`
  );
  record(
    'bing_sitemap_100pct_coverage',
    missingInSitemap.length === 0 && extraInSitemap.length === 0 && sitemapDupes === 0 && invalidDomainInSitemap.length === 0,
    `indexable=${indexableUrlSet.size}, sitemap=${sitemapUrlSet.size}, missing=${missingInSitemap.length}, extra=${extraInSitemap.length}, dupes=${sitemapDupes}, invalidDomain=${invalidDomainInSitemap.length}`
  );
  results.bingAudit = {
    indexableUrlCount: indexableUrlSet.size,
    sitemapUrlCount: sitemapUrlSet.size,
    sitemapSubfiles: childSitemaps,
    missingInSitemap,
    extraInSitemap,
    sitemapDupes,
    invalidDomainInSitemap,
    orphanPages,
    indexableUrls: [...indexableUrlSet].sort(),
    sitemapUrls: [...sitemapUrlSet].sort(),
  };
  record(
    'rankings_page_locked_order',
    rankHtmlOk,
    rankHtmlOk ? '/paihangbang/ renders locked 1-20 sequence' : '/paihangbang/ sequence mismatch'
  );
  record('huanyuti_15_cny_redline_build', !price15InLd, 'No 15-CNY Offer in built JSON-LD');

  results.summary = {
    totalBuiltHtmlPages: htmlFiles.length,
    totalChecks: Object.keys(results.checks).length,
    passedChecks: Object.values(results.checks).filter((c) => c.pass).length,
    failedChecks: results.errors.length,
    allPassed: results.errors.length === 0,
  };

  fs.mkdirSync(path.dirname(REPORT_JSON), { recursive: true });
  fs.writeFileSync(REPORT_JSON, JSON.stringify(results, null, 2), 'utf8');

  console.log('=== QA Summary ===');
  for (const [k, v] of Object.entries(results.checks)) {
    console.log(`${v.pass ? '[PASS]' : '[FAIL]'} ${k}: ${v.detail}`);
  }
  console.log(`Built HTML pages: ${htmlFiles.length}`);
  if (!results.summary.allPassed) {
    process.exit(1);
  }
}

main();
