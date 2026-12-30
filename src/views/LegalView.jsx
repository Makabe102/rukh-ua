import React from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  FileText,
  Scale,
  Cookie,
  Mail,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_CONTROLLER_NAME,
  LEGAL_LAST_UPDATED,
  isConfiguredEmail,
} from '../config/legal';

function ContactEmailInline() {
  if (isConfiguredEmail(LEGAL_CONTACT_EMAIL)) {
    return (
      <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="legal-inline-link font-mono">
        {LEGAL_CONTACT_EMAIL}
      </a>
    );
  }
  return <span className="legal-email-placeholder font-mono">{LEGAL_CONTACT_EMAIL}</span>;
}

export function LegalView({ page = 'terms', onNavigate, onOpenCookieSettings }) {
  const isPrivacy = page === 'privacy';

  return (
    <div className="view-stack legal-view">
      <section className="page-hero glass-panel spotlight-card legal-hero">
        <div className="legal-hero-top">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onNavigate('dashboard')}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>На головну</span>
          </button>

          <div className="legal-switcher" role="navigation" aria-label="Юридичні документи">
            <a
              href="/terms"
              className={`legal-switch-link ${!isPrivacy ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate('terms');
              }}
            >
              <Scale size={14} aria-hidden="true" />
              <span>Умови користування</span>
            </a>
            <a
              href="/privacy"
              className={`legal-switch-link ${isPrivacy ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate('privacy');
              }}
            >
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Політика конфіденційності</span>
            </a>
          </div>
        </div>

        <div className="page-meta-row">
          <span className="page-meta-pill is-accent font-mono">
            {isPrivacy ? 'ЗУ № 2297-VI · GDPR' : 'ПДР України · КМУ № 1306'}
          </span>
          <span className="page-meta-pill font-mono">Оновлено: {LEGAL_LAST_UPDATED}</span>
        </div>

        <h1 className="page-title" id="view-heading" tabIndex={-1}>
          {isPrivacy ? 'Політика конфіденційності' : 'Умови користування сервісом РУХ ПДР'}
        </h1>
        <p className="page-desc">
          {isPrivacy
            ? 'Прозорий опис того, які саме дані, cookies та локальне сховище браузера обробляє незалежний навчальний сервіс РУХ ПДР, із якою метою та як ви можете керувати своїми даними або видалити їх.'
            : 'Правила використання незалежного навчального тренажера РУХ ПДР, джерело тестових питань, застереження щодо відповідальності та порядок звернення правовласників.'}
        </p>
      </section>

      {!isPrivacy ? (
        <article className="legal-doc glass-panel">
          <section className="legal-section">
            <h2>1. Статус сервісу та навчально-довідковий характер</h2>
            <p>
              <strong>РУХ ПДР</strong> є незалежним некомерційним навчально-довідковим вебсервісом
              для самостійної підготовки до теоретичного іспиту з Правил дорожнього руху України.
            </p>
            <div className="legal-callout">
              <FileText size={18} aria-hidden="true" />
              <div>
                <strong>Важливе застереження:</strong> сервіс не є офіційним ресурсом Міністерства
                внутрішніх справ України (МВС), Головного сервісного центру МВС України (ГСЦ МВС),
                територіальних сервісних центрів МВС чи Національної поліції України.
              </div>
            </div>
            <p>
              Усі матеріали на сайті надаються виключно з освітньою та тренувальною метою. У разі
              будь-яких розбіжностей пріоритет завжди мають чинна редакція{' '}
              <strong>
                Правил дорожнього руху України (Постанова Кабінету Міністрів України № 1306 від
                10.10.2001 зі змінами)
              </strong>{' '}
              та актуальні офіційні публікації на порталі{' '}
              <a
                href="https://hsc.gov.ua"
                target="_blank"
                rel="noopener noreferrer"
                className="legal-inline-link"
              >
                hsc.gov.ua <ExternalLink size={12} aria-hidden="true" />
              </a>
              .
            </p>
          </section>

          <section className="legal-section">
            <h2>2. Відмова від відповідальності</h2>
            <ul className="legal-list">
              <li>
                Сервіс надається за принципом «як є» («as is»). Адміністрація докладає розумних
                зусиль для підтримання актуальності тестової бази, проте не гарантує відсутність
                технічних неточностей або затримок оновлення після змін у законодавстві.
              </li>
              <li>
                Успішне проходження тренувальних тестів на сайті <strong>не гарантує</strong>{' '}
                складання реального теоретичного чи практичного іспиту в сервісному центрі МВС.
              </li>
              <li>
                Адміністрація сервісу не несе відповідальності за будь-які дорожньо-транспортні
                пригоди (ДТП), адміністративні штрафи, позбавлення права керування, рішення
                екзаменаційних комісій або інші прямі чи непрямі наслідки використання матеріалів
                сайту.
              </li>
            </ul>
          </section>

          <section className="legal-section">
            <h2>3. Авторські права та звернення правовласників (DMCA)</h2>
            <p>
              Тексти та оригінальні ілюстрації екзаменаційних питань використані з відкритих
              офіційних матеріалів Головного сервісного центру МВС України (
              <a
                href="https://hsc.gov.ua"
                target="_blank"
                rel="noopener noreferrer"
                className="legal-inline-link"
              >
                hsc.gov.ua
              </a>
              , наказ ГСЦ МВС № 225 від 29.10.2025). Відповідно до{' '}
              <strong>статті 8 Закону України «Про авторське право і суміжні права»</strong>, акти
              органів державної влади та інші офіційні документи не є об’єктами авторського права.
            </p>
            <p>
              Дизайн інтерфейсу, програмний код, алгоритми симуляції іспиту, інтерактивний тренажер
              регулювальника та довідкові таблиці є результатами авторської розробки проєкту РУХ ПДР.
            </p>
            <p>
              <strong>Порядок звернення правовласників:</strong> якщо ви є правовласником і вважаєте,
              що будь-який текст, ілюстрація чи інший матеріал на сайті порушує ваші майнові або
              немайнові права інтелектуальної власності, будь ласка, надішліть звернення на адресу{' '}
              <ContactEmailInline /> із зазначенням:
            </p>
            <ul className="legal-list">
              <li>точного посилання (URL) або номера питання / розділу зі спірним матеріалом;</li>
              <li>опису об’єкта прав та підтвердження ваших повноважень як правовласника;</li>
              <li>ваших контактних даних для зворотного зв’язку.</li>
            </ul>
            <p>
              Обґрунтовані звернення розглядаються оперативно — спірний матеріал буде замінено або
              видалено у найкоротший строк (зазвичай протягом 3 робочих днів).
            </p>
          </section>

          <section className="legal-section">
            <h2>4. Акаунти, фонове відео та правила поведінки</h2>
            <ul className="legal-list">
              <li>
                Ви можете переглядати сайт без реєстрації (у гостьовому режимі результати не
                зберігаються і дорівнюють 0) або увійти через Google-акаунт для збереження прогресу
                та синхронізації між пристроями.
              </li>
              <li>
                Функція користувацького фонового відео працює виключно через офіційний вбудований
                плеєр YouTube у режимі підвищеної конфіденційності (<code>youtube-nocookie.com</code>
                ). Користувач самостійно відповідає за вибір посилань YouTube та дотримання Умов
                використання YouTube.
              </li>
              <li>
                Забороняється здійснювати автоматизований збір даних (скрейпінг), перевантаження
                сервера (DDoS), спроби несанкціонованого доступу або втручання в роботу бази даних.
                У разі порушень адміністрація має право обмежити або заблокувати доступ до акаунта.
              </li>
            </ul>
          </section>

          <section className="legal-section">
            <h2>5. Безоплатний та некомерційний доступ</h2>
            <p>
              Увесь функціонал тренажера РУХ ПДР надається повністю безоплатно, без платних
              підписок, прихованих платежів і комерційної монетизації.
            </p>
          </section>

          <section className="legal-section">
            <h2>6. Зміни умов та контакти</h2>
            <p>
              Адміністрація може оновлювати ці Умови користування. Актуальна редакція завжди
              доступна за адресою <code>/terms</code>. З усіх питань, пропозицій та юридичних
              звернень пишіть на: <ContactEmailInline />.
            </p>
          </section>
        </article>
      ) : (
        <article className="legal-doc glass-panel">
          <section className="legal-section">
            <h2>1. Загальні положення</h2>
            <p>
              Ця Політика конфіденційності пояснює, як незалежний навчальний сервіс{' '}
              <strong>РУХ ПДР</strong> збирає, використовує, зберігає та захищає персональні дані
              користувачів відповідно до{' '}
              <strong>Закону України «Про захист персональних даних» № 2297-VI</strong> та базових
              вимог <strong>Загального регламенту про захист даних ЄС (GDPR, 2016/679)</strong>.
            </p>
            <p>
              Володільцем персональних даних є фізична особа — розробник проєкту РУХ ПДР{' '}
              <strong>{LEGAL_CONTROLLER_NAME}</strong>, контактний email: <ContactEmailInline />.
            </p>
          </section>

          <section className="legal-section">
            <h2>2. Які дані реально обробляє сайт</h2>
            <ul className="legal-list">
              <li>
                <strong>Без авторизації (гість):</strong> сайт не збирає ваших персональних даних і
                не зберігає результати тестів (усі показники прогресу залишаються рівними 0). У
                локальному сховищі браузера (<code>localStorage</code>) зберігаються лише технічні
                налаштування інтерфейсу (обрана категорія ПДР, тема оформлення, режим фонового
                відео, ваш вибір щодо cookies).
              </li>
              <li>
                <strong>При вході через Google (Supabase Auth):</strong> після вашої явної згоди
                обробляються базові дані профілю Google — унікальний ідентифікатор користувача
                (UUID), електронна адреса (email), ім’я та посилання на зображення аватара.
              </li>
              <li>
                <strong>Навчальні дані акаунта (у базі Supabase):</strong> обрана категорія прав,
                історія відповідей на тестові питання (зараховані, помилки, закладки), історія
                завершених симуляцій іспитів, серія днів навчання (скидається через 7 днів без
                відвідування), синхронізовані налаштування інтерфейсу й фонового відео, а також
                службовий статус модерації акаунта.
              </li>
              <li>
                <strong>Технічні дані хостингу:</strong> під час звернення до сайту хостинг-провайдер
                Vercel автоматично обробляє стандартні технічні логи (IP-адреса, User-Agent, дата й
                час запиту, HTTP-статус) для захисту від зловживань і забезпечення доступності.
              </li>
              <li>
                <strong>Аналітика та реклама:</strong> станом на дату публікації на сайті{' '}
                <strong>не підключено</strong> сторонніх рекламних мереж, маркетингових пікселів або
                скриптів поведінкового трекінгу. Категорія «Аналітичні cookies» за замовчуванням
                вимкнена; будь-які інструменти знеособленої статистики можуть активуватися виключно
                після вашої явної згоди в налаштуваннях cookies.
              </li>
            </ul>
          </section>

          <section className="legal-section">
            <h2>3. Мета та правові підстави обробки</h2>
            <ul className="legal-list">
              <li>
                <strong>Виконання функціоналу сервісу (запит користувача):</strong> збереження
                вашого навчального прогресу, розрахунок індексу готовності до іспиту та
                синхронізація між телефоном і комп’ютером.
              </li>
              <li>
                <strong>Явна згода користувача:</strong> вхід через Google, збереження облікового
                запису та керування опціональними (аналітичними) cookies.
              </li>
              <li>
                <strong>Законний інтерес адміністрації:</strong> захист сервісу від атак,
                перевантаження, спаму та неправомірного доступу.
              </li>
            </ul>
          </section>

          <section className="legal-section">
            <h2>4. Треті сервіси, задіяні в роботі сайту</h2>
            <div className="legal-table-wrap">
              <table className="legal-table">
                <thead>
                  <tr>
                    <th>Сервіс</th>
                    <th>Призначення</th>
                    <th>Які дані передаються</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <strong>Vercel Inc.</strong>
                    </td>
                    <td>Хостинг вебдодатку та CDN</td>
                    <td>Технічні HTTP-заголовки, IP-адреса (логи безпеки)</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Supabase Inc.</strong>
                    </td>
                    <td>Авторизація та хмарна БД PostgreSQL (із захистом RLS)</td>
                    <td>UUID, email, ім’я, аватар, прогрес тестів, налаштування акаунта</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Google LLC (Google Identity / Fonts)</strong>
                    </td>
                    <td>Вхід через Google (OAuth 2.0 / One Tap) та вебшрифти</td>
                    <td>Авторизаційний токен при вході; технічні запити шрифтів</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>YouTube (youtube-nocookie.com)</strong>
                    </td>
                    <td>Фонове відео (активується лише за вибором користувача)</td>
                    <td>ID відео, технічні параметри відтворення у privacy-enhanced режимі</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="legal-section">
            <h2>5. Cookies та локальне сховище браузера</h2>
            <p>
              Ми мінімізуємо використання cookies. Більшість технічних параметрів зберігається у
              локальному сховищі вашого браузера (<code>localStorage</code> /{' '}
              <code>sessionStorage</code>):
            </p>
            <div className="legal-table-wrap">
              <table className="legal-table">
                <thead>
                  <tr>
                    <th>Ключ / механізм</th>
                    <th>Категорія</th>
                    <th>Призначення</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <code>rukh_pdr_auth_v1</code>
                    </td>
                    <td>Необхідні</td>
                    <td>Сесія входу Supabase Auth (лише для авторизованих користувачів)</td>
                  </tr>
                  <tr>
                    <td>
                      <code>rukh_pdr_ui_prefs_v1</code>, <code>rukh-color-scheme</code>
                    </td>
                    <td>Необхідні</td>
                    <td>Тема оформлення, категорія ПДР, прозорість панелі, параметри фонового відео</td>
                  </tr>
                  <tr>
                    <td>
                      <code>rukh_pdr_acct_v1_*</code>
                    </td>
                    <td>Необхідні</td>
                    <td>Локальний кеш прогресу активного акаунта (автоматично видаляється при виході)</td>
                  </tr>
                  <tr>
                    <td>
                      <code>rukh_cookie_consent_v1</code>
                    </td>
                    <td>Необхідні</td>
                    <td>Збереження вашого вибору щодо категорій cookies</td>
                  </tr>
                  <tr>
                    <td>
                      <code>rukh_explicit_signout</code>
                    </td>
                    <td>Необхідні</td>
                    <td>Запобігає повторному автоматичному показу вікна входу після виходу</td>
                  </tr>
                  <tr>
                    <td>Аналітика (наразі не підключена)</td>
                    <td>Аналітичні (опціонально)</td>
                    <td>Вимкнена за замовчуванням; активується лише після вашої явної згоди</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="legal-action-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onOpenCookieSettings}
              >
                <Cookie size={15} aria-hidden="true" />
                <span>Відкрити налаштування cookies</span>
              </button>
            </div>
          </section>

          <section className="legal-section">
            <h2>6. Права користувача та видалення даних</h2>
            <p>
              Відповідно до статті 8 Закону України «Про захист персональних даних» та статей 15–21
              GDPR ви маєте право:
            </p>
            <ul className="legal-list">
              <li>отримати підтвердження та копію персональних даних, які про вас зберігаються;</li>
              <li>вимагати виправлення неточних даних або обмеження їх обробки;</li>
              <li>у будь-який момент змінити або відкликати згоду на аналітичні cookies;</li>
              <li>вимагати повного видалення вашого акаунта та всіх пов’язаних результатів тестів.</li>
            </ul>
            <div className="legal-callout">
              <Trash2 size={18} aria-hidden="true" />
              <div>
                <strong>Як видалити свої дані або акаунт:</strong>
                <br />
                1) Вихід із акаунта у вікні профілю миттєво видаляє локальний кеш результатів із
                вашого браузера.
                <br />
                2) Для повного видалення облікового запису та всіх записів у хмарній базі Supabase
                надішліть запит із вашої електронної пошти Google на <ContactEmailInline /> із темою{' '}
                <strong>«Видалення акаунта РУХ ПДР»</strong>. Ми повністю видалимо дані протягом 3–30
                календарних днів та надішлемо підтвердження.
              </div>
            </div>
          </section>

          <section className="legal-section">
            <h2>7. Контакти з питань конфіденційності</h2>
            <p>
              Володільцем персональних даних є фізична особа — розробник проєкту РУХ ПДР{' '}
              <strong>{LEGAL_CONTROLLER_NAME}</strong>, контактний email: <ContactEmailInline />.
            </p>
            <p className="legal-contact-line">
              <Mail size={16} aria-hidden="true" />
              <span>
                З усіх питань щодо обробки або видалення персональних даних звертайтеся на:{' '}
                <ContactEmailInline />
              </span>
            </p>
          </section>
        </article>
      )}
    </div>
  );
}
