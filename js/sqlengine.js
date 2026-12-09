// MySQL-flavoured SQL sandbox running in the browser on top of sql.js (SQLite compiled to WebAssembly).
// It translates the MySQL syntax used in the course (AUTO_INCREMENT, DATE_ADD ... INTERVAL, SHOW TABLES,
// DESCRIBE, CREATE PROCEDURE / CALL, START TRANSACTION ...) so the course examples run unchanged.
(function () {
  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/';
  const DB_NAMES = ['SchoolDB', 'FootballDB', 'BankDB', 'SupportStudyDB', 'SupportSandbox', 'SchoolPracticeDB', 'FootballPracticeDB'];
  let SQL = null;
  let initPromise = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Could not load ' + src));
      document.head.appendChild(s);
    });
  }

  function init() {
    if (initPromise) return initPromise;
    initPromise = loadScript(CDN + 'sql-wasm.js')
      .then(() => window.initSqlJs({ locateFile: (f) => CDN + f }))
      .then((s) => { SQL = s; return s; });
    return initPromise;
  }

  // ---------- MySQL functions emulated in SQLite ----------
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  function parseDate(v) {
    if (v === null || v === undefined) return null;
    const s = String(v).trim();
    const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (!m) return null;
    return { d: new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0))), hasTime: !!m[4] };
  }
  const fmtDate = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  const fmtDateTime = (d) => `${fmtDate(d)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  function nowLocal() {
    const n = new Date();
    return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate(), n.getHours(), n.getMinutes(), n.getSeconds()));
  }
  function addInterval(v, n, unit, sign) {
    const p = parseDate(v); if (!p || n === null) return null;
    const d = new Date(p.d.getTime()); n = Number(n) * sign; unit = String(unit).toUpperCase();
    switch (unit) {
      case 'SECOND': d.setUTCSeconds(d.getUTCSeconds() + n); break;
      case 'MINUTE': d.setUTCMinutes(d.getUTCMinutes() + n); break;
      case 'HOUR': d.setUTCHours(d.getUTCHours() + n); break;
      case 'DAY': d.setUTCDate(d.getUTCDate() + n); break;
      case 'WEEK': d.setUTCDate(d.getUTCDate() + 7 * n); break;
      case 'MONTH': d.setUTCMonth(d.getUTCMonth() + n); break;
      case 'YEAR': d.setUTCFullYear(d.getUTCFullYear() + n); break;
    }
    const timeUnit = ['SECOND', 'MINUTE', 'HOUR'].includes(unit);
    return (p.hasTime || timeUnit) ? fmtDateTime(d) : fmtDate(d);
  }

  function registerFunctions(db, state) {
    const f = (name, fn) => db.create_function(name, fn);
    f('NOW', () => fmtDateTime(nowLocal()));
    f('CURDATE', () => fmtDate(nowLocal()));
    f('CURTIME', () => fmtDateTime(nowLocal()).slice(11));
    f('VERSION', () => '8.4.0-sandbox (SQLite in your browser)');
    f('DATABASE', () => state.currentDb || null);
    f('YEAR', (v) => { const p = parseDate(v); return p ? p.d.getUTCFullYear() : null; });
    f('MONTH', (v) => { const p = parseDate(v); return p ? p.d.getUTCMonth() + 1 : null; });
    f('DAY', (v) => { const p = parseDate(v); return p ? p.d.getUTCDate() : null; });
    f('DAYOFMONTH', (v) => { const p = parseDate(v); return p ? p.d.getUTCDate() : null; });
    f('HOUR', (v) => { const p = parseDate(v); return p ? p.d.getUTCHours() : null; });
    f('DATEDIFF', (a, b) => {
      const pa = parseDate(a), pb = parseDate(b); if (!pa || !pb) return null;
      const da = Date.UTC(pa.d.getUTCFullYear(), pa.d.getUTCMonth(), pa.d.getUTCDate());
      const dbb = Date.UTC(pb.d.getUTCFullYear(), pb.d.getUTCMonth(), pb.d.getUTCDate());
      return Math.round((da - dbb) / 86400000);
    });
    f('DATE_ADD', (v, n, u) => addInterval(v, n, u, 1));
    f('ADDDATE', (v, n, u) => addInterval(v, n, u || 'DAY', 1));
    f('DATE_SUB', (v, n, u) => addInterval(v, n, u, -1));
    f('SUBDATE', (v, n, u) => addInterval(v, n, u || 'DAY', -1));
    f('TIMESTAMPDIFF', (unit, a, b) => {
      const pa = parseDate(a), pb = parseDate(b); if (!pa || !pb) return null;
      const ms = pb.d - pa.d; unit = String(unit).toUpperCase();
      const div = { SECOND: 1e3, MINUTE: 6e4, HOUR: 36e5, DAY: 864e5, WEEK: 6048e5 }[unit];
      if (div) return Math.trunc(ms / div);
      let months = (pb.d.getUTCFullYear() - pa.d.getUTCFullYear()) * 12 + (pb.d.getUTCMonth() - pa.d.getUTCMonth());
      if (pb.d.getUTCDate() < pa.d.getUTCDate()) months -= (months > 0 ? 1 : 0);
      return unit === 'YEAR' ? Math.trunc(months / 12) : months;
    });
    f('DATE_FORMAT', (v, fmt) => {
      const p = parseDate(v); if (!p || fmt === null) return null; const d = p.d;
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      return String(fmt).replace(/%([YymdeHisMb%])/g, (_, c) => ({
        Y: d.getUTCFullYear(), y: pad(d.getUTCFullYear() % 100), m: pad(d.getUTCMonth() + 1), d: pad(d.getUTCDate()),
        e: d.getUTCDate(), H: pad(d.getUTCHours()), i: pad(d.getUTCMinutes()), s: pad(d.getUTCSeconds()),
        M: months[d.getUTCMonth()], b: months[d.getUTCMonth()].slice(0, 3), '%': '%'
      })[c]);
    });
    // MySQL CONCAT returns NULL if any argument is NULL. sql.js registers a function with
    // nArg = fn.length, so register one overload per argument count (1..12).
    const variadic = (name, impl) => {
      for (let n = 1; n <= 12; n++) {
        const params = Array.from({ length: n }, (_, i) => 'a' + i).join(',');
        // eslint-disable-next-line no-new-func
        db.create_function(name, new Function('impl', `return function(${params}){ return impl([${params}].slice(0, arguments.length)); }`)(impl));
      }
    };
    variadic('CONCAT', (a) => (a.some((x) => x === null) ? null : a.join('')));
    variadic('CONCAT_WS', (a) => { const sep = a[0]; if (sep === null) return null; return a.slice(1).filter((x) => x !== null).join(sep); });
    f('CHAR_LENGTH', (s) => (s === null ? null : [...String(s)].length));
    f('MY_LEFT', (s, n) => (s === null ? null : String(s).slice(0, n)));
    f('MY_RIGHT', (s, n) => (s === null ? null : (n <= 0 ? '' : String(s).slice(-n))));
    f('FLOOR', (x) => (x === null ? null : Math.floor(x)));
    f('CEIL', (x) => (x === null ? null : Math.ceil(x)));
    f('CEILING', (x) => (x === null ? null : Math.ceil(x)));
    f('LCASE', (s) => (s === null ? null : String(s).toLowerCase()));
    f('UCASE', (s) => (s === null ? null : String(s).toUpperCase()));
  }

  // fresh({ empty: true }) = no course databases (used by the "My assignment" studio)
  function fresh(opts) {
    const state = { currentDb: opts && opts.empty ? 'MyProjectDB' : 'SchoolDB', procs: {}, inTx: false };
    const db = new SQL.Database();
    registerFunctions(db, state);
    db.exec('PRAGMA foreign_keys = ON;');
    if (!(opts && opts.empty)) db.exec(window.SEED_SQL);
    return { db, state };
  }

  // ---------- statement splitter (quotes, comments, DELIMITER, BEGIN...END in procedures) ----------
  function split(text) {
    const out = [];
    let delim = ';', buf = '', i = 0, depth = 0;
    const n = text.length;
    const isProc = () => /^\s*CREATE\s+(?:DEFINER\s*=\s*\S+\s+)?(?:PROCEDURE|FUNCTION|TRIGGER)\b/i.test(buf);
    while (i < n) {
      // DELIMITER command at start of a statement
      if (buf.trim() === '') {
        const rest = text.slice(i);
        const m = rest.match(/^\s*DELIMITER[ \t]+(\S+)[ \t]*(\r?\n|$)/i);
        if (m) { delim = m[1]; i += m[0].length; buf = ''; continue; }
      }
      const c = text[i];
      // comments
      if (c === '-' && text[i + 1] === '-' && (i + 2 >= n || /\s/.test(text[i + 2]))) {
        const e = text.indexOf('\n', i); const end = e === -1 ? n : e;
        buf += text.slice(i, end); i = end; continue;
      }
      if (c === '#') { const e = text.indexOf('\n', i); i = e === -1 ? n : e; continue; }
      if (c === '/' && text[i + 1] === '*') {
        const e = text.indexOf('*/', i + 2); const end = e === -1 ? n : e + 2;
        buf += text.slice(i, end); i = end; continue;
      }
      // strings / quoted identifiers
      if (c === "'" || c === '"' || c === '`') {
        let j = i + 1;
        while (j < n) {
          if (text[j] === '\\' && c !== '`') { j += 2; continue; }
          if (text[j] === c) { if (text[j + 1] === c) { j += 2; continue; } break; }
          j++;
        }
        buf += text.slice(i, j + 1); i = j + 1; continue;
      }
      // words (for BEGIN/END depth inside procedure bodies)
      if (/[A-Za-z_]/.test(c)) {
        let j = i; while (j < n && /[A-Za-z0-9_]/.test(text[j])) j++;
        const w = text.slice(i, j).toUpperCase();
        if (isProc() || (w === 'BEGIN' && isProc())) {
          if (w === 'BEGIN' || w === 'CASE') depth++;
          else if (w === 'END') {
            const after = text.slice(j).match(/^\s*(IF|LOOP|WHILE|REPEAT|CASE)\b/i);
            if (!after) depth = Math.max(0, depth - 1);
          }
        }
        buf += text.slice(i, j); i = j; continue;
      }
      // delimiter
      if (text.startsWith(delim, i) && depth === 0) {
        if (buf.trim()) out.push(buf.trim());
        buf = ''; i += delim.length; continue;
      }
      buf += c; i++;
    }
    if (buf.trim()) out.push(buf.trim());
    return out.filter((s) => s.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, '').trim() !== '');
  }

  // split a comma separated list at paren depth 0
  function splitArgs(s) {
    const out = []; let depth = 0, cur = '', q = null;
    for (const ch of s) {
      if (q) { cur += ch; if (ch === q) q = null; continue; }
      if (ch === "'" || ch === '"') { q = ch; cur += ch; continue; }
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  // find matching ")" for "(" at index i
  function matchParen(s, i) {
    let d = 0, q = null;
    for (let j = i; j < s.length; j++) {
      const ch = s[j];
      if (q) { if (ch === q) q = null; continue; }
      if (ch === "'" || ch === '"') { q = ch; continue; }
      if (ch === '(') d++;
      if (ch === ')') { d--; if (d === 0) return j; }
    }
    return -1;
  }

  // apply a replacement only outside string literals
  function outsideStrings(sql, fn) {
    return sql.split(/('(?:[^'\\]|\\.|'')*')/g).map((part, idx) => (idx % 2 ? part : fn(part))).join('');
  }

  // ---------- MySQL -> SQLite translation of a single statement ----------
  function translateExpr(sql) {
    return outsideStrings(sql, (s) => {
      const dbRe = new RegExp('\\b(' + DB_NAMES.join('|') + ')\\.(?=[A-Za-z_`])', 'g');
      s = s.replace(dbRe, '');
      s = s.replace(/\bINTERVAL\s+(-?\d+(?:\.\d+)?|\?|[A-Za-z_][\w.]*)\s+(SECOND|MINUTE|HOUR|DAY|WEEK|MONTH|YEAR)S?\b/gi, "$1, '$2'");
      s = s.replace(/\bTIMESTAMPDIFF\s*\(\s*(SECOND|MINUTE|HOUR|DAY|WEEK|MONTH|YEAR)\s*,/gi, "TIMESTAMPDIFF('$1',");
      s = s.replace(/\bROW_COUNT\s*\(\s*\)/gi, 'changes()');
      s = s.replace(/\bLAST_INSERT_ID\s*\(\s*\)/gi, 'last_insert_rowid()');
      s = s.replace(/\bCURRENT_DATE\b(?!\s*\()/gi, 'CURDATE()');
      s = s.replace(/\bLEFT\s*\((?!\s*SELECT)/gi, 'MY_LEFT(');
      s = s.replace(/\bRIGHT\s*\((?!\s*SELECT)/gi, 'MY_RIGHT(');
      s = s.replace(/\bFOR\s+UPDATE\b/gi, '');
      s = s.replace(/\bLOCK\s+IN\s+SHARE\s+MODE\b/gi, '');
      s = s.replace(/\bINSERT\s+IGNORE\b/gi, 'INSERT OR IGNORE');
      return s;
    });
  }

  function translateCreateTable(sql) {
    let s = outsideStrings(sql, (x) => x.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, ''));
    s = s.replace(/\)\s*(ENGINE\s*=\s*\w+|DEFAULT\s+CHARSET\s*=\s*\w+|CHARACTER\s+SET\s*=?\s*\w+|COLLATE\s*=?\s*\w+|AUTO_INCREMENT\s*=\s*\d+|COMMENT\s*=?\s*'[^']*'|\s|,)*$/i, ')');
    s = s.replace(/\bUNSIGNED\b/gi, '');
    s = s.replace(/\bENUM\s*\([^)]*\)/gi, 'TEXT');
    s = s.replace(/\bON\s+UPDATE\s+CURRENT_TIMESTAMP\b/gi, '');
    s = s.replace(/\bCOMMENT\s+'[^']*'/gi, '');
    // col INT ... AUTO_INCREMENT ... -> col INTEGER PRIMARY KEY AUTOINCREMENT
    const autoCols = [];
    s = s.replace(/(^|[(,]\s*)`?(\w+)`?\s+(?:BIG|SMALL|MEDIUM|TINY)?INT(?:EGER)?(?:\s*\(\d+\))?([^,]*?)\bAUTO_INCREMENT\b([^,]*)/gi,
      (all, pre, col, mid, post) => {
        autoCols.push(col);
        const rest = (mid + ' ' + post).replace(/\bNOT\s+NULL\b/gi, '').replace(/\bPRIMARY\s+KEY\b/gi, '').trim();
        return `${pre}${col} INTEGER PRIMARY KEY AUTOINCREMENT${rest ? ' ' + rest : ''}`;
      });
    autoCols.forEach((col) => {
      s = s.replace(new RegExp(',\\s*(CONSTRAINT\\s+\\w+\\s+)?PRIMARY\\s+KEY\\s*\\(\\s*`?' + col + '`?\\s*\\)', 'i'), '');
    });
    // inline KEY / INDEX definitions are not allowed in SQLite CREATE TABLE
    s = s.replace(/,\s*(?:UNIQUE\s+)?(?:KEY|INDEX)\s+`?\w+`?\s*\([^)]*\)/gi, '');
    return s;
  }

  function mysqlError(msg, stmt) {
    const up = stmt.trim().toUpperCase();
    let m;
    if (/FOREIGN KEY constraint failed/i.test(msg)) {
      if (up.startsWith('DELETE') || (up.startsWith('UPDATE') && /PARENT/.test(msg)))
        return 'Error 1451: Cannot delete or update a parent row: a foreign key constraint fails';
      return 'Error 1452: Cannot add or update a child row: a foreign key constraint fails';
    }
    if ((m = msg.match(/UNIQUE constraint failed: ([\w.,\s]+)/i))) return `Error 1062: Duplicate entry for key '${m[1].trim()}'`;
    if ((m = msg.match(/NOT NULL constraint failed: [\w]+\.(\w+)/i))) return `Error 1048: Column '${m[1]}' cannot be null`;
    if ((m = msg.match(/CHECK constraint failed: (\w+)/i))) return `Error 3819: Check constraint '${m[1]}' is violated.`;
    if ((m = msg.match(/no such table: (\S+)/i))) return `Error 1146: Table '${m[1]}' doesn't exist`;
    if ((m = msg.match(/no such column: (\S+)/i))) return `Error 1054: Unknown column '${m[1]}' in 'field list'`;
    if ((m = msg.match(/table (\w+) already exists/i))) return `Error 1050: Table '${m[1]}' already exists`;
    if (/syntax error/i.test(msg)) return 'Error 1064: You have an error in your SQL syntax';
    if (/ambiguous column name: (\S+)/i.test(msg)) return `Error 1052: Column '${msg.match(/ambiguous column name: (\S+)/i)[1]}' is ambiguous`;
    return null;
  }

  function tableList(db) {
    const r = db.exec("SELECT name, type FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY name");
    return r.length ? r[0].values.map((v) => ({ name: v[0], type: v[1] })) : [];
  }
  function realTableName(db, name) {
    const t = tableList(db).find((x) => x.name.toLowerCase() === String(name).replace(/`/g, '').toLowerCase());
    return t ? t.name : null;
  }

  // ---------- run one statement ----------
  function runOne(ctx, raw, results) {
    const { db, state } = ctx;
    // strip leading comments so "-- note\nCALL p(1)" is still recognised as CALL
    const stmt = raw.replace(/^(\s*(--[^\n]*(\n|$)|#[^\n]*(\n|$)|\/\*[\s\S]*?\*\/))+/, '').trim().replace(/;\s*$/, '');
    if (!stmt) return null;
    let m;
    const push = (r) => { r.stmt = stmt; results.push(r); return r; };
    const note = (text) => push({ type: 'ok', note: text });

    if ((m = stmt.match(/^USE\s+`?(\w+)`?$/i))) { state.currentDb = m[1]; return note(`Database changed → ${m[1]}`); }
    if (/^(CREATE|DROP)\s+(DATABASE|SCHEMA)\b/i.test(stmt)) {
      return note('Simulated: in the sandbox every sample database shares one workspace, so CREATE/DROP DATABASE does nothing here. In MySQL it creates/removes a whole database.');
    }
    if (/^SHOW\s+DATABASES/i.test(stmt)) return push({ type: 'result', columns: ['Database'], rows: Object.keys(window.SCHEMA_GROUPS).map((x) => [x]) });
    if (/^SHOW\s+(FULL\s+)?TABLES/i.test(stmt)) {
      const all = tableList(db);
      const grouped = new Set(Object.values(window.SCHEMA_GROUPS).flat());
      const mine = window.SCHEMA_GROUPS[state.currentDb];
      const list = all.filter((t) => !mine || mine.includes(t.name) || !grouped.has(t.name));
      return push({ type: 'result', columns: ['Tables_in_' + (state.currentDb || 'sandbox'), 'Table_type'], rows: list.map((t) => [t.name, t.type === 'view' ? 'VIEW' : 'BASE TABLE']) });
    }
    if ((m = stmt.match(/^(?:DESCRIBE|DESC|EXPLAIN)\s+`?(\w+)`?$/i)) || (m = stmt.match(/^SHOW\s+(?:FULL\s+)?COLUMNS\s+(?:FROM|IN)\s+`?(\w+)`?/i))) {
      const t = realTableName(db, m[1]);
      if (!t) return push({ type: 'error', message: `Error 1146: Table '${m[1]}' doesn't exist` });
      const info = db.exec(`PRAGMA table_info("${t}")`)[0];
      const fks = db.exec(`PRAGMA foreign_key_list("${t}")`);
      const fkCols = new Set(fks.length ? fks[0].values.map((v) => v[3]) : []);
      const sqlDef = (db.exec(`SELECT sql FROM sqlite_master WHERE name='${t}'`)[0] || { values: [['']] }).values[0][0] || '';
      const uniq = new Set();
      sqlDef.split(/\n|,/).forEach((line) => { const u = line.match(/^\s*`?(\w+)`?\s+[^,]*\bUNIQUE\b/i); if (u) uniq.add(u[1]); });
      const rows = info.values.map((v) => {
        const [, name, type, notnull, dflt, pk] = v;
        const auto = pk && /INTEGER/i.test(type) && /AUTOINCREMENT/i.test(sqlDef);
        return [name, (auto ? 'int' : type.toLowerCase()), notnull || pk ? 'NO' : 'YES', pk ? 'PRI' : (uniq.has(name) ? 'UNI' : (fkCols.has(name) ? 'MUL' : '')), dflt, auto ? 'auto_increment' : ''];
      });
      return push({ type: 'result', columns: ['Field', 'Type', 'Null', 'Key', 'Default', 'Extra'], rows });
    }
    if ((m = stmt.match(/^SHOW\s+CREATE\s+(TABLE|VIEW)\s+`?(\w+)`?/i))) {
      const t = realTableName(db, m[2]);
      if (!t) return push({ type: 'error', message: `Error 1146: Table '${m[2]}' doesn't exist` });
      const def = db.exec(`SELECT sql FROM sqlite_master WHERE name='${t}'`)[0].values[0][0];
      return push({ type: 'result', columns: [m[1].toUpperCase() === 'VIEW' ? 'View' : 'Table', 'Create ' + (m[1].toUpperCase() === 'VIEW' ? 'View' : 'Table')], rows: [[t, def]], pre: true });
    }
    if ((m = stmt.match(/^SHOW\s+CREATE\s+PROCEDURE\s+`?(\w+)`?/i))) {
      const p = state.procs[m[1].toLowerCase()];
      if (!p) return push({ type: 'error', message: `Error 1305: PROCEDURE ${m[1]} does not exist` });
      return push({ type: 'result', columns: ['Procedure', 'Create Procedure'], rows: [[p.name, p.source]], pre: true });
    }
    if ((m = stmt.match(/^SHOW\s+(?:INDEX|INDEXES|KEYS)\s+(?:FROM|IN)\s+`?(\w+)`?/i))) {
      const t = realTableName(db, m[1]);
      if (!t) return push({ type: 'error', message: `Error 1146: Table '${m[1]}' doesn't exist` });
      const rows = [];
      const il = db.exec(`PRAGMA index_list("${t}")`);
      (il.length ? il[0].values : []).forEach((v) => {
        const cols = db.exec(`PRAGMA index_info("${v[1]}")`);
        (cols.length ? cols[0].values : []).forEach((c) => rows.push([t, v[2] ? 0 : 1, v[3] === 'pk' ? 'PRIMARY' : v[1], c[0] + 1, c[2]]));
      });
      const info = db.exec(`PRAGMA table_info("${t}")`)[0].values.filter((v) => v[5] && /INTEGER/i.test(v[2]));
      info.forEach((v) => rows.unshift([t, 0, 'PRIMARY', 1, v[1]]));
      return push({ type: 'result', columns: ['Table', 'Non_unique', 'Key_name', 'Seq_in_index', 'Column_name'], rows });
    }
    if (/^SHOW\s+PROCEDURE\s+STATUS/i.test(stmt)) {
      return push({ type: 'result', columns: ['Name', 'Type'], rows: Object.values(state.procs).map((p) => [p.name, 'PROCEDURE']) });
    }
    if (/^(GRANT|REVOKE|CREATE\s+USER|DROP\s+USER|ALTER\s+USER|FLUSH|SHOW\s+GRANTS|CREATE\s+ROLE|SET\s+(DEFAULT\s+)?ROLE)\b/i.test(stmt)) {
      return note('Simulated: the browser sandbox has no user accounts. In MySQL this statement manages accounts/privileges (see Lesson 8). Syntax looks ' + (/^(GRANT|REVOKE)/i.test(stmt) && !/\bON\b/i.test(stmt) ? 'INCOMPLETE — GRANT/REVOKE need "ON db.object TO/FROM user".' : 'fine.'));
    }
    if (/^SET\s+(@@\w+\.)?(autocommit|SQL_SAFE_UPDATES|NAMES|SESSION|GLOBAL|time_zone|FOREIGN_KEY_CHECKS)/i.test(stmt)) {
      if ((m = stmt.match(/FOREIGN_KEY_CHECKS\s*=\s*(\d)/i))) db.exec(`PRAGMA foreign_keys = ${m[1] === '1' ? 'ON' : 'OFF'}`);
      return note('Setting accepted (simulated in the sandbox).');
    }
    if (/^(START\s+TRANSACTION|BEGIN(\s+WORK)?)$/i.test(stmt)) {
      if (state.inTx) { db.exec('COMMIT'); }
      db.exec('BEGIN'); state.inTx = true;
      return note('Transaction started. Changes are NOT permanent until COMMIT. ROLLBACK undoes them.');
    }
    if (/^COMMIT(\s+WORK)?$/i.test(stmt)) {
      if (state.inTx) { db.exec('COMMIT'); state.inTx = false; return note('COMMIT: the transaction\'s changes are now saved.'); }
      return note('COMMIT (autocommit mode: every statement was already saved).');
    }
    if (/^ROLLBACK(\s+WORK)?$/i.test(stmt)) {
      if (state.inTx) { db.exec('ROLLBACK'); state.inTx = false; return note('ROLLBACK: every change since START TRANSACTION was undone.'); }
      return note('ROLLBACK with no active transaction — nothing to undo (autocommit already saved earlier statements).');
    }
    if ((m = stmt.match(/^DROP\s+PROCEDURE\s+(IF\s+EXISTS\s+)?`?(\w+)`?$/i))) {
      const k = m[2].toLowerCase();
      if (!state.procs[k] && !m[1]) return push({ type: 'error', message: `Error 1305: PROCEDURE ${m[2]} does not exist` });
      delete state.procs[k]; return note(`Procedure ${m[2]} dropped.`);
    }
    if ((m = stmt.match(/^CREATE\s+(?:DEFINER\s*=\s*\S+\s+)?PROCEDURE\s+`?(\w+)`?\s*\(/i))) {
      const open = stmt.indexOf('(', m[0].length - 1);
      const close = matchParen(stmt, open);
      const params = splitArgs(stmt.slice(open + 1, close)).map((p) => {
        const pm = p.match(/^(IN|OUT|INOUT)?\s*`?(\w+)`?\s+(.+)$/i);
        return pm ? { mode: (pm[1] || 'IN').toUpperCase(), name: pm[2], type: pm[3] } : null;
      }).filter(Boolean);
      const after = stmt.slice(close + 1);
      const b = after.search(/\bBEGIN\b/i);
      let body;
      if (b === -1) body = after.replace(/^\s*(SQL\s+SECURITY\s+\w+|READS\s+SQL\s+DATA|MODIFIES\s+SQL\s+DATA|NO\s+SQL|CONTAINS\s+SQL|(NOT\s+)?DETERMINISTIC|COMMENT\s+'[^']*'|\s)*/i, '');
      else body = after.slice(b + 5).replace(/\bEND\s*$/i, '');
      if (/\b(DECLARE|WHILE|LOOP|REPEAT|SIGNAL|CURSOR)\b/i.test(body) || params.some((p) => p.mode !== 'IN'))
        return push({ type: 'error', message: 'Sandbox limitation: only procedures with IN parameters and a plain list of SQL statements are supported (no DECLARE/IF/LOOP/OUT). The syntax may still be valid in MySQL.' });
      if (state.procs[m[1].toLowerCase()]) return push({ type: 'error', message: `Error 1304: PROCEDURE ${m[1]} already exists` });
      state.procs[m[1].toLowerCase()] = { name: m[1], params, body, source: stmt };
      return note(`Procedure ${m[1]}(${params.map((p) => p.name).join(', ')}) created. Nothing ran yet — use CALL ${m[1]}(...).`);
    }
    if ((m = stmt.match(/^CALL\s+`?(\w+)`?\s*\(([\s\S]*)\)$/i))) {
      const p = state.procs[m[1].toLowerCase()];
      if (!p) return push({ type: 'error', message: `Error 1305: PROCEDURE ${m[1]} does not exist` });
      const args = splitArgs(m[2]);
      if (args.length !== p.params.length) return push({ type: 'error', message: `Error 1318: Incorrect number of arguments for PROCEDURE ${p.name}; expected ${p.params.length}, got ${args.length}` });
      let body = p.body;
      p.params.forEach((par, idx) => {
        body = outsideStrings(body, (s) => s.replace(new RegExp('\\b' + par.name + '\\b', 'gi'), '(' + args[idx] + ')'));
      });
      note(`CALL ${p.name}(${args.join(', ')}) — running the stored statements:`);
      for (const s of split(body)) {
        const r = runOne(ctx, s, results);
        if (r && r.type === 'error') return r;
      }
      return null;
    }
    if (/^EXPLAIN\s+(ANALYZE\s+|FORMAT\s*=\s*\w+\s+)?(SELECT|WITH|UPDATE|DELETE)/i.test(stmt)) {
      const inner = stmt.replace(/^EXPLAIN\s+(ANALYZE\s+|FORMAT\s*=\s*\w+\s+)?/i, '');
      try {
        const r = db.exec('EXPLAIN QUERY PLAN ' + translateExpr(inner));
        const rows = r.length ? r[0].values.map((v) => [v[3]]) : [];
        return push({ type: 'result', columns: ['plan (SQLite EXPLAIN QUERY PLAN)'], rows, note: 'SQLite shows a simplified plan. "SCAN" = reads every row (like type=ALL in MySQL). "SEARCH ... USING INDEX" = uses an index (like type=ref/range).' });
      } catch (e) { return push({ type: 'error', message: e.message }); }
    }

    // ---- statements executed by SQLite after translation ----
    let sqls = [translateExpr(stmt)];
    let extraNote = null;
    if (/^CREATE\s+(TEMPORARY\s+)?TABLE/i.test(stmt)) sqls = [translateCreateTable(sqls[0])];
    if ((m = sqls[0].match(/^CREATE\s+(OR\s+REPLACE\s+)?(?:ALGORITHM\s*=\s*\w+\s+)?(?:DEFINER\s*=\s*\S+\s+)?(?:SQL\s+SECURITY\s+(?:INVOKER|DEFINER)\s+)?VIEW\s+`?(\w+)`?/i))) {
      const body = sqls[0].replace(/^CREATE\s+(OR\s+REPLACE\s+)?(?:ALGORITHM\s*=\s*\w+\s+)?(?:DEFINER\s*=\s*\S+\s+)?(?:SQL\s+SECURITY\s+(?:INVOKER|DEFINER)\s+)?VIEW/i, 'CREATE VIEW');
      sqls = m[1] ? [`DROP VIEW IF EXISTS ${m[2]}`, body] : [body];
    }
    if ((m = sqls[0].match(/^ALTER\s+TABLE\s+`?(\w+)`?\s+ADD\s+(UNIQUE\s+)?(?:INDEX|KEY)\s+`?(\w+)`?\s*(\([^)]*\))/i))) {
      sqls = [`CREATE ${m[2] ? 'UNIQUE ' : ''}INDEX ${m[3]} ON ${m[1]} ${m[4]}`];
    }
    if ((m = sqls[0].match(/^DROP\s+INDEX\s+`?(\w+)`?\s+ON\s+`?\w+`?$/i))) sqls = [`DROP INDEX ${m[1]}`];
    if (/^ALTER\s+TABLE\s+\w+\s+(MODIFY|CHANGE|ALTER\s+COLUMN|ADD\s+CONSTRAINT|ADD\s+(FOREIGN|PRIMARY))/i.test(stmt)) {
      return push({ type: 'error', message: 'Sandbox limitation: SQLite cannot MODIFY/CHANGE columns or add constraints to an existing table. This is valid in MySQL. Workaround here: create the table again with the rule included.' });
    }
    // UPDATE alias: SQLite does not allow "SET a.col = ..."
    if ((m = sqls[0].match(/^UPDATE\s+`?(\w+)`?\s+(?:AS\s+)?(\w+)\s+SET\b/i)) && !/^(SET)$/i.test(m[2])) {
      const alias = m[2];
      sqls[0] = sqls[0].replace(/\bSET\b([\s\S]*?)(\bWHERE\b|\bORDER\s+BY\b|\bLIMIT\b|$)/i, (all, setPart, tail) =>
        'SET' + setPart.replace(new RegExp('\\b' + alias + '\\.(\\w+)\\s*=', 'g'), '$1 =') + tail);
    }
    if (/^(UPDATE|DELETE)\b/i.test(stmt) && !/\bWHERE\b/i.test(stmt)) {
      extraNote = '⚠ No WHERE clause: this changed EVERY row. MySQL Workbench with "safe updates" would refuse with Error 1175.';
    }

    try {
      let last = null;
      for (const s of sqls) {
        const st = db.prepare(s);
        const cols = st.getColumnNames();
        const rows = [];
        while (st.step()) rows.push(st.get());
        st.free();
        last = { cols, rows };
      }
      if (last.cols.length) return push({ type: 'result', columns: last.cols, rows: last.rows, note: extraNote });
      const changes = db.getRowsModified();
      const kind = stmt.split(/\s+/)[0].toUpperCase();
      let text;
      if (['INSERT', 'UPDATE', 'DELETE', 'REPLACE'].includes(kind)) {
        text = `Query OK, ${changes} row(s) affected.`;
        const tm = stmt.match(/^INSERT\s+(?:OR\s+IGNORE\s+)?INTO\s+`?(\w+)`?/i);
        const tdef = tm ? db.exec(`SELECT sql FROM sqlite_master WHERE type='table' AND name = '${realTableName(db, tm[1]) || ''}'`) : [];
        if (tdef.length && /AUTOINCREMENT/i.test(tdef[0].values[0][0])) {
          const id = db.exec('SELECT last_insert_rowid()')[0].values[0][0];
          text += ` Last generated id: ${id}.`;
        }
        if (state.inTx) text += ' (inside a transaction — not saved until COMMIT)';
      } else text = 'Query OK.';
      return push({ type: 'ok', note: text + (extraNote ? ' ' + extraNote : '') , changes });
    } catch (e) {
      const my = mysqlError(e.message, stmt);
      return push({ type: 'error', message: my ? `${my}\n(sandbox detail: ${e.message})` : e.message });
    }
  }

  function run(ctx, text) {
    const results = [];
    let stmts;
    try { stmts = split(text); } catch (e) { return [{ type: 'error', message: e.message, stmt: text }]; }
    for (const s of stmts) {
      const r = runOne(ctx, s, results);
      if (r && r.type === 'error') break; // like a client script: stop at first error
    }
    return results;
  }

  // compare two result sets (for auto-checking workshop answers)
  function norm(v) {
    if (v === null || v === undefined) return 'NULL';
    if (typeof v === 'number') return String(Math.round(v * 1000) / 1000);
    const s = String(v);
    if (/^-?\d+(\.\d+)?$/.test(s)) return String(Math.round(parseFloat(s) * 1000) / 1000);
    return s;
  }
  function compare(expected, actual, ordered) {
    if (!actual) return { ok: false, reason: 'noresult' };
    if (expected.columns.length !== actual.columns.length) return { ok: false, reason: 'cols', exp: expected.columns.length, got: actual.columns.length };
    if (expected.rows.length !== actual.rows.length) return { ok: false, reason: 'rows', exp: expected.rows.length, got: actual.rows.length };
    const a = expected.rows.map((r) => r.map(norm).join('\u0001'));
    const b = actual.rows.map((r) => r.map(norm).join('\u0001'));
    if (!ordered) { a.sort(); b.sort(); }
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return { ok: false, reason: ordered && a.slice().sort().join() === b.slice().sort().join() ? 'order' : 'values' };
    return { ok: true };
  }

  window.Engine = { init, fresh, run, split, compare, tableList };
})();
