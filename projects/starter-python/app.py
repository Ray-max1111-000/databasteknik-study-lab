"""STARTER for your own assignment (Python + mysql-connector).

Covers the program part of the assignment:
  11. connect and run EXPLICIT SQL      12. parameterised queries for user input
Replace every TODO with your own tables. Keep the patterns:
  - settings in config.json (never in the code, never in git)
  - every user value goes in the params tuple, the SQL text stays constant
  - writes in a transaction: commit on success, rollback on error
  - identifiers (sort column, ASC/DESC) only from an allow-list
"""
import json
import sys
from pathlib import Path

import mysql.connector
from mysql.connector import errorcode

PAGE_SIZE = 10
SORT_COLUMNS = {"name": "t.name", "created": "t.created_at"}   # TODO: allow-list for user-chosen sorting


def connect():
    cfg = json.loads((Path(__file__).parent / "config.json").read_text(encoding="utf-8"))
    return mysql.connector.connect(host=cfg["host"], port=cfg["port"], user=cfg["user"],
                                   password=cfg["password"], database=cfg["database"],
                                   autocommit=False, connection_timeout=5)


def query(conn, sql, params=()):
    """Read helper: returns a list of dicts."""
    with conn.cursor(dictionary=True) as cur:
        cur.execute(sql, params)
        return cur.fetchall()


def write(conn, statements):
    """Write helper: runs [(sql, params), ...] as ONE transaction and returns the rowcounts."""
    counts = []
    try:
        with conn.cursor() as cur:
            for sql, params in statements:
                cur.execute(sql, params)
                counts.append(cur.rowcount)
        conn.commit()
        return counts
    except Exception:
        conn.rollback()
        raise


# ------------------------------------------------------------------ TODO: your features
def search(conn, term, sort="name", page=1):
    """Requirement 7: WHERE + LIKE, sorting, pagination."""
    if sort not in SORT_COLUMNS:
        raise ValueError("invalid sort option")
    sql = f"""SELECT t.id, t.name                       -- TODO: your table/columns
              FROM YourTable AS t
              WHERE t.name LIKE %s
              ORDER BY {SORT_COLUMNS[sort]} ASC, t.id ASC
              LIMIT %s OFFSET %s"""
    return query(conn, sql, (f"%{term}%", PAGE_SIZE, (page - 1) * PAGE_SIZE))


def report(conn):
    """Requirement 9/10: read your report VIEW."""
    return query(conn, "SELECT * FROM v_YourReport")     # TODO


def create_item(conn, name):
    """Requirement 6 + 12: parameterised INSERT; translate constraint errors to messages."""
    try:
        write(conn, [("INSERT INTO YourTable (name) VALUES (%s)", (name,))])   # TODO
        return "Created."
    except mysql.connector.Error as e:
        if e.errno == errorcode.ER_DUP_ENTRY:          # 1062 UNIQUE
            return "Already exists."
        if e.errno == errorcode.ER_NO_REFERENCED_ROW_2:  # 1452 FK
            return "Refers to something that doesn't exist."
        raise


def show(rows):
    if not rows:
        print("  (no rows)")
        return
    cols = list(rows[0].keys())
    for r in [dict(zip(cols, cols))] + rows:
        print("  " + "  ".join(f"{str(r[c]):<20}" for c in cols))


def main():
    try:
        conn = connect()
    except mysql.connector.Error as e:
        sys.exit(f"Could not connect ({e.errno}). Is MySQL running and config.json correct?")
    try:
        while True:
            c = input("\n1) Search  2) Report  3) Create  0) Quit\n> ").strip()
            try:
                if c == "1":
                    show(search(conn, input("Search: ")))
                elif c == "2":
                    show(report(conn))
                elif c == "3":
                    print(create_item(conn, input("Name: ").strip()))
                elif c == "0":
                    break
            except (ValueError, mysql.connector.Error) as e:
                print("!", e)
    finally:
        conn.close()


if __name__ == "__main__":
    main()
