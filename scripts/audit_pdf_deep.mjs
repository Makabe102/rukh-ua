import fs from 'fs';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const PDF_PATH = 'd:/JOB/POLOTNO-NAKAZ_04_09_2025 (1).pdf';
const qs = JSON.parse(fs.readFileSync('d:/JOB/rukh-pdr/public/data/questions.json', 'utf8'));
const topics = JSON.parse(fs.readFileSync('d:/JOB/rukh-pdr/public/data/topics.json', 'utf8'));
const mit = JSON.parse(fs.readFileSync('d:/JOB/rukh-pdr/data_source/official_answers_mit.json', 'utf8')).questions;

async function main() {
  // 1. Check raw PDF text on pages 9, 445, 452, and the very last page 539
  const data = new Uint8Array(fs.readFileSync(PDF_PATH));
  const pdf = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;

  for (const pNum of [1, 9, 445, 452, 539]) {
    const page = await pdf.getPage(pNum);
    const tc = await page.getTextContent();
    const lines = tc.items.map(i => i.str).join('');
    console.log(`\n=== PDF PAGE ${pNum} SAMPLE ===`);
    console.log(lines.slice(0, 600));
    page.cleanup();
  }

  // 2. Check the last question of every single topic against the raw PDF page where the next topic begins!
  // Independently count every bold line matching /^\d{1,3}\.\s*\S/ across ALL 539 pages
  let rawBoldQuestionStarts = 0;
  let rawBoldTopicHeaders = 0;
  const unexpectedBoldNums = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const rowMap = new Map();
    for (const it of tc.items) {
      if (!it.str) continue;
      const y = it.transform[5];
      if (it.fontName === 'g_d0_f3' && y > 780) continue;
      const yKey = Math.round(y / 3) * 3;
      if (!rowMap.has(yKey)) rowMap.set(yKey, []);
      rowMap.get(yKey).push({ x: it.transform[4], w: it.width || 0, font: it.fontName, str: it.str });
    }
    const ys = [...rowMap.keys()].sort((a, b) => b - a);
    for (const yKey of ys) {
      const parts = rowMap.get(yKey).sort((a, b) => a.x - b.x);
      let text = '';
      for (let i = 0; i < parts.length; i++) {
        if (i > 0 && parts[i].x - (parts[i - 1].x + parts[i - 1].w) > 2.0 && !text.endsWith(' ') && !parts[i].str.startsWith(' ')) text += ' ';
        text += parts[i].str;
      }
      text = text.replace(/\s+/g, ' ').trim();
      const boldChars = parts.filter(p => p.font === 'g_d0_f1').reduce((s, p) => s + p.str.trim().length, 0);
      const regChars = parts.filter(p => p.font === 'g_d0_f2').reduce((s, p) => s + p.str.trim().length, 0);
      const isBold = boldChars >= regChars;
      if (!isBold || !text) continue;

      const mTopic = text.match(/^(\d{1,2}(?:\.\d)?)\.\s*(.+)$/);
      const letters = mTopic ? mTopic[2].replace(/[^А-ЯІЇЄҐа-яіїєґA-Za-z]/g, '') : '';
      if (mTopic && letters.length >= 4 && letters === letters.toUpperCase() && parseInt(mTopic[1], 10) <= 63) {
        rawBoldTopicHeaders++;
        continue;
      }
      const mQ = text.match(/^(\d{1,3})\.\s*(.+)$/);
      if (mQ && !/^\d/.test(mQ[2].trim()) && /[А-ЯІЇЄҐA-Z«"“]/.test(mQ[2].trim()[0] || '')) {
        rawBoldQuestionStarts++;
      }
    }
    page.cleanup();
  }
  console.log('\n=== RAW INDEPENDENT PDF BOLD COUNT ===');
  console.log(`Raw bold topic headers in PDF:    ${rawBoldTopicHeaders} (site topics: ${topics.length})`);
  console.log(`Raw bold question starts in PDF:  ${rawBoldQuestionStarts} (site questions: ${qs.length})`);

  // 3. Domain truth spot-check on key 2024-2025 Ukrainian PDR rules (using fixed MIT mapping)
  const mitByKey = new Map();
  for (const m of mit) {
    const sec = String(m.section).startsWith('33.') ? '33' : String(m.section);
    mitByKey.set(`${sec.replace('.', '_')}-${m.number}`, m);
  }

  const spotChecks = [
    { name: 'Year-round DRL (updated 2023/2025)', fn: q => /денн.*ходові|поза населеними пунктами.*ближн/i.test(q.text) },
    { name: 'Speed limits (Sec 12)', fn: q => q.topicCode === '12' && /максимальна швидкість/i.test(q.text) },
    { name: 'Roundabouts (Круговий рух)', fn: q => /кругов.*рух|по колу/i.test(q.text) },
    { name: 'Regulator (Sec 8.1)', fn: q => q.topicCode === '8.1' && (q.num === 1 || q.num === 4 || q.num === 19) },
    { name: 'Europrotocol (Sec 39)', fn: q => q.topicCode === '39' && q.num <= 3 },
    { name: 'First Aid (Sec 37)', fn: q => q.topicCode === '37' && (q.num === 1 || q.num === 5 || q.num === 10) },
    { name: 'Section 33 previously wrong samples', fn: q => ['33-16', '33-17', '33-35', '33-44', '33-314', '33-320', '33-333', '33-353', '33-356'].includes(q.id) },
  ];

  for (const sc of spotChecks) {
    console.log(`\n=== SPOT CHECK: ${sc.name} ===`);
    const hits = qs.filter(sc.fn).slice(0, 4);
    for (const h of hits) {
      const m = mitByKey.get(h.id);
      console.log(`[${h.id} p.${h.page}] ${h.text}`);
      h.options.forEach((o, i) => {
        const mark = i === m.correctIndex ? ' [TRUE]' : '       ';
        console.log(`  ${mark} ${i + 1}) ${o}`);
      });
    }
  }
}

main().catch(e => { console.error(e); process.exit(1); });
