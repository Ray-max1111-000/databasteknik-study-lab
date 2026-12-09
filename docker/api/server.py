"""Tiny local API that lets the study website run SQL on the real MySQL lab server.

POST /run     {"sid": "...", "statements": ["USE SchoolDB", "SELECT ..."]}
POST /reset   re-creates SchoolDB, FootballDB, BankDB, SupportStudyDB from ./init (MyProjectDB is never touched)
GET  /schema  tables + columns per database
GET  /health

Every browser tab gets its own session id -> its own MySQL connection, so transactions,
USE and session variables behave exactly like a DBeaver/Workbench connection.
Only bound to 127.0.0.1 through Docker's port mapping (see compose.yaml). Local lab only.
"""
import datetime
import decimal
import json
import os
import re
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

import pymysql
from pymysql.constants import CLIENT

DB = dict(host=os.environ.get("DB_HOST", "127.0.0.1"), port=int(os.environ.get("DB_PORT", "3306")),
          user=os.environ.get("DB_USER", "root"), password=os.environ.get("DB_PASSWORD", ""))
INIT_DIR = os.environ.get("INIT_DIR", "/init")
RESET_FILES = ["01_schooldb.sql", "02_footballdb.sql", "03_bankdb.sql", "04_supportstudydb.sql", "09_users.sql"]
ALLOWED_ORIGIN = re.compile(r"^(https://ray-max1111-000\.github\.io|https?://(localhost|127\.0\.0\.1)(:\d+)?)$")
SITE_DIR = os.environ.get("SITE_DIR", "/site")
MAX_ROWS = 2000
IDLE_SECONDS = 1800

sessions = {}            # sid -> {"cnx", "lock", "used"}
sessions_lock = threading.Lock()


def connect(database="SchoolDB", multi=False):
    return pymysql.connect(**DB, database=database, autocommit=True, charset="utf8mb4",
                           client_flag=CLIENT.MULTI_STATEMENTS if multi else 0, connect_timeout=5)


def get_session(sid):
    with sessions_lock:
        now = time.time()
        for k in [k for k, s in sessions.items() if now - s["used"] > IDLE_SECONDS]:
            try:
                sessions.pop(k)["cnx"].close()
            except Exception:
                pass
        s = sessions.get(sid)
        if s is None or not s["cnx"].open:
            s = {"cnx": connect(), "lock": threading.Lock(), "used": now}
            sessions[sid] = s
        s["used"] = now
        return s


def to_json(v):
    if v is None or isinstance(v, (int, float, str)):
        return v
    if isinstance(v, decimal.Decimal):
        return str(v)
    if isinstance(v, datetime.datetime):
        return v.strftime("%Y-%m-%d %H:%M:%S")
    if isinstance(v, (datetime.date, datetime.time, datetime.timedelta)):
        return str(v)
    if isinstance(v, (bytes, bytearray)):
        try:
            return v.decode("utf-8")
        except UnicodeDecodeError:
            return "0x" + v.hex()
    return str(v)


def read_result(cur):
    cols = [d[0] for d in cur.description]
    rows = cur.fetchmany(MAX_ROWS + 1)
    out = {"type": "result", "columns": cols, "rows": [[to_json(v) for v in r] for r in rows[:MAX_ROWS]]}
    if len(rows) > MAX_ROWS:
        out["note"] = f"Showing the first {MAX_ROWS} rows."
    if cols and cols[0] in ("Create Table", "Create View", "Create Procedure") or (len(cols) > 1 and cols[1].startswith("Create ")):
        out["pre"] = True
    return out


def run_statements(sid, statements):
    s = get_session(sid)
    results = []
    with s["lock"]:
        cnx = s["cnx"]
        for stmt in statements:
            stmt = stmt.strip().rstrip(";").strip()
            if not stmt:
                continue
            cur = cnx.cursor()
            try:
                cur.execute(stmt)
                produced = False
                while True:
                    if cur.description:
                        r = read_result(cur)
                        r["stmt"] = stmt
                        results.append(r)
                        produced = True
                    if not cur.nextset():
                        break
                if not produced:
                    kind = stmt.split(None, 1)[0].upper()
                    note = f"Query OK, {max(cur.rowcount, 0)} row(s) affected." if kind in ("INSERT", "UPDATE", "DELETE", "REPLACE") else "Query OK."
                    if kind == "INSERT" and cur.lastrowid:
                        note += f" Last generated id: {cur.lastrowid}."
                    if kind == "USE":
                        note = "Database changed."
                    if cnx.server_status & 1 and kind not in ("COMMIT", "ROLLBACK"):
                        note += " (inside a transaction — not saved until COMMIT)"
                    if kind in ("UPDATE", "DELETE") and not re.search(r"\bWHERE\b", stmt, re.I):
                        note += " ⚠ No WHERE clause: every row was affected."
                    results.append({"type": "ok", "stmt": stmt, "note": note, "changes": max(cur.rowcount, 0)})
            except pymysql.MySQLError as e:
                code = e.args[0] if e.args else ""
                msg = e.args[1] if len(e.args) > 1 else str(e)
                results.append({"type": "error", "stmt": stmt, "message": f"Error {code}: {msg}"})
                break
            finally:
                cur.close()
        cur = cnx.cursor()
        cur.execute("SELECT DATABASE()")
        current = cur.fetchone()[0]
        cur.close()
        in_tx = bool(cnx.server_status & 1)
    return {"results": results, "db": current, "inTransaction": in_tx}


def reset():
    with sessions_lock:
        for s in sessions.values():
            try:
                s["cnx"].close()
            except Exception:
                pass
        sessions.clear()
    cnx = connect(database=None, multi=True)
    try:
        cur = cnx.cursor()
        cur.execute("SET SESSION lock_wait_timeout = 10")
        for name in RESET_FILES:
            with open(os.path.join(INIT_DIR, name), encoding="utf-8") as f:
                cur.execute(f.read())
                while cur.nextset():
                    pass
        cur.close()
    finally:
        cnx.close()


def schema():
    cnx = connect(database=None)
    try:
        cur = cnx.cursor()
        cur.execute("""SELECT t.TABLE_SCHEMA, t.TABLE_NAME, t.TABLE_TYPE, c.COLUMN_NAME, c.COLUMN_KEY
                       FROM information_schema.TABLES AS t
                       JOIN information_schema.COLUMNS AS c
                         ON c.TABLE_SCHEMA = t.TABLE_SCHEMA AND c.TABLE_NAME = t.TABLE_NAME
                       WHERE t.TABLE_SCHEMA NOT IN ('mysql','information_schema','performance_schema','sys')
                       ORDER BY t.TABLE_SCHEMA, t.TABLE_NAME, c.ORDINAL_POSITION""")
        out = {}
        for db, tbl, ttype, col, key in cur.fetchall():
            t = out.setdefault(db, {}).setdefault(tbl, {"name": tbl, "type": "view" if ttype == "VIEW" else "table", "columns": []})
            t["columns"].append({"name": col, "key": key})
        cur.execute("SHOW DATABASES")
        for (db,) in cur.fetchall():
            if db not in ("mysql", "information_schema", "performance_schema", "sys"):
                out.setdefault(db, {})
        return {db: list(tables.values()) for db, tables in out.items()}
    finally:
        cnx.close()


class Handler(BaseHTTPRequestHandler):
    def cors(self):
        origin = self.headers.get("Origin", "")
        if ALLOWED_ORIGIN.match(origin):
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Allow-Private-Network", "true")

    def reply(self, code, obj):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.end_headers()

    def do_GET(self):
        path = urlparse(self.path).path
        try:
            if path == "/health":
                cnx = connect(database=None)
                cur = cnx.cursor()
                cur.execute("SELECT VERSION()")
                v = cur.fetchone()[0]
                cnx.close()
                return self.reply(200, {"ok": True, "version": v})
            if path == "/schema":
                return self.reply(200, schema())
            return self.serve_static(path)
        except Exception as e:  # noqa: BLE001
            self.reply(500, {"ok": False, "error": str(e)})

    def do_POST(self):
        path = urlparse(self.path).path
        try:
            data = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0)) or 0) or b"{}")
            if path == "/run":
                sid = str(data.get("sid", "default"))[:64]
                stmts = [str(s) for s in data.get("statements", [])][:200]
                return self.reply(200, run_statements(sid, stmts))
            if path == "/reset":
                reset()
                return self.reply(200, {"ok": True})
            self.reply(404, {"error": "not found"})
        except Exception as e:  # noqa: BLE001
            self.reply(500, {"ok": False, "error": str(e)})

    # The website itself is served from the same address, so the browser never needs
    # cross-site access to a local service (which browsers restrict for public sites).
    def serve_static(self, path):
        root = os.path.realpath(SITE_DIR)
        rel = "index.html" if path in ("", "/") else path.lstrip("/")
        full = os.path.realpath(os.path.join(root, rel))
        if not full.startswith(root + os.sep) or not os.path.isfile(full) or "/docker/" in full[len(root):] + "/":
            return self.reply(404, {"error": "not found"})
        ctype = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".md": "text/markdown",
                 ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json"}.get(os.path.splitext(full)[1], "application/octet-stream")
        with open(full, "rb") as f:
            body = f.read()
        self.send_response(200)
        self.send_header("Content-Type", ctype + ("; charset=utf-8" if ctype.startswith("text") else ""))
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        print("%s %s" % (self.command, self.path))


if __name__ == "__main__":
    print("Study Lab API on :8787")
    ThreadingHTTPServer((os.environ.get("BIND", "127.0.0.1"), 8787), Handler).serve_forever()
