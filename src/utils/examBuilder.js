import { DRIVING_CATEGORIES, filterQuestionsForCategory } from '../data/pdrReference.js';

function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickN(pool, n, usedIds) {
  const avail = shuffle(pool).filter((q) => !usedIds.has(q.id));
  const picked = avail.slice(0, n);
  picked.forEach((q) => usedIds.add(q.id));
  return picked;
}

export function formatPct(val) {
  const num = Number(val) || 0;
  if (Math.abs(num - Math.round(num)) < 0.05) return `${Math.round(num)}%`;
  return `${num.toFixed(1)}%`;
}

/**
 * Official GSC MVS Exam Distribution (20 questions, 20:00, max 2 errors)
 * Strictly restricted to questions valid for the selected driving category:
 * - General sections 1-39 + ONLY that category's 4 special blocks (e.g. 44-47 for B1/B).
 *   10 questions: ПДР rules, signs & markings (topics 1-30, 32-34)
 *    4 questions: Safe driving, ethics, law, Europrotocol & category law/safety
 *    4 questions: Vehicle construction, tech (31) & category general/construction blocks
 *    2 questions: First Aid (topic 37)
 */
export function buildOfficialExam(allQuestions, categoryId, count = 20) {
  const catQs = filterQuestionsForCategory(allQuestions, categoryId);
  const catMeta = DRIVING_CATEGORIES.find((c) => c.id === categoryId) || DRIVING_CATEGORIES[1];
  const [catGenTopic, catTechTopic, catLawTopic, catSafetyTopic] = catMeta.extraTopics || [];
  const used = new Set();

  const pdrPool = catQs.filter((q) => {
    const m = parseInt(q.topicCode.split('.')[0], 10);
    return m >= 1 && m <= 34 && m !== 31;
  });
  const safetyPool = catQs.filter((q) => {
    const m = parseInt(q.topicCode.split('.')[0], 10);
    return (
      m === 35 ||
      m === 36 ||
      m === 38 ||
      m === 39 ||
      m === catLawTopic ||
      m === catSafetyTopic
    );
  });
  const techPool = catQs.filter((q) => {
    const m = parseInt(q.topicCode.split('.')[0], 10);
    return m === 31 || m === catGenTopic || m === catTechTopic;
  });
  const medPool = catQs.filter((q) => q.topicCode === '37');

  const scale = count / 20;
  const nPdr = Math.round(10 * scale);
  const nSafety = Math.round(4 * scale);
  const nTech = Math.round(4 * scale);
  const nMed = Math.max(1, count - nPdr - nSafety - nTech);

  let selected = [
    ...pickN(pdrPool, nPdr, used),
    ...pickN(safetyPool, nSafety, used),
    ...pickN(techPool, nTech, used),
    ...pickN(medPool, nMed, used),
  ];

  if (selected.length < count) {
    selected = [...selected, ...pickN(catQs, count - selected.length, used)];
  }
  return shuffle(selected).slice(0, count);
}

/**
 * Smart Adaptive Mix: prioritizes lastWrong -> low accuracy -> unseen -> oldest seen
 * Strictly scoped to the selected category's official question bank.
 */
export function buildSmartAdaptiveMix(allQuestions, categoryId, progress, count = 20) {
  const catQs = filterQuestionsForCategory(allQuestions, categoryId);
  const scored = catQs.map((q) => {
    const p = progress[q.id];
    let priority = 50 + Math.random() * 15;
    if (!p || p.attempts === 0) {
      priority = 72 + Math.random() * 18;
    } else if (p.lastWrong) {
      priority = 115 + p.wrong * 10 + Math.random() * 12;
    } else {
      const acc = p.correct / p.attempts;
      priority = (1 - acc) * 90 + Math.random() * 14;
    }
    return { q, priority };
  });
  scored.sort((a, b) => b.priority - a.priority);
  return scored.slice(0, count).map((s) => s.q);
}

/**
 * Strict Category Readiness System (0% – 100%):
 * 1. Only questions belonging to the selected driving category (`catQs`) are counted.
 * 2. Question Mastery Share (max 80%):
 *    - A question counts ONLY if its MOST RECENT answer was CORRECT (`attempts > 0 && !lastWrong && correct > 0`).
 *    - If a previously-correct question is later answered incorrectly (`lastWrong === true`),
 *      it is immediately excluded from mastery until answered correctly again.
 *    - 100% of category questions currently mastered = exact 80% (never reaches 80% with even 1 unmastered/wrong question).
 * 3. Consecutive Exam Pass Bonus (+20%):
 *    - Passing the Official GSC Exam (`mode === 'exam'`) for this category 3 times IN A ROW
 *      adds +20% (bringing full mastery + 3 consecutive passed exams to 100%).
 *    - Failing an official exam resets the consecutive pass streak to 0 (and removes the +20% bonus until 3 consecutive passes).
 */
export function computeCategoryTelemetry(allQuestions, topics, categoryId, progress, examHistory) {
  const catQs = filterQuestionsForCategory(allQuestions, categoryId);
  const total = catQs.length;
  let solved = 0;
  let mastered = 0;
  let mistakes = 0;
  let bookmarks = 0;
  let totalAttempts = 0;
  let totalCorrect = 0;

  for (const q of catQs) {
    const p = progress[q.id];
    if (!p) continue;
    if (p.bookmarked) bookmarks++;
    if (p.attempts > 0) {
      solved++;
      totalAttempts += p.attempts;
      totalCorrect += p.correct;
      // Strict last-answer rule: only currently-correct questions count toward readiness
      if (p.lastWrong) {
        mistakes++;
      } else if (p.correct > 0) {
        mastered++;
      }
    }
  }

  const coveragePct = total > 0 ? Math.round((solved / total) * 100) : 0;
  const accuracyPct = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  // Part 1: Up to 80% from currently-mastered questions of this exact category
  const rawQuestionsPct = total > 0 ? (mastered / total) * 80 : 0;
  const questionsPct =
    total > 0 && mastered === total
      ? 80
      : Math.min(79.9, Math.floor(rawQuestionsPct * 10) / 10);

  // Part 2: +20% bonus ONLY when Official GSC Exam for this category is passed 3 times IN A ROW
  const catOfficialExams = examHistory.filter(
    (e) => e.category === categoryId && e.mode === 'exam'
  );
  let examPassStreak = 0;
  for (const ex of catOfficialExams) {
    if (ex.passed) examPassStreak++;
    else break;
  }
  const examBonusUnlocked = examPassStreak >= 3;
  const examBonusPct = examBonusUnlocked ? 20 : 0;

  const readinessPct = Math.min(100, Math.round((questionsPct + examBonusPct) * 10) / 10);

  const recentExams = catOfficialExams.slice(0, 5);

  return {
    total,
    solved,
    mastered,
    mistakes,
    bookmarks,
    coveragePct,
    accuracyPct,
    questionsPct,
    questionsPctDisplay: formatPct(questionsPct),
    examPassStreak,
    examStreakTarget: 3,
    examBonusUnlocked,
    examBonusPct,
    readinessPct,
    readinessDisplay: formatPct(readinessPct),
    recentExamsCount: recentExams.length,
    recentExamsPassed: recentExams.filter((e) => e.passed).length,
  };
}

export function formatTimeMMSS(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
