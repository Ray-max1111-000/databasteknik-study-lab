// Client for the local Docker lab API (docker/api/server.py) — "Real MySQL" mode.
(function () {
  // When the site is opened from the Docker lab itself (http://127.0.0.1:8787) the API is same-origin.
  const base = () => (location.port === '8787' ? location.origin : (localStorage.getItem('apiBase') || 'http://127.0.0.1:8787'));
  window.LAB_URL = 'http://127.0.0.1:8787/';
  window.IS_LAB_ORIGIN = location.port === '8787';
  let sid = sessionStorage.getItem('labSid');
  if (!sid) { sid = 'web-' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('labSid', sid); }

  async function call(path, body, timeoutMs = 60000) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const r = await fetch(base() + path, body === undefined ? { signal: ctl.signal } : {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal,
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status);
      return j;
    } finally { clearTimeout(timer); }
  }

  // which course database does this script talk about? (so FootballDB examples work without USE)
  function guessDb(text) {
    const groups = window.SCHEMA_GROUPS || {};
    let best = null, bestN = 0;
    Object.entries(groups).forEach(([db, tables]) => {
      const n = tables.filter((t) => new RegExp('\\b' + t + '\\b', 'i').test(text)).length;
      if (n > bestN) { best = db; bestN = n; }
    });
    return best;
  }

  const Remote = {
    online: false, version: null, db: null, inTx: false, sid,
    async check() {
      try { const h = await call('/health', undefined, 2500); Remote.online = !!h.ok; Remote.version = h.version; }
      catch (e) { Remote.online = false; }
      document.dispatchEvent(new CustomEvent('remote-status'));
      return Remote.online;
    },
    async run(text, opts = {}) {
      const stmts = Engine.split(text);
      const pre = [];
      const hasUse = stmts.some((s) => /^\s*(--[^\n]*\n\s*)*USE\s+/i.test(s));
      if (!hasUse && !opts.noAutoUse) {
        const db = guessDb(text);
        if (db) { stmts.unshift('USE ' + db); pre.push(db); }
      }
      let res;
      try {
        res = await call('/run', { sid: opts.sid || sid, statements: stmts });
      } catch (e) {
        Remote.online = false; document.dispatchEvent(new CustomEvent('remote-status'));
        return [{ type: 'error', stmt: text.split('\n')[0], message: (App.lang === 'sv' ? 'Kunde inte nå MySQL-labbet (http://127.0.0.1:8787). Starta Docker: se sidan "Docker & DBeaver". ' : 'Could not reach the MySQL lab (http://127.0.0.1:8787). Start Docker: see the "Docker & DBeaver" page. ') + '(' + e.message + ')' }];
      }
      if (!opts.sid || opts.sid === sid) { Remote.db = res.db; Remote.inTx = res.inTransaction; }
      let results = res.results;
      if (pre.length) {
        results = results.slice();
        const first = results[0];
        if (first && first.type === 'ok' && /^USE /i.test(first.stmt)) first.note = (App.lang === 'sv' ? 'Automatiskt vald databas: ' : 'Database picked automatically: ') + pre[0];
      }
      return results.map((r) => Object.assign({ stmt: '' }, r));
    },
    async reset() { await call('/reset', {}, 120000); Remote.inTx = false; },
    async schema() { return call('/schema', undefined, 10000); },
  };
  window.Remote = Remote;
})();
