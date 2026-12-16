import fs from 'node:fs';
import path from 'node:path';

const CORPUS_PATH = path.resolve('qa/reference-corpus/corpus.json');
const DIST_DIR = path.resolve('dist');
const OUT_JSON = path.resolve('qa/reports/originality-deep.json');
const OUT_MD = path.resolve('TASK01-W/跨博客原创性补充检测报告.md');

function normalizeText(str) {
  return String(str || '')
    .replace(/[\s\u3000]+/g, '')
    .replace(/[，。！？、；：“”‘’（）()【】\[\]《》〈〉·—\-_:：,.!?;'"\/\\|]/g, '')
    .toLowerCase();
}

function stripSwappableTokens(str, brandRegex) {
  return normalizeText(
    String(str || '')
      .replace(brandRegex, '<B>')
      .replace(/202[4-9]/g, '<Y>')
      .replace(/[a-z0-9-]+\.(click|top|homes|mom|com)/gi, '<D>')
      .replace(/梯子|机场/g, '<S>')
  );
}

function getCharNgrams(str, n = 2) {
  const counts = new Map();
  if (str.length < n) {
    if (str.length > 0) counts.set(str, 1);
    return counts;
  }
  for (let i = 0; i <= str.length - n; i++) {
    const g = str.slice(i, i + n);
    counts.set(g, (counts.get(g) || 0) + 1);
  }
  return counts;
}

function toBigramSet(normStr) {
  const s = new Set();
  if (normStr.length < 2) {
    if (normStr.length === 1) s.add(normStr);
    return s;
  }
  for (let i = 0; i <= normStr.length - 2; i++) s.add(normStr.slice(i, i + 2));
  return s;
}

function diceSets(ga, gb) {
  if (ga.size === 0 || gb.size === 0) return 0;
  let inter = 0;
  const [small, big] = ga.size <= gb.size ? [ga, gb] : [gb, ga];
  for (const g of small) if (big.has(g)) inter++;
  return (2 * inter) / (ga.size + gb.size);
}

function buildTfIdfVectorizer(docsText) {
  const df = new Map();
  const docTokens = docsText.map((txt) => {
    const g2 = getCharNgrams(txt, 2);
    const g3 = getCharNgrams(txt, 3);
    const combined = new Map(g2);
    for (const [k, v] of g3) combined.set('3:' + k, v);
    for (const k of combined.keys()) df.set(k, (df.get(k) || 0) + 1);
    return combined;
  });
  const N = docsText.length;
  const idf = new Map();
  for (const [k, d] of df) {
    idf.set(k, Math.log((N + 1) / (d + 1)) + 1);
  }
  function vectorize(txt) {
    const g2 = getCharNgrams(txt, 2);
    const g3 = getCharNgrams(txt, 3);
    const combined = new Map(g2);
    for (const [k, v] of g3) combined.set('3:' + k, v);
    const vec = new Map();
    let normSq = 0;
    for (const [k, tf] of combined) {
      const w = (1 + Math.log(tf)) * (idf.get(k) || 1);
      vec.set(k, w);
      normSq += w * w;
    }
    return { vec, norm: Math.sqrt(normSq) || 1 };
  }
  return { docTokens, vectorize };
}

function cosineSim(va, vb) {
  let dot = 0;
  const [small, big] = va.vec.size <= vb.vec.size ? [va.vec, vb.vec] : [vb.vec, va.vec];
  for (const [k, w] of small) {
    const bw = big.get(k);
    if (bw) dot += w * bw;
  }
  return dot / (va.norm * vb.norm);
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

function extractMain(html) {
  const m = html.match(/<main[\s\S]*?<\/main>/i);
  return m ? m[0] : html;
}

function walkHtml(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkHtml(full));
    else if (e.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function main() {
  const corpus = JSON.parse(fs.readFileSync(CORPUS_PATH, 'utf8'));
  const rankingsLock = JSON.parse(fs.readFileSync('src/data/rankings.lock.json', 'utf8'));
  const brandNames = rankingsLock.rankings.map((b) => b.name).sort((a, b) => b.length - a.length);
  const brandRegex = new RegExp(brandNames.join('|'), 'g');

  // Historical structures
  const histDocTexts = corpus.map((d) => normalizeText(d.plainText || ''));
  const { vectorize } = buildTfIdfVectorizer(histDocTexts);
  const histVectors = histDocTexts.map((t) => vectorize(t));

  const histTitles = corpus.map((d) => {
    const raw = (d.title || '').split('|')[0].trim();
    const norm = normalizeText(raw);
    return { site: d.site, path: d.path, raw, norm, set: toBigramSet(norm) };
  });

  const histParagraphsMap = new Map();
  const histFaqQMap = new Map();
  const histFaqAMap = new Map();
  const histHeadingsList = [];
  for (const d of corpus) {
    for (const p of d.paragraphs || []) {
      const norm = normalizeText(p);
      if (norm.length >= 25 && !histParagraphsMap.has(norm)) {
        const swapped = stripSwappableTokens(p, brandRegex);
        histParagraphsMap.set(norm, {
          site: d.site,
          path: d.path,
          raw: p,
          norm,
          set: toBigramSet(norm),
          swappedSet: toBigramSet(swapped),
        });
      }
    }
    for (const f of d.faqs || []) {
      const nq = normalizeText(f.question);
      if (nq && !histFaqQMap.has(nq)) {
        histFaqQMap.set(nq, { site: d.site, path: d.path, raw: f.question, norm: nq, set: toBigramSet(nq) });
      }
      const na = normalizeText(f.answer);
      if (na && !histFaqAMap.has(na)) {
        const swapped = stripSwappableTokens(f.answer, brandRegex);
        histFaqAMap.set(na, {
          site: d.site,
          path: d.path,
          raw: f.answer,
          norm: na,
          set: toBigramSet(na),
          swappedSet: toBigramSet(swapped),
        });
      }
    }
    histHeadingsList.push({
      site: d.site,
      path: d.path,
      headings: (d.headings || []).map((h) => normalizeText(h.text)).filter((t) => t.length >= 4),
    });
  }
  const histParagraphs = [...histParagraphsMap.values()];
  const histFaqQuestions = [...histFaqQMap.values()];
  const histFaqAnswers = [...histFaqAMap.values()];

  const htmlFiles = walkHtml(DIST_DIR).filter((f) => !f.endsWith('404.html'));

  const titleAlerts = [];
  const paragraphHighSim = [];
  const mechanicalSwapAlerts = [];
  const headingStructureAlerts = [];
  const faqQHighSim = [];
  const faqAHighSim = [];
  const tableConclusionAlerts = [];
  const docSemanticResults = [];

  let maxTitleSim = 0;
  let maxDocSemanticSim = 0;
  let maxParagraphSim = 0;
  let maxFaqQSim = 0;
  let maxFaqASim = 0;
  let maxHeadingSim = 0;

  for (const file of htmlFiles) {
    const rel = '/' + path.relative(DIST_DIR, file).replace(/\\/g, '/').replace(/index\.html$/, '');
    const html = fs.readFileSync(file, 'utf8');
    const rawTitle = ((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '').split('|')[0].trim();
    const normTitle = normalizeText(rawTitle);

    const titleSet = toBigramSet(normTitle);
    // 1. Title similarity
    for (const ht of histTitles) {
      const sim = diceSets(titleSet, ht.set);
      if (sim > maxTitleSim) maxTitleSim = sim;
      if (sim >= 0.78) {
        titleAlerts.push({ local: rel, title: rawTitle, hist: `${ht.site}:${ht.path}`, histTitle: ht.raw, sim: Number((sim * 100).toFixed(1)) });
      }
    }

    // 2. Document-level TF-IDF semantic similarity
    const mainHtml = extractMain(html);
    const plainMain = stripTags(mainHtml);
    const normMain = normalizeText(plainMain);
    const localVec = vectorize(normMain);
    let bestDocSim = 0;
    let bestDocRef = '';
    for (let i = 0; i < histVectors.length; i++) {
      const s = cosineSim(localVec, histVectors[i]);
      if (s > bestDocSim) {
        bestDocSim = s;
        bestDocRef = `${corpus[i].site}:${corpus[i].path}`;
      }
    }
    if (bestDocSim > maxDocSemanticSim) maxDocSemanticSim = bestDocSim;
    docSemanticResults.push({
      page: rel,
      maxTfIdfCosinePct: Number((bestDocSim * 100).toFixed(2)),
      nearestHistoricalDoc: bestDocRef,
    });

    // 3. Paragraph similarity & mechanical word swap check
    const localParagraphs = [...mainHtml.matchAll(/<(p|li|dd|blockquote)[^>]*>([\s\S]*?)<\/\1>/gi)]
      .map((m) => stripTags(m[2]))
      .filter((t) => normalizeText(t).length >= 25);

    const seenParaNorms = new Set();
    for (const lp of localParagraphs) {
      const lNorm = normalizeText(lp);
      if (seenParaNorms.has(lNorm)) continue;
      seenParaNorms.add(lNorm);
      const lSet = toBigramSet(lNorm);
      const lSwapSet = toBigramSet(stripSwappableTokens(lp, brandRegex));
      for (const hp of histParagraphs) {
        if (Math.abs(lNorm.length - hp.norm.length) > Math.max(lNorm.length, hp.norm.length) * 0.45) continue;
        const sim = diceSets(lSet, hp.set);
        if (sim > maxParagraphSim) maxParagraphSim = sim;
        if (sim >= 0.70) {
          paragraphHighSim.push({
            page: rel,
            sim: Number((sim * 100).toFixed(1)),
            local: lp.slice(0, 80),
            hist: `${hp.site}:${hp.path} | ${hp.raw.slice(0, 80)}`,
          });
        }
        const swapSim = diceSets(lSwapSet, hp.swappedSet);
        if (swapSim >= 0.72) {
          mechanicalSwapAlerts.push({
            page: rel,
            sim: Number((swapSim * 100).toFixed(1)),
            local: lp.slice(0, 80),
            hist: `${hp.site}:${hp.path} | ${hp.raw.slice(0, 80)}`,
          });
        }
      }
    }

    // 4. Section / outline heading structure similarity
    const localHeadings = [...mainHtml.matchAll(/<(h1|h2|h3)[^>]*>([\s\S]*?)<\/\1>/gi)]
      .map((m) => normalizeText(stripTags(m[2])))
      .filter((t) => t.length >= 4);
    if (localHeadings.length >= 2) {
      const lSet = new Set(localHeadings);
      for (const hh of histHeadingsList) {
        if (hh.headings.length < 2) continue;
        const hSet = new Set(hh.headings);
        let inter = 0;
        for (const h of lSet) if (hSet.has(h)) inter++;
        const jacc = inter / (lSet.size + hSet.size - inter);
        if (jacc > maxHeadingSim) maxHeadingSim = jacc;
        if (jacc >= 0.50) {
          headingStructureAlerts.push({ page: rel, hist: `${hh.site}:${hh.path}`, jaccardPct: Number((jacc * 100).toFixed(1)) });
        }
      }
    }

    // 5. Table cells / Answer-First conclusions
    const answerFirst = (mainHtml.match(/class="answer-first-box"[\s\S]*?<\/div>/i) || [])[0];
    if (answerFirst) {
      const afNorm = normalizeText(stripTags(answerFirst));
      const afSet = toBigramSet(afNorm);
      for (const hp of histParagraphs) {
        const s = diceSets(afSet, hp.set);
        if (s >= 0.65) {
          tableConclusionAlerts.push({ page: rel, sim: Number((s * 100).toFixed(1)), hist: `${hp.site}:${hp.path}` });
        }
      }
    }

    // 6. FAQ Question & Answer similarity vs history
    for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const parsed = JSON.parse(m[1]);
        const nodes = parsed['@graph'] ? parsed['@graph'] : [parsed];
        for (const node of nodes) {
          if (node?.['@type'] === 'FAQPage' && Array.isArray(node.mainEntity)) {
            for (const q of node.mainEntity) {
              const lq = normalizeText(q.name || '');
              const lqSet = toBigramSet(lq);
              const la = normalizeText(q.acceptedAnswer?.text || '');
              const laSet = toBigramSet(la);
              const laSwapSet = toBigramSet(stripSwappableTokens(q.acceptedAnswer?.text || '', brandRegex));
              for (const hq of histFaqQuestions) {
                const s = diceSets(lqSet, hq.set);
                if (s > maxFaqQSim) maxFaqQSim = s;
                if (s >= 0.68) {
                  faqQHighSim.push({ page: rel, sim: Number((s * 100).toFixed(1)), local: q.name, hist: `${hq.site}:${hq.path} | ${hq.raw}` });
                }
              }
              for (const ha of histFaqAnswers) {
                if (Math.abs(la.length - ha.norm.length) > Math.max(la.length, ha.norm.length) * 0.45) continue;
                const s = diceSets(laSet, ha.set);
                if (s > maxFaqASim) maxFaqASim = s;
                if (s >= 0.65) {
                  faqAHighSim.push({ page: rel, sim: Number((s * 100).toFixed(1)), local: q.name, hist: `${ha.site}:${ha.path}` });
                }
                const sw = diceSets(laSwapSet, ha.swappedSet);
                if (sw >= 0.72) {
                  mechanicalSwapAlerts.push({ page: rel, sim: Number((sw * 100).toFixed(1)), local: q.name, hist: `${ha.site}:${ha.path}` });
                }
              }
            }
          }
        }
      } catch {
        // ignore
      }
    }
  }

  // Also check 200 planned titles against all historical titles
  const plan = JSON.parse(fs.readFileSync('src/data/articles-plan.json', 'utf8'));
  const planTitleHighSim = [];
  for (const item of plan) {
    const ntSet = toBigramSet(normalizeText(item.title));
    for (const ht of histTitles) {
      const s = diceSets(ntSet, ht.set);
      if (s >= 0.78) {
        planTitleHighSim.push({ index: item.index, title: item.title, hist: `${ht.site}:${ht.path}`, histTitle: ht.raw, sim: Number((s * 100).toFixed(1)) });
      }
    }
  }

  const baseline = JSON.parse(fs.readFileSync('qa/reports/originality-baseline.json', 'utf8'));

  const deepPassed =
    baseline.passed &&
    paragraphHighSim.length === 0 &&
    mechanicalSwapAlerts.length === 0 &&
    headingStructureAlerts.length === 0 &&
    faqQHighSim.length === 0 &&
    faqAHighSim.length === 0 &&
    tableConclusionAlerts.length === 0;

  const summary = {
    generatedAt: new Date().toISOString(),
    corpusPages: corpus.length,
    builtPagesChecked: htmlFiles.length,
    plannedTitlesChecked: plan.length,
    metrics: {
      siteWide8GramOverlapPct: baseline.metrics.siteWide8GramOverlapPct,
      pagesOver5Pct8Gram: baseline.metrics.pagesOver5PctThreshold.length,
      maxTitleDicePct: Number((maxTitleSim * 100).toFixed(2)),
      titleHighSimAlerts: titleAlerts,
      planTitleHighSimAlerts: planTitleHighSim,
      maxParagraphDicePct: Number((maxParagraphSim * 100).toFixed(2)),
      paragraphHighSimAlerts: paragraphHighSim,
      maxDocTfIdfCosinePct: Number((maxDocSemanticSim * 100).toFixed(2)),
      maxHeadingOutlineJaccardPct: Number((maxHeadingSim * 100).toFixed(2)),
      headingStructureAlerts,
      maxFaqQuestionDicePct: Number((maxFaqQSim * 100).toFixed(2)),
      faqQuestionHighSimAlerts: faqQHighSim,
      maxFaqAnswerDicePct: Number((maxFaqASim * 100).toFixed(2)),
      faqAnswerHighSimAlerts: faqAHighSim,
      tableConclusionAlerts,
      mechanicalWordSwapAlerts: mechanicalSwapAlerts,
    },
    deepPassed,
    topSemanticDocs: docSemanticResults.sort((a, b) => b.maxTfIdfCosinePct - a.maxTfIdfCosinePct).slice(0, 15),
  };

  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, JSON.stringify(summary, null, 2), 'utf8');

  const md = [
    '# 跨博客原创性补充检测报告（TASK 01-W）',
    '',
    `- 检测时间：${summary.generatedAt}`,
    `- 对照语料范围：\`https://jichangcc2027.click/\`（198 页）+ \`https://tizijiasu2027.top/\`（237 页），共 **${corpus.length}** 页、**${histParagraphs.length}** 个历史段落、**${histFaqQuestions.length}** 条历史 FAQ。`,
    `- 本地检测范围：**${htmlFiles.length}** 个正式构建 HTML 页面 + **${plan.length}** 个 200 篇选题标题。`,
    `- 综合结论：**${deepPassed ? 'PASS' : 'NEEDS_REVIEW（存在需审阅或修复项）'}**`,
    '',
    '## 一、九大补充维度检测实测结果',
    '',
    '| 补充检测维度 | 方法说明 | 实测极值 | 告警命中数 | 状态 |',
    '|:---|:---|---:|---:|:---:|',
    `| 1. 8-gram 字面重合度 | 字符 8-gram 指纹（全站/单页 ≤5%） | 全站 ${baseline.metrics.siteWide8GramOverlapPct}% | 超 5% 单页: ${baseline.metrics.pagesOver5PctThreshold.length} | ${baseline.metrics.pagesOver5PctThreshold.length === 0 ? 'PASS' : 'FAIL'} |`,
    `| 2. 全站标题相似度 | 2-gram Dice（阈值 ≥78% 告警） | ${summary.metrics.maxTitleDicePct}% | 构建页: ${titleAlerts.length} / 200规划: ${planTitleHighSim.length} | ${titleAlerts.length === 0 ? 'PASS' : 'WARN'} |`,
    `| 3. 正文段落相似度 | 逐段 2-gram Dice（阈值 ≥70% 告警） | ${summary.metrics.maxParagraphDicePct}% | ${paragraphHighSim.length} | ${paragraphHighSim.length === 0 ? 'PASS' : 'FAIL'} |`,
    `| 4. 章节结构相似度 | H1–H3 标题集合 Jaccard（阈值 ≥50%） | ${summary.metrics.maxHeadingOutlineJaccardPct}% | ${headingStructureAlerts.length} | ${headingStructureAlerts.length === 0 ? 'PASS' : 'FAIL'} |`,
    `| 5. 语义相似度 | 全文 2+3-gram TF-IDF 余弦相似度 | 最高 ${summary.metrics.maxDocTfIdfCosinePct}% | - | INFO |`,
    `| 6. FAQ 题目相似度 | 260 条题干 vs 历史题库 Dice（≥68%） | ${summary.metrics.maxFaqQuestionDicePct}% | ${faqQHighSim.length} | ${faqQHighSim.length === 0 ? 'PASS' : 'FAIL'} |`,
    `| 7. FAQ 答案相似度 | 260 条答案 vs 历史答案 Dice（≥65%） | ${summary.metrics.maxFaqAnswerDicePct}% | ${faqAHighSim.length} | ${faqAHighSim.length === 0 ? 'PASS' : 'FAIL'} |`,
    `| 8. 论证顺序与结论卡 | Answer-First 摘要与大纲骨架构照 | - | ${tableConclusionAlerts.length} | ${tableConclusionAlerts.length === 0 ? 'PASS' : 'FAIL'} |`,
    `| 9. 机械换词伪原创 | 剥离品牌名/年份/域名/同义词后 Dice（≥72%） | - | ${mechanicalSwapAlerts.length} | ${mechanicalSwapAlerts.length === 0 ? 'PASS' : 'FAIL'} |`,
    '',
    '## 二、文档级 TF-IDF 语义相似度 Top 10（说明：共同使用 20 家中文品牌名、Client 词条会贡献部分基础词汇共现）',
    '',
    '| 本地页面 | 最高 TF-IDF 余弦相似度 | 最近邻历史页面 |',
    '|:---|---:|:---|',
    ...summary.topSemanticDocs.slice(0, 10).map((d) => `| \`${d.page}\` | ${d.maxTfIdfCosinePct}% | \`${d.nearestHistoricalDoc}\` |`),
  ];

  if (titleAlerts.length > 0 || planTitleHighSim.length > 0) {
    md.push('', '## 三、标题高相似预警明细（供人工复核）', '');
    for (const a of [...titleAlerts, ...planTitleHighSim].slice(0, 20)) {
      md.push(`- ${a.sim}% | 本地: \`${a.title}\` vs 历史(\`${a.hist}\`): \`${a.histTitle}\``);
    }
  }
  if (paragraphHighSim.length > 0 || faqQHighSim.length > 0 || faqAHighSim.length > 0 || mechanicalSwapAlerts.length > 0) {
    md.push('', '## 四、正文 / FAQ / 换词告警明细', '');
    for (const a of [...paragraphHighSim, ...faqQHighSim, ...faqAHighSim, ...mechanicalSwapAlerts].slice(0, 20)) {
      md.push(`- ${a.sim}% | \`${a.page}\` | ${a.local} vs ${a.hist}`);
    }
  }

  fs.mkdirSync(path.dirname(OUT_MD), { recursive: true });
  fs.writeFileSync(OUT_MD, md.join('\n'), 'utf8');

  console.log('Deep originality report saved:', OUT_JSON);
  console.log('Max title Dice:', summary.metrics.maxTitleDicePct + '%', 'alerts:', titleAlerts.length, 'planAlerts:', planTitleHighSim.length);
  console.log('Max paragraph Dice:', summary.metrics.maxParagraphDicePct + '%', 'alerts:', paragraphHighSim.length);
  console.log('Max Doc TF-IDF cosine:', summary.metrics.maxDocTfIdfCosinePct + '%');
  console.log('Max Heading Jaccard:', summary.metrics.maxHeadingOutlineJaccardPct + '%', 'alerts:', headingStructureAlerts.length);
  console.log('Max FAQ Q Dice:', summary.metrics.maxFaqQuestionDicePct + '%', 'alerts:', faqQHighSim.length);
  console.log('Max FAQ A Dice:', summary.metrics.maxFaqAnswerDicePct + '%', 'alerts:', faqAHighSim.length);
  console.log('Conclusion alerts:', tableConclusionAlerts.length, 'Mechanical swap alerts:', mechanicalSwapAlerts.length);
  if (!deepPassed) process.exit(1);
}

main();
