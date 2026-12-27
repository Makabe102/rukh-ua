import fs from 'fs';

const QUESTIONS_PATH = 'd:/JOB/rukh-pdr/public/data/questions.json';
const MIT_PATH = 'd:/JOB/rukh-pdr/data_source/official_answers_mit.json';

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

const questions = JSON.parse(fs.readFileSync(QUESTIONS_PATH, 'utf8'));
const mit = JSON.parse(fs.readFileSync(MIT_PATH, 'utf8'));
const mitQs = mit.questions || [];

// 1. Align Section 33 (site 33-1..33-357) in exact sequential order with MIT 33.1..33.7!
const site33 = questions.filter(q => q.topicCode === '33').sort((a, b) => a.num - b.num);
const mit33 = mitQs.filter(m => String(m.section).startsWith('33.'));

console.log(`Site Section 33 count: ${site33.length}`);
console.log(`MIT Sections 33.1-33.7 count: ${mit33.length}`);

// Check if site33[i] matches mit33[i] 1-to-1 sequentially!
let exactSeqTextMatch = 0;
let exactSeqAllOptsMatch = 0;
let wrongAnsInSite33 = [];
let seqMismatches = [];

for (let i = 0; i < Math.min(site33.length, mit33.length); i++) {
  const sq = site33[i];
  const mq = mit33[i];
  const tSim = jaccard(norm(sq.text), norm(mq.text));
  const optCountSame = sq.options.length === mq.options.length;
  let optsAllSame = optCountSame;
  if (optCountSame) {
    for (let j = 0; j < sq.options.length; j++) {
      if (jaccard(norm(sq.options[j]), norm(mq.options[j])) < 0.8) {
        optsAllSame = false;
        break;
      }
    }
  }
  if (tSim >= 0.85) exactSeqTextMatch++;
  if (tSim >= 0.85 && optsAllSame) exactSeqAllOptsMatch++;
  else {
    seqMismatches.push({
      idx: i,
      siteId: sq.id,
      page: sq.page,
      mitSec: mq.section,
      mitNum: mq.number,
      tSim: Number(tSim.toFixed(3)),
      siteText: sq.text.slice(0, 100),
      mitText: mq.text.slice(0, 100),
      siteOptLen: sq.options.length,
      mitOptLen: mq.options.length,
    });
  }

  if (sq.correctIndex !== mq.correctIndex) {
    wrongAnsInSite33.push({
      siteId: sq.id,
      page: sq.page,
      mitKey: `${mq.section}-${mq.number}`,
      text: sq.text,
      images: sq.images,
      options: sq.options,
      siteCorrectIndex: sq.correctIndex,
      siteAnswer: sq.options[sq.correctIndex],
      mitCorrectIndex: mq.correctIndex,
      mitAnswer: mq.options[mq.correctIndex],
    });
  }
}

console.log(`Sequential 1-to-1 text match:     ${exactSeqTextMatch} / ${site33.length}`);
console.log(`Sequential 1-to-1 text+opts:      ${exactSeqAllOptsMatch} / ${site33.length}`);
console.log(`Sequential mismatches:            ${seqMismatches.length}`);
console.log(`WRONG ANSWERS FOUND IN SEC 33!!:  ${wrongAnsInSite33.length}`);

if (seqMismatches.length) {
  console.log('\n--- SEQ MISMATCHES IN SEC 33 ---');
  console.log(JSON.stringify(seqMismatches.slice(0, 20), null, 2));
}
if (wrongAnsInSite33.length) {
  console.log('\n--- WRONG ANSWERS IN SEC 33 (ALL) ---');
  console.log(JSON.stringify(wrongAnsInSite33, null, 2));
}

// 2. Inspect the 3 multi-image diff clusters (9-59..61, 21-9..11, 45-14..18)
console.log('\n--- INSPECT MULTI-IMAGE CLUSTERS ---');
for (const ids of [['9-59','9-60','9-61'], ['21-9','21-10','21-11'], ['45-14','45-15','45-16','45-17','45-18']]) {
  for (const id of ids) {
    const q = questions.find(x => x.id === id);
    if (q) {
      console.log(`[${q.id}] p.${q.page} imgs=${JSON.stringify(q.images)} opts=${q.options.length} ans=${q.correctIndex} | ${q.text.slice(0, 90)}`);
    }
  }
}

// 3. Check ALL 2,332 questions for duplicate stems across entire bank and verify their answers match MIT 1-to-1
const mitAligned = [];
for (const mq of mitQs) mitAligned.push(mq);
console.log('\n--- GLOBAL ORDER ALIGNMENT CHECK (ALL 2,332 QUESTIONS IN ORDER) ---');
let globalTextMatch = 0;
let globalOptMatch = 0;
let globalAnsMismatch = [];
let globalImgMismatch = [];
for (let i = 0; i < questions.length; i++) {
  const sq = questions[i];
  const mq = mitAligned[i];
  const tSim = jaccard(norm(sq.text), norm(mq.text));
  if (tSim >= 0.85) globalTextMatch++;
  if (sq.options.length === mq.options.length) globalOptMatch++;
  if (sq.correctIndex !== mq.correctIndex) {
    globalAnsMismatch.push({
      globalIdx: i,
      siteId: sq.id,
      mitId: `${mq.section}-${mq.number}`,
      page: sq.page,
      siteAns: sq.correctIndex,
      mitAns: mq.correctIndex,
      text: sq.text.slice(0, 100),
      siteOpt: sq.options[sq.correctIndex],
      mitOpt: mq.options[mq.correctIndex],
    });
  }
  const mImgs = Array.isArray(mq.images) ? mq.images.length : (mq.image ? 1 : 0);
  if ((sq.images || []).length !== mImgs) {
    globalImgMismatch.push({
      siteId: sq.id,
      mitId: `${mq.section}-${mq.number}`,
      page: sq.page,
      siteImgs: sq.images.length,
      mitImgs: mImgs,
    });
  }
}
console.log(`Global sequential text match:   ${globalTextMatch} / ${questions.length}`);
console.log(`Global sequential opt-len same: ${globalOptMatch} / ${questions.length}`);
console.log(`TOTAL ANSWER MISMATCHES:        ${globalAnsMismatch.length}`);
console.log(`TOTAL IMAGE COUNT MISMATCHES:   ${globalImgMismatch.length}`);
if (globalImgMismatch.length) {
  console.log('Image count diffs:', JSON.stringify(globalImgMismatch, null, 2));
}
