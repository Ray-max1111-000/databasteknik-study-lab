"""LibraryDB console program (guided project 1).

Requirements covered: 11 (connect from Python, explicit SQL) and 12 (parameterised queries),
plus a transaction-safe "lend a copy" (deep-dive step 15).

Run:  pip install -r requirements.txt ; cp config.example.json config.json ; python app.py
"""
import json
import sys
from pathlib import Path

import mysql.connector
from mysql.connector import errorcode

PAGE_SIZE = 5


def connect():
    """Settings live in config.json (not in git), never in the source code."""
    cfg = json.loads((Path(__file__).parent / "config.json").read_text(encoding="utf-8"))
    return mysql.connector.connect(
        host=cfg["host"], port=cfg["port"], user=cfg["user"], password=cfg["password"],
        database=cfg.get("database", "LibraryDB"), autocommit=False, connection_timeout=5,
    )


# ---------------------------------------------------------------- READ (requirements 7, 8)
def search_books(conn, term, page=1):
    """WHERE + LIKE, sorting and pagination. The user's text is a PARAMETER, never part of the SQL."""
    sql = """
        SELECT b.book_id, b.title, b.published_year, g.name AS genre,
               (SELECT COUNT(*) FROM Copies AS c WHERE c.book_id = b.book_id) AS copies
        FROM Books AS b
        INNER JOIN Genres AS g ON g.genre_id = b.genre_id
        WHERE b.title LIKE %s
           OR EXISTS (SELECT 1 FROM BookAuthors AS ba
                      INNER JOIN Authors AS a ON a.author_id = ba.author_id
                      WHERE ba.book_id = b.book_id AND a.full_name LIKE %s)
        ORDER BY b.title ASC, b.book_id ASC
        LIMIT %s OFFSET %s
    """
    pattern = f"%{term}%"                       # the f-string only builds the VALUE
    with conn.cursor(dictionary=True) as cur:
        cur.execute(sql, (pattern, pattern, PAGE_SIZE, (page - 1) * PAGE_SIZE))
        return cur.fetchall()


def my_loans(conn, email):
    """Reads from the view v_ActiveLoans (requirement 10) instead of repeating a 4-table JOIN."""
    sql = """SELECT v.title, v.barcode, v.due_on, v.days_overdue
             FROM v_ActiveLoans AS v WHERE v.email = %s ORDER BY v.due_on"""
    with conn.cursor(dictionary=True) as cur:
        cur.execute(sql, (email,))
        return cur.fetchall()


def loans_per_genre(conn):
    """Report with GROUP BY + COUNT (requirement 9). LEFT JOINs keep genres without loans."""
    sql = """
        SELECT g.name, COUNT(l.loan_id) AS total_loans
        FROM Genres AS g
        LEFT JOIN Books AS b ON b.genre_id = g.genre_id
        LEFT JOIN Copies AS c ON c.book_id = b.book_id
        LEFT JOIN Loans AS l ON l.copy_id = c.copy_id
        GROUP BY g.genre_id, g.name
        ORDER BY total_loans DESC, g.name
    """
    with conn.cursor(dictionary=True) as cur:
        cur.execute(sql)
        return cur.fetchall()


# ---------------------------------------------------------------- WRITE (requirements 6, 12)
def register_member(conn, full_name, email, phone):
    sql = """INSERT INTO Members (full_name, email, phone, joined_on)
             VALUES (%s, %s, %s, CURDATE())"""
    try:
        with conn.cursor() as cur:
            cur.execute(sql, (full_name, email, phone or None))
            new_id = cur.lastrowid
        conn.commit()
        return new_id
    except mysql.connector.Error as e:
        conn.rollback()
        if e.errno == errorcode.ER_DUP_ENTRY:          # 1062: UNIQUE on email
            raise ValueError("That email is already registered.") from e
        raise


def lend_copy(conn, barcode, email):
    """Lend a copy in ONE transaction. The availability check and the INSERT are the same
    statement, so two librarians can't lend the same copy at the same moment."""
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT m.member_id FROM Members AS m WHERE m.email = %s", (email,))
            member = cur.fetchone()
            if member is None:
                conn.rollback()
                return "No member with that email."
            cur.execute("""
                INSERT INTO Loans (copy_id, member_id, loaned_on, due_on)
                SELECT c.copy_id, %s, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 21 DAY)
                FROM Copies AS c
                WHERE c.barcode = %s
                  AND NOT EXISTS (SELECT 1 FROM Loans AS l
                                  WHERE l.copy_id = c.copy_id AND l.returned_on IS NULL)
            """, (member[0], barcode))
            if cur.rowcount != 1:                      # 0 rows: unknown barcode or already lent
                conn.rollback()
                return "Not lent: unknown barcode or the copy is already out."
        conn.commit()
        return "Lent for 21 days."
    except Exception:
        conn.rollback()
        raise


def return_copy(conn, barcode):
    sql = """UPDATE Loans AS l
             INNER JOIN Copies AS c ON c.copy_id = l.copy_id
             SET l.returned_on = CURDATE()
             WHERE c.barcode = %s AND l.returned_on IS NULL"""
    try:
        with conn.cursor() as cur:
            cur.execute(sql, (barcode,))
            changed = cur.rowcount
        conn.commit()
        return "Returned." if changed == 1 else "That copy is not out on loan."
    except Exception:
        conn.rollback()
        raise


def delete_member(conn, member_id):
    try:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM Members WHERE member_id = %s", (member_id,))
            changed = cur.rowcount
        conn.commit()
        return "Deleted." if changed == 1 else "No such member."
    except mysql.connector.Error as e:
        conn.rollback()
        if e.errno == errorcode.ER_ROW_IS_REFERENCED_2:   # 1451: RESTRICT protects loan history
            return "Refused: the member has loan history (fk_loans_member is RESTRICT)."
        raise


# ---------------------------------------------------------------- console UI
def show(rows):
    if not rows:
        print("  (no rows)")
        return
    cols = list(rows[0].keys())
    widths = [max(len(str(c)), *(len(str(r[c])) for r in rows)) for c in cols]
    print("  " + "  ".join(str(c).ljust(w) for c, w in zip(cols, widths)))
    for r in rows:
        print("  " + "  ".join(str(r[c]).ljust(w) for c, w in zip(cols, widths)))


MENU = """
=== LibraryDB ===
1) Search books        2) My active loans      3) Lend a copy
4) Return a copy       5) Register member      6) Delete member
7) Report: loans per genre                     0) Quit
> """


def main():
    try:
        conn = connect()
    except mysql.connector.Error as e:
        sys.exit(f"Could not connect ({e.errno}). Is the Docker lab running and config.json correct?")
    try:
        while True:
            choice = input(MENU).strip()
            try:
                if choice == "1":
                    term, page = input("Title or author contains: "), 1
                    while True:
                        show(search_books(conn, term, page))
                        if input(f"Page {page}. [n]ext page or Enter to stop: ").lower() != "n":
                            break
                        page += 1
                elif choice == "2":
                    show(my_loans(conn, input("Email: ").strip()))
                elif choice == "3":
                    print(lend_copy(conn, input("Barcode (e.g. LIB-0005): ").strip(), input("Member email: ").strip()))
                elif choice == "4":
                    print(return_copy(conn, input("Barcode: ").strip()))
                elif choice == "5":
                    new_id = register_member(conn, input("Full name: ").strip(), input("Email: ").strip(), input("Phone (optional): ").strip())
                    print(f"Registered with member_id {new_id}.")
                elif choice == "6":
                    print(delete_member(conn, int(input("member_id: "))))
                elif choice == "7":
                    show(loans_per_genre(conn))
                elif choice == "0":
                    break
            except ValueError as e:
                print("!", e)
            except mysql.connector.Error as e:
                print(f"! Database error {e.errno}: {e.msg}")   # no passwords or stack traces to the user
    finally:
        conn.close()


if __name__ == "__main__":
    main()
