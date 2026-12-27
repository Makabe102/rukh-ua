import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const PDF_PATH = 'd:/JOB/POLOTNO-NAKAZ_04_09_2025 (1).pdf';
const OUT_DATA_DIR = 'd:/JOB/rukh-pdr/public/data';
const OUT_IMG_DIR = 'd:/JOB/rukh-pdr/public/images';

fs.mkdirSync(OUT_DATA_DIR, { recursive: true });
fs.mkdirSync(OUT_IMG_DIR, { recursive: true });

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

function getObjAsync(objs, name) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timeout getting obj ' + name)), 5000);
    try {
      objs.get(name, (val) => {
        clearTimeout(timer);
        resolve(val);
      });
    } catch (e) {
      clearTimeout(timer);
      reject(e);
    }
  });
}

async function saveImageObj(imgObj, outPath) {
  if (!imgObj || !imgObj.data || !imgObj.width || !imgObj.height) return false;
  const { width, height, data, kind } = imgObj;
  let rawBuf;
  let channels;

  if (kind === 3 || data.length === width * height * 4) {
    rawBuf = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    channels = 4;
  } else if (kind === 2 || data.length === width * height * 3) {
    rawBuf = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    channels = 3;
  } else if (kind === 1) {
    // 1bpp grayscale -> expand to 1-channel 8-bit
    const out = Buffer.alloc(width * height);
    const rowBytes = Math.ceil(width / 8);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const byteVal = data[y * rowBytes + (x >> 3)];
        const bit = (byteVal >> (7 - (x & 7))) & 1;
        out[y * width + x] = bit ? 255 : 0;
      }
    }
    rawBuf = out;
    channels = 1;
  } else if (data.length === width * height) {
    rawBuf = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    channels = 1;
  } else {
    console.warn(`Unknown image format w=${width} h=${height} len=${data.length} kind=${kind}`);
    return false;
  }

  await sharp(rawBuf, { raw: { width, height, channels } })
    .webp({ quality: 86, effort: 4 })
    .toFile(outPath);
  return true;
}

function getVisualLines(tc) {
  const rowMap = new Map();
  for (const it of tc.items) {
    if (!it.str) continue;
    const x = it.transform[4];
    const y = it.transform[5];
    // Skip page number header (monospace g_d0_f3 near top of page)
    if (it.fontName === 'g_d0_f3' && y > 780) continue;
    const yKey = Math.round(y / 3) * 3;
    if (!rowMap.has(yKey)) rowMap.set(yKey, []);
    rowMap.get(yKey).push({ x, y, w: it.width || 0, font: it.fontName, str: it.str });
  }
  const ys = [...rowMap.keys()].sort((a, b) => b - a);
  return ys.map(yKey => {
    const parts = rowMap.get(yKey).sort((a, b) => a.x - b.x);
    let text = '';
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (i > 0) {
        const prev = parts[i - 1];
        const gap = p.x - (prev.x + prev.w);
        if (gap > 2.0 && !text.endsWith(' ') && !p.str.startsWith(' ')) {
          text += ' ';
        }
      }
      text += p.str;
    }
    text = text.replace(/\s+/g, ' ').trim();
    const minX = Math.min(...parts.map(p => p.x));
    const boldChars = parts.filter(p => p.font === 'g_d0_f1').reduce((s, p) => s + p.str.trim().length, 0);
    const regChars = parts.filter(p => p.font === 'g_d0_f2').reduce((s, p) => s + p.str.trim().length, 0);
    return {
      type: 'line',
      y: yKey,
      minX: Math.round(minX),
      isBold: boldChars >= regChars,
      text,
    };
  }).filter(l => l.text.length > 0);
}

function isAllCapsUkrainian(str) {
  const letters = str.replace(/[^А-ЯІЇЄҐа-яіїєґA-Za-z]/g, '');
  return letters.length >= 2 && letters === letters.toUpperCase();
}

// Category mapping per official GSC MVS structure (topics 1-39 common, 40-63 category-specific)
function getTopicCategories(topicCode) {
  const major = parseInt(topicCode.split('.')[0], 10);
  if (major <= 39) return ['A1', 'A', 'B1', 'B', 'C1', 'C', 'D1', 'D', 'BE', 'C1E', 'CE', 'D1E', 'DE', 'T'];
  if (major >= 40 && major <= 43) return ['A1', 'A'];
  if (major >= 44 && major <= 47) return ['B1', 'B'];
  if (major >= 48 && major <= 51) return ['C1', 'C'];
  if (major >= 52 && major <= 55) return ['D1', 'D'];
  if (major >= 56 && major <= 59) return ['BE', 'C1E', 'CE', 'D1E', 'DE'];
  if (major >= 60 && major <= 63) return ['T'];
  return ['B'];
}

function cleanTopicTitle(raw) {
  return raw
    .replace(/^(\d+(?:\.\d+)?)\.\s*/, '$1. ')
    .replace(/ЩОДОКАТЕГОРІЙD1/g, 'ЩОДО КАТЕГОРІЙ D1')
    .replace(/БУДОВА И ТЕРМІНИ/g, 'БУДОВА І ТЕРМІНИ')
    .replace(/C1,C/g, 'C1, C')
    .replace(/\s+/g, ' ')
    .trim();
}

async function main() {
  const data = new Uint8Array(fs.readFileSync(PDF_PATH));
  const pdf = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  console.log(`Loaded PDF: ${pdf.numPages} pages`);

  const topics = [];
  const questions = [];
  let currentTopic = null;
  let currentQuestion = null;
  let currentOptionIdx = -1;
  let inTopicHeader = false;
  let imgCounter = 0;
  let imagesBetweenOptions = 0;
  let savedImages = 0;
  let failedImages = 0;

  // Track exact global document title lines on page 1 to skip them
  const SKIP_P1_TEXTS = [
    'Тестові питання до екзаменаційних білетів для складання теоретичного',
    'іспиту для отримання права на керування транспортними засобами',
    'відповідної категорії',
  ];

  function finalizeQuestion() {
    if (!currentQuestion) return;
    currentQuestion.text = currentQuestion.text.replace(/\s+/g, ' ').trim();
    currentQuestion.options = currentQuestion.options.map(o => o.replace(/\s+/g, ' ').trim());
    if (currentQuestion.options.length > 0) {
      questions.push(currentQuestion);
      if (currentTopic) currentTopic.questionCount++;
    } else {
      console.warn(`WARNING: Question with 0 options skipped: [${currentQuestion.topicCode} #${currentQuestion.num}] ${currentQuestion.text.slice(0, 80)}`);
    }
    currentQuestion = null;
    currentOptionIdx = -1;
  }

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const lines = getVisualLines(tc);

    // Extract images and their Y positions from operator list
    const ops = await page.getOperatorList();
    let ctm = [1, 0, 0, 1, 0, 0];
    const stack = [];
    const pageImgs = [];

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
        const x0 = ctm[4];
        const y0 = ctm[5];
        const w = Math.hypot(ctm[0], ctm[1]);
        const h = Math.hypot(ctm[2], ctm[3]);
        // Sort images by their top Y coordinate (slightly below the text above them)
        pageImgs.push({
          type: 'image',
          page: p,
          name: args[0],
          inlineData: fn === pdfjsLib.OPS.paintInlineImageXObject ? args[0] : null,
          y: y0 + h / 2,
          yTop: y0 + h,
          yBottom: y0,
          x: x0,
          w,
          h,
        });
      }
    }

    // Merge lines and images sorted top-to-bottom (y descending, then x ascending for side-by-side images)
    const events = [...lines, ...pageImgs].sort((a, b) => {
      if (Math.abs(b.y - a.y) > 4) return b.y - a.y;
      return (a.x ?? a.minX ?? 0) - (b.x ?? b.minX ?? 0);
    });

    for (const ev of events) {
      if (ev.type === 'image') {
        if (!currentQuestion) {
          console.warn(`Orphan image on p.${p} before any question`);
          continue;
        }
        if (currentOptionIdx >= 0) {
          imagesBetweenOptions++;
        }
        imgCounter++;
        const imgId = `q_${currentTopic.code.replace('.', '_')}_${currentQuestion.num}_${currentQuestion.images.length + 1}.webp`;
        const outPath = path.join(OUT_IMG_DIR, imgId);
        if (fs.existsSync(outPath)) {
          currentQuestion.images.push(`/images/${imgId}`);
          savedImages++;
          continue;
        }
        try {
          const imgObj = ev.inlineData && ev.inlineData.data
            ? ev.inlineData
            : await getObjAsync(page.objs, ev.name);
          const ok = await saveImageObj(imgObj, outPath);
          if (ok) {
            currentQuestion.images.push(`/images/${imgId}`);
            savedImages++;
          } else {
            failedImages++;
          }
        } catch (err) {
          // Try commonObjs fallback
          try {
            const imgObj = await getObjAsync(page.commonObjs, ev.name);
            const ok = await saveImageObj(imgObj, outPath);
            if (ok) {
              currentQuestion.images.push(`/images/${imgId}`);
              savedImages++;
            } else {
              failedImages++;
            }
          } catch (err2) {
            failedImages++;
            console.warn(`Failed to extract image ${ev.name} on p.${p}: ${err2.message}`);
          }
        }
        continue;
      }

      // Text line event
      const txt = ev.text;
      if (p === 1 && SKIP_P1_TEXTS.includes(txt)) continue;

      // 1. Check if continuing a multi-line topic header
      if (inTopicHeader && ev.isBold && isAllCapsUkrainian(txt) && !/^\d+\./.test(txt)) {
        currentTopic.title = cleanTopicTitle(currentTopic.title + ' ' + txt);
        continue;
      } else {
        inTopicHeader = false;
      }

      // 2. Check for NEW topic header: Bold, starts with "1." .. "63." (or "8.1.", "16.2."), rest is ALL CAPS Ukrainian
      const topicMatch = txt.match(/^(\d{1,2}(?:\.\d)?)\.\s*(.+)$/);
      if (ev.isBold && topicMatch && isAllCapsUkrainian(topicMatch[2])) {
        const code = topicMatch[1];
        const major = parseInt(code.split('.')[0], 10);
        // Make sure it's a real topic number (1..63) and not a short all-caps answer/question
        if (major >= 1 && major <= 63 && topicMatch[2].replace(/[^А-ЯІЇЄҐA-Z]/g, '').length >= 4) {
          finalizeQuestion();
          const topicObj = {
            id: topics.length + 1,
            code,
            title: cleanTopicTitle(txt),
            shortTitle: cleanTopicTitle(txt).replace(/^\d+(?:\.\d+)?\.\s*/, ''),
            categories: getTopicCategories(code),
            page: p,
            questionCount: 0,
          };
          topics.push(topicObj);
          currentTopic = topicObj;
          inTopicHeader = true;
          continue;
        }
      }

      // 3. Check for NEW question: Bold, starts with "<num>." (allow optional space for typos like "6.Що" or "55.Водіям")
      const qMatch = txt.match(/^(\d{1,3})\.\s*(.+)$/);
      if (ev.isBold && qMatch && currentTopic) {
        const qNum = parseInt(qMatch[1], 10);
        const qBody = qMatch[2].trim();
        // Guard against decimal numbers like "1.10" or "2.5"
        const looksLikeQuestionStart = !/^\d/.test(qBody) && /[А-ЯІЇЄҐA-Z«"“]/.test(qBody[0] || '');
        const expectedNext = currentQuestion ? currentQuestion.num + 1 : 1;
        if (looksLikeQuestionStart && (!currentQuestion || currentOptionIdx >= 0 || qNum === expectedNext || qNum === 1)) {
          finalizeQuestion();
          currentQuestion = {
            id: `${currentTopic.code.replace('.', '_')}-${qNum}`,
            topicId: currentTopic.id,
            topicCode: currentTopic.code,
            num: qNum,
            page: p,
            text: qBody,
            images: [],
            options: [],
            correctIndex: null,
            categories: currentTopic.categories,
          };
          currentOptionIdx = -1;
          continue;
        }
      }

      // 4. Check for answer option: Regular starting with "1) " .. "6) " or "1. " .. "6. "
      const optMatch = txt.match(/^([1-6])[).]\s*(.*)$/);
      if (optMatch && currentQuestion && !ev.isBold) {
        const optNum = parseInt(optMatch[1], 10);
        if (optNum === currentQuestion.options.length + 1) {
          currentQuestion.options.push(optMatch[2].replace(/»\.$/, '').trim());
          currentOptionIdx = currentQuestion.options.length - 1;
          continue;
        }
      }

      // 4b. Special case in PDF (e.g. Topic 45 #16 p.446) where unnumbered regular option sentences follow a bold question ending with ":"
      if (currentQuestion && !ev.isBold && currentOptionIdx === -1 && currentQuestion.text.trim().endsWith(':') && /^[А-ЯІЇЄҐA-Z]/.test(txt) && txt.endsWith('.')) {
        currentQuestion.options.push(txt);
        continue;
      }
      if (currentQuestion && !ev.isBold && currentOptionIdx === -1 && currentQuestion.options.length > 0 && /^[А-ЯІЇЄҐA-Z]/.test(txt) && txt.endsWith('.')) {
        currentQuestion.options.push(txt);
        continue;
      }

      // 5. Continuation line
      if (currentQuestion) {
        if (currentOptionIdx >= 0 && !ev.isBold) {
          currentQuestion.options[currentOptionIdx] += ' ' + txt;
        } else if (ev.isBold && currentOptionIdx === -1) {
          currentQuestion.text += ' ' + txt;
        } else if (!ev.isBold && currentOptionIdx === -1) {
          // Rare case: question stem continuation in regular font or unnumbered text
          currentQuestion.text += ' ' + txt;
        } else {
          // Rare bold continuation inside an option
          currentQuestion.options[currentOptionIdx] += ' ' + txt;
        }
      }
    }

    // Free page resources so RAM stays low across 539 pages
    page.cleanup();
    if (p % 100 === 0 || p === pdf.numPages) {
      console.log(`Progress: page ${p}/${pdf.numPages} | topics=${topics.length} | questions=${questions.length} | imgs=${savedImages}`);
    }
  }

  finalizeQuestion();

  // Quality audit
  const anomalies = [];
  for (const q of questions) {
    if (q.options.length < 2) anomalies.push(`Few options (${q.options.length}): ${q.id} p.${q.page}`);
    if (q.text.length < 8) anomalies.push(`Short text: ${q.id} p.${q.page} "${q.text}"`);
  }
  // Check sequential numbering gaps inside each topic
  const byTopic = new Map();
  for (const q of questions) {
    if (!byTopic.has(q.topicCode)) byTopic.set(q.topicCode, []);
    byTopic.get(q.topicCode).push(q.num);
  }
  let gapCount = 0;
  for (const [code, nums] of byTopic.entries()) {
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] !== i + 1) {
        gapCount++;
        if (gapCount <= 20) anomalies.push(`Numbering mismatch in topic ${code}: index ${i} has num=${nums[i]} (expected ${i + 1})`);
        break;
      }
    }
  }

  fs.writeFileSync(path.join(OUT_DATA_DIR, 'topics.json'), JSON.stringify(topics, null, 2), 'utf8');
  fs.writeFileSync(path.join(OUT_DATA_DIR, 'questions_raw.json'), JSON.stringify(questions, null, 2), 'utf8');

  console.log('\n=== EXTRACTION COMPLETE ===');
  console.log(`Topics extracted:    ${topics.length}`);
  console.log(`Questions extracted: ${questions.length}`);
  console.log(`Images saved:        ${savedImages} (failed=${failedImages}, betweenOptions=${imagesBetweenOptions})`);
  console.log(`Anomalies found:     ${anomalies.length}`);
  for (const a of anomalies.slice(0, 30)) console.log('  !', a);
}

main().catch(e => { console.error(e); process.exit(1); });
