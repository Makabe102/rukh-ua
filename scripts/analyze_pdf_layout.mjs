import fs from 'fs';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const PDF_PATH = 'd:/JOB/POLOTNO-NAKAZ_04_09_2025 (1).pdf';

// Multiply 2D affine matrices [a, b, c, d, e, f]
function mul(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

async function getPageImages(page) {
  const ops = await page.getOperatorList();
  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const imgs = [];
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i];
    const args = ops.argsArray[i];
    if (fn === pdfjsLib.OPS.save) {
      stack.push(ctm.slice());
    } else if (fn === pdfjsLib.OPS.restore) {
      if (stack.length) ctm = stack.pop();
    } else if (fn === pdfjsLib.OPS.transform) {
      ctm = mul(ctm, args);
    } else if (fn === pdfjsLib.OPS.paintImageXObject || fn === pdfjsLib.OPS.paintInlineImageXObject) {
      // Image unit square [0,0]..[1,1] transformed by ctm
      const x0 = ctm[4];
      const y0 = ctm[5];
      const w = Math.hypot(ctm[0], ctm[1]);
      const h = Math.hypot(ctm[2], ctm[3]);
      imgs.push({
        name: args[0],
        x: Math.round(x0 * 10) / 10,
        yBottom: Math.round(y0 * 10) / 10,
        yTop: Math.round((y0 + h) * 10) / 10,
        w: Math.round(w * 10) / 10,
        h: Math.round(h * 10) / 10,
      });
    }
  }
  return imgs;
}

function getVisualLines(tc) {
  const rowMap = new Map();
  for (const it of tc.items) {
    if (!it.str) continue;
    const x = it.transform[4];
    const y = it.transform[5];
    const h = it.height || 0;
    // Skip top page number (monospace g_d0_f3 near y > 790)
    if (it.fontName === 'g_d0_f3' && y > 785) continue;
    const yKey = Math.round(y / 3) * 3;
    if (!rowMap.has(yKey)) rowMap.set(yKey, []);
    rowMap.get(yKey).push({ x, y, h, font: it.fontName, str: it.str });
  }
  const ys = [...rowMap.keys()].sort((a, b) => b - a);
  return ys.map(yKey => {
    const parts = rowMap.get(yKey).sort((a, b) => a.x - b.x);
    let text = '';
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (i > 0) {
        const prev = parts[i - 1];
        // Add space if needed
        if (!text.endsWith(' ') && !p.str.startsWith(' ') && (p.x - prev.x > 1)) {
          // pdfjs already emits space items, so only join directly unless missing
        }
      }
      text += p.str;
    }
    text = text.replace(/\s+/g, ' ').trim();
    const minX = Math.min(...parts.map(p => p.x));
    const maxX = Math.max(...parts.map(p => p.x));
    const boldCount = parts.filter(p => p.font === 'g_d0_f1' && p.str.trim()).length;
    const regCount = parts.filter(p => p.font === 'g_d0_f2' && p.str.trim()).length;
    return { y: yKey, minX: Math.round(minX), maxX: Math.round(maxX), isBold: boldCount >= regCount, text };
  }).filter(l => l.text.length > 0);
}

async function main() {
  const data = new Uint8Array(fs.readFileSync(PDF_PATH));
  const pdf = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;

  // Find ALL bold centered / uppercase topic headers
  const headers = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const lines = getVisualLines(tc);
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      // Check if line is bold and starts with "<1..63>." and text after dot is ALL UPPERCASE (at least 3 uppercase cyrillic letters)
      const m = l.text.match(/^(\d{1,2})\.\s*(.+)$/);
      if (l.isBold && m) {
        const rest = m[2];
        const letters = rest.replace(/[^А-ЯІЇЄҐа-яіїєґA-Za-z]/g, '');
        if (letters.length >= 3 && letters === letters.toUpperCase()) {
          // Check continuation lines that are also bold ALL UPPERCASE and don't start with a question number
          let fullTitle = l.text;
          let j = i + 1;
          while (j < lines.length) {
            const nxt = lines[j];
            const nLetters = nxt.text.replace(/[^А-ЯІЇЄҐа-яіїєґA-Za-z]/g, '');
            if (nxt.isBold && nLetters.length >= 2 && nLetters === nLetters.toUpperCase() && !/^\d+\./.test(nxt.text)) {
              fullTitle += ' ' + nxt.text;
              j++;
            } else {
              break;
            }
          }
          headers.push({ num: parseInt(m[1], 10), page: p, y: l.y, minX: l.minX, title: fullTitle });
        }
      }
    }
  }

  console.log('DETECTED TOPIC HEADERS:', headers.length);
  for (const h of headers) {
    console.log(`  [${String(h.num).padStart(2, '0')}] p.${String(h.page).padStart(3, ' ')} x=${h.minX} y=${h.y} :: ${h.title}`);
  }

  // Spot check image coordinates on pages 1, 3, 266, 267
  for (const p of [1, 3, 266, 267]) {
    const page = await pdf.getPage(p);
    const imgs = await getPageImages(page);
    const lines = getVisualLines(await page.getTextContent());
    console.log(`\n=== LAYOUT CHECK PAGE ${p} ===`);
    console.log('IMAGES:', JSON.stringify(imgs));
    for (const l of lines) {
      console.log(`  y=${l.y} x=${l.minX} ${l.isBold ? 'B' : 'R'}: ${l.text.slice(0, 90)}`);
    }
  }
}

main().catch(e => { console.error(e); process.exit(1); });
