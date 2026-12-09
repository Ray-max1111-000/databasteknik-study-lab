// UI strings in English and Swedish + small content helpers used by the data files.
window.UI = {
  brand: { en: 'Databasteknik Study Lab', sv: 'Databasteknik Studielabb' },
  nav_start: { en: 'Start', sv: 'Start' },
  nav_home: { en: 'Home', sv: 'Hem' },
  nav_plan: { en: '7-day plan', sv: '7-dagarsplan' },
  nav_learn: { en: 'Learn', sv: 'Lär dig' },
  nav_lessons: { en: 'Lessons', sv: 'Lektioner' },
  nav_practice: { en: 'Practice', sv: 'Öva' },
  nav_workshops: { en: 'Workshops', sv: 'Workshops' },
  nav_experiments: { en: 'Experiments', sv: 'Experiment' },
  nav_playground: { en: 'SQL Playground', sv: 'SQL-lekplats' },
  nav_exam: { en: 'Exam prep', sv: 'Tentaplugg' },
  nav_mock: { en: 'Sample exam', sv: 'Exempeltenta' },
  nav_quiz: { en: 'Quiz', sv: 'Quiz' },
  nav_flash: { en: 'Flashcards', sv: 'Flashcards' },
  nav_project: { en: 'Project helper', sv: 'Projekthjälp' },
  nav_cheat: { en: 'Cheat sheet', sv: 'Fusklapp' },
  nav_more: { en: 'More', sv: 'Mer' },
  run: { en: '▶ Run', sv: '▶ Kör' },
  reset: { en: '↺ Reset code', sv: '↺ Återställ kod' },
  resetdb: { en: '⟲ Reset database', sv: '⟲ Återställ databasen' },
  runhint: { en: 'Ctrl+Enter to run', sv: 'Ctrl+Enter för att köra' },
  rows: { en: 'row(s)', sv: 'rad(er)' },
  loading_engine: { en: 'Loading the SQL engine…', sv: 'Laddar SQL-motorn…' },
  engine_fail: { en: 'Could not load the SQL engine (needs internet the first time). You can still read everything.', sv: 'Kunde inte ladda SQL-motorn (kräver internet första gången). Du kan fortfarande läsa allt.' },
  check: { en: '✔ Check my answer', sv: '✔ Rätta mitt svar' },
  hint: { en: '💡 Hint', sv: '💡 Ledtråd' },
  solution: { en: '🔑 Show solution', sv: '🔑 Visa lösning' },
  explanation: { en: 'Why it works', sv: 'Varför det fungerar' },
  correct: { en: '✅ Correct! Same result as the reference solution.', sv: '✅ Rätt! Samma resultat som facit.' },
  wrong_rows: { en: '❌ Not yet: expected {exp} row(s), you got {got}.', sv: '❌ Inte än: förväntat {exp} rad(er), du fick {got}.' },
  wrong_cols: { en: '❌ Not yet: expected {exp} column(s), you got {got}.', sv: '❌ Inte än: förväntat {exp} kolumn(er), du fick {got}.' },
  wrong_vals: { en: '❌ Right size, but some values differ. Compare with the expected output.', sv: '❌ Rätt storlek men vissa värden skiljer sig. Jämför med förväntat resultat.' },
  wrong_order: { en: '❌ Right rows but wrong order — check ORDER BY.', sv: '❌ Rätt rader men fel ordning – kontrollera ORDER BY.' },
  no_result: { en: '❌ Your SQL did not return a result table (or it stopped on an error).', sv: '❌ Din SQL gav ingen resultattabell (eller stoppade på ett fel).' },
  err_expected_ok: { en: '✅ Correct — MySQL would stop this statement with an error, exactly as the task predicts.', sv: '✅ Rätt – MySQL stoppar satsen med ett fel, precis som uppgiften förutser.' },
  err_expected_no: { en: '❌ The statement ran without an error. The task expects the database to refuse it.', sv: '❌ Satsen kördes utan fel. Uppgiften förväntar sig att databasen nekar den.' },
  verify_ok: { en: '✅ Correct! The database ends up in the same state as with the reference solution.', sv: '✅ Rätt! Databasen hamnar i samma läge som med facit.' },
  verify_no: { en: '❌ The data after your SQL differs from the reference. Check your WHERE / values.', sv: '❌ Datan efter din SQL skiljer sig från facit. Kontrollera WHERE och värden.' },
  expected_output: { en: 'Expected output', sv: 'Förväntat resultat' },
  self_check: { en: 'Theory / Python task — compare with the model answer and mark it yourself.', sv: 'Teori-/Pythonuppgift – jämför med modellsvaret och bedöm själv.' },
  mark_done: { en: 'Mark as done', sv: 'Markera som klar' },
  done: { en: 'Done', sv: 'Klar' },
  open: { en: 'Open', sv: 'Öppna' },
  lesson: { en: 'Lesson', sv: 'Lektion' },
  goals: { en: 'Goals', sv: 'Mål' },
  keypoints: { en: 'Remember for the exam', sv: 'Kom ihåg till tentan' },
  pitfalls: { en: 'Common mistakes', sv: 'Vanliga misstag' },
  try_workshop: { en: 'Practise this lesson in the workshop →', sv: 'Öva på lektionen i workshoppen →' },
  next_lesson: { en: 'Next lesson →', sv: 'Nästa lektion →' },
  prev_lesson: { en: '← Previous', sv: '← Föregående' },
  score: { en: 'Score', sv: 'Poäng' },
  restart: { en: 'Restart', sv: 'Börja om' },
  next: { en: 'Next', sv: 'Nästa' },
  prev: { en: 'Previous', sv: 'Föregående' },
  flip: { en: 'Click the card to flip', sv: 'Klicka på kortet för att vända' },
  shuffle: { en: 'Shuffle', sv: 'Blanda' },
  known: { en: 'I knew it', sv: 'Kunde den' },
  unknown: { en: 'Practise again', sv: 'Öva igen' },
  days_left: { en: 'Exam in', sv: 'Tenta om' },
  days: { en: 'days', sv: 'dagar' },
  today: { en: 'TODAY', sv: 'IDAG' },
  model_answer: { en: 'Model answer', sv: 'Modellsvar' },
  your_answer: { en: 'Write your answer here first (it is saved in your browser)…', sv: 'Skriv ditt svar här först (sparas i webbläsaren)…' },
  check_blanks: { en: '✔ Check blanks', sv: '✔ Rätta luckorna' },
  schema: { en: 'Schema', sv: 'Schema' },
  examples: { en: 'Examples', sv: 'Exempel' },
  progress: { en: 'Progress', sv: 'Framsteg' },
  workshops_done: { en: 'workshop tasks solved', sv: 'workshopuppgifter lösta' },
  plan_done: { en: 'plan items done', sv: 'planpunkter klara' },
  quiz_best: { en: 'best quiz score', sv: 'bästa quizresultat' },
  all_lessons: { en: 'All lessons', sv: 'Alla lektioner' },
  filter_all: { en: 'All', sv: 'Alla' },
  copy_to_pg: { en: 'Open in Playground', sv: 'Öppna i lekplatsen' },
  sandbox_note: { en: 'Runs in your browser on a private copy of the course databases (SchoolDB, FootballDB, BankDB, SupportStudyDB). Nothing you do here can break anything — use “Reset database” to start over.',
    sv: 'Körs i din webbläsare på en egen kopia av kursdatabaserna (SchoolDB, FootballDB, BankDB, SupportStudyDB). Du kan inte förstöra något – använd ”Återställ databasen” för att börja om.' },
};

window.App = window.App || {};
App.lang = localStorage.getItem('lang') || 'en';
App.t = function (key, vars) {
  const e = UI[key]; let s = e ? (e[App.lang] || e.en) : key;
  if (vars) Object.keys(vars).forEach((k) => { s = s.replace('{' + k + '}', vars[k]); });
  return s;
};
// pick the right language from a {en, sv} object (or return strings unchanged)
App.L = function (o) {
  if (o === null || o === undefined) return '';
  if (typeof o === 'string' || Array.isArray(o)) return o;
  return o[App.lang] !== undefined ? o[App.lang] : o.en;
};

// ---------- builders used by data files ----------
// Block types rendered by app.js
window.B = {
  p: (en, sv) => ({ t: 'p', en, sv }),
  h: (en, sv) => ({ t: 'h', en, sv }),
  list: (en, sv) => ({ t: 'list', en, sv }),
  note: (en, sv) => ({ t: 'note', en, sv }),
  tip: (en, sv) => ({ t: 'tip', en, sv }),
  warn: (en, sv) => ({ t: 'warn', en, sv }),
  exam: (en, sv) => ({ t: 'exam', en, sv }),
  sql: (code, opts) => Object.assign({ t: 'sql', code: code.trim() }, opts || {}),     // runnable
  code: (code, lang) => ({ t: 'code', code: code.trim(), lang: lang || 'sql' }),     // display only
  table: (head, rows) => ({ t: 'table', head, rows }),                                 // head/rows may be {en,sv}
  html: (en, sv) => ({ t: 'html', en, sv }),
};
