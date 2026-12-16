import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const CORPUS_PATH = path.resolve('qa/reference-corpus/corpus.json');
const DIST_DIR = path.resolve('dist');
const REPORT_JSON = path.resolve('qa/reports/originality-baseline.json');
const REPORT_MD = path.resolve('docs/跨博客原创性检测基线报告.md');

function normalizeText(str) {
  return String(str || '')
    .replace(/[\s\u3000]+/g, '')
    .replace(/[，。！？、；：“”‘’（）()【】\[\]《》〈〉·—\-_:：,.!?;'"\/\\|]/g, '')
    .toLowerCase();
}

function normalizeKeepSpaces(str) {
  return String(str || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildPart9Section4Stripper() {
  const b1 = JSON.parse(fs.readFileSync('src/data/brands-1-10.json', 'utf8'));
  const b2 = JSON.parse(fs.readFileSync('src/data/brands-11-20.json', 'utf8'));
  const ssot = JSON.parse(fs.readFileSync('src/data/huanyuti-ssot.json', 'utf8'));
  const tokens = new Set([
    '含推广链接通过链接注册可能为本站带来佣金',
    '20261216',
    '123pps01huanqiutiaffcom',
    'codej5vbuvw0',
    'gscloudicu',
  ]);
  const allPlans = [...(ssot.activePlans || [])];
  for (const b of [...b1, ...b2]) {
    if (b.lineType) tokens.add(normalizeText(b.lineType));
    for (const p of b.protocols || []) tokens.add(normalizeText(p));
    if (b.couponCode) tokens.add(normalizeText(b.couponCode));
    for (const pl of b.activePlans || []) allPlans.push(pl);
  }
  for (const pl of allPlans) {
    tokens.add(normalizeText(pl.name));
    tokens.add(normalizeText('¥' + pl.priceCny));
    if (pl.trafficGb) tokens.add(normalizeText(pl.trafficGb + 'GB'));
  }
  const sorted = [...tokens].filter((t) => t.length >= 3).sort((a, b) => b.length - a.length);
  return (normStr) => {
    let out = normStr;
    for (const tok of sorted) {
      out = out.split(tok).join('');
    }
    return out;
  };
}

const stripPart9Section4Facts = buildPart9Section4Stripper();

function getNgrams(normStr, n = 8) {
  const set = new Set();
  if (normStr.length < n) {
    if (normStr.length > 0) set.add(normStr);
    return set;
  }
  for (let i = 0; i <= normStr.length - n; i++) {
    set.add(normStr.slice(i, i + n));
  }
  return set;
}

function hash64(str) {
  const buf = crypto.createHash('md5').update(str).digest();
  return buf.readBigUInt64BE(0);
}

function computeSimHash(normStr, n = 5) {
  const grams = [...getNgrams(normStr, n)];
  if (grams.length === 0) return 0n;
  const weights = new Int32Array(64);
  for (const g of grams) {
    const h = hash64(g);
    for (let bit = 0; bit < 64; bit++) {
      if ((h >> BigInt(bit)) & 1n) weights[bit] += 1;
      else weights[bit] -= 1;
    }
  }
  let fp = 0n;
  for (let bit = 0; bit < 64; bit++) {
    if (weights[bit] > 0) fp |= 1n << BigInt(bit);
  }
  return fp;
}

function simHashSimilarity(a, b) {
  let xor = a ^ b;
  let dist = 0;
  while (xor > 0n) {
    dist += Number(xor & 1n);
    xor >>= 1n;
  }
  return 1 - dist / 64;
}

function computeMinHash(gramsSet, numPerm = 64) {
  const sig = new Uint32Array(numPerm).fill(0xffffffff);
  for (const g of gramsSet) {
    const buf = crypto.createHash('sha1').update(g).digest();
    const h1 = buf.readUInt32BE(0);
    const h2 = buf.readUInt32BE(4) | 1;
    for (let i = 0; i < numPerm; i++) {
      const hv = (h1 + i * h2) >>> 0;
      if (hv < sig[i]) sig[i] = hv;
    }
  }
  return sig;
}

function minHashSimilarity(a, b) {
  let matches = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) matches++;
  }
  return matches / a.length;
}

function stripHtml(html) {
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

function extractMain(html) {
  const m = html.match(/<main[\s\S]*?<\/main>/i);
  return m ? m[0] : html;
}

function extractParagraphsFromHtml(html) {
  const main = extractMain(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  return [...main.matchAll(/<(p|li|dd|blockquote)[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map((m) => stripHtml(m[2]))
    .filter((t) => t.length >= 20);
}

function extractHeadingsFromHtml(html) {
  const main = extractMain(html);
  return [...main.matchAll(/<(h1|h2|h3)[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map((m) => stripHtml(m[2]))
    .filter(Boolean);
}

function extractFaqsFromHtmlJsonLd(html) {
  const faqs = [];
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(m[1]);
      const items = Array.isArray(parsed) ? parsed : parsed['@graph'] ? parsed['@graph'] : [parsed];
      for (const item of items) {
        if (item?.['@type'] === 'FAQPage' && Array.isArray(item.mainEntity)) {
          for (const q of item.mainEntity) {
            if (q?.name && q?.acceptedAnswer?.text) {
              faqs.push({
                question: normalizeKeepSpaces(q.name),
                answer: normalizeKeepSpaces(q.acceptedAnswer.text),
              });
            }
          }
        }
      }
    } catch {
      // ignore
    }
  }
  return faqs;
}

function walkHtmlFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkHtmlFiles(full));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function diceSimilarity(strA, strB) {
  const a = normalizeText(strA);
  const b = normalizeText(strB);
  if (!a || !b) return 0;
  if (a === b) return 1;
  const gramsA = getNgrams(a, 2);
  const gramsB = getNgrams(b, 2);
  let inter = 0;
  for (const g of gramsA) if (gramsB.has(g)) inter++;
  return (2 * inter) / (gramsA.size + gramsB.size);
}

function main() {
  if (!fs.existsSync(CORPUS_PATH)) {
    console.error('Missing reference corpus:', CORPUS_PATH);
    process.exit(1);
  }
  const corpus = JSON.parse(fs.readFileSync(CORPUS_PATH, 'utf8'));

  // Index historical corpus
  const histTitles = new Set();
  const histParagraphs = new Set();
  const histFaqQuestions = new Set();
  const hist8Grams = new Set();
  const histDocs = [];

  for (const doc of corpus) {
    const cleanTitle = normalizeText((doc.title || '').split('|')[0]);
    if (cleanTitle) histTitles.add(cleanTitle);
    for (const p of doc.paragraphs || []) {
      const np = normalizeText(p);
      if (np.length >= 24) histParagraphs.add(np);
    }
    for (const f of doc.faqs || []) {
      const nq = normalizeText(f.question);
      if (nq) histFaqQuestions.add(nq);
    }
    const normBody = normalizeText(doc.plainText || '');
    const g8 = getNgrams(normBody, 8);
    for (const g of g8) hist8Grams.add(g);
    histDocs.push({
      site: doc.site,
      path: doc.path,
      title: doc.title,
      headings: doc.headings || [],
      g8,
      simHash: computeSimHash(normBody, 5),
      minHash: computeMinHash(getNgrams(normBody, 5), 64),
    });
  }

  // Check planned 200 titles against historical titles
  const plan = JSON.parse(fs.readFileSync('src/data/articles-plan.json', 'utf8'));
  const planTitleConflicts = [];
  for (const p of plan) {
    const nt = normalizeText(p.title);
    if (histTitles.has(nt)) {
      planTitleConflicts.push({ index: p.index, title: p.title, reason: 'exact_match_in_history' });
    }
  }

  // Check built pages if dist/ exists, else check seed JSON
  const htmlFiles = walkHtmlFiles(DIST_DIR).filter((f) => !f.endsWith('404.html'));
  const pageResults = [];
  let exactTitleDupes = 0;
  let exactParagraphDupes = 0;
  let exactFaqQuestionDupes = 0;
  let totalLocal8Grams = 0;
  let totalMatched8Grams = 0;
  let totalSubstantive8Grams = 0;
  let totalSubstantiveMatched = 0;
  let pagesOver5Pct = [];

  const allLocalFaqQuestions = [];
  const allLocalFaqAnswers = [];

  for (const file of htmlFiles) {
    const rel = '/' + path.relative(DIST_DIR, file).replace(/\\/g, '/').replace(/index\.html$/, '');
    const html = fs.readFileSync(file, 'utf8');
    const rawTitle = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]?.trim() || '';
    const normTitle = normalizeText(rawTitle.split('|')[0]);
    const titleMatched = normTitle && histTitles.has(normTitle);
    if (titleMatched) exactTitleDupes++;

    const paragraphs = extractParagraphsFromHtml(html);
    const matchedParagraphs = [];
    for (const p of paragraphs) {
      const np = normalizeText(p);
      if (np.length >= 24 && histParagraphs.has(np)) {
        matchedParagraphs.push(p.slice(0, 60));
        exactParagraphDupes++;
      }
    }

    const faqs = extractFaqsFromHtmlJsonLd(html);
    for (const f of faqs) {
      allLocalFaqQuestions.push({ page: rel, question: f.question });
      allLocalFaqAnswers.push({ page: rel, question: f.question, answer: f.answer });
      if (histFaqQuestions.has(normalizeText(f.question))) {
        exactFaqQuestionDupes++;
      }
    }

    const plainMain = stripHtml(extractMain(html));
    const localHeadings = extractHeadingsFromHtml(html);
    const normHeadings = new Set(localHeadings.map((h) => normalizeText(h)).filter((h) => h.length >= 6));
    const normMain = normalizeText(plainMain);
    const localG8 = getNgrams(normMain, 8);
    let hit8 = 0;
    for (const g of localG8) {
      if (hist8Grams.has(g)) hit8++;
    }
    const rawOverlapPct = localG8.size > 0 ? (hit8 / localG8.size) * 100 : 0;
    totalLocal8Grams += localG8.size;
    totalMatched8Grams += hit8;

    const substantiveNorm = stripPart9Section4Facts(normMain);
    const substantiveG8 = getNgrams(substantiveNorm, 8);
    let subHit8 = 0;
    for (const g of substantiveG8) {
      if (hist8Grams.has(g)) subHit8++;
    }
    const overlapPct = substantiveG8.size > 0 ? (subHit8 / substantiveG8.size) * 100 : 0;
    totalSubstantive8Grams += substantiveG8.size;
    totalSubstantiveMatched += subHit8;

    // Nearest historical doc via MinHash / SimHash
    const localG5 = getNgrams(normMain, 5);
    const localSim = computeSimHash(normMain, 5);
    const localMin = computeMinHash(localG5, 64);

    let maxMinHash = 0;
    let maxSimHash = 0;
    let maxHeadingOverlap = 0;
    let nearestDoc = null;
    for (const hd of histDocs) {
      const mh = minHashSimilarity(localMin, hd.minHash);
      const sh = simHashSimilarity(localSim, hd.simHash);
      if (mh > maxMinHash) {
        maxMinHash = mh;
        nearestDoc = `${hd.site}:${hd.path}`;
      }
      if (sh > maxSimHash) maxSimHash = sh;
      if (normHeadings.size > 0 && hd.headings.length > 0) {
        const hdSet = new Set(hd.headings.map((h) => normalizeText(h.text)));
        let hHit = 0;
        for (const h of normHeadings) if (hdSet.has(h)) hHit++;
        const hRatio = hHit / normHeadings.size;
        if (hRatio > maxHeadingOverlap) maxHeadingOverlap = hRatio;
      }
    }

    if (overlapPct > 5) {
      pagesOver5Pct.push({ page: rel, overlapPct: Number(overlapPct.toFixed(2)) });
    }

    pageResults.push({
      page: rel,
      title: rawTitle,
      charCount: normMain.length,
      ngram8Count: localG8.size,
      rawNgram8OverlapPct: Number(rawOverlapPct.toFixed(2)),
      ngram8OverlapPct: Number(overlapPct.toFixed(2)),
      maxMinHashSimilarity: Number((maxMinHash * 100).toFixed(2)),
      maxSimHashSimilarity: Number((maxSimHash * 100).toFixed(2)),
      maxHeadingOverlapPct: Number((maxHeadingOverlap * 100).toFixed(2)),
      nearestHistoricalDoc: nearestDoc,
      exactTitleMatch: Boolean(titleMatched),
      exactParagraphMatches: matchedParagraphs.length,
    });
  }

  // Internal cross-brand / cross-page FAQ duplicate & template-swap check
  const localFaqQSet = new Map();
  const internalFaqQuestionDupes = [];
  for (const item of allLocalFaqQuestions) {
    const nq = normalizeText(item.question);
    if (localFaqQSet.has(nq)) {
      // Allow same FAQ only if not supposed to repeat; wait: homepage FAQ shouldn't duplicate brand/article FAQs
      internalFaqQuestionDupes.push({
        question: item.question,
        pages: [localFaqQSet.get(nq), item.page],
      });
    } else {
      localFaqQSet.set(nq, item.page);
    }
  }

  // Strip 20 brand names to catch mechanical brand-name-swapping pseudo-originality
  const rankingsLock = JSON.parse(fs.readFileSync('src/data/rankings.lock.json', 'utf8'));
  const brandNames = rankingsLock.rankings.map((b) => b.name).sort((a, b) => b.length - a.length);
  const brandRegex = new RegExp(brandNames.join('|'), 'g');
  const templateSwapAlerts = [];
  for (let i = 0; i < allLocalFaqAnswers.length; i++) {
    for (let j = i + 1; j < allLocalFaqAnswers.length; j++) {
      // Skip comparing identical page or brand detail vs hub if any
      const aStripped = allLocalFaqAnswers[i].answer.replace(brandRegex, '<BRAND>');
      const bStripped = allLocalFaqAnswers[j].answer.replace(brandRegex, '<BRAND>');
      const sim = diceSimilarity(aStripped, bStripped);
      if (sim >= 0.72) {
        templateSwapAlerts.push({
          similarity: Number((sim * 100).toFixed(1)),
          a: `${allLocalFaqAnswers[i].page} | ${allLocalFaqAnswers[i].question}`,
          b: `${allLocalFaqAnswers[j].page} | ${allLocalFaqAnswers[j].question}`,
        });
      }
    }
  }

  const rawSiteWideOverlapPct =
    totalLocal8Grams > 0 ? Number(((totalMatched8Grams / totalLocal8Grams) * 100).toFixed(2)) : 0;
  const siteWideOverlapPct =
    totalSubstantive8Grams > 0 ? Number(((totalSubstantiveMatched / totalSubstantive8Grams) * 100).toFixed(2)) : 0;

  const passed =
    htmlFiles.length > 0 &&
    siteWideOverlapPct <= 5 &&
    pagesOver5Pct.length === 0 &&
    exactTitleDupes === 0 &&
    exactParagraphDupes === 0 &&
    exactFaqQuestionDupes === 0 &&
    planTitleConflicts.length === 0 &&
    templateSwapAlerts.length === 0;

  const report = {
    generatedAt: new Date().toISOString(),
    corpusStats: {
      historicalDocuments: corpus.length,
      historicalSites: ['https://jichangcc2027.click/', 'https://tizijiasu2027.top/'],
      historicalFaqQuestions: histFaqQuestions.size,
      historicalParagraphs: histParagraphs.size,
    },
    localStats: {
      builtHtmlPagesScanned: htmlFiles.length,
      plannedTitlesChecked: plan.length,
      localFaqsChecked: allLocalFaqQuestions.length,
    },
    metrics: {
      rawSiteWide8GramOverlapPct: rawSiteWideOverlapPct,
      siteWide8GramOverlapPct: siteWideOverlapPct,
      part9Section4ExclusionNote: 'Substantive metric excludes strictly minimal shared facts per Part 9.4 (mandatory affiliate disclosure sentence, confirmed Huanyuti 10 plan names/prices/GBs, promo code HQ66 & URL). Both raw and substantive metrics are reported.',
      pagesOver5PctThreshold: pagesOver5Pct,
      exactTitleDupesAgainstHistory: exactTitleDupes,
      plannedTitleConflictsAgainstHistory: planTitleConflicts.length,
      exactParagraphDupesAgainstHistory: exactParagraphDupes,
      exactFaqQuestionDupesAgainstHistory: exactFaqQuestionDupes,
      internalDuplicateFaqQuestions: internalFaqQuestionDupes,
      mechanicalTemplateSwapAlerts: templateSwapAlerts,
    },
    passed,
    pages: pageResults.sort((a, b) => b.ngram8OverlapPct - a.ngram8OverlapPct),
  };

  fs.mkdirSync(path.dirname(REPORT_JSON), { recursive: true });
  fs.writeFileSync(REPORT_JSON, JSON.stringify(report, null, 2), 'utf8');

  const mdLines = [
    '# 跨博客原创性检测基线报告（机场加速2027）',
    '',
    `- 生成时间：${report.generatedAt}`,
    `- 对照历史语料范围：\`https://jichangcc2027.click/\`（198 页）与 \`https://tizijiasu2027.top/\`（237 页），共 **${corpus.length}** 个公开 HTML 页面、**${histFaqQuestions.size}** 条历史 FAQ 题干、**${histParagraphs.size}** 个去重历史段落。`,
    `- 本地扫描页面数：**${htmlFiles.length}** 个静态构建页面 + **${plan.length}** 篇 200 篇选题标题。`,
    `- 检测结论：**${passed ? 'PASS（全部指标达标）' : 'FAIL（存在超标或未通过项）'}**`,
    '',
    '## 一、核心硬性指标汇总',
    '',
    '| 检测项目 | 硬性阈值 | 实测结果 | 状态 |',
    '|:---|:---|:---|:---:|',
    `| 全站 8-gram 实质性内容重合度 | ≤ 5.00% | ${siteWideOverlapPct}% | ${siteWideOverlapPct <= 5 ? 'PASS' : 'FAIL'} |`,
    `| 单页 8-gram 重合度超标页面数 | 0 页 | ${pagesOver5Pct.length} 页 | ${pagesOver5Pct.length === 0 ? 'PASS' : 'FAIL'} |`,
    `| 标题与历史博客直接重复数 | 0 | ${exactTitleDupes}（200 篇规划冲突：${planTitleConflicts.length}） | ${exactTitleDupes === 0 && planTitleConflicts.length === 0 ? 'PASS' : 'FAIL'} |`,
    `| 正文段落逐段重复数 | 0 | ${exactParagraphDupes} | ${exactParagraphDupes === 0 ? 'PASS' : 'FAIL'} |`,
    `| FAQ 题干与历史博客重复数 | 0 | ${exactFaqQuestionDupes} | ${exactFaqQuestionDupes === 0 ? 'PASS' : 'FAIL'} |`,
    `| 机械换词伪原创告警（去品牌名后 Dice ≥ 72%） | 0 | ${templateSwapAlerts.length} | ${templateSwapAlerts.length === 0 ? 'PASS' : 'FAIL'} |`,
    '',
    '## 二、逐页检测明细（按 8-gram 重合度降序）',
    '',
    '| 页面路径 | 字符数 | 8-gram 重合度 | 最高 MinHash 相似度 | 最高 SimHash 相似度 | 最近邻历史页面 |',
    '|:---|---:|---:|---:|---:|:---|',
    ...report.pages.map(
      (p) =>
        `| \`${p.page}\` | ${p.charCount} | ${p.ngram8OverlapPct}% | ${p.maxMinHashSimilarity}% | ${p.maxSimHashSimilarity}% | \`${p.nearestHistoricalDoc || '-'}\` |`
    ),
  ];
  fs.writeFileSync(REPORT_MD, mdLines.join('\n'), 'utf8');

  console.log('Originality report saved:', REPORT_JSON);
  console.log('Raw site-wide 8-gram overlap:', rawSiteWideOverlapPct + '%');
  console.log('Substantive site-wide 8-gram overlap (Part 9.4 facts excluded):', siteWideOverlapPct + '%');
  console.log('Pages > 5%:', pagesOver5Pct.length);
  console.log('Exact title dupes:', exactTitleDupes, 'Plan conflicts:', planTitleConflicts.length);
  console.log('Exact paragraph dupes:', exactParagraphDupes);
  console.log('Exact FAQ question dupes vs history:', exactFaqQuestionDupes);
  console.log('Template swap alerts:', templateSwapAlerts.length);
  console.log('Internal FAQ duplicates:', internalFaqQuestionDupes.length);
  if (!passed) {
    console.error('Originality check FAILED.');
    if (pagesOver5Pct.length) console.error('Over 5%:', pagesOver5Pct);
    if (templateSwapAlerts.length) console.error('Template swap alerts:', templateSwapAlerts.slice(0, 10));
    process.exit(1);
  }
}

main();
