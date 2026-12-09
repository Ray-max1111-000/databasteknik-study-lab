// Interactive experiments. Each has render(el) and uses helpers from app.js (App.*).
(function () {
  const tx = (en, sv) => ({ en, sv });
  const L = (o) => App.L(o);
  const esc = (s) => App.esc(s);

  // run SQL on a context and return the last result table (or null)
  function q(ctx, sql) {
    const res = Engine.run(ctx, sql);
    for (let i = res.length - 1; i >= 0; i--) if (res[i].type === 'result') return res[i];
    return res.find((r) => r.type === 'error') || null;
  }

  const EXP = [];

  // ---------------- 1. JOIN visualiser ----------------
  EXP.push({ id: 'join', icon: '🔗', lesson: 'l4',
    title: tx('JOIN visualiser', 'JOIN-visualiseraren'),
    desc: tx('Pick a join type and see exactly which Teams/Players rows survive, which get NULL — and what moving a filter from ON to WHERE does.', 'Välj JOIN-typ och se exakt vilka rader i Teams/Players som överlever, vilka som får NULL – och vad som händer när ett filter flyttas från ON till WHERE.'),
    render(el) {
      const ctx = Engine.fresh();
      el.innerHTML = `
      <div class="controls">
        <label>${App.lang === 'sv' ? 'Vänster tabell' : 'Left table'} <select id="jl"><option>Teams</option><option>Players</option></select></label>
        <label>JOIN <select id="jt"><option>INNER</option><option selected>LEFT</option><option>RIGHT</option></select></label>
        <label>${App.lang === 'sv' ? 'Filter: spelarnamn börjar med L' : 'Filter: player name starts with L'} <select id="jf"><option value="none">${App.lang === 'sv' ? 'inget' : 'none'}</option><option value="on">ON</option><option value="where">WHERE</option></select></label>
        <label><input type="checkbox" id="ja"> ${App.lang === 'sv' ? 'bara rader UTAN matchning (anti-join)' : 'only rows WITHOUT a match (anti-join)'}</label>
      </div>
      <div class="split"><div><h4>Teams</h4><div id="jtA"></div></div><div><h4>Players</h4><div id="jtB"></div></div></div>
      <h4>SQL</h4><pre class="code" id="jsql"></pre>
      <h4>${App.lang === 'sv' ? 'Resultat' : 'Result'}</h4><div id="jres"></div>
      <div class="note" id="jexp"></div>`;
      const teams = q(ctx, 'SELECT team_id, team_name FROM Teams ORDER BY team_id');
      const players = q(ctx, 'SELECT player_id, full_name, team_id FROM Players ORDER BY player_id');
      const upd = () => {
        const left = el.querySelector('#jl').value, type = el.querySelector('#jt').value, f = el.querySelector('#jf').value, anti = el.querySelector('#ja').checked;
        const T = 'Teams AS t', P = 'Players AS p';
        const [lt, rt] = left === 'Teams' ? [T, P] : [P, T];
        let on = 't.team_id = p.team_id';
        if (f === 'on') on += "\n   AND p.full_name LIKE 'L%'";
        const where = [];
        if (f === 'where') where.push("p.full_name LIKE 'L%'");
        if (anti) {
          const rightIsPlayers = (type === 'LEFT' && left === 'Teams') || (type === 'RIGHT' && left === 'Players');
          where.push(rightIsPlayers ? 'p.player_id IS NULL' : 't.team_id IS NULL');
        }
        const sql = `SELECT t.team_id, t.team_name, p.player_id, p.full_name\nFROM ${lt}\n${type} JOIN ${rt}\n  ON ${on}` + (where.length ? '\nWHERE ' + where.join('\n  AND ') : '') + '\nORDER BY t.team_id, p.player_id;';
        el.querySelector('#jsql').innerHTML = App.highlight(sql, 'sql');
        const r = q(ctx, sql);
        el.querySelector('#jres').innerHTML = App.resultTable(r) + `<div class="count">${r.rows ? r.rows.length : 0} ${App.t('rows')}</div>`;
        const tIds = new Set(r.rows.map((x) => x[0]).filter((x) => x !== null));
        const pIds = new Set(r.rows.map((x) => x[2]).filter((x) => x !== null));
        el.querySelector('#jtA').innerHTML = App.resultTable(teams, (row) => !tIds.has(row[0]));
        el.querySelector('#jtB').innerHTML = App.resultTable(players, (row) => !pIds.has(row[0]));
        const sv = App.lang === 'sv';
        let ex = '';
        const keep = type === 'INNER' ? null : (type === 'LEFT' ? left : (left === 'Teams' ? 'Players' : 'Teams'));
        ex += type === 'INNER' ? (sv ? '<b>INNER JOIN</b> behåller bara matchande par: Omar (inget lag) och Osterang SK (inga spelare) försvinner.' : '<b>INNER JOIN</b> keeps only matching pairs: Omar (no team) and Osterang SK (no players) disappear.')
          : (sv ? `<b>${type} JOIN</b> behåller alla rader i <b>${keep}</b>; saknas matchning fylls andra sidan med <b>NULL</b>.` : `<b>${type} JOIN</b> keeps every row of <b>${keep}</b>; when there is no match the other side is filled with <b>NULL</b>.`);
        if (f === 'on') ex += sv ? ' Filtret i <b>ON</b> bestämmer bara vilka spelare som får matcha – de bevarade raderna finns kvar.' : ' The filter in <b>ON</b> only decides which players may match — the kept rows stay.';
        if (f === 'where' && type !== 'INNER') ex += sv ? ' ⚠ Filtret i <b>WHERE</b> körs efter JOIN: rader med NULL i p.full_name klarar inte villkoret och tas bort – din OUTER JOIN beter sig som en INNER JOIN.' : ' ⚠ The filter in <b>WHERE</b> runs after the JOIN: rows with NULL in p.full_name fail it and are removed — your OUTER JOIN behaves like an INNER JOIN.';
        if (anti) ex += type === 'INNER' ? (sv ? ' Anti-join fungerar inte med INNER JOIN (det finns inga NULL-rader att hitta).' : ' Anti-join does not work with INNER JOIN (there are no NULL rows to find).') : (sv ? ' <b>IS NULL</b> på högersidans nyckel behåller bara raderna som <i>saknade</i> matchning.' : ' <b>IS NULL</b> on the right side\'s key keeps only the rows that <i>had no</i> match.');
        ex += sv ? ' <br><span class="small muted">Gulmarkerade rader i källtabellerna kom inte med i resultatet.</span>' : ' <br><span class="small muted">Highlighted rows in the source tables did not make it into the result.</span>';
        el.querySelector('#jexp').innerHTML = ex;
      };
      el.querySelectorAll('select, input').forEach((x) => x.addEventListener('change', upd));
      upd();
    } });

  // ---------------- 2. Referential integrity lab ----------------
  EXP.push({ id: 'integrity', icon: '🛡️', lesson: 'l3',
    title: tx('Referential integrity lab', 'Referensintegritetslabbet'),
    desc: tx('Click actions that try to break SchoolDB. Predict the result first — then see which rule (PK, FK, CASCADE, RESTRICT, SET NULL) reacts.', 'Klicka på åtgärder som försöker förstöra SchoolDB. Förutse resultatet först – se sedan vilken regel (PK, FK, CASCADE, RESTRICT, SET NULL) som reagerar.'),
    render(el) {
      let ctx = Engine.fresh();
      const sv = App.lang === 'sv';
      const actions = [
        { label: tx('➕ Enroll student 2 on course 2', '➕ Registrera student 2 på kurs 2'), sql: "INSERT INTO Enrollments (student_id, course_id, enrolled_on) VALUES (2, 2, '2026-11-23');", why: tx('Both parents exist and the pair is new → allowed.', 'Båda föräldrarna finns och paret är nytt → tillåtet.') },
        { label: tx('➕ Enroll student 999 (does not exist)', '➕ Registrera student 999 (finns inte)'), sql: "INSERT INTO Enrollments (student_id, course_id, enrolled_on) VALUES (999, 1, '2026-11-23');", why: tx('FOREIGN KEY → error 1452. A child cannot point at a missing parent.', 'FOREIGN KEY → fel 1452. Ett barn kan inte peka på en saknad förälder.') },
        { label: tx('➕ Enroll student 1 on course 1 again', '➕ Registrera student 1 på kurs 1 igen'), sql: "INSERT INTO Enrollments (student_id, course_id, enrolled_on) VALUES (1, 1, '2026-11-23');", why: tx('Composite PRIMARY KEY → error 1062 (duplicate pair).', 'Sammansatt PRIMARY KEY → fel 1062 (dubblettpar).') },
        { label: tx('🗑 Delete student 1 (CASCADE)', '🗑 Radera student 1 (CASCADE)'), sql: 'DELETE FROM Students WHERE student_id = 1;', why: tx('ON DELETE CASCADE: her 2 enrollments and her profile are deleted too. Courses stay.', 'ON DELETE CASCADE: hennes 2 registreringar och profil raderas också. Kurserna ligger kvar.') },
        { label: tx('🗑 Delete course 2 (has enrollments)', '🗑 Radera kurs 2 (har registreringar)'), sql: 'DELETE FROM Courses WHERE course_id = 2;', why: tx('ON DELETE RESTRICT → error 1451. Course history is protected.', 'ON DELETE RESTRICT → fel 1451. Kurshistoriken skyddas.') },
        { label: tx('🗑 Delete course 6 (no enrollments)', '🗑 Radera kurs 6 (inga registreringar)'), sql: 'DELETE FROM Courses WHERE course_id = 6;', why: tx('RESTRICT only stops deletes when children exist — course 6 has none → allowed.', 'RESTRICT stoppar bara när barn finns – kurs 6 har inga → tillåtet.') },
        { label: tx('🗑 Delete department 1 (has courses)', '🗑 Radera avdelning 1 (har kurser)'), sql: 'DELETE FROM Departments WHERE department_id = 1;', why: tx('fk_courses_department is RESTRICT → error 1451.', 'fk_courses_department är RESTRICT → fel 1451.') },
        { label: tx('🗑 Delete technician 3 (SET NULL)', '🗑 Radera tekniker 3 (SET NULL)'), sql: 'DELETE FROM Technicians WHERE technician_id = 3;', why: tx('Tickets.technician_id is ON DELETE SET NULL: ticket 6 stays but its technician becomes NULL.', 'Tickets.technician_id är ON DELETE SET NULL: ärende 6 finns kvar men teknikern blir NULL.') },
        { label: tx('✏️ Give ticket 6 to technician 99', '✏️ Ge ärende 6 till tekniker 99'), sql: 'UPDATE Tickets SET technician_id = 99 WHERE ticket_id = 6;', why: tx('NULL is allowed, but a non-NULL value must exist in Technicians → error 1452.', 'NULL är tillåtet, men ett icke-NULL-värde måste finnas i Technicians → fel 1452.') },
      ];
      el.innerHTML = `<div class="controls" id="acts"></div>
        <div class="split"><div><h4>${sv ? 'Logg' : 'Log'}</h4><div class="log" id="ilog">${sv ? 'Välj en åtgärd. Förutse resultatet innan du klickar!' : 'Pick an action. Predict the result before you click!'}</div></div>
        <div><h4>${sv ? 'Läget i databasen' : 'Database state'}</h4><div id="istate"></div></div></div>`;
      const acts = el.querySelector('#acts');
      const log = el.querySelector('#ilog');
      const state = () => {
        const r = q(ctx, `SELECT (SELECT COUNT(*) FROM Students) AS students, (SELECT COUNT(*) FROM Enrollments) AS enrollments,
          (SELECT COUNT(*) FROM StudentProfiles) AS profiles, (SELECT COUNT(*) FROM Courses) AS courses, (SELECT COUNT(*) FROM Tickets) AS tickets`);
        const t6 = q(ctx, 'SELECT ticket_id, technician_id FROM Tickets WHERE ticket_id = 6');
        const e = q(ctx, 'SELECT student_id, course_id FROM Enrollments WHERE student_id IN (1,2) ORDER BY 1,2');
        el.querySelector('#istate').innerHTML = App.resultTable(r) + '<div class="small muted">Enrollments for student 1–2</div>' + App.resultTable(e) + App.resultTable(t6);
      };
      actions.forEach((a) => {
        const b = document.createElement('button'); b.className = 'btn'; b.textContent = L(a.label);
        b.onclick = () => {
          const res = Engine.run(ctx, a.sql);
          const last = res[res.length - 1];
          const out = last.type === 'error' ? '⛔ ' + last.message.split('\n')[0] : '✅ ' + (last.note || 'OK');
          log.textContent = `> ${a.sql}\n${out}\n→ ${L(a.why)}\n\n` + log.textContent;
          state();
        };
        acts.appendChild(b);
      });
      const r = document.createElement('button'); r.className = 'btn'; r.textContent = App.t('resetdb');
      r.onclick = () => { ctx = Engine.fresh(); log.textContent = sv ? 'Databasen återställd.' : 'Database reset.'; state(); };
      acts.appendChild(r);
      state();
    } });

  // ---------------- 3. Normalisation stepper ----------------
  EXP.push({ id: 'normal', icon: '🧩', lesson: 'l3',
    title: tx('Normalisation stepper', 'Normaliseringsstegaren'),
    desc: tx('Watch one messy table become 1NF, 2NF and 3NF step by step — with the question to ask at each step.', 'Se en rörig tabell bli 1NF, 2NF och 3NF steg för steg – med frågan att ställa i varje steg.'),
    render(el) {
      const tbl = (name, head, rows, keys) => `<div style="display:inline-block;vertical-align:top;margin:0 14px 10px 0"><div class="small"><b>${name}</b></div><table class="data"><tr>${head.map((h) => `<th>${keys && keys.includes(h) ? '🔑 ' : ''}${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
      const steps = [
        { t: tx('0 · Unnormalised', '0 · Onormaliserad'), html: tbl('StudentCourses', ['student_id', 'full_name', 'course_ids', 'titles', 'department_name'], [['1', 'Amina Ali', '1, 2', 'Databasteknik, SQL grund', 'IT, IT'], ['2', 'Erik Berg', '1', 'Databasteknik', 'IT']]),
          ex: tx('Lists inside cells. You cannot search, count or protect each course link on its own, and you cannot add a FK to "1, 2".', 'Listor i cellerna. Man kan inte söka, räkna eller skydda varje kurskoppling för sig, och man kan inte ha FK på ”1, 2”.') },
        { t: tx('1 · First normal form (1NF)', '1 · Första normalformen (1NF)'), html: tbl('Registrations', ['student_id', 'course_id', 'full_name', 'title', 'department_id', 'department_name', 'enrolled_on'], [['1', '1', 'Amina Ali', 'Databasteknik', '1', 'IT', '2026-11-16'], ['1', '2', 'Amina Ali', 'SQL grund', '1', 'IT', '2026-11-18'], ['2', '1', 'Erik Berg', 'Databasteknik', '1', 'IT', '2026-11-16']], ['student_id', 'course_id']),
          ex: tx('<b>Question: are there lists or repeating groups?</b> → one registration per row, atomic values, key (student_id, course_id). But names and titles still repeat.', '<b>Fråga: finns listor eller upprepade grupper?</b> → en registrering per rad, atomära värden, nyckel (student_id, course_id). Men namn och titlar upprepas fortfarande.') },
        { t: tx('2 · Second normal form (2NF)', '2 · Andra normalformen (2NF)'), html: tbl('Students', ['student_id', 'full_name'], [['1', 'Amina Ali'], ['2', 'Erik Berg']], ['student_id']) + tbl('Courses', ['course_id', 'title', 'department_id', 'department_name'], [['1', 'Databasteknik', '1', 'IT'], ['2', 'SQL grund', '1', 'IT']], ['course_id']) + tbl('Enrollments', ['student_id', 'course_id', 'enrolled_on'], [['1', '1', '2026-11-16'], ['1', '2', '2026-11-18'], ['2', '1', '2026-11-16']], ['student_id', 'course_id']),
          ex: tx('<b>Question: does a fact depend on only PART of the key?</b> full_name ← student_id only; title ← course_id only; enrolled_on ← both. Move partial facts to their own tables.', '<b>Fråga: beror en uppgift på bara en DEL av nyckeln?</b> full_name ← bara student_id; title ← bara course_id; enrolled_on ← båda. Flytta deluppgifter till egna tabeller.') },
        { t: tx('3 · Third normal form (3NF)', '3 · Tredje normalformen (3NF)'), html: tbl('Departments', ['department_id', 'department_name'], [['1', 'IT'], ['2', 'Ledarskap']], ['department_id']) + tbl('Courses', ['course_id', 'title', 'department_id (FK)'], [['1', 'Databasteknik', '1'], ['2', 'SQL grund', '1']], ['course_id']) + tbl('Students', ['student_id', 'full_name'], [['1', 'Amina Ali'], ['2', 'Erik Berg']], ['student_id']) + tbl('Enrollments', ['student_id', 'course_id', 'enrolled_on'], [['1', '1', '…']], ['student_id', 'course_id']),
          ex: tx('<b>Question: does a non-key column depend on another non-key column?</b> course_id → department_id → department_name (transitive). department_name moves to Departments; Courses keeps the FK. Now renaming "IT" is one row, and "Ledarskap" can exist with no courses. This is exactly SchoolDB.', '<b>Fråga: beror ett icke-nyckelfält på ett annat icke-nyckelfält?</b> course_id → department_id → department_name (transitivt). department_name flyttar till Departments; Courses behåller FK. Nu är namnbyte av ”IT” en rad, och ”Ledarskap” kan finnas utan kurser. Detta är exakt SchoolDB.') },
      ];
      let i = 0;
      el.innerHTML = `<div class="controls"><button class="btn" id="np">← ${App.t('prev')}</button><b id="nt"></b><button class="btn primary" id="nn">${App.t('next')} →</button></div><div id="nh" class="tablewrap"></div><div class="note" id="ne"></div>`;
      const show = () => { el.querySelector('#nt').innerHTML = L(steps[i].t); el.querySelector('#nh').innerHTML = steps[i].html; el.querySelector('#ne').innerHTML = L(steps[i].ex); el.querySelector('#np').disabled = i === 0; el.querySelector('#nn').disabled = i === steps.length - 1; };
      el.querySelector('#np').onclick = () => { i--; show(); };
      el.querySelector('#nn').onclick = () => { i++; show(); };
      show();
    } });

  // ---------------- 4. NULL traps & aggregates ----------------
  EXP.push({ id: 'nulls', icon: '🕳️', lesson: 'l5',
    title: tx('NULL traps & GROUP BY vs OVER', 'NULL-fällor & GROUP BY kontra OVER'),
    desc: tx('Six tiny experiments that show where NULL bites: = NULL, COUNT(*) vs COUNT(col), AVG, NOT IN, LEFT JOIN + COUNT, and GROUP BY vs window functions.', 'Sex små experiment som visar var NULL biter: = NULL, COUNT(*) kontra COUNT(kol), AVG, NOT IN, LEFT JOIN + COUNT, och GROUP BY kontra fönsterfunktioner.'),
    render(el) {
      const items = [
        [tx('= NULL vs IS NULL', '= NULL kontra IS NULL'), `SELECT COUNT(*) AS eq_null FROM Players WHERE team_id = NULL;
SELECT COUNT(*) AS is_null FROM Players WHERE team_id IS NULL;`, tx('= NULL is UNKNOWN for every row → 0. IS NULL finds Omar → 1.', '= NULL är UNKNOWN för varje rad → 0. IS NULL hittar Omar → 1.')],
        [tx('COUNT(*) vs COUNT(column)', 'COUNT(*) kontra COUNT(kolumn)'), `SELECT COUNT(*) AS all_rows, COUNT(team_id) AS non_null, COUNT(DISTINCT team_id) AS distinct_teams FROM Players;`, tx('6 / 5 / 3.', '6 / 5 / 3.')],
        [tx('LEFT JOIN + COUNT(*) = wrong', 'LEFT JOIN + COUNT(*) = fel'), `SELECT c.course_id, c.title,
       COUNT(*) AS count_star,
       COUNT(e.student_id) AS count_col
FROM Courses AS c LEFT JOIN Enrollments AS e ON e.course_id = c.course_id
GROUP BY c.course_id, c.title ORDER BY c.course_id;`, tx('DevOps intro (6) gets count_star = 1 (the NULL-extended row) but count_col = 0. Always count a column from the right table.', 'DevOps intro (6) får count_star = 1 (den NULL-utökade raden) men count_col = 0. Räkna alltid en kolumn i högra tabellen.')],
        [tx('NOT IN with NULL', 'NOT IN med NULL'), `SELECT 'NOT IN' AS method, COUNT(*) AS teams_found FROM Teams AS t
WHERE t.team_id NOT IN (SELECT p.team_id FROM Players AS p);
SELECT 'NOT EXISTS' AS method, COUNT(*) AS teams_found FROM Teams AS t
WHERE NOT EXISTS (SELECT 1 FROM Players AS p WHERE p.team_id = t.team_id);`, tx('NOT IN gives 0 because Omar\'s NULL team_id makes every comparison UNKNOWN. NOT EXISTS finds Osterang (1).', 'NOT IN ger 0 eftersom Omars NULL-team_id gör varje jämförelse UNKNOWN. NOT EXISTS hittar Osterang (1).')],
        [tx('0 vs NULL in averages', '0 kontra NULL i medelvärden'), `SELECT p.player_id, p.full_name, COUNT(ps.match_id) AS appearances,
       COALESCE(SUM(ps.goals), 0) AS goals, ROUND(AVG(ps.goals), 2) AS avg_goals
FROM Players AS p LEFT JOIN PlayerMatchStats AS ps ON ps.player_id = p.player_id
WHERE p.player_id IN (4, 5) GROUP BY p.player_id, p.full_name;`, tx('Maja: played twice, 0 goals → avg 0. Omar: no data → avg NULL. Both show 0 goals after COALESCE; appearances reveal the difference.', 'Maja: spelat två gånger, 0 mål → snitt 0. Omar: inget underlag → snitt NULL. Båda visar 0 mål efter COALESCE; deltaganden visar skillnaden.')],
        [tx('GROUP BY vs OVER', 'GROUP BY kontra OVER'), `SELECT p.team_id, COUNT(*) AS players FROM Players AS p WHERE p.team_id IS NOT NULL GROUP BY p.team_id;
SELECT p.player_id, p.full_name, p.team_id, COUNT(*) OVER (PARTITION BY p.team_id) AS players_in_team
FROM Players AS p WHERE p.team_id IS NOT NULL ORDER BY p.team_id, p.player_id;`, tx('3 rows (one per team) vs 5 rows (one per player, team count repeated).', '3 rader (en per lag) kontra 5 rader (en per spelare, lagantalet upprepat).')],
      ];
      el.innerHTML = '';
      const ctx = { get: () => App.sharedCtx() };
      items.forEach(([t, sql, why]) => {
        const box = document.createElement('div'); box.className = 'card';
        box.innerHTML = `<h3 style="margin-top:0">${L(t)}</h3>`;
        box.appendChild(App.runnerEl(sql, { ctxGetter: ctx.get, autorun: false }));
        const n = document.createElement('div'); n.className = 'tip'; n.innerHTML = '👀 ' + L(why);
        box.appendChild(n); el.appendChild(box);
      });
    } });

  // ---------------- 5. SQL injection lab ----------------
  EXP.push({ id: 'injection', icon: '💉', lesson: 'l7',
    title: tx('SQL injection lab', 'SQL-injektionslabbet'),
    desc: tx('A search box built two ways: string concatenation vs a bound parameter. Type a normal name, then an attack — and watch the bank data leak from the unsafe version only.', 'En sökruta byggd på två sätt: strängsammanfogning kontra bunden parameter. Skriv ett vanligt namn, sedan en attack – och se bankdatan läcka bara från den osäkra versionen.'),
    render(el) {
      const ctx = Engine.fresh();
      const sv = App.lang === 'sv';
      const presets = ['Amina', "O'Brien", "x' OR '1'='1", "x' UNION SELECT account_id, owner_name || ' saldo ' || balance FROM Accounts --"];
      el.innerHTML = `<div class="controls"><label>${sv ? 'Sökord' : 'Search term'} <input type="text" id="sq" size="60" value="Amina"></label><button class="btn primary" id="sgo">${App.t('run')}</button></div>
        <div class="controls small">${sv ? 'Prova:' : 'Try:'} ${presets.map((p, i) => `<button class="btn small" data-p="${i}">${esc(p.length > 34 ? p.slice(0, 34) + '…' : p)}</button>`).join('')}</div>
        <div class="split">
          <div class="card"><h3 style="margin-top:0">❌ ${sv ? 'Osäker: sammanfogad sträng' : 'Unsafe: concatenated string'}</h3>
            <pre class="code">sql = "SELECT student_id, full_name FROM Students\\n" +\n      "WHERE full_name LIKE '%" + term + "%'"\ncur.execute(sql)</pre>
            <div class="small muted">${sv ? 'SQL som faktiskt skickas:' : 'SQL actually sent:'}</div><pre class="code" id="ssql"></pre><div id="sres"></div></div>
          <div class="card"><h3 style="margin-top:0">✅ ${sv ? 'Säker: parameter' : 'Safe: parameter'}</h3>
            <pre class="code">sql = "SELECT student_id, full_name FROM Students\\n" +\n      "WHERE full_name LIKE %s"\ncur.execute(sql, (f"%{term}%",))</pre>
            <div class="small muted">${sv ? 'SQL-text (konstant) + bundet värde:' : 'SQL text (constant) + bound value:'}</div><pre class="code" id="psql"></pre><div id="pres"></div></div>
        </div><div class="note" id="sexp"></div>`;
      const go = () => {
        const term = el.querySelector('#sq').value;
        const unsafe = "SELECT student_id, full_name FROM Students\nWHERE full_name LIKE '%" + term + "%'";
        el.querySelector('#ssql').innerHTML = App.highlight(unsafe, 'sql');
        let out;
        try { const r = ctx.db.exec(unsafe); out = r.length ? App.resultTable({ columns: r[0].columns, rows: r[0].values }) + `<div class="count">${r[0].values.length} ${App.t('rows')}</div>` : `<div class="count">0 ${App.t('rows')}</div>`; }
        catch (e) { out = `<div class="res"><div class="msg err">Error 1064: ${esc(e.message)}</div></div>`; }
        el.querySelector('#sres').innerHTML = out;
        el.querySelector('#psql').innerHTML = App.highlight("SELECT student_id, full_name FROM Students\nWHERE full_name LIKE ?", 'sql') + '\n<span class="str">-- value: ' + esc(JSON.stringify('%' + term + '%')) + '</span>';
        const st = ctx.db.prepare('SELECT student_id, full_name FROM Students WHERE full_name LIKE ?');
        st.bind(['%' + term + '%']); const rows = []; while (st.step()) rows.push(st.get()); st.free();
        el.querySelector('#pres').innerHTML = App.resultTable({ columns: ['student_id', 'full_name'], rows }) + `<div class="count">${rows.length} ${App.t('rows')}</div>`;
        let ex;
        if (term.includes("'")) ex = sv ? 'Apostrofen avslutar strängen i den osäkra versionen och resten tolkas som <b>SQL</b>. ”O\'Brien” ger syntaxfel; en attack kan ändra frågans struktur (OR \'1\'=\'1\' → alla rader; UNION → data från helt andra tabeller, här bankkonton!). I den säkra versionen är hela texten bara ett <b>värde</b> som jämförs med namnen.' : 'The apostrophe ends the string in the unsafe version and the rest is read as <b>SQL</b>. "O\'Brien" causes a syntax error; an attack can change the query structure (OR \'1\'=\'1\' → all rows; UNION → data from completely different tables, here bank accounts!). In the safe version the whole text is just a <b>value</b> compared with the names.';
        else ex = sv ? 'Med vanliga sökord ger båda samma resultat. Skillnaden syns när indata innehåller SQL-tecken.' : 'With normal search terms both give the same result. The difference shows when the input contains SQL characters.';
        el.querySelector('#sexp').innerHTML = ex;
      };
      el.querySelector('#sgo').onclick = go;
      el.querySelector('#sq').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      el.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { el.querySelector('#sq').value = presets[+b.dataset.p]; go(); });
      go();
    } });

  // ---------------- 6. Bank transaction simulator ----------------
  EXP.push({ id: 'bank', icon: '🏦', lesson: 'l7',
    title: tx('Bank transaction simulator', 'Banktransaktionssimulatorn'),
    desc: tx('Transfer 500 kr from Amina to Erik step by step. Crash in the middle with and without a transaction and see why COMMIT/ROLLBACK exist.', 'För över 500 kr från Amina till Erik steg för steg. Krascha i mitten med och utan transaktion och se varför COMMIT/ROLLBACK finns.'),
    render(el) {
      const sv = App.lang === 'sv';
      let ctx, committed, inTx, log;
      const reset = () => { ctx = Engine.fresh(); inTx = false; committed = bal(); log = []; };
      const bal = () => q(ctx, 'SELECT account_id, owner_name, balance FROM Accounts ORDER BY account_id').rows.map((r) => ({ id: r[0], name: r[1], b: r[2] }));
      const run = (sql, note) => {
        const res = Engine.run(ctx, sql); const last = res[res.length - 1];
        log.unshift(`> ${sql}\n  ${last.type === 'error' ? '⛔ ' + last.message.split('\n')[0] : '✓ ' + (note || last.note || '')}`);
        if (!inTx && last.type !== 'error') committed = bal();
      };
      const acts = [
        ['▶ START TRANSACTION', () => { run('START TRANSACTION;'); inTx = true; }],
        [sv ? '1) Dra 500 från Amina' : '1) Debit Amina 500', () => run('UPDATE Accounts SET balance = balance - 500 WHERE account_id = 1;')],
        [sv ? '2) Lägg 500 till Erik' : '2) Credit Erik 500', () => run('UPDATE Accounts SET balance = balance + 500 WHERE account_id = 2;')],
        [sv ? '💥 Krasch / fel i steg 2' : '💥 Crash / error in step 2', () => { log.unshift(sv ? '💥 Programmet kraschar innan kreditering! ' + (inTx ? 'Transaktionen är öppen – välj ROLLBACK.' : 'Ingen transaktion: debiteringen är redan sparad (autocommit). 500 kr har försvunnit!') : '💥 The program crashes before the credit! ' + (inTx ? 'The transaction is open — choose ROLLBACK.' : 'No transaction: the debit is already saved (autocommit). 500 kr has vanished!')); }],
        ['✅ COMMIT', () => { run('COMMIT;'); inTx = false; committed = bal(); }],
        ['↩ ROLLBACK', () => { run('ROLLBACK;'); inTx = false; committed = bal(); }],
        [App.t('resetdb'), () => { reset(); }],
      ];
      el.innerHTML = `<div class="controls" id="bacts"></div>
        <div class="split"><div><h4>${sv ? 'Din anslutning ser' : 'Your connection sees'}</h4><div class="balances" id="bmine"></div></div>
        <div><h4>${sv ? 'Andra användare ser (committat)' : 'Other users see (committed)'}</h4><div class="balances" id="bothers"></div></div></div>
        <div class="note" id="bstat"></div><h4>${sv ? 'Logg' : 'Log'}</h4><div class="log" id="blog"></div>
        <div class="tip">${sv ? '<b>Prova tre scenarier:</b> (A) utan START TRANSACTION: steg 1 → krasch → saldon summerar 1000 i stället för 1500. (B) START TRANSACTION → steg 1 → krasch → ROLLBACK → allt som före. (C) START → 1 → 2 → COMMIT → 500/1000, total 1500.' : '<b>Try three scenarios:</b> (A) without START TRANSACTION: step 1 → crash → balances add up to 1000 instead of 1500. (B) START TRANSACTION → step 1 → crash → ROLLBACK → everything as before. (C) START → 1 → 2 → COMMIT → 500/1000, total 1500.'}</div>`;
      const draw = () => {
        const mine = bal();
        const card = (a, other) => `<div class="acct ${other && other.b !== a.b ? 'changed' : ''}"><span>${a.name} (#${a.id})</span><b>${Number(a.b).toFixed(2)} kr</b></div>`;
        const tot = (arr) => arr.reduce((s, a) => s + Number(a.b), 0);
        el.querySelector('#bmine').innerHTML = mine.map((a, i) => card(a, committed[i])).join('') + `<div class="acct"><span>Total</span><b style="color:${tot(mine) === 1500 ? 'var(--good)' : 'var(--bad)'}">${tot(mine).toFixed(2)}</b></div>`;
        el.querySelector('#bothers').innerHTML = committed.map((a) => card(a)).join('') + `<div class="acct"><span>Total</span><b style="color:${tot(committed) === 1500 ? 'var(--good)' : 'var(--bad)'}">${tot(committed).toFixed(2)}</b></div>`;
        el.querySelector('#bstat').innerHTML = inTx ? (sv ? '🔓 <b>Transaktion pågår.</b> Ändringarna syns bara i din anslutning tills COMMIT. ROLLBACK ångrar dem.' : '🔓 <b>Transaction in progress.</b> Changes are only visible in your connection until COMMIT. ROLLBACK undoes them.') : (sv ? '💾 <b>Autocommit-läge:</b> varje UPDATE sparas direkt.' : '💾 <b>Autocommit mode:</b> every UPDATE is saved immediately.');
        el.querySelector('#blog').textContent = log.join('\n');
      };
      const box = el.querySelector('#bacts');
      acts.forEach(([label, fn]) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = label; b.onclick = () => { fn(); draw(); }; box.appendChild(b); });
      reset(); draw();
    } });

  // ---------------- 7. Index speed lab ----------------
  EXP.push({ id: 'index', icon: '⚡', lesson: 'l8',
    title: tx('Index speed lab', 'Indexlabbet'),
    desc: tx('Generate a big table, time a lookup, add an index and time it again. See the query plan switch from SCAN to SEARCH.', 'Generera en stor tabell, ta tid på en sökning, lägg till ett index och ta tid igen. Se frågeplanen gå från SCAN till SEARCH.'),
    render(el) {
      const sv = App.lang === 'sv';
      let ctx = null;
      el.innerHTML = `<div class="controls"><label>${sv ? 'Rader' : 'Rows'} <select id="xn"><option>20000</option><option selected>100000</option><option>300000</option></select></label>
        <button class="btn primary" id="xgen">1) ${sv ? 'Skapa BigOrders' : 'Create BigOrders'}</button>
        <button class="btn" id="xq" disabled>2) ${sv ? 'Kör sökningen ×20' : 'Run the lookup ×20'}</button>
        <button class="btn" id="xidx" disabled>3) CREATE INDEX</button>
        <button class="btn" id="xdrop" disabled>DROP INDEX</button></div>
        <pre class="code" id="xsql"></pre><div class="log" id="xlog">${sv ? 'Börja med steg 1.' : 'Start with step 1.'}</div>`;
      const log = el.querySelector('#xlog');
      const lookup = "SELECT COUNT(*) FROM BigOrders WHERE customer_email = 'customer4242@mail.test';";
      el.querySelector('#xsql').innerHTML = App.highlight(`-- ${sv ? 'sökningen vi mäter' : 'the lookup we measure'}\n${lookup}\nEXPLAIN ${lookup}`, 'sql');
      const plan = () => { const r = Engine.run(ctx, 'EXPLAIN ' + lookup); const t = r.find((x) => x.type === 'result'); return t ? t.rows.map((x) => x[0]).join(' | ') : '?'; };
      el.querySelector('#xgen').onclick = () => {
        const n = +el.querySelector('#xn').value; ctx = Engine.fresh();
        const t0 = performance.now();
        ctx.db.exec(`CREATE TABLE BigOrders (order_id INTEGER PRIMARY KEY, customer_email TEXT, amount REAL);
          WITH RECURSIVE seq(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM seq WHERE i < ${n})
          INSERT INTO BigOrders SELECT i, 'customer' || (i % 50000) || '@mail.test', (i % 997) * 1.5 FROM seq;`);
        log.textContent = `✓ ${n} ${sv ? 'rader skapade på' : 'rows created in'} ${(performance.now() - t0).toFixed(0)} ms\n` + log.textContent;
        ['#xq', '#xidx'].forEach((s) => el.querySelector(s).disabled = false);
      };
      el.querySelector('#xq').onclick = () => {
        const t0 = performance.now(); let c;
        for (let i = 0; i < 20; i++) c = ctx.db.exec(lookup)[0].values[0][0];
        const ms = (performance.now() - t0) / 20;
        log.textContent = `⏱ ${ms.toFixed(2)} ms ${sv ? 'per sökning' : 'per lookup'} (${c} ${sv ? 'träffar' : 'hits'}) · plan: ${plan()}\n` + log.textContent;
      };
      el.querySelector('#xidx').onclick = () => {
        const t0 = performance.now(); ctx.db.exec('CREATE INDEX idx_orders_email ON BigOrders (customer_email)');
        log.textContent = `✓ CREATE INDEX idx_orders_email ON BigOrders (customer_email) — ${(performance.now() - t0).toFixed(0)} ms. ${sv ? 'Kör sökningen igen!' : 'Run the lookup again!'}\n` + log.textContent;
        el.querySelector('#xidx').disabled = true; el.querySelector('#xdrop').disabled = false;
      };
      el.querySelector('#xdrop').onclick = () => { ctx.db.exec('DROP INDEX idx_orders_email'); log.textContent = '✓ DROP INDEX\n' + log.textContent; el.querySelector('#xidx').disabled = false; el.querySelector('#xdrop').disabled = true; };
    } });

  window.EXPERIMENTS = EXP;
})();
