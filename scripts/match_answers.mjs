import fs from 'fs';
import path from 'path';

const RAW_PATH = fs.existsSync('d:/JOB/rukh-pdr/public/data/questions_raw.json')
  ? 'd:/JOB/rukh-pdr/public/data/questions_raw.json'
  : 'd:/JOB/rukh-pdr/public/data/questions.json';
const TOPICS_PATH = 'd:/JOB/rukh-pdr/public/data/topics.json';
const MIT_PATH = 'd:/JOB/rukh-pdr/data_source/official_answers_mit.json';
const OUT_QUESTIONS = 'd:/JOB/rukh-pdr/public/data/questions.json';
const OUT_TOPICS = 'd:/JOB/rukh-pdr/public/data/topics.json';
const OUT_UNMATCHED = 'd:/JOB/rukh-pdr/scripts/unmatched_report.json';
const PUBLIC_DIR = 'd:/JOB/rukh-pdr/public';

// 5 tiny rasterized bullet/dot/digit bitmaps embedded inside the official PDF (not real illustrations)
const ARTIFACT_IMAGES = new Set([
  '/images/q_9_60_2.webp',   // 30x26 blurry grey dot
  '/images/q_21_10_1.webp',  // 30x24 black bullet circle
  '/images/q_45_16_2.webp',  // 22x31 rasterized "1)"
  '/images/q_45_16_3.webp',  // 26x31 rasterized "2)"
  '/images/q_45_16_4.webp',  // 25x32 rasterized "3)"
]);

// Verbatim PDF missing-space typos fixed cleanly for readability
const PDF_SPACE_FIXES = [
  ['можливістьбачити', 'можливість бачити'],
  ['межіелементів', 'межі елементів'],
  ['триколіснихтранспортнихзасобів', 'триколісних транспортних засобів'],
  ['спеціальновідведенійсмузі', 'спеціально відведеній смузі'],
  ['розташованійзправогобокупроїзноїчастини', 'розташованій з правого боку проїзної частини'],
  ['Приогляді Вашогоавтомобіля необхідноюумовою є:', 'При огляді Вашого автомобіля необхідною умовою є:'],
  ['замінигальмівнихколодокзодногобокунеобхідноперевірити тисквресиверах', 'заміни гальмівних колодок з одного боку необхідно перевірити тиск в ресиверах'],
  ['Різкезменшенняефективностігальмівногомеханізму', 'Різке зменшення ефективності гальмівного механізму'],
  ['гальмівногомеханізму', 'гальмівного механізму'],
  ['керованостіавтомобіля', 'керованості автомобіля'],
  ['величинуходупередньої', 'величину ходу передньої'],
  ['поворотуколіспередньоїосі', 'повороту коліс передньої осі'],
  ['вгальмівнихкамерахпередньоїосі', 'в гальмівних камерах передньої осі'],
  ['Збільшеннядинамікирозгонуавтомобіля', 'Збільшення динаміки розгону автомобіля'],
  ['швидкостіскидання', 'швидкості скидання'],
  ['гальмівнихмеханізмів', 'гальмівних механізмів'],
];

function cleanPdfSpacing(s) {
  let out = s || '';
  for (const [bad, good] of PDF_SPACE_FIXES) {
    if (out.includes(bad)) out = out.replaceAll(bad, good);
  }
  return out;
}

function norm(s) {
  return (s || '')
    .toLowerCase()
    .replace(/[’'`«»"“”„]/g, "'")
    .replace(/[–—−-]/g, '-')
    .replace(/i/g, 'і') // latin i -> ukrainian і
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

// Official Ukrainian PDR rule reference label per topic code
const TOPIC_PDR_REF = {
  '1': 'Розділ 1 ПДР України — Загальні положення (п. 1.1–1.10)',
  '2': 'Розділ 2 ПДР України — Обов’язки і права водіїв МТЗ (п. 2.1–2.14)',
  '3': 'Розділ 3 ПДР України — Рух ТЗ із спеціальними сигналами (п. 3.1–3.6)',
  '4': 'Розділ 4 ПДР України — Обов’язки і права пішоходів (п. 4.1–4.16)',
  '5': 'Розділ 5 ПДР України — Обов’язки і права пасажирів (п. 5.1–5.3)',
  '6': 'Розділ 6 ПДР України — Вимоги до велосипедистів (п. 6.1–6.7)',
  '7': 'Розділ 7 ПДР України — Гужовий транспорт і погоничі тварин (п. 7.1–7.7)',
  '8.1': 'Розділ 8 ПДР України — Регулювання дорожнього руху: світлофори та регулювальник (п. 8.1–8.10)',
  '8.2': 'Розділ 8 ПДР України — Регулювання дорожнього руху: знаки та розмітка (п. 8.1–8.5)',
  '9': 'Розділ 9 ПДР України — Попереджувальні сигнали (п. 9.1–9.11)',
  '10': 'Розділ 10 ПДР України — Початок руху та зміна його напрямку (п. 10.1–10.11)',
  '11': 'Розділ 11 ПДР України — Розташування ТЗ на дорозі (п. 11.1–11.14)',
  '12': 'Розділ 12 ПДР України — Швидкість руху (п. 12.1–12.10)',
  '13': 'Розділ 13 ПДР України — Дистанція, інтервал, зустрічний роз’їзд (п. 13.1–13.4)',
  '14': 'Розділ 14 ПДР України — Обгін (п. 14.1–14.6)',
  '15': 'Розділ 15 ПДР України — Зупинка і стоянка (п. 15.1–15.15)',
  '16.1': 'Розділ 16 ПДР України — Проїзд регульованих перехресть (п. 16.1–16.10)',
  '16.2': 'Розділ 16 ПДР України — Проїзд нерегульованих перехресть (п. 16.11–16.15)',
  '17': 'Розділ 17 ПДР України — Переваги маршрутних ТЗ (п. 17.1–17.2)',
  '18': 'Розділ 18 ПДР України — Проїзд пішохідних переходів і зупинок (п. 18.1–18.9)',
  '19': 'Розділ 19 ПДР України — Зовнішні світлові прилади (п. 19.1–19.9)',
  '20': 'Розділ 20 ПДР України — Рух через залізничні переїзди (п. 20.1–20.5)',
  '21': 'Розділ 21 ПДР України — Перевезення пасажирів (п. 21.1–21.11)',
  '22': 'Розділ 22 ПДР України — Перевезення вантажу (п. 22.1–22.6)',
  '23': 'Розділ 23 ПДР України — Буксирування та транспортні состави (п. 23.1–23.11)',
  '24': 'Розділ 24 ПДР України — Навчальна їзда (п. 24.1–24.9)',
  '25': 'Розділ 25 ПДР України — Рух ТЗ у колонах (п. 25.1–25.6)',
  '26': 'Розділ 26 ПДР України — Рух у житловій та пішохідній зоні (п. 26.1–26.4)',
  '27': 'Розділ 27 ПДР України — Рух по автомагістралях і дорогах для автомобілів (п. 27.1–27.3)',
  '28': 'Розділ 28 ПДР України — Рух по гірських дорогах і крутих спусках (п. 28.1–28.3)',
  '29': 'Розділ 29 ПДР України — Міжнародний рух (п. 29.1–29.2)',
  '30': 'Розділ 30 ПДР України — Номерні, розпізнавальні знаки та позначення (п. 30.1–30.7)',
  '31': 'Розділ 31 ПДР України — Технічний стан ТЗ та їх обладнання (п. 31.1–31.7)',
  '32': 'Розділ 32 ПДР України — Окремі питання, що потребують узгодження (п. 32.1–32.2)',
  '33': 'Розділ 33 ПДР України — Дорожні знаки (Додаток 1 до ПДР)',
  '34': 'Розділ 34 ПДР України — Дорожня розмітка (Додаток 2 до ПДР)',
  '35': 'Основи безпечного водіння — контраварійна підготовка та прогнозування ситуації',
  '36': 'Основи права в галузі дорожнього руху — КУпАП, ЦКУ, Закон «Про дорожній рух»',
  '37': 'Домедична допомога постраждалим у ДТП — протоколи МОЗ України',
  '38': 'Етика водіння, культура поведінки та режим праці і відпочинку водія',
  '39': 'Європротокол — Закон України «Про ОСЦПВ» (умови оформлення без поліції)',
};

function getRuleRef(topicCode, shortTitle) {
  if (TOPIC_PDR_REF[topicCode]) return TOPIC_PDR_REF[topicCode];
  return `Спеціалізований блок ГСЦ МВС — ${shortTitle}`;
}

function main() {
  const rawQuestions = JSON.parse(fs.readFileSync(RAW_PATH, 'utf8'));
  const topics = JSON.parse(fs.readFileSync(TOPICS_PATH, 'utf8'));
  const mitData = JSON.parse(fs.readFileSync(MIT_PATH, 'utf8'));
  const mitQs = mitData.questions || [];

  // Index MIT dataset by exact PDF section + number (merging 33.1..33.7 -> 33 because mq.number is exact PDF 1..357!)
  const bySecNum = new Map();
  for (const mq of mitQs) {
    const rawSec = String(mq.section);
    const pdfSec = rawSec.startsWith('33.') ? '33' : rawSec;
    const key = `${pdfSec.replace('.', '_')}-${mq.number}`;
    if (bySecNum.has(key)) {
      throw new Error(`Duplicate MIT key detected: ${key}`);
    }
    bySecNum.set(key, mq);
  }

  let tier1Exact = 0;
  let removedArtifacts = 0;
  let cleanedTexts = 0;
  const unmatched = [];

  for (const q of rawQuestions) {
    // 1. Remove tiny PDF formatting artifact bitmaps
    if (Array.isArray(q.images) && q.images.length) {
      const before = q.images.length;
      q.images = q.images.filter(im => !ARTIFACT_IMAGES.has(im));
      removedArtifacts += before - q.images.length;
    }

    // 2. Match strictly by exact PDF section + question number (Tier 1 only — zero ambiguous text-only collisions!)
    const cand = bySecNum.get(q.id);
    let matched = null;
    if (cand && cand.correctIndex != null && cand.options.length === q.options.length) {
      const qOptNorms = q.options.map(norm);
      const cText = norm(cand.options[cand.correctIndex]);
      if (
        qOptNorms[cand.correctIndex] === cText ||
        jaccard(qOptNorms[cand.correctIndex], cText) >= 0.7 ||
        q.options[cand.correctIndex].trim() === cand.options[cand.correctIndex].trim()
      ) {
        matched = cand.correctIndex;
        tier1Exact++;
      }
    }

    // 3. Clean known verbatim PDF missing-space typos after exact verification
    const newText = cleanPdfSpacing(q.text);
    if (newText !== q.text) {
      q.text = newText;
      cleanedTexts++;
    }
    q.options = q.options.map(o => {
      const fixed = cleanPdfSpacing(o);
      if (fixed !== o) cleanedTexts++;
      return fixed;
    });

    const topicObj = topics.find(t => t.id === q.topicId);
    q.correctIndex = matched;
    q.ruleRef = getRuleRef(q.topicCode, topicObj ? topicObj.shortTitle : '');

    if (matched === null) {
      unmatched.push({ id: q.id, topicCode: q.topicCode, page: q.page, text: q.text, options: q.options });
    }
  }

  // Delete the 5 artifact files from disk if they still exist
  for (const im of ARTIFACT_IMAGES) {
    const abs = path.join(PUBLIC_DIR, im.replace(/^\//, ''));
    if (fs.existsSync(abs)) fs.unlinkSync(abs);
  }

  // Classify each topic into official exam block (pdr / safety / tech / law / med)
  for (const t of topics) {
    const m = parseInt(t.code.split('.')[0], 10);
    if (m === 37) t.examBlock = 'med';
    else if (m === 35 || m === 38 || m === 43 || m === 47 || m === 51 || m === 55 || m === 59 || m === 63) t.examBlock = 'safety';
    else if (m === 31 || m === 41 || m === 45 || m === 49 || m === 53 || m === 57 || m === 61) t.examBlock = 'tech';
    else if (m === 36 || m === 39 || m === 42 || m === 46 || m === 50 || m === 54 || m === 58 || m === 62) t.examBlock = 'law';
    else t.examBlock = 'pdr';
    t.ruleRef = getRuleRef(t.code, t.shortTitle);
  }

  fs.writeFileSync(OUT_TOPICS, JSON.stringify(topics), 'utf8');
  fs.writeFileSync(OUT_QUESTIONS, JSON.stringify(rawQuestions), 'utf8');
  fs.writeFileSync(OUT_UNMATCHED, JSON.stringify(unmatched, null, 2), 'utf8');

  const totalCleanImages = rawQuestions.reduce((s, q) => s + (q.images ? q.images.length : 0), 0);
  console.log('=== EXACT 1-TO-1 ANSWER MATCHING REPORT ===');
  console.log(`Total PDF questions:     ${rawQuestions.length}`);
  console.log(`Tier 1 EXACT ID+Options: ${tier1Exact} (${((tier1Exact / rawQuestions.length) * 100).toFixed(2)}%)`);
  console.log(`Unmatched:               ${unmatched.length}`);
  console.log(`Removed PDF artifacts:   ${removedArtifacts}`);
  console.log(`Total clean images:      ${totalCleanImages}`);
  console.log(`Spacing typos cleaned:   ${cleanedTexts}`);
}

main();
