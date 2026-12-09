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
      const m = useMysql();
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
      const res = opts.onRun ? opts.onRun(ta.value) : Engine.run(getCtx(), ta.value);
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
    if (opts.onRun) {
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
    { g: t('nav_more'), items: [['#/mysql', '🐬', 'Docker & DBeaver'], ['#/project', '🎓', t('nav_project')]] },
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
      const s1 = freshRun(ex, ex.solution); const sigE = signature(Engine.run(s1.ctx, ex.check.verify));
      const sigU = signature(Engine.run(user.ctx, ex.check.verify));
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
    div.innerHTML = `<div class="head"><h3>${L(ex.title)}</h3>${ex.src ? `<span class="pill">${ex.src}</span>` : ''}<span class="pill accent">${kindPill}</span>${ex.exam ? `<span class="pill warn">${sv ? 'Tenta' : 'Exam'}</span>` : ''}<span class="status">${done ? '<span class="pill good">✓ ' + t('done') + '</span>' : ''}</span></div><div class="body"><p>${L(ex.task)}</p></div>`;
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
      if (kind === 'run' && ex.solution) body.appendChild(App.runnerEl(sv ? '-- Prova här\n' : '-- Try it here\n', { ctxGetter: () => { if (!ex._ctx) ex._ctx = Engine.fresh(); return ex._ctx; }, onResetDb: () => { ex._ctx = Engine.fresh(); } }));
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
