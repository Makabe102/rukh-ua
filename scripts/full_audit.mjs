import fs from 'fs';
import path from 'path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const PDF_PATH = 'd:/JOB/POLOTNO-NAKAZ_04_09_2025 (1).pdf';
const QUESTIONS_PATH = 'd:/JOB/rukh-pdr/public/data/questions.json';
const TOPICS_PATH = 'd:/JOB/rukh-pdr/public/data/topics.json';
const MIT_PATH = 'd:/JOB/rukh-pdr/data_source/official_answers_mit.json';
const PUBLIC_DIR = 'd:/JOB/rukh-pdr/public';

function norm(s) {
  return (s || '')
    .toLowerCase()
    .replace(/[’'`«»"“”„]/g, "'")
    .replace(/[–—−-]/g, '-')
    .replace(/i/g, 'і')
    .replace(/c/g, 'с')
    .replace(/o/g, 'о')
    .replace(/a/g, 'а')
    .replace(/e/g, 'е')
    .replace(/p/g, 'р')
    .replace(/x/g, 'х')
    .replace(/[^а-яіїєґ0-9]+/g, ' ')
    .trim();
}

function jaccard(a, b) {
  const sa = new Set(a.split(' ').filter(Boolean));
  const sb = new Set(b.split(' ').filter(Boolean));
  if (!sa.size || !sb.size) return 0;
  let inter = 0;
  for (const w of sa) if (sb.has(w)) inter++;
  return inter / (sa.size + sb.size - inter);
}

async function main() {
  const questions = JSON.parse(fs.readFileSync(QUESTIONS_PATH, 'utf8'));
  const topics = JSON.parse(fs.readFileSync(TOPICS_PATH, 'utf8'));
  const mit = JSON.parse(fs.readFileSync(MIT_PATH, 'utf8'));
  const mitQs = mit.questions || [];
  const mitSecs = mit.sections || [];

  console.log('==========================================================');
  console.log('1. HIGH-LEVEL COUNTS');
  console.log('==========================================================');
  console.log(`Site topics:    ${topics.length} | MIT sections:  ${mitSecs.length}`);
  console.log(`Site questions: ${questions.length} | MIT questions: ${mitQs.length}`);

  // 1. Section-by-section count comparison
  const siteBySec = new Map();
  for (const q of questions) {
    if (!siteBySec.has(q.topicCode)) siteBySec.set(q.topicCode, []);
    siteBySec.get(q.topicCode).push(q);
  }
  const mitBySec = new Map();
  for (const mq of mitQs) {
    const sc = String(mq.section);
    if (!mitBySec.has(sc)) mitBySec.set(sc, []);
    mitBySec.get(sc).push(mq);
  }

  const secMismatches = [];
  const allSecCodes = new Set([...siteBySec.keys(), ...mitBySec.keys()]);
  for (const sc of allSecCodes) {
    const sList = siteBySec.get(sc) || [];
    const mList = mitBySec.get(sc) || [];
    if (sList.length !== mList.length) {
      secMismatches.push({ section: sc, site: sList.length, mit: mList.length });
    }
  }
  console.log(`Section count mismatches (site vs MIT): ${secMismatches.length}`);
  for (const sm of secMismatches) console.log('  !', sm);

  // 2. Numbering sequence gaps inside every topic
  const numGaps = [];
  for (const [sc, list] of siteBySec.entries()) {
    for (let i = 0; i < list.length; i++) {
      if (list[i].num !== i + 1) {
        numGaps.push({ section: sc, expected: i + 1, got: list[i].num, id: list[i].id, page: list[i].page });
      }
    }
  }
  console.log(`Sequential numbering gaps in site questions: ${numGaps.length}`);
  for (const g of numGaps.slice(0, 20)) console.log('  !', g);

  // 3. Direct 1-to-1 comparison by ID (section-number)
  const mitById = new Map();
  for (const mq of mitQs) {
    const id = `${String(mq.section).replace('.', '_')}-${mq.number}`;
    mitById.set(id, mq);
  }

  let exactAllMatch = 0;
  const missingInMit = [];
  const textDiffs = [];
  const optCountDiffs = [];
  const optTextDiffs = [];
  const ansIndexDiffs = [];
  const imgCountDiffs = [];
  const brokenImgFiles = [];
  const invalidCorrect = [];
  const suspectOptions = [];
  const duplicateIds = [];
  const seenIds = new Set();

  for (const q of questions) {
    if (seenIds.has(q.id)) duplicateIds.push(q.id);
    seenIds.add(q.id);

    if (q.correctIndex == null || q.correctIndex < 0 || q.correctIndex >= q.options.length) {
      invalidCorrect.push({ id: q.id, page: q.page, correctIndex: q.correctIndex, optLen: q.options.length });
    }

    // Check option quality (empty, too short, embedded "2)" or next question number!)
    for (let i = 0; i < q.options.length; i++) {
      const opt = q.options[i];
      if (!opt || opt.length < 1) {
        suspectOptions.push({ id: q.id, page: q.page, reason: `Empty option ${i + 1}` });
      }
      if (/\b[2-6]\)\s+[А-ЯІЇЄҐ]/.test(opt)) {
        suspectOptions.push({ id: q.id, page: q.page, reason: `Possible merged option inside opt ${i + 1}`, opt: opt.slice(0, 120) });
      }
    }

    // Check image files on disk
    for (const imgPath of q.images || []) {
      const abs = path.join(PUBLIC_DIR, imgPath.replace(/^\//, ''));
      if (!fs.existsSync(abs) || fs.statSync(abs).size < 200) {
        brokenImgFiles.push({ id: q.id, imgPath });
      }
    }

    const mq = mitById.get(q.id);
    if (!mq) {
      missingInMit.push(q.id);
      continue;
    }

    const tSim = jaccard(norm(q.text), norm(mq.text));
    if (tSim < 0.85) {
      textDiffs.push({
        id: q.id,
        page: q.page,
        sim: Number(tSim.toFixed(3)),
        siteText: q.text,
        mitText: mq.text,
      });
    }

    if (q.options.length !== mq.options.length) {
      optCountDiffs.push({
        id: q.id,
        page: q.page,
        siteLen: q.options.length,
        mitLen: mq.options.length,
        siteOpts: q.options,
        mitOpts: mq.options,
        siteAns: q.correctIndex,
        mitAns: mq.correctIndex,
      });
    } else {
      let anyOptDiff = false;
      for (let i = 0; i < q.options.length; i++) {
        const oSim = jaccard(norm(q.options[i]), norm(mq.options[i]));
        if (oSim < 0.8) {
          anyOptDiff = true;
          optTextDiffs.push({
            id: q.id,
            page: q.page,
            optIdx: i,
            sim: Number(oSim.toFixed(3)),
            siteOpt: q.options[i],
            mitOpt: mq.options[i],
          });
        }
      }
      if (tSim >= 0.85 && !anyOptDiff && q.correctIndex === mq.correctIndex) {
        exactAllMatch++;
      }
    }

    if (q.correctIndex !== mq.correctIndex) {
      ansIndexDiffs.push({
        id: q.id,
        page: q.page,
        siteIdx: q.correctIndex,
        mitIdx: mq.correctIndex,
        text: q.text,
        siteChosen: q.options[q.correctIndex],
        mitChosen: mq.options[mq.correctIndex],
        siteOpts: q.options,
        mitOpts: mq.options,
      });
    }

    const mitImgCount = Array.isArray(mq.images) ? mq.images.length : (mq.image ? 1 : 0);
    const siteImgCount = (q.images || []).length;
    if (siteImgCount !== mitImgCount) {
      imgCountDiffs.push({
        id: q.id,
        page: q.page,
        siteImgs: siteImgCount,
        mitImgs: mitImgCount,
        text: q.text.slice(0, 90),
      });
    }
  }

  console.log('\n==========================================================');
  console.log('2. 1-TO-1 QUESTION & ANSWER AUDIT (ALL 2,332 QUESTIONS)');
  console.log('==========================================================');
  console.log(`Duplicate IDs:            ${duplicateIds.length}`);
  console.log(`Missing in MIT by ID:     ${missingInMit.length}`);
  console.log(`Invalid/null correctIdx:  ${invalidCorrect.length}`);
  console.log(`Broken/missing img files: ${brokenImgFiles.length}`);
  console.log(`Exact 1-to-1 clean match: ${exactAllMatch} / ${questions.length}`);
  console.log(`Text diffs (sim < 0.85):  ${textDiffs.length}`);
  console.log(`Option count diffs:       ${optCountDiffs.length}`);
  console.log(`Option text diffs (<0.8): ${optTextDiffs.length}`);
  console.log(`Suspect/merged options:   ${suspectOptions.length}`);
  console.log(`Answer index diffs:       ${ansIndexDiffs.length}`);
  console.log(`Image count diffs:        ${imgCountDiffs.length}`);

  // 4. Independent raw PDF scan: verify total PDF pages, total embedded images, and any skipped text/questions!
  console.log('\n==========================================================');
  console.log('3. INDEPENDENT RAW PDF SCAN (ALL 539 PAGES)');
  console.log('==========================================================');
  const data = new Uint8Array(fs.readFileSync(PDF_PATH));
  const pdf = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  let totalPdfImages = 0;
  let pagesWithZeroText = 0;
  const pdfBoldNumbered = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    if (!tc.items.some(i => i.str && i.str.trim())) pagesWithZeroText++;
    const ops = await page.getOperatorList();
    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i];
      if (fn === pdfjsLib.OPS.paintImageXObject || fn === pdfjsLib.OPS.paintInlineImageXObject) {
        totalPdfImages++;
      }
    }
    page.cleanup();
  }
  const siteTotalImages = questions.reduce((s, q) => s + (q.images ? q.images.length : 0), 0);
  const mitTotalImages = mitQs.reduce((s, q) => s + (Array.isArray(q.images) ? q.images.length : (q.image ? 1 : 0)), 0);
  console.log(`PDF pages: ${pdf.numPages} (blank pages: ${pagesWithZeroText})`);
  console.log(`Total image paint ops in PDF: ${totalPdfImages}`);
  console.log(`Total images in site JSON:    ${siteTotalImages}`);
  console.log(`Total images in MIT JSON:     ${mitTotalImages}`);

  // 5. Semantic sanity check on ALL 2,332 answers (self-referencing options like "Відповіді 1 та 2", etc.)
  const semanticFlags = [];
  for (const q of questions) {
    const opts = q.options;
    const ans = opts[q.correctIndex] || '';
    // Check if an option references "пунктах 1 та 2" when options.length < 3 or similar impossible refs
    const refs = [...ans.matchAll(/(?:пункт\w*|відповід\w*)\s+([1-6])(?:\s*(?:,|та|і)\s*([1-6]))?/gi)];
    for (const r of refs) {
      const n1 = parseInt(r[1], 10);
      const n2 = r[2] ? parseInt(r[2], 10) : null;
      if (n1 > opts.length || (n2 && n2 > opts.length)) {
        semanticFlags.push({ id: q.id, page: q.page, reason: `Answer references non-existent option number`, ans, optLen: opts.length });
      }
    }
    // Check duplicate options inside same question
    const normOpts = opts.map(norm);
    const uniq = new Set(normOpts);
    if (uniq.size !== normOpts.length) {
      semanticFlags.push({ id: q.id, page: q.page, reason: 'Duplicate options in question', opts });
    }
  }
  console.log(`\nSemantic anomaly flags: ${semanticFlags.length}`);

  const fullReport = {
    counts: {
      pdfPages: pdf.numPages,
      siteTopics: topics.length,
      mitSections: mitSecs.length,
      siteQuestions: questions.length,
      mitQuestions: mitQs.length,
      totalPdfImages,
      siteTotalImages,
      mitTotalImages,
      exactAllMatch,
    },
    secMismatches,
    numGaps,
    duplicateIds,
    missingInMit,
    invalidCorrect,
    brokenImgFiles,
    textDiffs,
    optCountDiffs,
    optTextDiffs,
    suspectOptions,
    ansIndexDiffs,
    imgCountDiffs,
    semanticFlags,
  };

  fs.writeFileSync('d:/JOB/rukh-pdr/scripts/full_audit_report.json', JSON.stringify(fullReport, null, 2), 'utf8');
  console.log('\nSaved full_audit_report.json');

  // Print details of every non-empty issue category
  if (ansIndexDiffs.length) {
    console.log('\n--- ANSWER INDEX DIFFS ---');
    console.log(JSON.stringify(ansIndexDiffs, null, 2));
  }
  if (optCountDiffs.length) {
    console.log('\n--- OPTION COUNT DIFFS ---');
    console.log(JSON.stringify(optCountDiffs, null, 2));
  }
  if (textDiffs.length) {
    console.log('\n--- TEXT DIFFS (first 15) ---');
    console.log(JSON.stringify(textDiffs.slice(0, 15), null, 2));
  }
  if (optTextDiffs.length) {
    console.log('\n--- OPTION TEXT DIFFS (first 15) ---');
    console.log(JSON.stringify(optTextDiffs.slice(0, 15), null, 2));
  }
  if (suspectOptions.length) {
    console.log('\n--- SUSPECT OPTIONS (first 15) ---');
    console.log(JSON.stringify(suspectOptions.slice(0, 15), null, 2));
  }
  if (imgCountDiffs.length) {
    console.log('\n--- IMAGE COUNT DIFFS (first 25) ---');
    console.log(JSON.stringify(imgCountDiffs.slice(0, 25), null, 2));
  }
  if (semanticFlags.length) {
    console.log('\n--- SEMANTIC FLAGS ---');
    console.log(JSON.stringify(semanticFlags, null, 2));
  }
}

main().catch(e => { console.error(e); process.exit(1); });
