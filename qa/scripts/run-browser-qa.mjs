import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright-core';

const DIST_DIR = path.resolve('dist');
const SCREENSHOT_DIR = path.resolve('TASK01-W/screenshots');
const REPORT_JSON = path.resolve('qa/reports/browser-qa.json');
const batch01Articles = fs
  .readdirSync('src/data')
  .filter((name) => /^articles-batch-\d+\.json$/.test(name))
  .sort()
  .flatMap((name) => JSON.parse(fs.readFileSync(path.join('src/data', name), 'utf8')));

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.pf_meta': 'application/octet-stream',
  '.pf_fragment': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pagefind': 'application/octet-stream',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let relPath = decodeURIComponent(reqUrl.pathname);
      if (relPath.endsWith('/')) relPath += 'index.html';
      let filePath = path.join(DIST_DIR, relPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        if (fs.existsSync(path.join(filePath, 'index.html'))) {
          filePath = path.join(filePath, 'index.html');
        } else {
          res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(fs.readFileSync(path.join(DIST_DIR, '404.html')));
          return;
        }
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function findBrowserExe() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('No Chrome or Edge executable found');
}

async function auditViewport(browser, baseUrl, viewport, routes, captureMap) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const routeResults = [];

  for (const route of routes) {
    const consoleErrors = [];
    const pageErrors = [];
    const failedReqs = [];

    const onConsole = (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    };
    const onPageError = (err) => pageErrors.push(err.message);
    const onReqFailed = (req) => failedReqs.push(`${req.url()} (${req.failure()?.errorText || 'failed'})`);

    page.on('console', onConsole);
    page.on('pageerror', onPageError);
    page.on('requestfailed', onReqFailed);

    const resp = await page.goto(baseUrl + route, { waitUntil: 'networkidle' });
    const status = resp ? resp.status() : 0;

    const metrics = await page.evaluate(() => {
      const docEl = document.documentElement;
      const overflowPx = docEl.scrollWidth - window.innerWidth;
      const svgs = [...document.querySelectorAll('svg')].filter((s) => {
        const style = window.getComputedStyle(s);
        const parentBtn = s.closest('button, a, header, footer, main');
        const pStyle = parentBtn ? window.getComputedStyle(parentBtn) : null;
        return style.display !== 'none' && style.visibility !== 'hidden' && (!pStyle || pStyle.display !== 'none');
      });
      const badSvgs = svgs.filter((s) => {
        const r = s.getBoundingClientRect();
        return r.width === 0 || r.height === 0;
      }).length;
      const imgs = [...document.querySelectorAll('img')];
      const badImgs = imgs.filter((img) => !img.complete || img.naturalWidth === 0).length;
      const footerSections = document.querySelectorAll('footer [data-footer-section]').length;
      const footerText = (document.querySelector('footer')?.innerText || '').toLowerCase();
      const footerHasRssOrSitemap = /\brss\b|\bsitemap\b|网站地图|站点地图/.test(footerText);
      return {
        title: document.title,
        scrollWidth: docEl.scrollWidth,
        innerWidth: window.innerWidth,
        overflowPx,
        badSvgs,
        badImgs,
        footerSections,
        footerHasRssOrSitemap,
      };
    });

    if (captureMap[route]) {
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, captureMap[route]),
        fullPage: route === '/' || route === '/paihangbang/',
      });
    }

    page.off('console', onConsole);
    page.off('pageerror', onPageError);
    page.off('requestfailed', onReqFailed);

    routeResults.push({
      route,
      status,
      overflowPx: metrics.overflowPx,
      badSvgs: metrics.badSvgs,
      badImgs: metrics.badImgs,
      footerSections: metrics.footerSections,
      footerHasRssOrSitemap: metrics.footerHasRssOrSitemap,
      consoleErrors,
      pageErrors,
      failedReqs,
      pass:
        (route === '/404.html' ? status === 404 || status === 200 : status === 200) &&
        metrics.overflowPx <= 0 &&
        metrics.badSvgs === 0 &&
        metrics.badImgs === 0 &&
        metrics.footerSections >= 7 &&
        !metrics.footerHasRssOrSitemap &&
        consoleErrors.length === 0 &&
        pageErrors.length === 0 &&
        failedReqs.length === 0,
    });
  }

  await context.close();
  return routeResults;
}

async function runInteractiveChecks(browser, baseUrl) {
  const interactions = {};

  // 1. Desktop interactions
  const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const dPage = await dCtx.newPage();

  // Rankings order check
  await dPage.goto(baseUrl + '/paihangbang/', { waitUntil: 'networkidle' });
  const rankEntries = await dPage.evaluate(() =>
    [...document.querySelectorAll('[data-rank-entry]')].map((el) => el.getAttribute('data-rank-entry'))
  );
  interactions.rankingsCount = rankEntries.length;
  interactions.rankingsFirstThree = rankEntries.slice(0, 3);

  // Compare tool
  await dPage.goto(baseUrl + '/duibi/', { waitUntil: 'networkidle' });
  await dPage.selectOption('#cmp-select-b', 'yunjixiexian');
  const cmpHeadB = await dPage.textContent('#cmp-head-b');
  await dPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-compare.png') });
  interactions.compareUpdatedToYunjixiexian = Boolean(cmpHeadB && cmpHeadB.includes('云界线'));

  // Cost calculator
  await dPage.goto(baseUrl + '/taocan/', { waitUntil: 'networkidle' });
  await dPage.fill('#calc-gb', '200');
  await dPage.fill('#calc-mult', '2.0');
  const effGb = await dPage.textContent('#res-eff-gb');
  const perGb = await dPage.textContent('#res-per-gb');
  await dPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-calculator.png') });
  interactions.calculatorEffectiveGb = effGb?.trim();
  interactions.calculatorPerGb = perGb?.trim();
  interactions.calculatorPass = effGb?.trim() === '100.0 GB' && perGb?.trim() === '¥0.300/GB';

  // Pagefind Search
  await dPage.goto(baseUrl + '/sousuo/', { waitUntil: 'networkidle' });
  await dPage.fill('.pagefind-ui__search-input', '环球梯');
  await dPage.waitForSelector('.pagefind-ui__result', { timeout: 5000 });
  const searchResultCount = await dPage.locator('.pagefind-ui__result').count();
  await dPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-search.png') });
  interactions.searchResultsForHuanqiuti = searchResultCount;

  // FAQ accordion toggle & coupon copy click check
  await dPage.goto(baseUrl + '/pinpai/huanqiuti/', { waitUntil: 'networkidle' });
  const secondFaq = dPage.locator('.faq-item').nth(1);
  await secondFaq.locator('summary').click();
  const isSecondFaqOpen = await secondFaq.evaluate((el) => el.hasAttribute('open'));
  interactions.faqToggleOpensSecondItem = isSecondFaqOpen;
  const promoHref = await dPage.locator('[data-huanyuti-affiliate-link]').first().getAttribute('href');
  await dPage.locator('.copy-coupon-btn').first().click();
  await dPage.waitForFunction(
    () => {
      const txt = document.querySelector('.copy-coupon-status')?.textContent || '';
      return txt.includes('已复制') || txt.includes('HQ66');
    },
    { timeout: 3000 }
  );
  const couponStatusText = await dPage.locator('.copy-coupon-status').first().textContent();
  interactions.huanyutiPromoHrefMatch = promoHref === 'https://123pps01.huanqiutiaff.com/#/?code=j5VBUvw0';
  interactions.couponCopyHandled = Boolean(couponStatusText && (couponStatusText.includes('已复制') || couponStatusText.includes('HQ66')));

  await dCtx.close();

  // 2. Mobile menu drawer at 390x844
  const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mPage = await mCtx.newPage();
  await mPage.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await mPage.click('#mobile-menu-toggle');
  const drawerVisible = await mPage.locator('#mobile-nav-drawer').isVisible();
  const mobileDrawerOverflow = await mPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await mPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-menu-390.png') });
  interactions.mobileMenuOpens = drawerVisible;
  interactions.mobileMenuOverflowPx = mobileDrawerOverflow;
  await mCtx.close();

  return interactions;
}

async function main() {
  const exePath = findBrowserExe();
  const { server, baseUrl } = await startStaticServer();
  const browser = await chromium.launch({ executablePath: exePath, headless: true });

  try {
    const coreRoutes = [
      '/',
      '/paihangbang/',
      '/huanqiuti/',
      '/pinpai/',
      '/pinpai/huanqiuti/',
      '/pinpai/dalaoyun/',
      '/pinpai/yunjixiexian/',
      '/pinpai/liulianyun/',
      '/pinpai/shandianshu/',
      '/pinpai/shenxingjiasu/',
      '/pinpai/shanyue/',
      '/pinpai/jilianyun/',
      '/pinpai/guangsuyun/',
      '/pinpai/guangnianti/',
      '/pinpai/tiziyun/',
      '/pinpai/kexinyun/',
      '/pinpai/langwang/',
      '/pinpai/muguangjiasu/',
      '/pinpai/kuaili/',
      '/pinpai/bianyuanjiedian/',
      '/pinpai/feiv/',
      '/pinpai/sujie/',
      '/pinpai/yinxingren/',
      '/pinpai/lingdongyun/',
      '/ceping/',
      '/duibi/',
      '/taocan/',
      '/jiaocheng/',
      '/wenda/',
      '/wenzhang/',
      '/wenzhang/huanqiuti-2027-flagship-evaluation-framework/',
      '/wenzhang/2027-airport-ranking-methodology-guide/',
      '/wenzhang/airport-plan-cost-per-gb-model-2027/',
      '/wenzhang/clash-verge-singbox-subscription-setup-2027/',
      '/wenzhang/airport-subscription-security-dns-leak-prevention/',
      ...batch01Articles.map((a) => `/wenzhang/${a.slug}/`),
      '/sousuo/',
      '/guanyu/',
      '/fangfalun/',
      '/pilu/',
      '/yinsi/',
      '/mianze/',
      '/lianxi/',
      '/404.html',
    ];

    const desktopResults = await auditViewport(
      browser,
      baseUrl,
      { width: 1440, height: 900 },
      coreRoutes,
      {
        '/': 'desktop-home-1440.png',
        '/paihangbang/': 'desktop-rankings-1440.png',
        '/huanqiuti/': 'desktop-huanqiuti-1440.png',
        '/pinpai/huanqiuti/': 'desktop-brand-huanqiuti-1440.png',
        '/wenzhang/huanqiuti-2027-flagship-evaluation-framework/': 'desktop-article-1440.png',
      }
    );

    const mobileRoutes = [
      '/',
      '/paihangbang/',
      '/huanqiuti/',
      '/pinpai/',
      '/pinpai/huanqiuti/',
      '/ceping/',
      '/duibi/',
      '/taocan/',
      '/jiaocheng/',
      '/wenda/',
      '/wenzhang/',
      '/wenzhang/huanqiuti-2027-flagship-evaluation-framework/',
      '/wenzhang/top-3-airports-selection-benchmark-2027/',
      '/wenzhang/huanqiuti-independent-evaluation-2027/',
      '/wenzhang/huanqiuti-vs-dalaoyun-comparison-2027/',
      '/wenzhang/chatgpt-claude-clean-ip-node-binding-2027/',
      '/wenzhang/shandianshu-independent-evaluation-2027/',
      '/wenzhang/tier-7-to-9-airports-guide-2027/',
      '/wenzhang/huanqiuti-ssot-pricing-audit-guide-2027/',
      '/wenzhang/gemini-ai-studio-region-support-2027/',
      '/wenzhang/tier-10-to-20-brands-directory-2027/',
      '/wenzhang/clash-verge-rev-windows-full-guide-2027/',
      '/wenzhang/tun-mode-vs-system-proxy-deep-dive-2027/',
      '/wenzhang/identify-phishing-mirror-airport-sites-2027/',
      '/wenzhang/huanqiuti-client-clash-verge-singbox-2027/',
      '/wenzhang/guangnianti-independent-evaluation-2027/',
      '/wenzhang/active-20-vs-historical-23-isolation-2027/',
      '/wenzhang/openclash-openwrt-router-stability-2027/',
      '/wenzhang/evaluating-reviews-and-affiliate-disclosure-2027/',
      '/wenzhang/huanqiuti-vs-shandianshu-comparison-2027/',
      '/wenzhang/lingdongyun-independent-evaluation-2027/',
      '/wenzhang/semi-annual-vs-annual-lockin-risk-2027/',
      '/wenzhang/anthropic-claude-session-persistence-2027/',
      '/wenzhang/huanqiuti-dedicated-faq-digest-2027/',
      '/wenzhang/huanqiuti-vs-lingdongyun-comparison-2027/',
      '/wenzhang/dalaoyun-vs-jilianyun-2027/',
      '/wenzhang/python-conda-huggingface-model-download-2027/',
      '/wenzhang/telegram-discord-media-loading-optimization-2027/',
      '/wenzhang/airport-ranking-and-evidence-faq-2027/',
      '/wenzhang/shandianshu-vs-shenxingjiasu-2027/',
      '/wenzhang/yinxingren-vs-lingdongyun-2027/',
      '/wenzhang/feiv-vs-lingdongyun-2027/',
      '/sousuo/',
      '/404.html',
    ];

    const mobile390 = await auditViewport(
      browser,
      baseUrl,
      { width: 390, height: 844 },
      mobileRoutes,
      {
        '/': 'mobile-home-390.png',
        '/paihangbang/': 'mobile-rankings-390.png',
        '/duibi/': 'mobile-compare-390.png',
        '/taocan/': 'mobile-calculator-390.png',
      }
    );

    const mobile320 = await auditViewport(
      browser,
      baseUrl,
      { width: 320, height: 640 },
      mobileRoutes,
      {
        '/': 'mobile-home-320.png',
        '/paihangbang/': 'mobile-rankings-320.png',
      }
    );

    const interactions = await runInteractiveChecks(browser, baseUrl);

    const allRouteChecks = [...desktopResults, ...mobile390, ...mobile320];
    const failedRoutes = allRouteChecks.filter((r) => !r.pass);
    const allPassed =
      failedRoutes.length === 0 &&
      interactions.rankingsCount === 20 &&
      interactions.compareUpdatedToYunjixiexian &&
      interactions.calculatorPass &&
      interactions.searchResultsForHuanqiuti > 0 &&
      interactions.faqToggleOpensSecondItem &&
      interactions.huanyutiPromoHrefMatch &&
      interactions.couponCopyHandled &&
      interactions.mobileMenuOpens &&
      interactions.mobileMenuOverflowPx <= 0;

    const report = {
      generatedAt: new Date().toISOString(),
      browserExecutable: exePath,
      summary: {
        desktopRoutesChecked: desktopResults.length,
        mobile390RoutesChecked: mobile390.length,
        mobile320RoutesChecked: mobile320.length,
        totalViewportChecks: allRouteChecks.length,
        failedViewportChecks: failedRoutes.length,
        allPassed,
      },
      interactions,
      failedRoutes,
      desktopResults,
      mobile390,
      mobile320,
    };

    fs.mkdirSync(path.dirname(REPORT_JSON), { recursive: true });
    fs.writeFileSync(REPORT_JSON, JSON.stringify(report, null, 2), 'utf8');

    console.log('Browser QA complete. Executable:', exePath);
    console.log(`Checked: desktop=${desktopResults.length}, mobile390=${mobile390.length}, mobile320=${mobile320.length}`);
    console.log('Failed viewport checks:', failedRoutes.length);
    console.log('Interactions:', JSON.stringify(interactions));
    if (!allPassed) {
      console.error('Failed routes:', JSON.stringify(failedRoutes, null, 2));
      process.exit(1);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main();
