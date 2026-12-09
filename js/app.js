// Main application: router, pages, SQL runner component, workshop checking, quiz, flashcards, progress.
(function () {
  const t = App.t, L = (o) => App.L(o);
  const EXAM_DATE = new Date('2026-12-16T09:00:00');
  const PROJECT_DUE = new Date('2026-12-13T23:59:00');

  // ---------------- utilities ----------------
  App.esc = (s) => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const esc = App.esc;
  const KW = 'SELECT|FROM|WHERE|AND|OR|NOT|IN|IS|NULL|AS|ON|JOIN|INNER|LEFT|RIGHT|OUTER|GROUP|BY|ORDER|HAVING|LIMIT|OFFSET|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|DATABASE|VIEW|PROCEDURE|IF|EXISTS|PRIMARY|KEY|FOREIGN|REFERENCES|CONSTRAINT|UNIQUE|DEFAULT|AUTO_INCREMENT|ENGINE|DROP|ALTER|ADD|COLUMN|USE|SHOW|TABLES|DESCRIBE|CASCADE|RESTRICT|DISTINCT|CASE|WHEN|THEN|ELSE|END|BETWEEN|LIKE|ASC|DESC|WITH|BEGIN|CALL|DELIMITER|START|TRANSACTION|COMMIT|ROLLBACK|INDEX|EXPLAIN|ANALYZE|GRANT|REVOKE|TO|USER|IDENTIFIED|OVER|PARTITION|INTERVAL|REPLACE|SQL|SECURITY|INVOKER|READS|DATA|DAY|MINUTE|UNION|ALL|FOR|INT|VARCHAR|DATE|DATETIME|DECIMAL|TINYINT|CHECK|IN|OUT|NO|ACTION';
  const KWRE = new RegExp('\\b(' + KW + ')\\b', 'gi');
  App.highlight = function (code, lang) {
    const parts = []; let rest = String(code);
    const re = lang === 'python' ? /(#[^\n]*|"""[\s\S]*?"""|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')/ :
      lang === 'bash' ? /(#[^\n]*|"(?:[^"\\\n]|\\.)*")/ : /(--[^\n]*|'(?:[^'\\]|\\.|'')*')/;
    let m;
    while ((m = rest.match(re))) {
      parts.push({ c: rest.slice(0, m.index) }); const tok = m[0];
      parts.push({ s: tok, cls: (tok.startsWith('--') || tok.startsWith('#')) ? 'cm' : 'str' });
      rest = rest.slice(m.index + tok.length);
    }
    parts.push({ c: rest });
    return parts.map((p) => {
      if (p.s !== undefined) return `<span class="${p.cls}">${esc(p.s)}</span>`;
      let h = esc(p.c);
      if (lang === 'python') h = h.replace(/\b(def|return|import|from|try|except|finally|raise|if|else|elif|for|in|with|as|not|is|None|True|False|and|or)\b/g, '<span class="kw">$1</span>');
      else if (lang !== 'bash') h = h.replace(KWRE, '<span class="kw">$1</span>');
      return h.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="num2">$1</span>');
    }).join('');
  };
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('progress') || '{}'); } catch (e) { return {}; } },
    set(p) { localStorage.setItem('progress', JSON.stringify(p)); },
    mark(kind, id, val = true) { const p = store.get(); p[kind] = p[kind] || {}; if (val) p[kind][id] = true; else delete p[kind][id]; store.set(p); },
    has(kind, id) { const p = store.get(); return !!(p[kind] && p[kind][id]); },
    count(kind) { const p = store.get(); return Object.keys(p[kind] || {}).length; },
  };
  App.store = store;

  // ---------------- engine ----------------
  App.ready = Engine.init().then(() => true).catch((e) => { console.error(e); App.engineFailed = true; return false; });
  // ---------------- Sandbox / real MySQL mode ----------------
  App.mode = localStorage.getItem('mode') === 'mysql' ? 'mysql' : 'sandbox';
  App.setMode = async (m) => {
    if (m === 'mysql' && !(await Remote.check())) {
      App.mode = 'sandbox'; localStorage.setItem('mode', 'sandbox'); drawMode();
      if (location.hash !== '#/mysql') location.hash = '#/mysql';
      alertBox(App.lang === 'sv'
        ? `🐬 MySQL-labbet nås inte härifrån. Starta Docker (steg 1 nedan) och öppna sedan sajten via labbet: <a href="${LAB_URL}">${LAB_URL}</a> – webbläsare blockerar publika sajter från att nå tjänster på din egen dator.`
        : `🐬 The MySQL lab can't be reached from here. Start Docker (step 1 below), then open the site through the lab: <a href="${LAB_URL}">${LAB_URL}</a> — browsers block public websites from reaching services on your own computer.`);
      return;
    }
    App.mode = m; localStorage.setItem('mode', m); drawMode();
    document.dispatchEvent(new CustomEvent('mode-changed'));
  };
  function alertBox(msg) {
    const d = document.createElement('div'); d.className = 'warn'; d.innerHTML = msg;
    const a = document.getElementById('app'); a.insertBefore(d, a.firstChild); setTimeout(() => d.remove(), 9000);
  }
  function drawMode() {
    document.querySelectorAll('#modeToggle button').forEach((b) => b.classList.toggle('active', b.dataset.mode === App.mode));
    const dot = document.getElementById('mysqlDot');
    if (dot) { dot.className = 'dot ' + (Remote.online ? 'on' : 'off'); dot.title = Remote.online ? 'MySQL ' + Remote.version : 'offline'; }
  }
  document.addEventListener('remote-status', drawMode);
  document.querySelectorAll('#modeToggle button').forEach((b) => b.onclick = () => App.setMode(b.dataset.mode));
  Remote.check().then((on) => { if (!on && App.mode === 'mysql') { App.mode = 'sandbox'; } drawMode(); document.dispatchEvent(new CustomEvent('mode-changed')); });
  setInterval(() => Remote.check(), 30000);

  let shared = null;
  App.sharedCtx = () => { if (!shared) shared = Engine.fresh(); return shared; };
  App.resetShared = () => { shared = Engine.fresh(); };

  App.resultTable = function (r, dimFn) {
    if (!r) return '';
    if (r.type === 'error') return `<div class="res"><div class="msg err">${esc(r.message)}</div></div>`;
    const max = 300;
    let h = '<div class="tablewrap"><table class="data"><tr>' + r.columns.map((c) => `<th>${esc(c)}</th>`).join('') + '</tr>';
    r.rows.slice(0, max).forEach((row) => {
      h += `<tr class="${dimFn && dimFn(row) ? 'hl' : ''}">` + row.map((v) => {
        if (v === null) return '<td class="null">NULL</td>';
        if (r.pre) return `<td><pre class="cell">${esc(v)}</pre></td>`;
        return `<td class="${typeof v === 'number' ? 'num' : ''}">${esc(typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 10000) / 10000 : v)}</td>`;
      }).join('') + '</tr>';
    });
    h += '</table></div>';
    if (r.rows.length > max) h += `<div class="count">… ${r.rows.length - max} more</div>`;
    return h;
  };
  App.renderResults = function (results) {
    if (!results.length) return '<div class="res"><div class="msg info">(no statements)</div></div>';
    return results.map((r) => {
      const stmt = `<div class="stmt">${esc(r.stmt.split('\n').slice(0, 2).join(' ').slice(0, 140))}</div>`;
      if (r.type === 'result') return `<div class="res">${stmt}${App.resultTable(r)}<div class="count">${r.rows.length} ${t('rows')}</div>${r.note ? `<div class="msg info">${esc(r.note)}</div>` : ''}</div>`;
      if (r.type === 'error') return `<div class="res">${stmt}<div class="msg err">${esc(r.message)}</div></div>`;
      return `<div class="res">${stmt}<div class="msg ok">${esc(r.note || 'OK')}</div></div>`;
    }).join('');
  };

  // runnable SQL editor
  App.runnerEl = function (code, opts = {}) {
    const wrap = document.createElement('div'); wrap.className = 'runner';
    const rows = Math.min(22, Math.max(3, code.split('\n').length + 1));
    wrap.innerHTML = `<textarea spellcheck="false" rows="${rows}"></textarea>
      <div class="bar"><button class="btn primary run">${t('run')}</button><button class="btn rc">${t('reset')}</button>
      ${opts.noDbReset ? '' : `<button class="btn rdb">${t('resetdb')}</button>`}${opts.extraButtons || ''}<span class="hint">${t('runhint')}</span></div><div class="out"></div>`;
    const ta = wrap.querySelector('textarea'); ta.value = code;
    const out = wrap.querySelector('.out');
    const getCtx = opts.ctxGetter || App.sharedCtx;
    const sv = App.lang === 'sv';
    // which engine? workshops (onRun) always check in the sandbox; forceMysql = live-lab runners
    const useMysql = () => !opts.onRun && (opts.forceMysql || (App.mode === 'mysql' && !opts.sandboxOnly));
    const badge = document.createElement('span'); badge.className = 'engine-badge';
    const drawBadge = () => {
      const m = useMysql() || (opts.dynamicEngine && App.mode === 'mysql');
      badge.className = 'engine-badge' + (m ? ' mysql' : '');
      badge.textContent = m ? `🐬 MySQL${opts.label ? ' · ' + opts.label : ''}` : (opts.onRun && App.mode === 'mysql' ? (sv ? '🧪 Rättas i sandlådan' : '🧪 Checked in sandbox') : '🧪 Sandbox');
    };
    drawBadge(); wrap.querySelector('.bar').insertBefore(badge, wrap.querySelector('.hint'));
    document.addEventListener('mode-changed', drawBadge);
    const run = async () => {
      out.innerHTML = `<div class="loading">${t('loading_engine')}</div>`;
      if (useMysql()) {
        out.innerHTML = `<div class="loading">🐬 ${sv ? 'Kör på MySQL…' : 'Running on MySQL…'}</div>`;
        const res = await Remote.run(ta.value, { sid: opts.sid });
        out.innerHTML = App.renderResults(res);
        if (opts.afterRun) opts.afterRun(res);
        return;
      }
      const ok = await App.ready;
      if (!ok) { out.innerHTML = `<div class="warn">${t('engine_fail')}</div>`; return; }
      const res = opts.onRun ? await opts.onRun(ta.value) : Engine.run(getCtx(), ta.value);
      out.innerHTML = App.renderResults(res);
    };
    wrap.querySelector('.run').onclick = run;
    wrap.querySelector('.rc').onclick = () => { ta.value = code; out.innerHTML = ''; };
    const rdb = wrap.querySelector('.rdb');
    if (rdb) rdb.onclick = async () => {
      if (useMysql()) {
        out.innerHTML = `<div class="loading">🐬 ${sv ? 'Återställer kursdatabaserna i MySQL…' : 'Resetting the course databases in MySQL…'}</div>`;
        try { await Remote.reset(); out.innerHTML = `<div class="res"><div class="msg ok">✓ ${sv ? 'SchoolDB, FootballDB, BankDB och SupportStudyDB återställda i MySQL (MyProjectDB rördes inte). Uppdatera i DBeaver (F5).' : 'SchoolDB, FootballDB, BankDB and SupportStudyDB were reset in MySQL (MyProjectDB untouched). Refresh in DBeaver (F5).'}</div></div>`; }
        catch (e) { out.innerHTML = `<div class="res"><div class="msg err">${esc(e.message)}</div></div>`; }
        return;
      }
      await App.ready; (opts.onResetDb || App.resetShared)(); out.innerHTML = `<div class="res"><div class="msg ok">✓ ${sv ? 'Databasen återställd till startläget.' : 'Database reset to the starting state.'}</div></div>`;
    };
    // in MySQL mode, workshop editors get an extra "try it for real" button (not graded)
    if (opts.onRun && !opts.dynamicEngine) {
      const b = document.createElement('button'); b.className = 'btn'; b.textContent = sv ? '🐬 Prova på MySQL' : '🐬 Try on MySQL';
      const vis = () => { b.style.display = App.mode === 'mysql' ? '' : 'none'; };
      vis(); document.addEventListener('mode-changed', vis);
      b.onclick = async () => { out.innerHTML = `<div class="loading">🐬…</div>`; out.innerHTML = `<div class="small muted">${sv ? 'Körd på riktiga MySQL (rättas inte):' : 'Ran on real MySQL (not graded):'}</div>` + App.renderResults(await Remote.run(ta.value)); };
      wrap.querySelector('.bar').insertBefore(b, badge);
    }
    ta.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
      if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 2; }
    });
    wrap.textarea = ta; wrap.out = out; wrap.run = run;
    if (opts.autorun) run();
    return wrap;
  };

  // ---------------- block renderer ----------------
  function renderBlocks(blocks, el) {
    blocks.forEach((b) => {
      if (!b) return;
      let node;
      switch (b.t) {
        case 'p': node = document.createElement('p'); node.innerHTML = L(b); break;
        case 'h': node = document.createElement('h3'); node.innerHTML = L(b); break;
        case 'html': node = document.createElement('div'); node.innerHTML = L(b); break;
        case 'list': node = document.createElement('ul'); node.innerHTML = L(b).map((x) => `<li>${x}</li>`).join(''); break;
        case 'note': case 'tip': case 'warn': case 'exam': {
          node = document.createElement('div'); node.className = b.t;
          const label = { note: '', tip: '💡 ', warn: '⚠️ ', exam: (App.lang === 'sv' ? '🎯 <b>Tenta:</b> ' : '🎯 <b>Exam:</b> ') }[b.t];
          node.innerHTML = label + L(b); break;
        }
        case 'sql': node = App.runnerEl(b.code); break;
        case 'code': node = document.createElement('pre'); node.className = 'code'; node.innerHTML = App.highlight(b.code, b.lang); break;
        case 'table': {
          node = document.createElement('div'); node.className = 'tablewrap';
          const head = L(b.head);
          node.innerHTML = '<table class="info"><tr>' + head.map((h) => `<th>${h}</th>`).join('') + '</tr>' + b.rows.map((r) => '<tr>' + r.map((c) => `<td>${L(c)}</td>`).join('') + '</tr>').join('') + '</table>';
          break;
        }
      }
      if (node) el.appendChild(node);
    });
  }

  // ---------------- layout ----------------
  const NAV = () => [
    { g: t('nav_start'), items: [['#/', '🏠', t('nav_home')], ['#/plan', '📅', t('nav_plan')]] },
    { g: t('nav_learn'), items: [['#/lessons', '📖', t('nav_lessons')], ...LESSONS.map((l) => [`#/lesson/${l.id}`, '', `${l.num}. ${L(l.title)}`, 'read:' + l.id])] },
    { g: t('nav_practice'), items: [['#/workshops', '🛠️', t('nav_workshops')], ['#/experiments', '🧪', t('nav_experiments')], ['#/playground', '💻', t('nav_playground')]] },
    { g: t('nav_exam'), items: [['#/exam', '📝', t('nav_mock')], ['#/quiz', '❓', t('nav_quiz')], ['#/flashcards', '🃏', t('nav_flash')], ['#/cheatsheet', '📋', t('nav_cheat')]] },
    { g: App.lang === 'sv' ? 'Projekt' : 'Projects', items: [['#/projects', '🧱', App.lang === 'sv' ? 'Guidade projekt' : 'Guided projects'], ...GUIDED.map((p) => [`#/gp/${p.id}`, '', `${p.icon} ${L(p.title)}`]), ['#/studio', '🎓', App.lang === 'sv' ? 'Mitt projekt (studio)' : 'My assignment (studio)'], ['#/project', '📌', t('nav_project')]] },
    { g: t('nav_more'), items: [['#/mysql', '🐬', 'Docker & DBeaver']] },
  ];
  function renderNav() {
    const sb = document.getElementById('sidebar');
    const cur = location.hash || '#/';
    sb.innerHTML = NAV().map((g) => `<div class="group">${g.g}</div>` + g.items.map(([href, ico, label, done]) => {
      const tick = done && store.has('read', done.split(':')[1]) ? '<span class="tick">✓</span>' : '';
      const sub = ico === '' ? ' style="padding-left:26px;font-size:.87rem"' : '';
      return `<a href="${href}" class="${cur === href ? 'active' : ''}"${sub}>${ico ? `<span>${ico}</span>` : ''}<span>${label}</span>${tick}</a>`;
    }).join('')).join('');
  }
  function renderChrome() {
    document.documentElement.lang = App.lang;
    document.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = t(e.dataset.i18n); });
    document.querySelectorAll('.lang-toggle button').forEach((b) => b.classList.toggle('active', b.dataset.lang === App.lang));
    const now = new Date();
    const dExam = Math.ceil((EXAM_DATE - now) / 864e5);
    const dProj = Math.ceil((PROJECT_DUE - now) / 864e5);
    const sv = App.lang === 'sv';
    let s = dExam > 0 ? `${t('days_left')} <b>${dExam}</b> ${t('days')}` : (dExam === 0 ? (sv ? '<b>Tenta idag – lycka till!</b>' : '<b>Exam today — good luck!</b>') : '');
    if (dProj >= 0) s += ` · ${sv ? 'Projekt' : 'Project'} ${dProj === 0 ? (sv ? '<b>idag 23:59</b>' : '<b>today 23:59</b>') : (sv ? `om <b>${dProj}</b> d` : `in <b>${dProj}</b> d`)}`;
    document.getElementById('countdown').innerHTML = s;
    renderNav();
  }

  // ---------------- pages ----------------
  const app = document.getElementById('app');
  const h = (html) => { app.innerHTML = html; };
  const footer = () => `<footer class="foot">${App.lang === 'sv' ? 'Byggd från kursmaterialet i Databasteknik (lektion 1–7, labbar, självstudier och exempeltenta). SQL körs lokalt i din webbläsare med sql.js (SQLite) och översätts från MySQL-syntax – små skillnader mot riktig MySQL 8.4 kan förekomma.' : 'Built from the Databasteknik course material (lessons 1–7, labs, self-study tasks and the sample exam). SQL runs locally in your browser with sql.js (SQLite), translated from MySQL syntax — small differences from real MySQL 8.4 can occur.'}</footer>`;

  function pageHome() {
    const sv = App.lang === 'sv';
    const wsTotal = WORKSHOPS.length, wsDone = WORKSHOPS.filter((w) => store.has('ws', w.id)).length;
    const planTotal = PLAN.reduce((s, d) => s + d.items.length, 0), planDone = store.count('plan');
    const best = (store.get().quizBest || 0);
    const todayStr = new Date().toISOString().slice(0, 10);
    const today = PLAN.find((d) => d.date === todayStr) || PLAN.find((d) => d.date > todayStr) || PLAN[0];
    const di = PLAN.indexOf(today);
    h(`<div class="hero"><h1>${sv ? '7 dagar till tentan – du klarar det 💪' : '7 days to the exam — you\'ve got this 💪'}</h1>
      <p>${sv ? 'Allt från Databasteknik-kursen (MySQL) på ett ställe: korta lektioner, workshops som rättar sig själva, experiment du kan klicka i, exempeltentan med modellsvar och en plan som tar dig igenom allt före <b>16 december</b>.' : 'Everything from the Databasteknik (MySQL) course in one place: short lessons, self-checking workshops, clickable experiments, the sample exam with model answers and a plan that gets you through it all before <b>16 December</b>.'}</p>
      <div class="stats">
        <div class="stat"><b>${planDone}/${planTotal}</b><span>${t('plan_done')}</span></div>
        <div class="stat"><b>${wsDone}/${wsTotal}</b><span>${t('workshops_done')}</span></div>
        <div class="stat"><b>${best}%</b><span>${t('quiz_best')}</span></div>
        <div class="stat"><b>${store.count('read')}/${LESSONS.length}</b><span>${sv ? 'lektioner lästa' : 'lessons read'}</span></div>
      </div></div>
      <h2>${sv ? 'Idag' : 'Today'}: ${L(today.title)}</h2>
      <div class="day today"><ul>${today.items.map((it, i) => planItem(di, i, it)).join('')}</ul></div>
      <p><a href="#/plan">${sv ? 'Se hela 7-dagarsplanen →' : 'See the full 7-day plan →'}</a></p>
      <h2>${sv ? 'Hur du använder sajten' : 'How to use this site'}</h2>
      <div class="grid">
        ${tile('#/lessons', '📖', t('nav_lessons'), sv ? '8 lektioner med förklaringar och kod du kan köra direkt.' : '8 lessons with explanations and code you can run right away.')}
        ${tile('#/workshops', '🛠️', t('nav_workshops'), sv ? `${wsTotal} uppgifter från labbarna, självstudierna och tentan – rättas automatiskt.` : `${wsTotal} tasks from the labs, self-study and exam — checked automatically.`)}
        ${tile('#/experiments', '🧪', t('nav_experiments'), sv ? 'JOIN-visualiserare, banktransaktioner, SQL-injektion, index…' : 'JOIN visualiser, bank transactions, SQL injection, indexes…')}
        ${tile('#/exam', '📝', t('nav_mock'), sv ? 'Exempeltentan fråga för fråga med modellsvar.' : 'The sample exam question by question with model answers.')}
        ${tile('#/quiz', '❓', t('nav_quiz'), sv ? `${QUIZ.length} flervalsfrågor med förklaringar.` : `${QUIZ.length} multiple-choice questions with explanations.`)}
        ${tile('#/flashcards', '🃏', t('nav_flash'), sv ? `${FLASHCARDS.length} begrepp svenska ⇄ engelska.` : `${FLASHCARDS.length} terms Swedish ⇄ English.`)}
        ${tile('#/playground', '💻', t('nav_playground'), sv ? 'Fri SQL mot SchoolDB, FootballDB, BankDB och SupportStudyDB.' : 'Free SQL against SchoolDB, FootballDB, BankDB and SupportStudyDB.')}
        ${tile('#/projects', '🧱', sv ? 'Projekt' : 'Projects', sv ? '3 guidade projekt (Python, Java) + studion där du bygger din egen inlämning.' : '3 guided projects (Python, Java) + the studio where you build your own submission.')}
        ${tile('#/project', '🎓', t('nav_project'), sv ? 'De 14 kraven, ett färdigt exempelprojekt och presentationstips.' : 'The 14 requirements, a ready example project and presentation tips.')}
      </div>
      <div class="note" style="margin-top:20px">${sv ? '🗓️ Viktiga datum: <b>13 dec 23:59</b> projektinlämning · <b>14 dec</b> presentation · <b>16 dec</b> skriftlig slutexamination.' : '🗓️ Key dates: <b>13 Dec 23:59</b> project submission · <b>14 Dec</b> presentation · <b>16 Dec</b> written final exam.'}</div>
      ${footer()}`);
    bindPlan();
  }
  const tile = (href, ico, title, desc) => `<a class="tile" href="${href}"><div class="ico">${ico}</div><h3>${title}</h3><p>${desc}</p></a>`;
  function planItem(di, i, it) {
    const id = `${di}-${i}`, done = store.has('plan', id);
    return `<li class="${done ? 'done' : ''}"><input type="checkbox" data-plan="${id}" ${done ? 'checked' : ''}><span>${L(it[0])} ${it[1] ? `<a href="${it[1]}">→</a>` : ''}</span></li>`;
  }
  function bindPlan() {
    app.querySelectorAll('[data-plan]').forEach((cb) => cb.onchange = () => { store.mark('plan', cb.dataset.plan, cb.checked); cb.closest('li').classList.toggle('done', cb.checked); });
  }

  function pagePlan() {
    const sv = App.lang === 'sv';
    const todayStr = new Date().toISOString().slice(0, 10);
    const locale = sv ? 'sv-SE' : 'en-GB';
    h(`<h1>📅 ${t('nav_plan')}</h1>
      <p>${sv ? 'Ungefär 6–8 timmar per dag. Bocka av punkterna – framstegen sparas i din webbläsare. Projektet byggs parallellt så att det är klart 13 december.' : 'Roughly 6–8 hours per day. Tick items off — progress is saved in your browser. The project is built in parallel so it is done by 13 December.'}</p>
      ${PLAN.map((d, di) => {
        const date = new Date(d.date + 'T12:00:00');
        const done = d.items.filter((_, i) => store.has('plan', `${di}-${i}`)).length;
        return `<div class="day ${d.date === todayStr ? 'today' : ''}"><div class="dhead"><h3>${L(d.title)}</h3><span class="pill">${date.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })}</span>${d.date === todayStr ? `<span class="pill accent">${t('today')}</span>` : ''}<span class="pill ${done === d.items.length ? 'good' : ''}" style="margin-left:auto">${done}/${d.items.length}</span></div>
          <ul>${d.items.map((it, i) => planItem(di, i, it)).join('')}</ul></div>`;
      }).join('')}
      <div class="exam"><b>${sv ? '16 december: skriftlig slutexamination.' : '16 December: written final exam.'}</b> ${sv ? 'Ta med: lugn, vatten och fusklappen i huvudet.' : 'Bring: calm, water and the cheat sheet in your head.'}</div>${footer()}`);
    bindPlan();
  }

  function pageLessons() {
    const sv = App.lang === 'sv';
    h(`<h1>📖 ${t('nav_lessons')}</h1><p>${sv ? 'Följer lärarens bilder. Varje lektion har körbara exempel – tryck ▶ Kör, ändra koden och kör igen.' : 'Follows the teacher\'s slides. Every lesson has runnable examples — press ▶ Run, change the code and run again.'}</p>
    <div class="grid">${LESSONS.map((l) => `<a class="tile" href="#/lesson/${l.id}"><div><span class="pill accent">${t('lesson')} ${l.num}</span><span class="pill">${l.date}</span>${store.has('read', l.id) ? '<span class="pill good">✓</span>' : ''}</div><h3>${L(l.title)}</h3><p>${L(l.intro)}</p></a>`).join('')}</div>${footer()}`);
  }

  function pageLesson(id) {
    const l = LESSONS.find((x) => x.id === id); if (!l) return pageLessons();
    const idx = LESSONS.indexOf(l), sv = App.lang === 'sv';
    h(`<div><span class="pill accent">${t('lesson')} ${l.num}</span><span class="pill">${l.date}</span></div><h1>${L(l.title)}</h1><p class="muted">${L(l.intro)}</p>
      <div class="card"><b>${t('goals')}</b><ul>${L(l.goals).map((g) => `<li>${g}</li>`).join('')}</ul></div><div id="secs"></div>
      <h2>🎯 ${t('keypoints')}</h2><div class="exam"><ul>${L(l.keypoints).map((g) => `<li>${g}</li>`).join('')}</ul></div>
      <h2>🚫 ${t('pitfalls')}</h2><div class="warn"><ul>${L(l.pitfalls).map((g) => `<li>${g}</li>`).join('')}</ul></div>
      <div class="controls" style="margin-top:20px"><button class="btn ${store.has('read', l.id) ? 'good' : 'primary'}" id="markread">${store.has('read', l.id) ? '✓ ' + t('done') : t('mark_done')}</button>
      <a class="btn" href="#/workshops/${l.id}">${t('try_workshop')}</a>
      ${idx > 0 ? `<a class="btn" href="#/lesson/${LESSONS[idx - 1].id}">${t('prev_lesson')}</a>` : ''}
      ${idx < LESSONS.length - 1 ? `<a class="btn" href="#/lesson/${LESSONS[idx + 1].id}">${t('next_lesson')}</a>` : ''}</div>
      <p class="small muted">${t('sandbox_note')}</p>${footer()}`);
    const secs = app.querySelector('#secs');
    l.sections.forEach((s) => { const h2 = document.createElement('h2'); h2.innerHTML = L(s.h); secs.appendChild(h2); renderBlocks(s.blocks, secs); });
    app.querySelector('#markread').onclick = () => { const v = !store.has('read', l.id); store.mark('read', l.id, v); route(); };
  }

  // ---------------- workshops ----------------
  function lastResult(res) { for (let i = res.length - 1; i >= 0; i--) if (res[i].type === 'result') return res[i]; return null; }
  function freshRun(ex, code) { const ctx = Engine.fresh(); if (ex.setup) Engine.run(ctx, ex.setup); return { ctx, res: Engine.run(ctx, code) }; }
  function signature(res) {
    const nv = (v) => (v === null ? 'NULL' : (typeof v === 'number' || /^-?\d+(\.\d+)?$/.test(String(v))) ? String(Math.round(parseFloat(v) * 1000) / 1000) : String(v));
    return res.filter((r) => r.type !== 'ok').map((r) => (r.type === 'error' ? 'ERR' : r.rows.map((row) => row.map(nv).join('|')).join('\n'))).join('\n##\n');
  }
  function checkSql(ex, code) {
    const user = freshRun(ex, code);
    let verdict;
    if (ex.check === 'result') {
      const exp = lastResult(freshRun(ex, ex.solution).res);
      const got = lastResult(user.res);
      const c = Engine.compare(exp, got, /ORDER\s+BY/i.test(ex.solution));
      if (c.ok) verdict = { ok: true, msg: t('correct') };
      else verdict = { ok: false, msg: { noresult: t('no_result'), cols: t('wrong_cols', c), rows: t('wrong_rows', c), values: t('wrong_vals'), order: t('wrong_order') }[c.reason], expected: exp };
    } else if (ex.check === 'error') {
      verdict = user.res.some((r) => r.type === 'error') ? { ok: true, msg: t('err_expected_ok') } : { ok: false, msg: t('err_expected_no') };
    } else if (ex.check && ex.check.verify) {
      // run every verify statement on its own, so one expected error doesn't skip the remaining rule tests
      const runVerify = (ctx) => Engine.split(ex.check.verify).flatMap((s) => Engine.run(ctx, s));
      const s1 = freshRun(ex, ex.solution); const sigE = signature(runVerify(s1.ctx));
      const sigU = signature(runVerify(user.ctx));
      verdict = sigE === sigU ? { ok: true, msg: t('verify_ok') } : { ok: false, msg: t('verify_no') };
    }
    // some tasks also require a value to be visible in the user's own output (e.g. the balance INSIDE a transaction)
    if (verdict && verdict.ok && ex.mustSee) {
      const seen = user.res.some((r) => r.type === 'result' && r.rows.some((row) => row.some((v) => v !== null && parseFloat(v) === parseFloat(ex.mustSee))));
      if (!seen) verdict = { ok: false, msg: (App.lang === 'sv' ? '❌ Slutläget stämmer, men visa också saldot INNE i transaktionen (före ROLLBACK) med en SELECT – värdet ' : '❌ The final state is right, but also show the balance INSIDE the transaction (before ROLLBACK) with a SELECT — the value ') + ex.mustSee + (App.lang === 'sv' ? ' ska synas.' : ' should be visible.') };
    }
    return { user, verdict };
  }
  App._checkSql = checkSql; // used by the self-test (selftest.html)
  const normBlank = (s) => String(s).trim().replace(/\s+/g, ' ').replace(/;$/, '').toUpperCase();

  function exerciseEl(ex) {
    const sv = App.lang === 'sv';
    const done = store.has('ws', ex.id);
    const kind = ex.kind || 'sql';
    const div = document.createElement('div'); div.className = 'ex'; div.id = 'ex-' + ex.id;
    const kindPill = { sql: 'SQL', blanks: sv ? 'Luckor' : 'Blanks', theory: sv ? 'Teori' : 'Theory', run: sv ? 'Kör & förklara' : 'Run & explain' }[kind];
    div.innerHTML = `<div class="head"><h3>${L(ex.title)}</h3>${ex.src ? `<span class="pill">${ex.src}</span>` : ''}<span class="pill accent">${kindPill}</span>${ex.exam ? `<span class="pill warn">${sv ? 'Tenta' : 'Exam'}</span>` : ''}${(ex.req || []).map((r) => `<span class="pill good" title="${sv ? 'Krav' : 'Requirement'} ${r}">${sv ? 'Krav' : 'Req'} ${r}</span>`).join('')}<span class="status">${done ? '<span class="pill good">✓ ' + t('done') + '</span>' : ''}</span></div><div class="body"><p>${L(ex.task)}</p></div>`;
    const body = div.querySelector('.body');
    const setDone = (v) => { store.mark('ws', ex.id, v); div.querySelector('.status').innerHTML = v ? '<span class="pill good">✓ ' + t('done') + '</span>' : ''; };
    const verdictBox = document.createElement('div');
    const reveal = (label, html) => { const d = document.createElement('details'); d.className = 'reveal'; d.innerHTML = `<summary>${label}</summary>${html}`; return d; };

    if (kind === 'sql') {
      const starter = (ex.solution.startsWith('USE ') ? ex.solution.split('\n')[0] + '\n' : '') + (sv ? '-- Skriv din SQL här\n' : '-- Write your SQL here\n');
      const runner = App.runnerEl(starter, {
        noDbReset: true,
        onRun: (code) => { const r = checkSql(ex, code); showVerdict(r.verdict); return r.user.res; },
        extraButtons: `<button class="btn good chk">${t('check')}</button>`,
      });
      const showVerdict = (v) => {
        if (!v) { verdictBox.innerHTML = ''; return; }
        verdictBox.innerHTML = `<div class="verdict ${v.ok ? 'ok' : 'no'}">${v.msg}</div>` + (!v.ok && v.expected ? `<details class="reveal"><summary>${t('expected_output')}</summary>${App.resultTable(v.expected)}</details>` : '');
        if (v.ok) setDone(true);
      };
      runner.querySelector('.chk').onclick = () => runner.run();
      body.appendChild(runner); body.appendChild(verdictBox);
      if (ex.setup) body.insertBefore(reveal(sv ? 'Förberedelse (körs automatiskt före din kod)' : 'Setup (runs automatically before your code)', `<pre class="code">${App.highlight(ex.setup, 'sql')}</pre>`), runner);
      const sm = document.createElement('p'); sm.className = 'small muted';
      sm.textContent = sv ? 'Varje körning startar från en färsk kopia av kursdatabaserna, så du kan prova hur många gånger som helst.' : 'Every run starts from a fresh copy of the course databases, so you can try as many times as you like.';
      body.appendChild(sm);
    } else if (kind === 'blanks') {
      let html = esc(ex.template).replace(/\[(\d+)\]/g, (m, n) => `<input class="blank" data-b="${n}" placeholder="[${n}]" autocomplete="off" spellcheck="false">`);
      const pre = document.createElement('pre'); pre.className = 'blanks'; pre.innerHTML = html; body.appendChild(pre);
      const bar = document.createElement('div'); bar.className = 'controls';
      bar.innerHTML = `<button class="btn good">${t('check_blanks')}</button>`; body.appendChild(bar); body.appendChild(verdictBox);
      bar.querySelector('button').onclick = () => {
        let all = true; const used = new Set();
        pre.querySelectorAll('input').forEach((inp) => {
          const v = normBlank(inp.value); const okList = ex.answers[inp.dataset.b].map(normBlank);
          // blanks with several accepted answers (e.g. "NOT NULL" / "UNIQUE") must not repeat the same word
          const ok = okList.includes(v) && !(okList.length > 1 && used.has(v));
          used.add(v);
          inp.classList.toggle('ok', ok); inp.classList.toggle('no', !ok); if (!ok) all = false;
        });
        verdictBox.innerHTML = `<div class="verdict ${all ? 'ok' : 'no'}">${all ? (sv ? '✅ Alla luckor rätt!' : '✅ All blanks correct!') : (sv ? '❌ Några luckor är fel (röda).' : '❌ Some blanks are wrong (red).')}</div>`;
        if (all) setDone(true);
      };
      const ans = Object.keys(ex.answers).map((k) => `[${k}] = <code>${esc(ex.answers[k][0])}</code>`).join(' · ');
      body.appendChild(reveal(t('solution'), `<p>${ans}</p>`));
    } else {
      // theory / run
      const runCtx = () => { const c = Engine.fresh(); if (ex.setup) Engine.run(c, ex.setup); return c; };
      if (kind === 'run' && ex.solution) body.appendChild(App.runnerEl(sv ? '-- Prova här\n' : '-- Try it here\n', { ctxGetter: () => { if (!ex._ctx) ex._ctx = runCtx(); return ex._ctx; }, onResetDb: () => { ex._ctx = runCtx(); } }));
      const ta = document.createElement('textarea'); ta.className = 'blank'; ta.style.cssText = 'width:100%;min-height:110px;font-family:inherit;font-size:.92rem;padding:8px';
      ta.placeholder = t('your_answer'); ta.value = localStorage.getItem('ans_' + ex.id) || '';
      ta.oninput = () => localStorage.setItem('ans_' + ex.id, ta.value);
      body.appendChild(ta);
      body.appendChild(document.createElement('div')).className = 'small muted';
      body.lastChild.textContent = t('self_check');
      if (ex.solution && kind === 'run') body.appendChild(reveal(t('solution'), `<pre class="code">${App.highlight(ex.solution, 'sql')}</pre>`));
      body.appendChild(reveal('📘 ' + t('model_answer'), `<div class="tip">${L(ex.model)}</div>`));
      const b = document.createElement('button'); b.className = 'btn'; b.textContent = t('mark_done'); b.onclick = () => setDone(!store.has('ws', ex.id));
      body.appendChild(b);
    }
    if (ex.hint) body.appendChild(reveal(t('hint'), `<div class="note">${L(ex.hint)}</div>`));
    if (kind === 'sql') body.appendChild(reveal(t('solution'), `<pre class="code">${App.highlight(ex.solution, 'sql')}</pre>`));
    if (ex.explain) body.appendChild(reveal(t('explanation'), `<div class="tip">${L(ex.explain)}</div>`));
    return div;
  }

  function pageWorkshops(filter) {
    const sv = App.lang === 'sv';
    const list = filter === 'exam' ? WORKSHOPS.filter((w) => w.exam) : filter ? WORKSHOPS.filter((w) => w.lesson === filter) : null;
    const tabs = `<div class="controls"><a class="btn ${!filter ? 'primary' : ''}" href="#/workshops">${t('filter_all')}</a>${LESSONS.map((l) => {
      const ws = WORKSHOPS.filter((w) => w.lesson === l.id), d = ws.filter((w) => store.has('ws', w.id)).length;
      return `<a class="btn ${filter === l.id ? 'primary' : ''}" href="#/workshops/${l.id}">L${l.num} <span class="small">${d}/${ws.length}</span></a>`;
    }).join('')}<a class="btn ${filter === 'exam' ? 'primary' : ''}" href="#/workshops/exam">🎯 ${sv ? 'Tentauppgifter' : 'Exam tasks'}</a></div>`;
    if (!list) {
      h(`<h1>🛠️ ${t('nav_workshops')}</h1><p>${sv ? 'Uppgifterna kommer från lektionernas labbscenarier, självstudieuppgifterna (S01–S14, B01–B14) och exempeltentans praktiska uppgifter (E1–E8). SQL-uppgifter rättas automatiskt genom att jämföra ditt resultat med facit på en färsk databas.' : 'Tasks come from the lesson lab scenarios, the self-study tasks (S01–S14, B01–B14) and the sample exam\'s practical tasks (E1–E8). SQL tasks are checked automatically by comparing your result with the reference solution on a fresh database.'}</p>${tabs}
      <div class="grid">${LESSONS.map((l) => {
        const ws = WORKSHOPS.filter((w) => w.lesson === l.id), d = ws.filter((w) => store.has('ws', w.id)).length;
        return `<a class="tile" href="#/workshops/${l.id}"><span class="pill accent">${t('lesson')} ${l.num}</span><h3>${L(l.title)}</h3><p>${ws.length} ${sv ? 'uppgifter' : 'tasks'} · ${d} ${sv ? 'klara' : 'done'}</p><div class="progress" style="margin-top:8px"><div style="width:${ws.length ? (100 * d / ws.length) : 0}%"></div></div></a>`;
      }).join('')}</div>${footer()}`);
      return;
    }
    const l = LESSONS.find((x) => x.id === filter);
    h(`<h1>🛠️ ${filter === 'exam' ? (sv ? 'Tentauppgifter E1–E8' : 'Exam tasks E1–E8') : `${t('nav_workshops')} · ${t('lesson')} ${l.num}: ${L(l.title)}`}</h1>${tabs}
      ${l ? `<p><a href="#/lesson/${l.id}">← ${sv ? 'Tillbaka till lektionen' : 'Back to the lesson'}</a></p>` : ''}<div id="exlist"></div>${footer()}`);
    const box = app.querySelector('#exlist');
    list.forEach((ex) => box.appendChild(exerciseEl(ex)));
    if (!list.length) box.innerHTML = '<p class="muted">—</p>';
  }

  // ---------------- experiments ----------------
  function pageExperiments() {
    const sv = App.lang === 'sv';
    h(`<h1>🧪 ${t('nav_experiments')}</h1><p>${sv ? 'Interaktiva labbar som gör de svåraste begreppen synliga. Allt körs i webbläsaren mot en egen kopia av databaserna.' : 'Interactive labs that make the hardest concepts visible. Everything runs in your browser against a private copy of the databases.'}</p>
      <div class="grid">${EXPERIMENTS.map((e) => tile('#/experiment/' + e.id, e.icon, L(e.title), L(e.desc))).join('')}</div>${footer()}`);
  }
  async function pageExperiment(id) {
    const e = EXPERIMENTS.find((x) => x.id === id); if (!e) return pageExperiments();
    const l = LESSONS.find((x) => x.id === e.lesson);
    h(`<p><a href="#/experiments">← ${t('nav_experiments')}</a></p><h1>${e.icon} ${L(e.title)}</h1><p class="muted">${L(e.desc)}</p>${l ? `<p class="small">${t('lesson')} ${l.num}: <a href="#/lesson/${l.id}">${L(l.title)}</a></p>` : ''}<div id="exp"><div class="loading">${t('loading_engine')}</div></div>${footer()}`);
    const ok = await App.ready; const box = app.querySelector('#exp'); if (!box) return;
    if (!ok) { box.innerHTML = `<div class="warn">${t('engine_fail')}</div>`; return; }
    box.innerHTML = ''; e.render(box);
  }

  // ---------------- playground ----------------
  let pgCtx = null, pgCode = null;
  async function pagePlayground() {
    const sv = App.lang === 'sv';
    pgCode = pgCode || `-- ${sv ? 'Fri lekplats. Prova vad du vill!' : 'Free playground. Try anything!'}
SELECT s.student_id, s.full_name, COUNT(e.course_id) AS courses
FROM Students AS s
LEFT JOIN Enrollments AS e ON e.student_id = s.student_id
GROUP BY s.student_id, s.full_name
ORDER BY courses DESC, s.student_id;`;
    h(`<h1>💻 ${t('nav_playground')}</h1><p class="small muted">${t('sandbox_note')}</p>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:16px" id="pgg"><div id="pgr"></div><div class="card schema-list" id="pgs" style="margin:0;align-self:start"><b>${t('schema')}</b><div class="loading">${t('loading_engine')}</div></div></div>
      <h3>${t('examples')}</h3><div class="controls" id="pgx"></div>${footer()}`);
    if (window.innerWidth < 860) app.querySelector('#pgg').style.gridTemplateColumns = '1fr';
    const ok = await App.ready; if (!ok) { app.querySelector('#pgs').innerHTML = t('engine_fail'); }
    if (ok && !pgCtx) pgCtx = Engine.fresh();
    const runner = App.runnerEl(pgCode, { ctxGetter: () => pgCtx, onResetDb: () => { pgCtx = Engine.fresh(); drawSchema(); } });
    runner.textarea.rows = 14; runner.textarea.oninput = () => { pgCode = runner.textarea.value; };
    const origRun = runner.run; runner.querySelector('.run').onclick = async () => { await origRun(); drawSchema(); };
    app.querySelector('#pgr').appendChild(runner);
    const drawSchema = () => {
      const box = app.querySelector('#pgs'); if (!box) return;
      if (App.mode === 'mysql') {
        Remote.schema().then((dbs) => {
          box.innerHTML = `<b>${t('schema')}</b> <span class="engine-badge mysql">🐬 MySQL</span>` + Object.entries(dbs).map(([db, ts]) => `<div class="small muted" style="margin-top:8px">${esc(db)}</div>` + (ts.length ? ts.map((tb) =>
            `<details><summary>${esc(tb.name)}${tb.type === 'view' ? ' <span class="pill">view</span>' : ''}</summary><div class="cols">${tb.columns.map((c) => (c.key === 'PRI' ? '🔑 ' : c.key === 'MUL' ? '🔗 ' : '') + esc(c.name)).join('<br>')}</div></details>`).join('') : '<div class="small muted">(empty)</div>')).join('');
        }).catch(() => { box.innerHTML = `<b>${t('schema')}</b><div class="warn">MySQL offline</div>`; });
        return;
      }
      if (!pgCtx) return;
      const tables = Engine.tableList(pgCtx.db); const groups = Object.assign({}, window.SCHEMA_GROUPS);
      const known = new Set(Object.values(groups).flat()); const mine = tables.filter((x) => !known.has(x.name)).map((x) => x.name);
      if (mine.length) groups[sv ? 'Dina objekt' : 'Your objects'] = mine;
      app.querySelector('#pgs').innerHTML = `<b>${t('schema')}</b>` + Object.entries(groups).map(([g, ts]) => `<div class="small muted" style="margin-top:8px">${g}</div>` + ts.filter((n) => tables.find((x) => x.name === n)).map((n) => {
        const cols = pgCtx.db.exec(`PRAGMA table_info("${n}")`)[0];
        return `<details><summary>${n}${tables.find((x) => x.name === n).type === 'view' ? ' <span class="pill">view</span>' : ''}</summary><div class="cols">${cols ? cols.values.map((c) => (c[5] ? '🔑 ' : '') + c[1]).join('<br>') : ''}</div></details>`;
      }).join('')).join('');
    };
    drawSchema();
    document.addEventListener('mode-changed', drawSchema);
    const examples = [
      ['SHOW TABLES', 'USE SchoolDB;\nSHOW TABLES;\nDESCRIBE Enrollments;'],
      ['JOIN ×3', 'SELECT s.full_name, c.title, e.enrolled_on\nFROM Students AS s\nJOIN Enrollments AS e ON e.student_id = s.student_id\nJOIN Courses AS c ON c.course_id = e.course_id\nORDER BY s.student_id;'],
      ['GROUP BY', 'SELECT t.team_name, COALESCE(SUM(ps.goals), 0) AS goals\nFROM Teams AS t\nLEFT JOIN Players AS p ON p.team_id = t.team_id\nLEFT JOIN PlayerMatchStats AS ps ON ps.player_id = p.player_id\nGROUP BY t.team_id, t.team_name\nORDER BY goals DESC;'],
      ['Transaction', 'START TRANSACTION;\nUPDATE Accounts SET balance = balance - 100 WHERE account_id = 1;\nSELECT * FROM Accounts;\nROLLBACK;\nSELECT * FROM Accounts;'],
      ['Procedure', 'DELIMITER $$\nCREATE PROCEDURE p_Open(IN p_loc VARCHAR(50))\nBEGIN\n  SELECT t.ticket_id, d.asset_tag, t.summary\n  FROM Tickets AS t JOIN Devices AS d ON d.device_id = t.device_id\n  WHERE t.status = \'open\' AND d.location = p_loc;\nEND$$\nDELIMITER ;\nCALL p_Open(\'Lab A\');'],
      ['Window', 'SELECT p.full_name, ps.match_id, ps.goals,\n  SUM(ps.goals) OVER (PARTITION BY p.player_id ORDER BY ps.match_id) AS running_total\nFROM Players AS p JOIN PlayerMatchStats AS ps ON ps.player_id = p.player_id\nORDER BY p.player_id, ps.match_id;'],
    ];
    const ex = app.querySelector('#pgx');
    examples.forEach(([label, code]) => { const b = document.createElement('button'); b.className = 'btn small'; b.textContent = label; b.onclick = () => { runner.textarea.value = code; pgCode = code; runner.querySelector('.run').click(); }; ex.appendChild(b); });
  }

  // ---------------- sample exam ----------------
  function pageExam() {
    const sv = App.lang === 'sv', E = SAMPLE_EXAM;
    h(`<h1>📝 ${t('nav_mock')}</h1><p>${L(E.intro)}</p><div id="qs"></div><div class="note">${L(E.tasksNote)} <a href="#/workshops/exam">${sv ? 'Gå till E1–E8 →' : 'Go to E1–E8 →'}</a></div>${footer()}`);
    const box = app.querySelector('#qs');
    E.questions.forEach((q) => {
      const card = document.createElement('div'); card.className = 'ex';
      card.innerHTML = `<div class="head"><h3>${L(q.title)}</h3></div><div class="body"><div>${L(q.text)}</div></div>`;
      const body = card.querySelector('.body');
      if (q.type === 'free') {
        const ta = document.createElement('textarea'); ta.className = 'blank'; ta.style.cssText = 'width:100%;min-height:150px;font-family:inherit;font-size:.93rem;padding:8px';
        ta.placeholder = t('your_answer'); ta.value = localStorage.getItem('exam_' + q.id) || ''; ta.oninput = () => localStorage.setItem('exam_' + q.id, ta.value);
        body.appendChild(ta);
        const d = document.createElement('details'); d.className = 'reveal';
        d.innerHTML = `<summary>📘 ${t('model_answer')}</summary><div class="tip">${L(q.model)}</div><div class="card"><b>${sv ? 'Poängpunkter att få med' : 'Points to include'}</b><ul>${L(q.points).map((p) => `<li><label><input type="checkbox"> ${p}</label></li>`).join('')}</ul></div>`;
        body.appendChild(d);
      } else if (q.type === 'blanks') {
        const ex = { id: 'exam-' + q.id, kind: 'blanks', title: q.title, task: tx0(), template: q.template, answers: q.answers };
        const el = exerciseEl(ex); const pre = el.querySelector('pre.blanks'); const ctrls = el.querySelector('.controls'); const vb = ctrls.nextSibling;
        body.appendChild(pre); body.appendChild(ctrls); body.appendChild(vb);
        const d = document.createElement('details'); d.className = 'reveal'; d.innerHTML = `<summary>📘 ${t('model_answer')}</summary><div class="tip">${L(q.model)}</div>`; body.appendChild(d);
        body.appendChild(App.runnerEl(`SELECT s.student_id, s.full_name\nFROM Students AS s\nLEFT JOIN Enrollments AS e\n    ON e.student_id = s.student_id\nWHERE e.student_id IS NULL\nORDER BY s.student_id ASC;`));
      } else if (q.type === 'mc') {
        const opts = document.createElement('div'); opts.className = 'q'; opts.innerHTML = `<div class="opts">${q.options.map((o, i) => `<button class="opt" data-i="${i}">${L(o)}</button>`).join('')}</div><div class="expl"></div>`;
        body.appendChild(opts);
        opts.querySelectorAll('.opt').forEach((b) => b.onclick = () => {
          opts.querySelectorAll('.opt').forEach((x) => { x.disabled = true; if (+x.dataset.i === q.correct) x.classList.add('right'); });
          if (+b.dataset.i !== q.correct) b.classList.add('wrong');
          opts.querySelector('.expl').innerHTML = `<div class="tip">${L(q.model)}</div>`;
        });
      }
      box.appendChild(card);
    });
  }
  const tx0 = () => ({ en: '', sv: '' });

  // ---------------- quiz ----------------
  let quizState = null;
  function pageQuiz() {
    const sv = App.lang === 'sv';
    if (!quizState) {
      h(`<h1>❓ ${t('nav_quiz')}</h1><p>${sv ? `${QUIZ.length} frågor i banken. Välj ämne och antal.` : `${QUIZ.length} questions in the bank. Choose topic and length.`}</p>
        <div class="card"><div class="controls"><label>${sv ? 'Ämne' : 'Topic'} <select id="qt"><option value="">${t('filter_all')}</option>${LESSONS.map((l) => `<option value="${l.id}">L${l.num} · ${L(l.title)}</option>`).join('')}</select></label>
        <label>${sv ? 'Antal' : 'Questions'} <select id="qn"><option>10</option><option selected>20</option><option value="999">${t('filter_all')}</option></select></label>
        <button class="btn primary" id="qgo">${sv ? 'Starta' : 'Start'}</button></div>
        <p class="small muted">${t('quiz_best')}: <b>${store.get().quizBest || 0}%</b></p></div>${footer()}`);
      app.querySelector('#qgo').onclick = () => {
        const topic = app.querySelector('#qt').value, n = +app.querySelector('#qn').value;
        let pool = QUIZ.filter((q) => !topic || q.topic === topic).slice();
        pool.sort(() => Math.random() - 0.5); pool = pool.slice(0, n);
        quizState = { pool, i: 0, score: 0, answered: false, topic };
        pageQuiz();
      };
      return;
    }
    const s = quizState;
    if (s.i >= s.pool.length) {
      const pct = Math.round(100 * s.score / s.pool.length);
      const p = store.get(); if (!s.topic && s.pool.length >= 10) { p.quizBest = Math.max(p.quizBest || 0, pct); store.set(p); }
      h(`<h1>❓ ${t('nav_quiz')}</h1><div class="hero"><h2 style="margin-top:0">${t('score')}: ${s.score}/${s.pool.length} (${pct}%)</h2><p>${pct >= 90 ? (sv ? '🔥 Grymt! Du är redo.' : '🔥 Excellent! You are ready.') : pct >= 70 ? (sv ? '👍 Bra! Läs förklaringarna för de du missade.' : '👍 Good! Read the explanations for the ones you missed.') : (sv ? '📖 Gå tillbaka till lektionerna för ämnena du missade och försök igen.' : '📖 Revisit the lessons for the topics you missed and try again.')}</p>
        <button class="btn primary" id="qre">${t('restart')}</button></div>${footer()}`);
      app.querySelector('#qre').onclick = () => { quizState = null; pageQuiz(); };
      return;
    }
    const q = s.pool[s.i];
    const lesson = LESSONS.find((l) => l.id === q.topic);
    h(`<h1>❓ ${t('nav_quiz')}</h1><div class="progress"><div style="width:${100 * s.i / s.pool.length}%"></div></div>
      <div class="q card"><div class="small muted">${s.i + 1} / ${s.pool.length} · ${t('lesson')} ${lesson ? lesson.num : ''} · ${t('score')} ${s.score}</div><h3 style="margin-top:6px">${L(q.q)}</h3>
      <div class="opts">${q.opts.map((o, i) => `<button class="opt" data-i="${i}">${esc(L(o))}</button>`).join('')}</div><div class="expl"></div>
      <div class="controls"><button class="btn primary" id="qnext" style="display:none">${t('next')} →</button><button class="btn" id="qquit">${t('restart')}</button></div></div>${footer()}`);
    app.querySelectorAll('.opt').forEach((b) => b.onclick = () => {
      app.querySelectorAll('.opt').forEach((x) => { x.disabled = true; if (+x.dataset.i === q.correct) x.classList.add('right'); });
      const right = +b.dataset.i === q.correct; if (right) s.score++; else b.classList.add('wrong');
      app.querySelector('.expl').innerHTML = `<div class="${right ? 'tip' : 'warn'}">${right ? '✅ ' : '❌ '}${L(q.why)} ${lesson ? `<a href="#/lesson/${lesson.id}">→ ${t('lesson')} ${lesson.num}</a>` : ''}</div>`;
      app.querySelector('#qnext').style.display = '';
    });
    app.querySelector('#qnext').onclick = () => { s.i++; pageQuiz(); };
    app.querySelector('#qquit').onclick = () => { quizState = null; pageQuiz(); };
  }

  // ---------------- flashcards ----------------
  let fc = null;
  function pageFlash() {
    const sv = App.lang === 'sv';
    if (!fc) fc = { order: FLASHCARDS.map((_, i) => i), i: 0, flipped: false, again: new Set(JSON.parse(localStorage.getItem('fc_again') || '[]')), dir: 'sv' };
    const c = FLASHCARDS[fc.order[fc.i]];
    const front = fc.dir === 'sv' ? c.sv : c.en, back2 = fc.dir === 'sv' ? c.en : c.sv;
    h(`<h1>🃏 ${t('nav_flash')}</h1><p class="small muted">${t('flip')} · ${fc.i + 1}/${fc.order.length} · ${sv ? 'öva igen-högen' : 'practise-again pile'}: ${fc.again.size}</p>
      <div class="flash ${fc.flipped ? 'flipped' : ''}" id="card"><div class="inner"><div class="face"><div class="term">${esc(front)}</div><div class="sub">${fc.dir === 'sv' ? 'svenska → ?' : 'English → ?'}</div></div>
      <div class="face back"><div class="term" style="font-size:1.25rem">${esc(back2)}</div><p>${L(c.def)}</p></div></div></div>
      <div class="controls" style="justify-content:center"><button class="btn" id="fp">← ${t('prev')}</button><button class="btn" id="fu">🔁 ${t('unknown')}</button><button class="btn good" id="fk">✓ ${t('known')}</button><button class="btn" id="fn">${t('next')} →</button></div>
      <div class="controls" style="justify-content:center"><button class="btn small" id="fs">🔀 ${t('shuffle')}</button><button class="btn small" id="fd">⇄ ${fc.dir === 'sv' ? 'SV → EN' : 'EN → SV'}</button><button class="btn small" id="fa">${sv ? 'Bara öva igen-högen' : 'Only the practise-again pile'}</button><button class="btn small" id="fall">${sv ? 'Alla kort' : 'All cards'}</button></div>
      <h2>${sv ? 'Alla begrepp' : 'All terms'}</h2><div class="tablewrap"><table class="info"><tr><th>Svenska</th><th>English</th><th>${sv ? 'Betydelse' : 'Meaning'}</th></tr>${FLASHCARDS.map((f) => `<tr><td><b>${esc(f.sv)}</b></td><td>${esc(f.en)}</td><td>${L(f.def)}</td></tr>`).join('')}</table></div>${footer()}`);
    const save = () => localStorage.setItem('fc_again', JSON.stringify([...fc.again]));
    const go = (d) => { fc.i = (fc.i + d + fc.order.length) % fc.order.length; fc.flipped = false; pageFlash(); };
    app.querySelector('#card').onclick = () => { fc.flipped = !fc.flipped; app.querySelector('#card').classList.toggle('flipped', fc.flipped); };
    app.querySelector('#fp').onclick = () => go(-1); app.querySelector('#fn').onclick = () => go(1);
    app.querySelector('#fk').onclick = () => { fc.again.delete(fc.order[fc.i]); save(); go(1); };
    app.querySelector('#fu').onclick = () => { fc.again.add(fc.order[fc.i]); save(); go(1); };
    app.querySelector('#fs').onclick = () => { fc.order.sort(() => Math.random() - 0.5); fc.i = 0; fc.flipped = false; pageFlash(); };
    app.querySelector('#fd').onclick = () => { fc.dir = fc.dir === 'sv' ? 'en' : 'sv'; fc.flipped = false; pageFlash(); };
    app.querySelector('#fa').onclick = () => { if (fc.again.size) { fc.order = [...fc.again]; fc.i = 0; fc.flipped = false; pageFlash(); } };
    app.querySelector('#fall').onclick = () => { fc.order = FLASHCARDS.map((_, i) => i); fc.i = 0; fc.flipped = false; pageFlash(); };
  }
  document.addEventListener('keydown', (e) => {
    if (!location.hash.startsWith('#/flashcards') || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') app.querySelector('#fn') && app.querySelector('#fn').click();
    if (e.key === 'ArrowLeft') app.querySelector('#fp') && app.querySelector('#fp').click();
    if (e.key === ' ') { e.preventDefault(); app.querySelector('#card') && app.querySelector('#card').click(); }
  });

  // ---------------- project ----------------
  function pageProject() {
    const sv = App.lang === 'sv', P = PROJECT;
    h(`<h1>🎓 ${t('nav_project')}</h1><p>${L(P.intro)}</p>
      <h2>${sv ? 'De 14 kraven – checklista' : 'The 14 requirements — checklist'}</h2>
      <div class="day"><ul>${P.reqs.map((r, i) => { const done = store.has('proj', i); return `<li class="${done ? 'done' : ''}"><input type="checkbox" data-proj="${i}" ${done ? 'checked' : ''}><span><b>${i + 1}. ${L(r[0])}</b><br><span class="small muted">${L(r[1])}</span></span></li>`; }).join('')}</ul></div>
      <h2>${sv ? 'Exempelprojekt: gymbokning (lärarens exempel)' : 'Example project: gym booking (teacher\'s example)'}</h2>
      <p>${sv ? 'Kör skelettet nedan i sandlådan för att se en komplett minimodell med 1:N, M:N, raderingsregler, testdata, rapport och vy. Anpassa sedan till din egen idé – kopiera inte rakt av.' : 'Run the skeleton below in the sandbox to see a complete mini model with 1:N, M:N, delete rules, test data, report and view. Then adapt it to your own idea — do not copy it as is.'}</p><div id="psql"></div>
      <h3>${sv ? 'Pythonprogrammet (krav 11–12)' : 'The Python program (requirements 11–12)'}</h3><pre class="code">${App.highlight(P.examplePy, 'python')}</pre>
      <h3>${sv ? 'Säkerhetstext (krav 13) – mall' : 'Security text (requirement 13) — template'}</h3><div class="card">${L(P.security)}</div>
      <h2>${sv ? 'Presentationen 14 december' : 'The presentation on 14 December'}</h2><ol>${L(P.presentation).map((x) => `<li>${x}</li>`).join('')}</ol>
      <div class="tip">${sv ? 'Tips: ha ett återställningsskript (DROP + CREATE + INSERT) så att demon alltid startar från samma data. Testa körguiden på en kamrats dator.' : 'Tip: keep a reset script (DROP + CREATE + INSERT) so the demo always starts from the same data. Test your run guide on a classmate\'s computer.'}</div>${footer()}`);
    app.querySelector('#psql').appendChild(App.runnerEl(P.exampleSQL, { ctxGetter: () => { if (!App._pctx) App._pctx = Engine.fresh(); return App._pctx; }, onResetDb: () => { App._pctx = Engine.fresh(); } }));
    app.querySelectorAll('[data-proj]').forEach((cb) => cb.onchange = () => { store.mark('proj', cb.dataset.proj, cb.checked); cb.closest('li').classList.toggle('done', cb.checked); });
  }

  // ---------------- cheat sheet ----------------
  function pageCheat() {
    const sv = App.lang === 'sv';
    h(`<h1>📋 ${t('nav_cheat')}</h1><p>${sv ? 'Allt viktigt på en sida. Skriv gärna ut den (Ctrl+P).' : 'Everything important on one page. Feel free to print it (Ctrl+P).'}</p>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(420px,1fr))">${CHEAT.map((c) => `<div class="card" style="margin:0"><h3 style="margin-top:0">${L(c.h)}</h3><pre class="code">${App.highlight(c.code, c.h.en.startsWith('Python') ? 'python' : 'sql')}</pre></div>`).join('')}</div>${footer()}`);
  }

  // ---------------- Docker & DBeaver live lab ----------------
  async function pageMysql() {
    const sv = App.lang === 'sv';
    const T = (en, s) => (sv ? s : en);
    const code = (c, l) => `<pre class="code">${App.highlight(c, l || 'bash')}</pre>`;
    h(`<h1>🐬 Docker & DBeaver ${T('live lab', 'livelabb')}</h1>
      <p>${T('Run the course databases on a <b>real MySQL 8.4 server in Docker</b>, open the same data in <b>DBeaver</b>, and let this website talk to it. Everything you do here shows up in DBeaver and the other way round — like at work.',
             'Kör kursdatabaserna på en <b>riktig MySQL 8.4-server i Docker</b>, öppna samma data i <b>DBeaver</b> och låt den här sajten prata med den. Allt du gör här syns i DBeaver och tvärtom – precis som i arbetslivet.')}</p>
      <div class="card" id="mstatus"><span class="loading">${T('Checking the lab…', 'Kontrollerar labbet…')}</span></div>
      <div class="diagram">${archSvg()}</div>

      <h2>1 · ${T('Start the lab (once per computer start)', 'Starta labbet (en gång per datorstart)')}</h2>
      <p>${T('Docker must be running. In a terminal:', 'Docker måste vara igång. I en terminal:')}</p>
      ${code(`git clone https://github.com/Ray-max1111-000/databasteknik-study-lab.git   # ${T('first time only', 'bara första gången')}
cd databasteknik-study-lab/docker
docker compose up -d --build
docker compose ps          # ${T('wait until mysql is "healthy"', 'vänta tills mysql är "healthy"')}`)}
      <p class="small muted">${T('Stop with', 'Stoppa med')} <code>docker compose stop</code>. ${T('Data survives restarts (Docker volume). Start over completely:', 'Data finns kvar mellan omstarter (Docker-volym). Börja helt om:')} <code>docker compose down -v</code>.</p>
      <div class="exam">${T('Then open the site <b>through the lab</b>:', 'Öppna sedan sajten <b>via labbet</b>:')} <a href="${LAB_URL}"><b>${LAB_URL}</b></a> — ${T('the same site, but served by your Docker lab, so it is allowed to talk to MySQL. (The public github.io link always works in Sandbox mode, but browsers block public sites from reaching your own computer.)', 'samma sajt, men levererad av ditt Docker-labb, så den får prata med MySQL. (Den publika github.io-länken fungerar alltid i sandlådeläge, men webbläsare blockerar publika sajter från att nå din egen dator.)')}</div>
      <p>${T('Then switch the top bar to', 'Byt sedan i toppen till')} <b>🐬 MySQL</b>. ${T('All lesson examples and the Playground now run on the real server. Workshops are still <i>graded</i> in the sandbox (it needs a fresh database per check), but get a "🐬 Try on MySQL" button.', 'Alla lektionsexempel och lekplatsen körs nu på riktiga servern. Workshops <i>rättas</i> fortfarande i sandlådan (den behöver en färsk databas per rättning) men får knappen ”🐬 Prova på MySQL”.')}</p>

      <h2>2 · ${T('Connect DBeaver', 'Anslut DBeaver')}</h2>
      <ol><li>${T('DBeaver → <b>Database → New Database Connection</b> → <b>MySQL</b> → Next.', 'DBeaver → <b>Database → New Database Connection</b> → <b>MySQL</b> → Next.')}</li>
      <li>${T('Fill in:', 'Fyll i:')}</li></ol>
      <table class="info"><tr><th>${T('Setting', 'Inställning')}</th><th>${T('Value', 'Värde')}</th></tr>
        <tr><td>Server Host</td><td><code>127.0.0.1</code></td></tr><tr><td>Port</td><td><code>3330</code></td></tr>
        <tr><td>Database</td><td>${T('leave empty (to see all databases)', 'lämna tomt (för att se alla databaser)')}</td></tr>
        <tr><td>Username</td><td><code>student</code></td></tr><tr><td>Password</td><td><code>LocalStudent_2026!</code> <span class="small muted">(${T('local lab only', 'endast lokal labb')})</span></td></tr>
        <tr><td>Driver properties</td><td><code>allowPublicKeyRetrieval = true</code>, <code>useSSL = false</code></td></tr></table>
      <ol start="3"><li>${T('<b>Test Connection</b> (let DBeaver download the driver) → Finish. Expand the connection: SchoolDB, FootballDB, BankDB, SupportStudyDB and MyProjectDB.', '<b>Test Connection</b> (låt DBeaver hämta drivrutinen) → Finish. Expandera anslutningen: SchoolDB, FootballDB, BankDB, SupportStudyDB och MyProjectDB.')}</li>
      <li>${T('ER diagram: right-click SchoolDB → <b>View Diagram</b>. Compare with Lesson 3!', 'ER-diagram: högerklicka SchoolDB → <b>View Diagram</b>. Jämför med lektion 3!')}</li></ol>
      <div class="tip">${T('Your course Python labs (Lektion 7) work too: in <code>config.json</code> use host <code>127.0.0.1</code>, port <code>3330</code>, user <code>app_student</code> / <code>LocalApp_2026!</code> (or <code>app_bank</code> / <code>LocalBank_2026!</code> for bank.py).', 'Kursens Pythonlabbar (lektion 7) fungerar också: i <code>config.json</code> använd host <code>127.0.0.1</code>, port <code>3330</code>, användare <code>app_student</code> / <code>LocalApp_2026!</code> (eller <code>app_bank</code> / <code>LocalBank_2026!</code> för bank.py).')}</div>

      <h2>3 · ${T('Live experiments', 'Liveexperiment')}</h2>
      <div id="mlive"></div>${footer()}`);

    const live = app.querySelector('#mlive');
    const sidA = Remote.sid, sidB = Remote.sid + '-B';
    const section = (title, intro, parts) => {
      const c = document.createElement('div'); c.className = 'card'; c.innerHTML = `<h3 style="margin-top:0">${title}</h3><div>${intro}</div>`;
      parts.forEach((p) => c.appendChild(p)); live.appendChild(c);
    };
    const R = (sql, sid, label) => App.runnerEl(sql, { forceMysql: true, sid, label, noDbReset: true });
    const pair = (a, b) => { const d = document.createElement('div'); d.className = 'split'; d.appendChild(a); d.appendChild(b); return d; };
    const note = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };

    section('🔄 ' + T('A. Live sync: website ⇄ DBeaver', 'A. Livesynk: sajten ⇄ DBeaver'),
      T('Insert a student here, then run <code>SELECT * FROM SchoolDB.Students;</code> in DBeaver (or press F5 on the table\'s Data tab). Change her email in DBeaver and run the SELECT here again.', 'Lägg in en student här, kör sedan <code>SELECT * FROM SchoolDB.Students;</code> i DBeaver (eller F5 på tabellens Data-flik). Ändra hennes e-post i DBeaver och kör SELECT här igen.'),
      [R(`USE SchoolDB;
INSERT INTO Students (full_name, email, started_on)
VALUES ('Live Test', 'live@example.test', CURDATE());
SELECT s.student_id, s.full_name, s.email, s.started_on
FROM Students AS s ORDER BY s.student_id DESC LIMIT 3;`, sidA)]);

    section('🔒 ' + T('B. Two connections: transaction isolation', 'B. Två anslutningar: transaktionsisolering'),
      T('Each box is its <b>own MySQL connection</b> (like two apps). Run them in order: <b>A1</b> starts a transfer but does not commit → <b>B1</b> still sees the old balances (uncommitted changes are invisible to others) → <b>A2</b> COMMIT → <b>B1</b> again: now B sees them. DBeaver is a third connection: try its SELECT between A1 and A2.', 'Varje ruta är en <b>egen MySQL-anslutning</b> (som två appar). Kör i ordning: <b>A1</b> startar en överföring men committar inte → <b>B1</b> ser fortfarande gamla saldon (ej committade ändringar syns inte för andra) → <b>A2</b> COMMIT → <b>B1</b> igen: nu ser B dem. DBeaver är en tredje anslutning: prova dess SELECT mellan A1 och A2.'),
      [pair(R(`-- A1
USE BankDB;
START TRANSACTION;
UPDATE Accounts SET balance = balance - 125.00 WHERE account_id = 1;
UPDATE Accounts SET balance = balance + 125.00 WHERE account_id = 2;
SELECT account_id, balance FROM Accounts;   -- A sees its own changes`, sidA, T('connection A', 'anslutning A')),
        R(`-- B1
USE BankDB;
SELECT account_id, balance FROM Accounts;`, sidB, T('connection B', 'anslutning B'))),
      R(`-- A2  (or ROLLBACK; to undo)
COMMIT;`, sidA, T('connection A', 'anslutning A'))]);

    section('⏳ ' + T('C. Two writers: row locks and lock wait timeout', 'C. Två skrivare: radlås och lock wait timeout'),
      T('<b>A</b> updates account 1 inside a transaction and holds the row lock. <b>B</b> tries to update the same row: it waits, and after 5 seconds gets <b>Error 1205 (lock wait timeout)</b>. Finish A with COMMIT/ROLLBACK and run B again — now it goes through. This is why the course\'s bank.py locks rows with <code>SELECT … FOR UPDATE</code> in a fixed order.', '<b>A</b> uppdaterar konto 1 i en transaktion och håller radlåset. <b>B</b> försöker uppdatera samma rad: den väntar och får efter 5 sekunder <b>fel 1205 (lock wait timeout)</b>. Avsluta A med COMMIT/ROLLBACK och kör B igen – nu går den igenom. Därför låser kursens bank.py rader med <code>SELECT … FOR UPDATE</code> i fast ordning.'),
      [pair(R(`USE BankDB;
START TRANSACTION;
SELECT balance FROM Accounts WHERE account_id = 1 FOR UPDATE;
UPDATE Accounts SET balance = balance - 10 WHERE account_id = 1;
-- now run B, then come back and:  ROLLBACK;`, sidA, T('connection A', 'anslutning A')),
        R(`USE BankDB;
SET SESSION innodb_lock_wait_timeout = 5;
UPDATE Accounts SET balance = balance + 10 WHERE account_id = 1;`, sidB, T('connection B', 'anslutning B'))),
      R('ROLLBACK;', sidA, T('connection A', 'anslutning A'))]);

    section('🛡️ ' + T('D. Real privileges: an account that may only read one view', 'D. Riktiga behörigheter: ett konto som bara får läsa en vy'),
      T('Creates a view and the user <code>report_reader</code>. Then make a <b>new DBeaver connection</b> as <code>report_reader</code> / <code>Reader_2026!</code> (port 3330): <code>SELECT * FROM SchoolDB.v_CourseStatistics;</code> works, <code>SELECT * FROM SchoolDB.Students;</code> gives <b>Error 1142 (SELECT command denied)</b>. Least privilege, for real.', 'Skapar en vy och användaren <code>report_reader</code>. Gör sedan en <b>ny DBeaver-anslutning</b> som <code>report_reader</code> / <code>Reader_2026!</code> (port 3330): <code>SELECT * FROM SchoolDB.v_CourseStatistics;</code> fungerar, <code>SELECT * FROM SchoolDB.Students;</code> ger <b>fel 1142 (SELECT command denied)</b>. Minsta behörighet, på riktigt.'),
      [R(`USE SchoolDB;
-- DEFINER security: the reader needs rights on the VIEW only, not on the base tables
CREATE OR REPLACE SQL SECURITY DEFINER VIEW v_CourseStatistics AS
SELECT c.course_id AS CourseID, c.title, COUNT(e.student_id) AS student_count
FROM Courses AS c LEFT JOIN Enrollments AS e ON e.course_id = c.course_id
GROUP BY c.course_id, c.title;

CREATE USER IF NOT EXISTS 'report_reader'@'%' IDENTIFIED BY 'Reader_2026!';
GRANT SELECT ON SchoolDB.v_CourseStatistics TO 'report_reader'@'%';
SHOW GRANTS FOR 'report_reader'@'%';
-- clean up later:  DROP USER 'report_reader'@'%';`, sidA)]);

    section('⚡ ' + T('E. Real EXPLAIN ANALYZE and an index', 'E. Riktig EXPLAIN ANALYZE och ett index'),
      T('Run the whole box. Compare <code>type</code>/<code>key</code>/<code>rows</code> before and after the index, and the real timings in EXPLAIN ANALYZE.', 'Kör hela rutan. Jämför <code>type</code>/<code>key</code>/<code>rows</code> före och efter indexet, och de verkliga tiderna i EXPLAIN ANALYZE.'),
      [R(`USE SupportStudyDB;
EXPLAIN SELECT t.ticket_id FROM Tickets AS t WHERE t.status = 'open' AND t.created_at < '2026-12-05';
CREATE INDEX idx_tickets_status_created ON Tickets (status, created_at);
EXPLAIN SELECT t.ticket_id FROM Tickets AS t WHERE t.status = 'open' AND t.created_at < '2026-12-05';
EXPLAIN ANALYZE SELECT t.ticket_id FROM Tickets AS t WHERE t.status = 'open' AND t.created_at < '2026-12-05';
DROP INDEX idx_tickets_status_created ON Tickets;`, sidA)]);

    section('🎓 ' + T('F. Your project: MyProjectDB', 'F. Ditt projekt: MyProjectDB'),
      T('An empty database that the Reset button never touches. Paste your project\'s CREATE TABLE script, test data and queries here or in DBeaver, and point your Python program at port 3330.', 'En tom databas som Återställ-knappen aldrig rör. Klistra in projektets CREATE TABLE-skript, testdata och frågor här eller i DBeaver, och peka ditt Pythonprogram på port 3330.'),
      [R(`USE MyProjectDB;
SHOW TABLES;`, sidA)]);

    const rb = document.createElement('div'); rb.className = 'controls';
    rb.innerHTML = `<button class="btn">⟲ ${T('Reset the course databases in MySQL', 'Återställ kursdatabaserna i MySQL')}</button><span class="small muted">${T('Re-creates SchoolDB, FootballDB, BankDB, SupportStudyDB. MyProjectDB is kept.', 'Återskapar SchoolDB, FootballDB, BankDB, SupportStudyDB. MyProjectDB behålls.')}</span>`;
    rb.querySelector('button').onclick = async () => { rb.querySelector('button').disabled = true; try { await Remote.reset(); alertBox('✓ Reset'); } catch (e) { alertBox(esc(e.message)); } rb.querySelector('button').disabled = false; };
    live.appendChild(rb);

    const st = app.querySelector('#mstatus');
    const drawStatus = () => {
      if (!st.isConnected) return;
      st.innerHTML = Remote.online
        ? `<span class="dot on"></span> <b>${T('MySQL lab is running', 'MySQL-labbet är igång')}</b> · ${esc(Remote.version)} · API http://127.0.0.1:8787 · ${T('mode', 'läge')}: <b>${App.mode === 'mysql' ? '🐬 MySQL' : '🧪 Sandbox'}</b> ${App.mode !== 'mysql' ? `<button class="btn small primary" id="tomysql">${T('Switch to MySQL mode', 'Byt till MySQL-läge')}</button>` : ''}`
        : `<span class="dot off"></span> <b>${T('MySQL lab not reachable', 'MySQL-labbet nås inte')}</b> — ${T('start it with step 1. (The experiments below need it.)', 'starta det med steg 1. (Experimenten nedan kräver det.)')} <button class="btn small" id="recheck">${T('Check again', 'Kontrollera igen')}</button>`;
      const b1 = st.querySelector('#tomysql'); if (b1) b1.onclick = () => App.setMode('mysql');
      const b2 = st.querySelector('#recheck'); if (b2) b2.onclick = () => Remote.check();
    };
    document.addEventListener('remote-status', drawStatus);
    document.addEventListener('mode-changed', drawStatus);
    drawStatus(); Remote.check();
  }
  function archSvg() {
    const b = (x, w, t1, t2, col) => `<rect x="${x}" y="20" width="${w}" height="70" rx="10" fill="var(--panel)" stroke="${col}" stroke-width="2"/><text x="${x + w / 2}" y="50" text-anchor="middle" font-weight="700" font-size="14" fill="currentColor">${t1}</text><text x="${x + w / 2}" y="72" text-anchor="middle" font-size="11" fill="var(--muted)">${t2}</text>`;
    const arrow = (x1, x2, label) => `<line x1="${x1}" y1="55" x2="${x2}" y2="55" stroke="currentColor" stroke-width="1.5" marker-end="url(#ah)" marker-start="url(#ah2)"/><text x="${(x1 + x2) / 2}" y="45" text-anchor="middle" font-size="10" fill="var(--muted)">${label}</text>`;
    return `<svg viewBox="0 0 760 140" xmlns="http://www.w3.org/2000/svg" style="color:var(--text);font-family:system-ui;max-width:760px">
      <defs><marker id="ah" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="currentColor"/></marker><marker id="ah2" markerWidth="8" markerHeight="8" refX="1" refY="4" orient="auto"><path d="M8,0 L0,4 L8,8 z" fill="currentColor"/></marker></defs>
      ${b(10, 170, 'Study website', 'browser', 'var(--accent)')}${arrow(182, 268, 'HTTP :8787')}
      ${b(270, 150, 'Lab API', 'Docker · Python', 'var(--warn)')}${arrow(422, 508, 'SQL')}
      ${b(510, 140, 'MySQL 8.4', 'Docker · :3330', '#00758f')}      <rect x="300" y="100" width="190" height="34" rx="8" fill="var(--panel)" stroke="var(--good)" stroke-width="2"/><text x="395" y="122" text-anchor="middle" font-weight="700" font-size="13" fill="currentColor">DBeaver / Python</text>
      <line x1="492" y1="117" x2="575" y2="92" stroke="currentColor" stroke-width="1.5" marker-end="url(#ah)"/><text x="560" y="122" font-size="10" fill="var(--muted)">JDBC :3330</text>
    </svg>`;
  }

  // ================= GUIDED PROJECTS =================
  const REPO_URL = 'https://github.com/Ray-max1111-000/databasteknik-study-lab/tree/main/';
  const cleanStmt = (s) => s.replace(/^(\s*(--[^\n]*(\n|$)|\/\*[\s\S]*?\*\/))+/, '').trim();
  const tableOf = (s) => { const m = cleanStmt(s).match(/^(?:CREATE\s+TABLE|INSERT\s+INTO)\s+`?(\w+)/i); return m ? m[1] : null; };
  async function loadGuided(p) {
    if (p.sql) return p.sql;
    const get = (f) => fetch(`projects/${p.id}/sql/${f}.sql`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(f + '.sql ' + r.status); return r.text(); });
    const [schema, seed, views] = await Promise.all([get('schema'), get('seed'), get('views')]);
    p.sql = { schema, seed, views };
    return p.sql;
  }
  function resolveTokens(p, tokens) {
    return (tokens || []).map((tok) => {
      const [base, without] = tok.split('-');
      const src = p.sql[base];
      if (!without) return src;
      return Engine.split(src).filter((s) => tableOf(s) !== without).map((s) => s + ';').join('\n\n');
    }).join('\n\n');
  }
  function stepToExercise(p, st) {
    const ex = Object.assign({}, st);
    ex.setup = resolveTokens(p, st.setup);
    if (st.solution && st.solution.tables) {
      ex.solution = Engine.split(p.sql.schema).filter((s) => st.solution.tables.includes(tableOf(s))).map((s) => s + ';').join('\n\n');
    }
    if (!ex.setup) delete ex.setup;
    return ex;
  }
  const projDone = (p) => p.steps.filter((s) => store.has('ws', s.id)).length;

  function pageProjects() {
    const sv = App.lang === 'sv';
    h(`<h1>🧱 ${sv ? 'Projekt' : 'Projects'}</h1>
      <p>${sv ? 'Tre guidade projekt som täcker alla 14 krav i projektuppgiften – från grunderna till svåra saker som transaktioner och samtidighet. Varje steg rättas automatiskt, och varje projekt har ett riktigt program (Python eller Java) som du kör mot Docker-labbet. Gör minst ett guidat projekt, bygg sedan ditt eget i <b>Mitt projekt</b>-studion.' : 'Three guided projects that cover all 14 requirements of the assignment — from the basics to hard things like transactions and concurrency. Every step is checked automatically, and each project has a real program (Python or Java) that you run against the Docker lab. Do at least one guided project, then build your own in the <b>My assignment</b> studio.'}</p>
      <div class="grid">${GUIDED.map((p) => `<a class="tile" href="#/gp/${p.id}"><div class="ico">${p.icon}</div><h3>${L(p.title)}</h3>
        <div><span class="pill accent">${p.lang}</span><span class="pill">${L(p.level)}</span><span class="pill ${projDone(p) === p.steps.length ? 'good' : ''}">${projDone(p)}/${p.steps.length}</span></div>
        <p style="margin-top:6px">${L(p.pitch)}</p><div class="progress" style="margin-top:8px"><div style="width:${100 * projDone(p) / p.steps.length}%"></div></div></a>`).join('')}
        <a class="tile" href="#/studio" style="border-color:var(--good)"><div class="ico">🎓</div><h3>${sv ? 'Mitt projekt (studio)' : 'My assignment (studio)'}</h3><p>${sv ? 'Bygg din egen inlämning krav för krav: schema, testdata, frågor, vy, säkerhet och designval. Automatisk kontroll, ER-diagram och export till .sql + rapport.' : 'Build your own submission requirement by requirement: schema, test data, queries, view, security and design choices. Automatic check, ER diagram and export to .sql + report.'}</p></a></div>
      <h2>${sv ? 'Vilket språk?' : 'Which language?'}</h2>
      <table class="info"><tr><th>${sv ? 'Språk' : 'Language'}</th><th>${sv ? 'Drivrutin' : 'Driver'}</th><th>${sv ? 'Kommentar' : 'Comment'}</th></tr>
        <tr><td><b>Python</b></td><td><code>mysql-connector-python</code></td><td>${sv ? 'Det kursen använde i lektion 7 – säkraste valet. Projekt 1 och 3, startmall finns.' : 'What the course used in lesson 7 — the safest choice. Projects 1 and 3, starter template included.'}</td></tr>
        <tr><td><b>Java</b></td><td>JDBC + <code>mysql-connector-j</code></td><td>${sv ? 'Utmärkt (PreparedStatement, transaktioner). Projekt 2, startmall finns. Uppgiften kräver ”Python, C# eller annat överenskommet” – <b>fråga läraren</b> att Java är okej.' : 'Excellent (PreparedStatement, transactions). Project 2, starter template included. The brief says "Python, C# or another agreed language" — <b>ask the teacher</b> that Java is OK.'}</td></tr>
        <tr><td>C / C++</td><td>libmysqlclient / Connector/C++</td><td>${sv ? 'Möjligt (prepared statements finns), men mer kod för samma sak. Rekommenderas inte med 4 dagar kvar.' : 'Possible (prepared statements exist), but much more code for the same thing. Not recommended with 4 days left.'}</td></tr></table>
      <div class="tip">${sv ? 'Programmen finns i repot under' : 'The programs are in the repo under'} <a href="${REPO_URL}projects" target="_blank" rel="noopener">projects/</a> — ${sv ? 'klona repot, starta Docker-labbet och kör dem.' : 'clone the repo, start the Docker lab and run them.'}</div>${footer()}`);
  }

  async function pageGuided(id) {
    const p = GUIDED.find((x) => x.id === id); if (!p) return pageProjects();
    const sv = App.lang === 'sv';
    h(`<p><a href="#/projects">← ${sv ? 'Projekt' : 'Projects'}</a></p><h1>${p.icon} ${L(p.title)}</h1>
      <div><span class="pill accent">${p.lang}</span><span class="pill">${L(p.level)}</span><span class="pill">${p.db}</span><span class="pill" id="gpprog">${projDone(p)}/${p.steps.length}</span></div>
      <p>${L(p.pitch)}</p><div class="card"><b>${sv ? 'Det här kommer du förstå på djupet' : 'What you will understand deeply'}</b><ul>${L(p.learn).map((x) => `<li>${x}</li>`).join('')}</ul></div>
      <h2>${sv ? 'ER-diagram' : 'ER diagram'}</h2><div class="diagram">${p.er()}</div>
      <h2>${sv ? 'Kraven i uppgiften → stegen' : 'Assignment requirements → steps'}</h2><div id="reqmap"></div>
      <h2>${sv ? 'Kom igång' : 'Get started'}</h2><div id="gpsetup" class="loading">${t('loading_engine')}</div>
      <h2>${sv ? 'Stegen' : 'The steps'}</h2><div id="gpsteps"></div>
      <h2>💻 ${sv ? 'Programmet' : 'The program'} (${p.lang})</h2><div id="gpprog2"></div>
      <h2>🎤 ${sv ? 'Frågor du ska kunna svara på vid presentationen' : 'Questions you should be able to answer at the presentation'}</h2>
      ${L(p.questions).map(([q, a]) => `<details class="reveal card" style="margin:8px 0"><summary>${q}</summary><p>${a}</p></details>`).join('')}${footer()}`);
    try { await loadGuided(p); await App.ready; } catch (e) { app.querySelector('#gpsetup').innerHTML = `<div class="warn">${esc(e.message)}</div>`; return; }
    if (location.hash !== '#/gp/' + id) return;
    // requirement map
    const map = {};
    p.steps.forEach((s, i) => (s.req || []).forEach((r) => { (map[r] = map[r] || []).push(`<a href="javascript:void(0)" data-jump="ex-${s.id}">${i + 1}</a>`); }));
    const reqNames = PROJECT.reqs.map((r) => L(r[0]));
    app.querySelector('#reqmap').innerHTML = `<table class="info"><tr><th>#</th><th>${sv ? 'Krav' : 'Requirement'}</th><th>${sv ? 'Steg' : 'Step'}</th></tr>${reqNames.map((n, i) => `<tr><td>${i + 1}</td><td>${n}</td><td>${(map[i + 1] || ['—']).join(', ')}</td></tr>`).join('')}</table>`;
    app.querySelectorAll('[data-jump]').forEach((a) => a.onclick = () => { const el = document.getElementById(a.dataset.jump); if (el) el.scrollIntoView({ behavior: 'smooth' }); });
    // setup: sandbox + MySQL install
    const full = p.sql.schema + '\n\n' + p.sql.seed + '\n\n' + p.sql.views;
    let pctx = null;
    const mk = () => { const c = Engine.fresh(); Engine.run(c, full); return c; };
    const setup = app.querySelector('#gpsetup'); setup.className = '';
    setup.innerHTML = `<div class="split">
      <div class="card" style="margin:0"><b>🧪 Sandbox</b><p class="small">${sv ? 'Inget att installera. Varje steg startar från rätt läge automatiskt. Nedan finns en fri editor med hela databasen inläst.' : 'Nothing to install. Every step starts from the right state automatically. Below is a free editor with the whole database loaded.'}</p></div>
      <div class="card" style="margin:0"><b>🐬 MySQL + DBeaver</b><p class="small">${sv ? `Skapar <code>${p.db}</code> på riktiga MySQL (schema + testdata + vyer). Behövs för programmet. Kör om när du vill börja om.` : `Creates <code>${p.db}</code> on the real MySQL (schema + test data + views). Needed for the program. Run again whenever you want to start over.`}</p>
        <button class="btn primary" id="gpinst">🐬 ${sv ? 'Installera' : 'Install'} ${p.db}</button> <span class="small" id="gpinstmsg"></span></div></div>
      <details class="reveal"><summary>📄 schema.sql · seed.sql · views.sql</summary><pre class="code">${App.highlight(full, 'sql')}</pre></details>
      <h3>${sv ? 'Fri editor för projektet' : 'Free editor for this project'}</h3>`;
    setup.appendChild(App.runnerEl(`SELECT * FROM ${Engine.split(p.sql.schema).map(tableOf).filter(Boolean).slice(-1)[0]} LIMIT 10;`, { ctxGetter: () => (pctx = pctx || mk()), onResetDb: () => { pctx = mk(); } }));
    app.querySelector('#gpinst').onclick = async () => {
      const msg = app.querySelector('#gpinstmsg');
      if (!(await Remote.check())) { msg.innerHTML = `<span style="color:var(--bad)">${sv ? 'MySQL-labbet nås inte – starta Docker och öppna' : 'MySQL lab not reachable — start Docker and open'} <a href="${LAB_URL}">${LAB_URL}</a></span>`; return; }
      msg.textContent = '…';
      const res = await Remote.run(`DROP DATABASE IF EXISTS ${p.db};\nCREATE DATABASE ${p.db};\nUSE ${p.db};\n${full}`, { noAutoUse: true });
      const err = res.find((r) => r.type === 'error');
      msg.innerHTML = err ? `<span style="color:var(--bad)">${esc(err.message)}</span>` : `<span style="color:var(--good)">✓ ${p.db} ${sv ? 'installerad. Uppdatera i DBeaver (F5).' : 'installed. Refresh in DBeaver (F5).'}</span>`;
    };
    // steps
    const box = app.querySelector('#gpsteps');
    p.steps.forEach((st, i) => {
      const el = exerciseEl(stepToExercise(p, st));
      el.querySelector('.head h3').textContent = `${i + 1}. ${L(st.title)}`;
      box.appendChild(el);
    });
    document.addEventListener('click', function upd(e) { const pg = app.querySelector('#gpprog'); if (!pg) { document.removeEventListener('click', upd); return; } setTimeout(() => { pg.textContent = `${projDone(p)}/${p.steps.length}`; }, 50); });
    // program source
    const prog = app.querySelector('#gpprog2');
    const files = { library: ['app.py'], cinema: ['app.py', 'race.py'], webshop: ['src/main/java/shop/App.java'] }[p.id];
    prog.innerHTML = `<p>${sv ? 'Installera databasen i MySQL (knappen ovan), klona repot och kör:' : 'Install the database in MySQL (button above), clone the repo and run:'}</p><pre class="code">${App.highlight('git clone https://github.com/Ray-max1111-000/databasteknik-study-lab.git\ncd databasteknik-study-lab\n' + p.program.run, 'bash')}</pre>
      <p class="small">${sv ? 'Källkod på GitHub:' : 'Source on GitHub:'} <a href="${REPO_URL}${p.program.path}" target="_blank" rel="noopener">${p.program.path}</a></p>`;
    for (const f of files) {
      try {
        const src = await (await fetch(`${p.program.path}/${f}`, { cache: 'no-cache' })).text();
        const d = document.createElement('details'); d.className = 'reveal card'; d.open = f === files[0];
        d.innerHTML = `<summary>📄 ${p.program.path}/${f}</summary><pre class="code">${App.highlight(src, f.endsWith('.py') ? 'python' : 'sql')}</pre>`;
        prog.appendChild(d);
      } catch (e) { /* offline */ }
    }
  }

  // ================= MY ASSIGNMENT STUDIO =================
  const STUDIO_SECTIONS = [
    { k: 'desc', req: [1], type: 'text', h: tx2('Describe the application', 'Beskriv applikationen'), help: tx2('Who uses it, what information it must remember, what users do. 4–8 sentences.', 'Vem använder den, vilken information den måste minnas, vad användarna gör. 4–8 meningar.') },
    { k: 'schema', req: [3, 4], type: 'sql', h: tx2('Tables: data types, PK, FK (1:N and M:N)', 'Tabeller: datatyper, PK, FK (1:N och M:N)'), help: tx2('Parents before children. At least one 1:N and one M:N (junction table with two FKs).', 'Föräldrar före barn. Minst en 1:N och en M:N (kopplingstabell med två FK).'), starter: '-- CREATE TABLE ... (parents first)\n' },
    { k: 'er', req: [2], type: 'er', h: tx2('ER diagram (drawn from your tables)', 'ER-diagram (ritat från dina tabeller)'), help: tx2('Generated automatically from your CREATE TABLE script. Redraw it in DBeaver (View Diagram) or draw.io for the report, with cardinalities.', 'Genereras automatiskt från ditt CREATE TABLE-skript. Rita om i DBeaver (View Diagram) eller draw.io till rapporten, med kardinaliteter.') },
    { k: 'data', req: [5], type: 'sql', h: tx2('Realistic test data', 'Realistiska testdata'), help: tx2('Include edge cases: a parent with many children, one with none, NULLs in optional columns, dates around your report limits.', 'Ta med kantfall: förälder med många barn, en utan barn, NULL i frivilliga kolumner, datum runt rapportgränser.'), starter: '-- INSERT INTO ...\n' },
    { k: 'views', req: [10], type: 'sql', h: tx2('At least one VIEW', 'Minst en VY'), help: tx2('A view that simplifies what the program reads (often your report or a multi-table JOIN).', 'En vy som förenklar det programmet läser (ofta din rapport eller en JOIN över flera tabeller).'), starter: '-- CREATE VIEW v_... AS SELECT ...\n' },
    { k: 'crud', req: [6], type: 'sql', h: tx2('CRUD: INSERT, SELECT, UPDATE, DELETE', 'CRUD: INSERT, SELECT, UPDATE, DELETE'), help: tx2('One of each, with WHERE on the key for UPDATE/DELETE. Show one that is refused by an FK too.', 'En av varje, med WHERE på nyckeln för UPDATE/DELETE. Visa gärna en som nekas av en FK.'), starter: '-- INSERT ...\n-- SELECT ...\n-- UPDATE ... WHERE ...\n-- DELETE ... WHERE ...\n' },
    { k: 'search', req: [7], type: 'sql', h: tx2('Search: WHERE + LIKE, sorting, pagination', 'Sökning: WHERE + LIKE, sortering, paginering'), help: tx2('ORDER BY with a tie-breaker, LIMIT … OFFSET ….', 'ORDER BY med andra sorteringsfält, LIMIT … OFFSET ….'), starter: "-- SELECT ... WHERE ... LIKE '%...%' ORDER BY ... LIMIT 10 OFFSET 0;\n" },
    { k: 'joins', req: [8], type: 'sql', h: tx2('JOINs over several tables', 'JOINs över flera tabeller'), help: tx2('At least one INNER and one LEFT JOIN (e.g. "X without Y").', 'Minst en INNER och en LEFT JOIN (t.ex. ”X utan Y”).'), starter: '-- SELECT ... FROM ... JOIN ... ON ...\n' },
    { k: 'report', req: [9], type: 'sql', h: tx2('Report: GROUP BY + aggregate', 'Rapport: GROUP BY + aggregat'), help: tx2('COUNT/SUM/AVG per group; LEFT JOIN + COUNT(child column) so empty groups show 0; HAVING if you filter groups.', 'COUNT/SUM/AVG per grupp; LEFT JOIN + COUNT(barnkolumn) så tomma grupper visar 0; HAVING om du filtrerar grupper.'), starter: '-- SELECT ..., COUNT(...) FROM ... GROUP BY ...\n' },
    { k: 'program', req: [11, 12], type: 'text', h: tx2('The program: connection + parameterised queries', 'Programmet: anslutning + parametriserade frågor'), help: tx2('Start from projects/starter-python or projects/starter-java in the repo. Paste your most important function here (a parameterised search and a write in a transaction) and describe how to run the program.', 'Utgå från projects/starter-python eller projects/starter-java i repot. Klistra in din viktigaste funktion här (en parametriserad sökning och en skrivning i en transaktion) och beskriv hur programmet körs.') },
    { k: 'security', req: [13], type: 'text', h: tx2('Security: privileges, SQL injection, referential integrity', 'Säkerhet: behörigheter, SQL-injektion, referensintegritet'), help: tx2('An app account with least privilege (GRANT …), how every user value is a parameter, which FK rules protect what.', 'Ett appkonto med minsta behörighet (GRANT …), hur varje användarvärde är en parameter, vilka FK-regler som skyddar vad.') },
    { k: 'design', req: [14], type: 'text', h: tx2('Design choices and motivation', 'Designval och motivering'), help: tx2('Your 4–6 most important decisions: tables, keys, data types, delete rules, the view, normalisation, what you would add later.', 'Dina 4–6 viktigaste beslut: tabeller, nycklar, datatyper, raderingsregler, vyn, normalisering, vad du skulle lägga till senare.') },
  ];
  function tx2(en, sv) { return { en, sv }; }
  const SQL_ORDER = ['schema', 'data', 'views', 'crud', 'search', 'joins', 'report'];
  const studioLoad = () => { try { return JSON.parse(localStorage.getItem('studio') || '{}'); } catch (e) { return {}; } };
  const studioSave = (s) => localStorage.setItem('studio', JSON.stringify(s));

  function studioSandbox(st, upTo) {
    const ctx = Engine.fresh({ empty: true });
    const errors = [];
    for (const k of SQL_ORDER) {
      if (k === upTo) break;
      const res = Engine.run(ctx, (st.sec || {})[k] || '');
      res.filter((r) => r.type === 'error').forEach((r) => errors.push({ k, msg: r.message.split('\n')[0], stmt: r.stmt }));
    }
    return { ctx, errors };
  }
  function schemaInfo(ctx) {
    const tables = Engine.tableList(ctx.db).filter((x) => x.type === 'table').map((x) => x.name);
    return tables.map((name) => {
      const cols = (ctx.db.exec(`PRAGMA table_info("${name}")`)[0] || { values: [] }).values.map((v) => ({ name: v[1], type: v[2], notnull: !!v[3], pk: v[5] > 0 }));
      const fks = (ctx.db.exec(`PRAGMA foreign_key_list("${name}")`)[0] || { values: [] }).values.map((v) => ({ parent: v[2], from: v[3], to: v[4] }));
      const rows = ctx.db.exec(`SELECT COUNT(*) FROM "${name}"`)[0].values[0][0];
      return { name, cols, fks, rows };
    });
  }
  function studioEr(info) {
    if (!info.length) return '';
    const per = 4, ents = info.map((t, i) => ({
      name: t.name, x: 20 + (i % per) * 230, y: 20 + Math.floor(i / per) * 230,
      cols: t.cols.slice(0, 8).map((c) => `${c.pk ? 'PK ' : ''}${t.fks.some((f) => f.from === c.name) ? 'FK ' : ''}${c.name}`).concat(t.cols.length > 8 ? ['…'] : []),
    }));
    const rels = [];
    info.forEach((t) => t.fks.forEach((f) => { if (info.find((x) => x.name === f.parent)) rels.push([f.parent, t.name, '1', '0..*']); }));
    const rowsN = Math.ceil(info.length / per);
    return erSvg(ents, rels, Math.min(info.length, per) * 230 + 20, rowsN * 230 + 20);
  }
  function mermaid(info) {
    let s = 'erDiagram\n';
    info.forEach((t) => {
      s += `    ${t.name} {\n` + t.cols.map((c) => `        ${(c.type || 'TEXT').replace(/[^A-Za-z0-9_]/g, '_')} ${c.name}${c.pk ? ' PK' : t.fks.some((f) => f.from === c.name) ? ' FK' : ''}`).join('\n') + '\n    }\n';
    });
    info.forEach((t) => t.fks.forEach((f) => { s += `    ${f.parent} ||--o{ ${t.name} : "${f.from}"\n`; }));
    return s;
  }
  function studioAnalyze(st) {
    const sv = App.lang === 'sv';
    const { ctx, errors } = studioSandbox(st, '__end');
    const info = schemaInfo(ctx);
    const sec = st.sec || {};
    const has = (k, re) => re.test(sec[k] || '');
    const txt = (k) => (sec[k] || '').trim().length;
    const views = Engine.tableList(ctx.db).filter((x) => x.type === 'view').length;
    const junction = info.filter((t) => new Set(t.fks.map((f) => f.parent)).size >= 2).map((t) => t.name);
    const noPk = info.filter((t) => !t.cols.some((c) => c.pk)).map((t) => t.name);
    const fewRows = info.filter((t) => t.rows < 3).map((t) => `${t.name} (${t.rows})`);
    const fkCount = info.reduce((n, t) => n + t.fks.length, 0);
    const errOf = (k) => errors.filter((e) => e.k === k);
    const C = (ok, warn, en, svT) => ({ s: ok ? 'ok' : warn ? 'warn' : 'no', text: sv ? svT : en });
    const checks = [
      [1, C(txt('desc') > 150, txt('desc') > 0, `Description: ${txt('desc')} characters`, `Beskrivning: ${txt('desc')} tecken`)],
      [2, C(info.length > 0, false, 'ER diagram can be drawn from your tables', 'ER-diagram kan ritas från dina tabeller')],
      [3, C(info.length > 0 && !noPk.length && !errOf('schema').length, info.length > 0, `${info.length} tables, ${fkCount} foreign keys${noPk.length ? ' · missing PK: ' + noPk.join(', ') : ''}${errOf('schema').length ? ' · errors in schema' : ''}`, `${info.length} tabeller, ${fkCount} främmande nycklar${noPk.length ? ' · saknar PK: ' + noPk.join(', ') : ''}${errOf('schema').length ? ' · fel i schemat' : ''}`)],
      [4, C(fkCount > 0 && junction.length > 0, fkCount > 0, `1:N ${fkCount > 0 ? '✓' : '✗'} · M:N (junction table) ${junction.length ? '✓ ' + junction.join(', ') : '✗ not found'}`, `1:N ${fkCount > 0 ? '✓' : '✗'} · M:N (kopplingstabell) ${junction.length ? '✓ ' + junction.join(', ') : '✗ hittades inte'}`)],
      [5, C(info.length > 0 && !fewRows.length && !errOf('data').length, info.some((t) => t.rows > 0), fewRows.length ? `Tables with < 3 rows: ${fewRows.join(', ')}` : 'Every table has test data', fewRows.length ? `Tabeller med < 3 rader: ${fewRows.join(', ')}` : 'Alla tabeller har testdata')],
      [6, C(['INSERT', 'SELECT', 'UPDATE', 'DELETE'].every((w) => has('crud', new RegExp('\\b' + w + '\\b', 'i'))) && !errOf('crud').length, txt('crud') > 0, 'INSERT / SELECT / UPDATE / DELETE present', 'INSERT / SELECT / UPDATE / DELETE finns')],
      [7, C(has('search', /\bLIKE\b/i) && has('search', /\bORDER\s+BY\b/i) && has('search', /\bLIMIT\b/i) && !errOf('search').length, txt('search') > 0, 'LIKE + ORDER BY + LIMIT/OFFSET', 'LIKE + ORDER BY + LIMIT/OFFSET')],
      [8, C(has('joins', /\bJOIN\b/i) && !errOf('joins').length, false, has('joins', /\bLEFT\s+JOIN\b/i) ? 'JOINs incl. LEFT JOIN' : 'JOIN (tip: add a LEFT JOIN too)', has('joins', /\bLEFT\s+JOIN\b/i) ? 'JOINs inkl. LEFT JOIN' : 'JOIN (tips: lägg till en LEFT JOIN)')],
      [9, C(has('report', /\bGROUP\s+BY\b/i) && has('report', /\b(COUNT|SUM|AVG|MIN|MAX)\s*\(/i) && !errOf('report').length, txt('report') > 0, 'GROUP BY + aggregate function', 'GROUP BY + aggregatfunktion')],
      [10, C(views > 0, false, `${views} view(s) created`, `${views} vy(er) skapade`)],
      [11, C(txt('program') > 100, txt('program') > 0, 'Program described (check the code yourself)', 'Program beskrivet (kontrollera koden själv)')],
      [12, C(/%s|\?|setString|setInt|execute\([^)]*,/.test(sec.program || ''), false, 'Parameter placeholders (%s / ?) seen in your program text', 'Parameter-platshållare (%s / ?) syns i programtexten')],
      [13, C(txt('security') > 200 && /grant|behörig|privileg/i.test(sec.security || '') && /inject|injektion|parameter/i.test(sec.security || '') && /foreign|främmande|referen|FK/i.test(sec.security || ''), txt('security') > 0, 'Mentions privileges, SQL injection and referential integrity', 'Nämner behörigheter, SQL-injektion och referensintegritet')],
      [14, C(txt('design') > 300, txt('design') > 0, `Design choices: ${txt('design')} characters`, `Designval: ${txt('design')} tecken`)],
    ];
    return { checks, errors, info };
  }

  function pageStudio() {
    const sv = App.lang === 'sv';
    const st = studioLoad(); st.sec = st.sec || {}; st.name = st.name || ''; st.lang = st.lang || 'Python';
    const save = () => studioSave(st);
    h(`<p><a href="#/projects">← ${sv ? 'Projekt' : 'Projects'}</a></p><h1>🎓 ${sv ? 'Mitt projekt – studio' : 'My assignment — studio'}</h1>
      <p>${sv ? 'Bygg din inlämning krav för krav. Allt sparas automatiskt i webbläsaren. ”Kontrollera” kör ditt skript i sandlådan (tom databas) och bockar av kraven; ”Installera i MySQL” lägger allt i <code>MyProjectDB</code> för ditt program och DBeaver. Exportera till slut <code>.sql</code> och en rapport i Markdown.' : 'Build your submission requirement by requirement. Everything saves automatically in your browser. "Check" runs your script in the sandbox (empty database) and ticks off the requirements; "Install in MySQL" puts everything in <code>MyProjectDB</code> for your program and DBeaver. Finally export <code>.sql</code> and a Markdown report.'}</p>
      <div class="card"><div class="controls">
        <label>${sv ? 'Projektnamn' : 'Project name'} <input type="text" id="stname" size="28" placeholder="${sv ? 't.ex. Gymbokning' : 'e.g. Gym booking'}"></label>
        <label>${sv ? 'Språk' : 'Language'} <select id="stlang"><option>Python</option><option>Java</option><option>C#</option><option>C++</option></select></label></div>
        <div class="controls"><button class="btn good" id="stcheck">✔ ${sv ? 'Kontrollera mitt projekt' : 'Check my project'}</button>
        <button class="btn primary" id="stinst">🐬 ${sv ? 'Installera i MySQL (MyProjectDB)' : 'Install in MySQL (MyProjectDB)'}</button>
        <button class="btn" id="stsql">⬇ project.sql</button><button class="btn" id="stmd">⬇ REPORT.md</button>
        <button class="btn" id="stex">📋 ${sv ? 'Fyll med exempel (bibliotek)' : 'Fill with example (library)'}</button></div>
        <div id="stmsg" class="small"></div></div>
      <div id="stresult"></div><div id="stsecs"></div>${footer()}`);
    app.querySelector('#stname').value = st.name; app.querySelector('#stlang').value = st.lang;
    app.querySelector('#stname').oninput = (e) => { st.name = e.target.value; save(); };
    app.querySelector('#stlang').onchange = (e) => { st.lang = e.target.value; save(); };
    const secs = app.querySelector('#stsecs');
    const erBoxes = [];
    const drawEr = () => {
      const { ctx } = studioSandbox(st, 'data');
      const info = schemaInfo(ctx);
      erBoxes.forEach((b) => { b.innerHTML = info.length ? studioEr(info) : `<p class="muted small">${sv ? 'Skriv tabeller i avsnittet ovan så ritas diagrammet här.' : 'Write tables in the section above and the diagram is drawn here.'}</p>`; });
    };
    STUDIO_SECTIONS.forEach((s) => {
      const card = document.createElement('div'); card.className = 'ex'; card.id = 'st-' + s.k;
      card.innerHTML = `<div class="head"><h3>${L(s.h)}</h3>${s.req.map((r) => `<span class="pill good">${sv ? 'Krav' : 'Req'} ${r}</span>`).join('')}</div><div class="body"><p class="small muted">${L(s.help)}</p></div>`;
      const body = card.querySelector('.body');
      if (s.type === 'text') {
        const ta = document.createElement('textarea'); ta.className = 'blank'; ta.style.cssText = 'width:100%;min-height:140px;font-family:inherit;font-size:.92rem;padding:8px';
        ta.value = st.sec[s.k] || ''; ta.oninput = () => { st.sec[s.k] = ta.value; save(); };
        body.appendChild(ta);
      } else if (s.type === 'sql') {
        const r = App.runnerEl(st.sec[s.k] || s.starter || '', {
          noDbReset: true, dynamicEngine: true,
          onRun: async (code) => {
            if (App.mode === 'mysql') return Remote.run('USE MyProjectDB;\n' + code, { noAutoUse: true });
            await App.ready;
            const { ctx, errors } = studioSandbox(st, s.k);
            const pre = errors.length ? [{ type: 'error', stmt: `(${sv ? 'tidigare avsnitt' : 'earlier section'}: ${errors[0].k})`, message: errors[0].msg }] : [];
            return pre.concat(Engine.run(ctx, code));
          },
        });
        r.textarea.rows = 12;
        r.textarea.addEventListener('input', () => { st.sec[s.k] = r.textarea.value; save(); if (s.k === 'schema') clearTimeout(r._t), r._t = setTimeout(drawEr, 800); });
        r.querySelector('.rc').onclick = () => { if (confirm(sv ? 'Återställa avsnittet till mallen?' : 'Reset this section to the template?')) { r.textarea.value = s.starter || ''; st.sec[s.k] = r.textarea.value; save(); } };
        const note = document.createElement('p'); note.className = 'small muted';
        note.textContent = sv ? 'Sandlådan kör först tidigare avsnitt (tabeller → testdata → vyer) och sedan detta. I MySQL-läge körs det mot MyProjectDB.' : 'The sandbox first runs the earlier sections (tables → test data → views), then this one. In MySQL mode it runs against MyProjectDB.';
        body.appendChild(r); body.appendChild(note);
      } else if (s.type === 'er') {
        const d = document.createElement('div'); d.className = 'diagram'; body.appendChild(d); erBoxes.push(d);
      }
      secs.appendChild(card);
    });
    App.ready.then(drawEr);
    const msg = app.querySelector('#stmsg');
    app.querySelector('#stcheck').onclick = async () => {
      await App.ready;
      const { checks, errors } = studioAnalyze(st);
      const icon = { ok: '✅', warn: '🟡', no: '❌' };
      const done = checks.filter(([, c]) => c.s === 'ok').length;
      app.querySelector('#stresult').innerHTML = `<div class="card"><h3 style="margin-top:0">${sv ? 'Kontroll' : 'Check'}: ${done}/14</h3><div class="progress"><div style="width:${100 * done / 14}%"></div></div>
        <table class="info">${checks.map(([n, c]) => `<tr><td>${icon[c.s]}</td><td><b>${n}.</b> ${L(PROJECT.reqs[n - 1][0])}</td><td class="small">${esc(c.text)}</td></tr>`).join('')}</table>
        ${errors.length ? `<div class="warn"><b>${sv ? 'SQL-fel' : 'SQL errors'}:</b><ul>${errors.map((e) => `<li><code>${e.k}</code>: ${esc(e.msg)}<br><span class="small muted">${esc(cleanStmt(e.stmt).slice(0, 120))}</span></li>`).join('')}</ul></div>` : ''}
        <p class="small muted">${sv ? 'Automatiken ser bara struktur och nyckelord – läraren bedömer om modellen är genomtänkt. Kör dessutom allt i riktiga MySQL (sandlådan är SQLite).' : 'The automatic check only sees structure and keywords — the teacher judges whether the model is well thought out. Also run everything on real MySQL (the sandbox is SQLite).'}</p></div>`;
      drawEr();
    };
    app.querySelector('#stinst').onclick = async () => {
      if (!(await Remote.check())) { msg.innerHTML = `<span style="color:var(--bad)">${sv ? 'MySQL-labbet nås inte – starta Docker och öppna' : 'MySQL lab not reachable — start Docker and open'} <a href="${LAB_URL}">${LAB_URL}</a></span>`; return; }
      if (!confirm(sv ? 'Detta raderar och återskapar MyProjectDB med tabeller, testdata och vyer härifrån. Fortsätta?' : 'This drops and re-creates MyProjectDB with the tables, test data and views from here. Continue?')) return;
      msg.textContent = '…';
      const res = await Remote.run(['DROP DATABASE IF EXISTS MyProjectDB;', 'CREATE DATABASE MyProjectDB;', 'USE MyProjectDB;', st.sec.schema || '', st.sec.data || '', st.sec.views || ''].join('\n'), { noAutoUse: true });
      const err = res.find((r) => r.type === 'error');
      msg.innerHTML = err ? `<span style="color:var(--bad)">${esc(err.message)}<br><code>${esc(cleanStmt(err.stmt).slice(0, 140))}</code></span>` : `<span style="color:var(--good)">✓ ${sv ? 'Installerat i MyProjectDB. Uppdatera i DBeaver (F5); peka ditt program på database MyProjectDB, port 3330.' : 'Installed in MyProjectDB. Refresh in DBeaver (F5); point your program at database MyProjectDB, port 3330.'}</span>`;
    };
    const download = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    const head = (t) => `\n-- ${'='.repeat(70)}\n-- ${t}\n-- ${'='.repeat(70)}\n`;
    app.querySelector('#stsql').onclick = () => {
      const db = 'MyProjectDB';
      download('project.sql', `-- ${st.name || 'Project'} — generated by Databasteknik Study Lab\nCREATE DATABASE IF NOT EXISTS ${db};\nUSE ${db};\n`
        + head('3-4. Tables') + (st.sec.schema || '') + head('5. Test data') + (st.sec.data || '') + head('10. Views') + (st.sec.views || '')
        + head('6. CRUD') + (st.sec.crud || '') + head('7. Search, sorting, pagination') + (st.sec.search || '') + head('8. JOINs') + (st.sec.joins || '') + head('9. Report') + (st.sec.report || ''), 'text/plain');
    };
    app.querySelector('#stmd').onclick = async () => {
      await App.ready;
      const { ctx } = studioSandbox(st, 'data');
      const info = schemaInfo(ctx);
      const sql = (k) => '```sql\n' + (st.sec[k] || '').trim() + '\n```\n';
      const md = `# ${st.name || 'Projekt'}\n\n${sv ? 'Språk' : 'Language'}: ${st.lang}\n\n## 1. ${L(STUDIO_SECTIONS[0].h)}\n\n${st.sec.desc || ''}\n\n## 2. ER\n\n\`\`\`mermaid\n${mermaid(info)}\`\`\`\n\n## 3–4. ${sv ? 'Tabeller och relationer' : 'Tables and relationships'}\n\n${sql('schema')}\n## 5. ${sv ? 'Testdata' : 'Test data'}\n\n${sql('data')}\n## 6. CRUD\n\n${sql('crud')}\n## 7. ${sv ? 'Sökning, sortering, paginering' : 'Search, sorting, pagination'}\n\n${sql('search')}\n## 8. JOIN\n\n${sql('joins')}\n## 9. ${sv ? 'Rapport' : 'Report'}\n\n${sql('report')}\n## 10. VIEW\n\n${sql('views')}\n## 11–12. ${sv ? 'Program' : 'Program'}\n\n${st.sec.program || ''}\n\n## 13. ${sv ? 'Säkerhet' : 'Security'}\n\n${st.sec.security || ''}\n\n## 14. ${sv ? 'Designval' : 'Design choices'}\n\n${st.sec.design || ''}\n`;
      download('REPORT.md', md, 'text/markdown');
    };
    app.querySelector('#stex').onclick = async () => {
      if (Object.values(st.sec).some((v) => v && v.trim().length > 40) && !confirm(sv ? 'Skriva över dina avsnitt med biblioteksexemplet?' : 'Overwrite your sections with the library example?')) return;
      const p = GUIDED.find((x) => x.id === 'library'); await loadGuided(p);
      const sol = (id) => p.steps.find((x) => x.id === id).solution;
      Object.assign(st, { name: st.name || 'LibraryDB (exempel)', sec: {
        desc: L(p.steps[0].model).replace(/<[^>]+>/g, ''), schema: p.sql.schema, data: p.sql.seed, views: p.sql.views,
        crud: sol('lib-7'), search: sol('lib-8') + '\n\n' + sol('lib-9'), joins: sol('lib-10') + '\n\n' + sol('lib-11'), report: sol('lib-12'),
        program: 'See projects/library/python/app.py — search_books() uses LIKE %s with (f"%{term}%",); lend_copy() runs INSERT…SELECT…NOT EXISTS, checks rowcount and commits/rolls back.',
        security: L(p.steps[16].model).replace(/<[^>]+>/g, ''), design: L(p.steps[17].model).replace(/<[^>]+>/g, '') } });
      save(); pageStudio();
    };
  }

  // ---------------- router ----------------
  function route() {
    const hash = location.hash || '#/';
    const parts = hash.slice(2).split('/');
    renderChrome();
    document.getElementById('sidebar').classList.remove('open');
    switch (parts[0]) {
      case '': pageHome(); break;
      case 'plan': pagePlan(); break;
      case 'lessons': pageLessons(); break;
      case 'lesson': pageLesson(parts[1]); break;
      case 'workshops': pageWorkshops(parts[1]); break;
      case 'experiments': pageExperiments(); break;
      case 'experiment': pageExperiment(parts[1]); break;
      case 'playground': pagePlayground(); break;
      case 'exam': pageExam(); break;
      case 'quiz': pageQuiz(); break;
      case 'flashcards': pageFlash(); break;
      case 'project': pageProject(); break;
      case 'cheatsheet': pageCheat(); break;
      case 'mysql': pageMysql(); break;
      case 'projects': pageProjects(); break;
      case 'gp': pageGuided(parts[1]); break;
      case 'studio': pageStudio(); break;
      default: pageHome();
    }
    window.scrollTo(0, 0);
  }
  App.route = route;
  window.addEventListener('hashchange', route);
  document.querySelectorAll('.lang-toggle button').forEach((b) => b.onclick = () => { App.lang = b.dataset.lang; localStorage.setItem('lang', App.lang); route(); });
  document.getElementById('menuBtn').onclick = () => document.getElementById('sidebar').classList.toggle('open');
  route();
})();
