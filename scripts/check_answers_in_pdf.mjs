import fs from 'fs';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const PDF_PATH = 'd:/JOB/POLOTNO-NAKAZ_04_09_2025 (1).pdf';

async function main() {
  const data = new Uint8Array(fs.readFileSync(PDF_PATH));
  const pdf = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  const fonts = new Set();
  const colors = new Set();
  let totalAnnots = 0;
  let strokeOps = 0;

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    for (const it of tc.items) {
      if (it.str && it.str.trim()) fonts.add(it.fontName + ':' + (tc.styles[it.fontName]?.fontFamily || ''));
    }
    const annots = await page.getAnnotations();
    totalAnnots += annots.length;
    if (p <= 10 || p % 50 === 0) {
      const ops = await page.getOperatorList();
      for (let i = 0; i < ops.fnArray.length; i++) {
        const fn = ops.fnArray[i];
        if (fn === pdfjsLib.OPS.setFillRGBColor) colors.add(JSON.stringify(ops.argsArray[i]));
        if (fn === pdfjsLib.OPS.stroke || fn === pdfjsLib.OPS.constructPath) strokeOps++;
      }
    }
  }
  console.log('FONTS:', [...fonts]);
  console.log('COLORS (sampled):', [...colors]);
  console.log('TOTAL ANNOTATIONS:', totalAnnots);
  console.log('STROKE/PATH OPS (sampled):', strokeOps);
}
main().catch(e => { console.error(e); process.exit(1); });
