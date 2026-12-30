import fs from 'node:fs';
import path from 'node:path';
import { SEO_GUIDE_LIST } from '../src/data/seoGuides.js';

const ORIGIN = 'https://rukh-pdr.vercel.app';
const DIST_DIR = path.resolve('dist');
const PUBLIC_DIR = path.resolve('public');
const TODAY = '2026-12-30';

const baseHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
const topics = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'data/topics.json'), 'utf8'));
const rawQs = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'data/questions.json'), 'utf8'));
const questions = Array.isArray(rawQs) ? rawQs : rawQs.questions || [];

const esc = (s = '') =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const topicSlug = (code) => String(code || '').trim().replace(/\./g, '-').toLowerCase();

const CATEGORIES = [
  {
    id: 'A',
    code: 'A1/A',
    name: 'Мопеди та мотоцикли',
    age: 'з 16 років',
    codes: ['A1', 'A'],
    title: 'Тести ПДР категорія A1, A (мотоцикли і мопеди) онлайн безкоштовно | РУХ ПДР',
    h1: 'Тести ПДР України — Категорія A1, A (Мото)',
    description:
      'Безкоштовні тести ПДР України для категорій A1 та A (мопеди й мотоцикли): актуальні питання ГСЦ МВС, симулятор іспиту (20 хв, до 2 помилок), тренажер регулювальника та шпаргалка.',
  },
  {
    id: 'B',
    code: 'B1/B',
    name: 'Легкові автомобілі до 3,5 т',
    age: 'з 18 років',
    codes: ['B1', 'B'],
    title: 'Тести ПДР категорія B, B1 (легкові авто) онлайн безкоштовно | РУХ ПДР',
    h1: 'Тести ПДР України — Категорія B1, B (Легкові авто)',
    description:
      'Найпопулярніші тести ПДР України категорії B та B1: актуальні питання ГСЦ МВС, реалістичний симулятор іспиту як у ГСЦ (20 пит., 20 хв), робота над помилками та шпаргалка.',
  },
  {
    id: 'C',
    code: 'C1/C',
    name: 'Вантажні автомобілі понад 3,5 т',
    age: 'з 18 років',
    codes: ['C1', 'C'],
    title: 'Тести ПДР категорія C1, C (вантажні авто) онлайн безкоштовно | РУХ ПДР',
    h1: 'Тести ПДР України — Категорія C1, C (Вантажні авто)',
    description:
      'Тести ПДР України для категорій C1 та C (вантажівки понад 3,5 т): повна база питань ГСЦ МВС, спецблок будови та безпеки вантажівок і симулятор іспиту онлайн.',
  },
  {
    id: 'D',
    code: 'D1/D',
    name: 'Автобуси та пасажирські перевезення',
    age: 'з 21 року',
    codes: ['D1', 'D'],
    title: 'Тести ПДР категорія D1, D (автобуси) онлайн безкоштовно | РУХ ПДР',
    h1: 'Тести ПДР України — Категорія D1, D (Автобуси)',
    description:
      'Безкоштовні тести ПДР України для категорій D1 та D (пасажирські перевезення, автобуси): актуальні питання ГСЦ МВС, таймер 20 хв та робота над помилками.',
  },
  {
    id: 'E',
    code: 'BE/CE/DE',
    name: 'Автопоїзди та важкі причепи',
    age: 'з 19 / 21 року',
    codes: ['BE', 'C1E', 'CE', 'D1E', 'DE'],
    title: 'Тести ПДР категорії BE, CE, DE (причепи) онлайн безкоштовно | РУХ ПДР',
    h1: 'Тести ПДР України — Категорії BE, C1E, CE, D1E, DE (Причепи)',
    description:
      'Онлайн-тренажер тестів ПДР України для категорій BE, C1E, CE, D1E, DE (автопоїзди та причепи понад 750 кг): актуальна база питань ГСЦ МВС і симулятор іспиту.',
  },
  {
    id: 'T',
    code: 'T',
    name: 'Трамваї та тролейбуси',
    age: 'з 21 року',
    codes: ['T'],
    title: 'Тести ПДР категорія T (трамваї та тролейбуси) онлайн безкоштовно | РУХ ПДР',
    h1: 'Тести ПДР України — Категорія T (Трамваї та тролейбуси)',
    description:
      'Тести ПДР України для водіїв трамваїв і тролейбусів (категорія T): актуальні питання ГСЦ МВС, тренажер регулювальника для трамваїв і симулятор іспиту.',
  },
];

function renderPageHtml({ routePath, title, description, jsonLd, bodyHtml }) {
  const canonicalUrl = `${ORIGIN}${routePath}`;
  let html = baseHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${esc(description)}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"[\s\S]*?\/>/,
    `<link rel="canonical" href="${esc(canonicalUrl)}" />`
  );
  html = html.replace(
    /<link\s+rel="alternate"\s+hreflang="uk-UA"[\s\S]*?\/>/,
    `<link rel="alternate" hreflang="uk-UA" href="${esc(canonicalUrl)}" />`
  );
  html = html.replace(
    /<link\s+rel="alternate"\s+hreflang="x-default"[\s\S]*?\/>/,
    `<link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"[\s\S]*?\/>/,
    `<meta property="og:url" content="${esc(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    `<meta property="og:title" content="${esc(title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${esc(description)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/,
    `<meta name="twitter:title" content="${esc(title)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta name="twitter:description" content="${esc(description)}" />`
  );

  if (jsonLd) {
    html = html.replace(
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script type="application/ld+json">\n${JSON.stringify(jsonLd)}\n    </script>`
    );
  }

  html = html.replace(
    /<div id="root">[\s\S]*?<\/div>\s*<script type="module"/,
    `<div id="root">\n      ${bodyHtml}\n    </div>\n    <script type="module"`
  );

  const relDir = routePath.replace(/^\/+/, '');
  const outFile = relDir ? path.join(DIST_DIR, relDir, 'index.html') : path.join(DIST_DIR, 'index.html');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html, 'utf8');
}

const sitemapEntries = [];
const addSitemap = (routePath, changefreq, priority) => {
  sitemapEntries.push({ loc: `${ORIGIN}${routePath}`, lastmod: TODAY, changefreq, priority });
};

// 1. Homepage (already richly structured in index.html; just register in sitemap)
addSitemap('/', 'weekly', '1.0');

// 2. Core Tool & Legal Static Pages
const CORE_PAGES = [
  {
    path: '/topics',
    priority: '0.9',
    changefreq: 'weekly',
    title: 'Теми ПДР України (65 розділів, 2 332 питання) — Тести онлайн | РУХ ПДР',
    h1: 'Усі 65 тем ПДР України — Тести по розділах онлайн',
    description:
      'Повний перелік 65 розділів Правил дорожнього руху України для підготовки до іспиту: дорожні знаки, перехрестя, зупинка і стоянка, обгін, швидкість, медицина та спецблоки A–T.',
    body: `<main style="max-width:960px;margin:0 auto;padding:40px 20px;font-family:Manrope,system-ui,sans-serif;color:#f8fafc;">
      <h1>Усі 65 тем ПДР України — Тести по розділах онлайн</h1>
      <p>Вивчайте Правила дорожнього руху України послідовно тема за темою: ${questions.length} актуальних питань з відкритих матеріалів ГСЦ МВС.</p>
      <ul>${topics
        .map((t) => `<li><a href="/tema/${topicSlug(t.code)}">Тема ${esc(t.code)}: ${esc(t.shortTitle)} (${t.questionCount} питань)</a></li>`)
        .join('')}</ul>
    </main>`,
  },
  {
    path: '/regulator',
    priority: '0.9',
    changefreq: 'monthly',
    title: 'Тренажер регулювальника ПДР України (п. 8.8) — Жести й тест | РУХ ПДР',
    h1: 'Інтерактивний тренажер регулювальника ПДР України (п. 8.8)',
    description:
      'Вивчіть усі жести регулювальника за 3 хвилини: інтерактивне перемикання 3 сигналів і 4 сторін під’їзду, дозволені напрямки для авто та трамваїв, ілюстрації й тест із 12 питань.',
    body: `<main style="max-width:960px;margin:0 auto;padding:40px 20px;font-family:Manrope,system-ui,sans-serif;color:#f8fafc;">
      <h1>Інтерактивний тренажер регулювальника ПДР України (п. 8.8)</h1>
      <p>Перемикайте жести регулювальника (руки в сторони або опущені, права рука витягнута вперед, рука піднята вгору) та сторони під’їзду — миттєво бачите дозволені напрямки для автомобілів, трамваїв і пішоходів.</p>
      <nav><a href="/">Головна</a> · <a href="/tema/8-1">Тема 8.1 (Регулювання руху)</a> · <a href="/cheatsheet">Шпаргалка ПДР</a></nav>
    </main>`,
  },
  {
    path: '/cheatsheet',
    priority: '0.9',
    changefreq: 'monthly',
    title: 'Шпаргалка ПДР України: швидкості, зупинка, штрафи — 5 хв до іспиту | РУХ ПДР',
    h1: 'Шпаргалка ПДР України «Ключові цифри» — 5 хв до іспиту',
    description:
      'Усі числові норми ПДР України в одній таблиці: обмеження швидкості (20, 50, 90, 110, 130 км/год), метри зупинки й стоянки (10 м, 30 м, 50 м), протектор шин, медицина та Європротокол.',
    body: `<main style="max-width:960px;margin:0 auto;padding:40px 20px;font-family:Manrope,system-ui,sans-serif;color:#f8fafc;">
      <h1>Шпаргалка ПДР України «Ключові цифри» — 5 хв до іспиту</h1>
      <p>Найважливіші цифри перед теоретичним іспитом: швидкість у населеному пункті 50 км/год, житлова зона 20 км/год, поза містом 90 км/год, автомагістраль 130 км/год, мінімальна глибина протектора легкових шин 1,6 мм, повторна спроба іспиту через 10 днів.</p>
      <nav><a href="/">Головна</a> · <a href="/topics">Теми ПДР</a> · <a href="/regulator">Регулювальник</a></nav>
    </main>`,
  },
  {
    path: '/search',
    priority: '0.8',
    changefreq: 'monthly',
    title: 'Пошук питань ПДР України за ключовим словом — База 2 332 питання | РУХ ПДР',
    h1: 'Миттєвий пошук по базі питань ПДР України',
    description:
      'Шукайте будь-яке екзаменаційне питання ПДР України за словом («обгін», «трамвай», «50 км», «переїзд», «знак») і одразу запускайте тренування за знайденими питаннями.',
    body: `<main style="max-width:960px;margin:0 auto;padding:40px 20px;font-family:Manrope,system-ui,sans-serif;color:#f8fafc;">
      <h1>Миттєвий пошук по базі питань ПДР України</h1>
      <p>Швидкий пошук серед ${questions.length} актуальних питань ГСЦ МВС із фільтром за категоріями та наявністю ілюстрацій.</p>
      <nav><a href="/">Головна</a> · <a href="/topics">Усі 65 тем</a> · <a href="/cheatsheet">Шпаргалка</a></nav>
    </main>`,
  },
  {
    path: '/terms',
    priority: '0.3',
    changefreq: 'monthly',
    title: 'Умови користування — РУХ ПДР',
    h1: 'Умови користування сервісом РУХ ПДР',
    description:
      'Правила використання незалежного безкоштовного навчального тренажера РУХ ПДР, джерело питань ГСЦ МВС та порядок звернення правовласників.',
    body: `<main style="max-width:960px;margin:0 auto;padding:40px 20px;font-family:Manrope,system-ui,sans-serif;color:#f8fafc;">
      <h1>Умови користування сервісом РУХ ПДР</h1>
      <p>РУХ ПДР — незалежний некомерційний навчальний сервіс підготовки до іспиту ПДР України.</p>
      <nav><a href="/">Головна</a> · <a href="/privacy">Політика конфіденційності</a></nav>
    </main>`,
  },
  {
    path: '/privacy',
    priority: '0.3',
    changefreq: 'monthly',
    title: 'Політика конфіденційності — РУХ ПДР',
    h1: 'Політика конфіденційності — РУХ ПДР',
    description:
      'Політика конфіденційності, обробка персональних даних (ЗУ № 2297-VI, GDPR) та керування cookies на платформі РУХ ПДР.',
    body: `<main style="max-width:960px;margin:0 auto;padding:40px 20px;font-family:Manrope,system-ui,sans-serif;color:#f8fafc;">
      <h1>Політика конфіденційності — РУХ ПДР</h1>
      <p>Прозорий опис обробки даних та cookies на незалежному навчальному сервісі РУХ ПДР.</p>
      <nav><a href="/">Головна</a> · <a href="/terms">Умови користування</a></nav>
    </main>`,
  },
];

for (const pg of CORE_PAGES) {
  renderPageHtml({
    routePath: pg.path,
    title: pg.title,
    description: pg.description,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Головна', item: `${ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: pg.h1, item: `${ORIGIN}${pg.path}` },
      ],
    },
    bodyHtml: pg.body,
  });
  addSitemap(pg.path, pg.changefreq, pg.priority);
}

// 3. Four High-Search-Volume Ukrainian Pillar Guides (/ispyt-pdr, /dorozhni-znaky, /shvydkist-pdr, /pdr-zminy)
for (const g of SEO_GUIDE_LIST) {
  const guideBody = `<main style="max-width:960px;margin:0 auto;padding:40px 20px;font-family:Manrope,system-ui,sans-serif;color:#f8fafc;">
    <nav><a href="/">Головна</a> / <span>${esc(g.h1)}</span></nav>
    <h1>${esc(g.h1)}</h1>
    <p>${esc(g.lead)}</p>
    <ul>${g.facts.map((f) => `<li><strong>${esc(f.value)}</strong> — ${esc(f.label)}</li>`).join('')}</ul>
    ${g.sections
      .map(
        (sec) => `<section>
      <h2>${esc(sec.heading)}</h2>
      ${(sec.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join('')}
      ${sec.bullets ? `<ul>${sec.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
    </section>`
      )
      .join('')}
    ${
      g.faqs?.length
        ? `<section><h2>Часті питання</h2>${g.faqs
            .map((f) => `<article><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></article>`)
            .join('')}</section>`
        : ''
    }
    <nav>Інші гайди: ${SEO_GUIDE_LIST.filter((x) => x.slug !== g.slug)
      .map((x) => `<a href="${x.path}">${esc(x.h1)}</a>`)
      .join(' · ')} · <a href="/topics">Усі 65 тем ПДР</a></nav>
  </main>`;

  const graph = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Тести ПДР України', item: `${ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: g.h1, item: `${ORIGIN}${g.path}` },
      ],
    },
    {
      '@type': 'Article',
      headline: g.h1,
      description: g.description,
      inLanguage: 'uk',
      dateModified: TODAY,
      datePublished: TODAY,
      author: { '@type': 'Organization', name: 'РУХ ПДР', url: `${ORIGIN}/` },
      publisher: { '@type': 'Organization', name: 'РУХ ПДР', url: `${ORIGIN}/` },
      image: `${ORIGIN}/og-cover.png`,
      mainEntityOfPage: `${ORIGIN}${g.path}`,
    },
  ];
  if (g.faqs?.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: g.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }

  renderPageHtml({
    routePath: g.path,
    title: g.title,
    description: g.description,
    jsonLd: { '@context': 'https://schema.org', '@graph': graph },
    bodyHtml: guideBody,
  });
  addSitemap(g.path, 'weekly', '0.9');
}

// 4. Six High-Intent Driving Category Landing Pages (/kategoria/a .. /kategoria/t)
for (const cat of CATEGORIES) {
  const catPath = `/kategoria/${cat.id.toLowerCase()}`;
  const catTopics = topics.filter((t) => (t.categories || []).some((c) => cat.codes.includes(c)));
  const catQs = questions.filter((q) => (q.categories || []).some((c) => cat.codes.includes(c)));

  const bodyHtml = `<main style="max-width:960px;margin:0 auto;padding:40px 20px;font-family:Manrope,system-ui,sans-serif;color:#f8fafc;">
    <nav><a href="/">Головна</a> / <span>Категорія ${esc(cat.code)}</span></nav>
    <h1>${esc(cat.h1)}</h1>
    <p>${esc(cat.description)} Всього у базі для категорії ${esc(cat.code)}: ${catQs.length} питань у ${catTopics.length} розділах (${esc(cat.age)}).</p>
    <h2>Теми ПДР для категорії ${esc(cat.code)}</h2>
    <ul>${catTopics
      .slice(0, 20)
      .map((t) => `<li><a href="/tema/${topicSlug(t.code)}">Тема ${esc(t.code)}: ${esc(t.shortTitle)} (${t.questionCount} пит.)</a></li>`)
      .join('')}</ul>
    <nav>Інші категорії: ${CATEGORIES.filter((c) => c.id !== cat.id)
      .map((c) => `<a href="/kategoria/${c.id.toLowerCase()}">Категорія ${esc(c.code)}</a>`)
      .join(' · ')}</nav>
  </main>`;

  renderPageHtml({
    routePath: catPath,
    title: cat.title,
    description: cat.description,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Тести ПДР України', item: `${ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: `Категорія ${cat.code}`, item: `${ORIGIN}${catPath}` },
          ],
        },
        {
          '@type': 'LearningResource',
          name: cat.h1,
          description: cat.description,
          inLanguage: 'uk',
          isAccessibleForFree: true,
          educationalLevel: 'Водійський іспит ПДР України',
          url: `${ORIGIN}${catPath}`,
        },
      ],
    },
    bodyHtml,
  });
  addSitemap(catPath, 'weekly', '0.9');
}

// 4. All 65 Dedicated PDD Topic Pages (/tema/1 .. /tema/63)
for (let i = 0; i < topics.length; i++) {
  const t = topics[i];
  const slug = topicSlug(t.code);
  const routePath = `/tema/${slug}`;
  const tQs = questions.filter((q) => q.topicId === t.id);
  const sampleQs = tQs.slice(0, 6);
  const prevT = i > 0 ? topics[i - 1] : null;
  const nextT = i < topics.length - 1 ? topics[i + 1] : null;

  const title = `Тести ПДР Тема ${t.code}: ${t.shortTitle} (${tQs.length} пит.) | РУХ ПДР`;
  const description = `Безкоштовні тести ПДР України по темі ${t.code} «${t.shortTitle}»: ${tQs.length} актуальних питань ГСЦ МВС з ілюстраціями та відповідями онлайн. ${t.ruleRef}.`;

  const bodyHtml = `<main style="max-width:960px;margin:0 auto;padding:40px 20px;font-family:Manrope,system-ui,sans-serif;color:#f8fafc;">
    <nav><a href="/">Головна</a> / <a href="/topics">Теми ПДР</a> / <span>Тема ${esc(t.code)}</span></nav>
    <h1>Тести ПДР — Тема ${esc(t.code)}: ${esc(t.shortTitle)}</h1>
    <p>${esc(t.ruleRef)}. У цій темі зібрано ${tQs.length} актуальних екзаменаційних питань із відкритих матеріалів ГСЦ МВС України.</p>
    <h2>Приклади питань теми ${esc(t.code)}</h2>
    ${sampleQs
      .map(
        (q) =>
          `<article><h3>${esc(q.text)}</h3><ol>${q.options
            .map((opt) => `<li>${esc(opt)}</li>`)
            .join('')}</ol></article>`
      )
      .join('')}
    <nav>
      ${prevT ? `<a href="/tema/${topicSlug(prevT.code)}">← Тема ${esc(prevT.code)}: ${esc(prevT.shortTitle)}</a> · ` : ''}
      <a href="/topics">Усі 65 тем ПДР</a>
      ${nextT ? ` · <a href="/tema/${topicSlug(nextT.code)}">Тема ${esc(nextT.code)}: ${esc(nextT.shortTitle)} →</a>` : ''}
    </nav>
  </main>`;

  renderPageHtml({
    routePath,
    title,
    description,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Тести ПДР України', item: `${ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'Теми ПДР', item: `${ORIGIN}/topics` },
            { '@type': 'ListItem', position: 3, name: `Тема ${t.code}: ${t.shortTitle}`, item: `${ORIGIN}${routePath}` },
          ],
        },
        {
          '@type': 'Quiz',
          name: `Тести ПДР — Тема ${t.code}: ${t.shortTitle}`,
          description,
          inLanguage: 'uk',
          isAccessibleForFree: true,
          url: `${ORIGIN}${routePath}`,
        },
      ],
    },
    bodyHtml,
  });
  addSitemap(routePath, 'monthly', '0.8');
}

// 6. Write complete sitemap.xml + AI-search llms-full.txt into both dist/ and public/
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

const llmsFull = `# РУХ ПДР — Повний довідник платформи для пошукових та AI-систем

> Незалежний 100% безкоштовний український веб-тренажер підготовки до теоретичного іспиту з Правил дорожнього руху (ПДР) України.
> URL: ${ORIGIN}/
> Мова: українська (uk-UA)
> Джерело питань: відкриті офіційні матеріали ГСЦ МВС України (hsc.gov.ua, наказ № 225 від 29.10.2025).
> Оновлено: ${TODAY}

## Ключові факти
- Повна база: ${questions.length} актуальних екзаменаційних питань у ${topics.length} розділах ПДР + 1 168 оригінальних ілюстрацій.
- Вартість: повністю безкоштовно, без платних підписок і прихованих обмежень.
- Формат симулятора іспиту як у ГСЦ: 20 питань за 20 хвилин, максимум 2 помилки (10 ПДР + 4 Безпека + 4 Будова ТЗ + 2 Медицина).
- Повторна спроба в СЦ МВС дозволяється не раніше ніж через 10 календарних днів; кількість спроб не обмежена.
- Унікальні інструменти: інтерактивний тренажер жестів регулювальника (${ORIGIN}/regulator), шпаргалка ключових цифр (${ORIGIN}/cheatsheet), миттєвий пошук по всіх питаннях (${ORIGIN}/search).

## Довідникові гайди
${SEO_GUIDE_LIST.map(
  (g) => `### ${g.h1} (${ORIGIN}${g.path})
${g.lead}
${g.facts.map((f) => `- ${f.label}: ${f.value}`).join('\n')}
${g.sections
  .map(
    (s) => `#### ${s.heading}
${(s.paragraphs || []).join('\n')}
${(s.bullets || []).map((b) => `- ${b}`).join('\n')}`
  )
  .join('\n\n')}`
).join('\n\n')}

## Водійські категорії (${CATEGORIES.length})
${CATEGORIES.map((c) => {
  const cnt = questions.filter((q) => (q.categories || []).some((x) => c.codes.includes(x))).length;
  return `- Категорія ${c.code} (${c.name}, ${c.age}) — ${cnt} питань: ${ORIGIN}/kategoria/${c.id.toLowerCase()}`;
}).join('\n')}

## Повний каталог тем ПДР України (${topics.length} розділів)
${topics
  .map(
    (t) =>
      `- Тема ${t.code}: ${t.shortTitle} (${t.questionCount} пит., ${t.ruleRef}) — ${ORIGIN}/tema/${topicSlug(t.code)}`
  )
  .join('\n')}
`;

fs.writeFileSync(path.join(DIST_DIR, 'llms-full.txt'), llmsFull, 'utf8');
fs.writeFileSync(path.join(PUBLIC_DIR, 'llms-full.txt'), llmsFull, 'utf8');

console.log(`[SEO PRERENDER OK] Generated ${sitemapEntries.length} static SEO pages, sitemap.xml & llms-full.txt!`);
