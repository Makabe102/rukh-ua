import fs from 'fs';
import path from 'path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const PDF_PATH = 'd:/JOB/POLOTNO-NAKAZ_04_09_2025 (1).pdf';

async function main() {
  const data = new Uint8Array(fs.readFileSync(PDF_PATH));
  const loadingTask = pdfjsLib.getDocument({
    data,
    useSystemFonts: true,
    disableFontFace: true,
    verbosity: 0,
  });
  const pdf = await loadingTask.promise;
  console.log('TOTAL PAGES:', pdf.numPages);
  const meta = await pdf.getMetadata().catch(() => ({}));
  console.log('METADATA:', JSON.stringify(meta?.info || {}));

  // Inspect first 3 pages in detail (including fonts & text styles)
  for (let p = 1; p <= Math.min(3, pdf.numPages); p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const ops = await page.getOperatorList();
    let imgOps = 0;
    const colorsSeen = new Set();
    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i];
      if (
        fn === pdfjsLib.OPS.paintImageXObject ||
        fn === pdfjsLib.OPS.paintInlineImageXObject ||
        fn === pdfjsLib.OPS.paintImageXObjectRepeat
      ) {
        imgOps++;
      }
      if (fn === pdfjsLib.OPS.setFillRGBColor || fn === pdfjsLib.OPS.setFillCMYKColor || fn === pdfjsLib.OPS.setFillGray) {
        colorsSeen.add(fn + ':' + JSON.stringify(ops.argsArray[i]));
      }
    }
    console.log(`\n=== PAGE ${p} (items=${tc.items.length}, images=${imgOps}) ===`);
    console.log('STYLES:', JSON.stringify(tc.styles));
    console.log('FILL COLORS:', [...colorsSeen].slice(0, 15).join(' | '));
    // Group into lines by Y
    const lines = [];
    for (const it of tc.items) {
      if (!it.str) continue;
      const y = Math.round(it.transform[5] * 10) / 10;
      const x = Math.round(it.transform[4] * 10) / 10;
      lines.push({ x, y, font: it.fontName, h: Math.round(it.height * 10) / 10, str: it.str });
    }
    console.log('FIRST 60 ITEMS:');
    for (const l of lines.slice(0, 60)) {
      console.log(`  y=${l.y} x=${l.x} f=${l.font} h=${l.h}: ${JSON.stringify(l.str)}`);
    }
  }

  // Inspect last 5 pages text to check for answer keys or appendices
  console.log('\n=== LAST 5 PAGES ===');
  for (let p = Math.max(1, pdf.numPages - 4); p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const text = tc.items.map(i => i.str + (i.hasEOL ? '\n' : '')).join('');
    console.log(`\n--- PAGE ${p} ---`);
    console.log(text.slice(0, 2000));
  }

  // Scan ALL pages for headings, fonts, image count, and question patterns
  console.log('\n=== FULL SCAN OF TOPICS / SECTIONS ===');
  const topicHeadings = [];
  let totalImages = 0;
  let totalQuestionStarts = 0;
  const allFontFamilies = new Set();

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    for (const k of Object.keys(tc.styles || {})) {
      allFontFamilies.add(tc.styles[k]?.fontFamily || k);
    }
    // Reconstruct visual lines sorted by Y desc, X asc
    const rowMap = new Map();
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const yBucket = Math.round(it.transform[5] / 2) * 2;
      if (!rowMap.has(yBucket)) rowMap.set(yBucket, []);
      rowMap.get(yBucket).push({ x: it.transform[4], str: it.str, font: it.fontName, h: it.height });
    }
    const sortedYs = [...rowMap.keys()].sort((a, b) => b - a);
    for (const y of sortedYs) {
      const chunks = rowMap.get(y).sort((a, b) => a.x - b.x);
      const lineText = chunks.map(c => c.str).join(' ').replace(/\s+/g, ' ').trim();
      // Detect topic headings (e.g. "1. ЗАГАЛЬНІ ПОЛОЖЕННЯ" or "Розділ ..." or all-caps numbered header)
      if (/^\d{1,2}\.\s+[А-ЯІЇЄҐA-Z0-9\s,«»"()–—-]{4,}$/.test(lineText) && lineText === lineText.toUpperCase() && !/^\d+\.\s*\d+/.test(lineText)) {
        topicHeadings.push({ page: p, line: lineText });
      } else if (/^(РОЗДІЛ|ТЕМА|КАТЕГОРІ|ДОДАТОК|БЛОК)/i.test(lineText)) {
        topicHeadings.push({ page: p, line: lineText });
      }
      if (/^\d{1,3}\.\s+/.test(lineText)) {
        totalQuestionStarts++;
      }
    }
    const ops = await page.getOperatorList();
    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i];
      if (fn === pdfjsLib.OPS.paintImageXObject || fn === pdfjsLib.OPS.paintInlineImageXObject) {
        totalImages++;
      }
    }
  }

  console.log('ALL FONT FAMILIES:', [...allFontFamilies]);
  console.log('TOTAL IMAGE OPS:', totalImages);
  console.log('APPROX NUMBERED LINES:', totalQuestionStarts);
  console.log('FOUND HEADINGS (' + topicHeadings.length + '):');
  for (const h of topicHeadings) {
    console.log(`  p.${h.page}: ${h.line}`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
