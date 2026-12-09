"""CinemaDB console program (guided project 3).

Shows: calling a stored procedure, a multi-row booking in one transaction, and letting a
UNIQUE constraint (not app code) decide when two customers want the same seat.
"""
import json
import sys
from pathlib import Path

import mysql.connector
from mysql.connector import errorcode


def connect():
    cfg = json.loads((Path(__file__).parent / "config.json").read_text(encoding="utf-8"))
    return mysql.connector.connect(host=cfg["host"], port=cfg["port"], user=cfg["user"],
                                   password=cfg["password"], database=cfg.get("database", "CinemaDB"),
                                   autocommit=False, connection_timeout=5)


def screenings(conn):
    sql = """
        WITH capacity AS (SELECT s.hall_id, COUNT(*) AS seats FROM Seats AS s GROUP BY s.hall_id),
             sold AS (SELECT bs.screening_id, COUNT(*) AS booked FROM BookingSeats AS bs GROUP BY bs.screening_id)
        SELECT sc.screening_id AS id, m.title, h.name AS hall, sc.starts_at, sc.price,
               ca.seats - COALESCE(so.booked, 0) AS free
        FROM Screenings AS sc
        INNER JOIN Movies AS m ON m.movie_id = sc.movie_id
        INNER JOIN Halls AS h ON h.hall_id = sc.hall_id
        INNER JOIN capacity AS ca ON ca.hall_id = sc.hall_id
        LEFT JOIN sold AS so ON so.screening_id = sc.screening_id
        ORDER BY sc.starts_at, sc.screening_id
    """
    with conn.cursor(dictionary=True) as cur:
        cur.execute(sql)
        return cur.fetchall()


def free_seats(conn, screening_id):
    """CALL a stored procedure. Results of a procedure come back as separate result sets."""
    with conn.cursor(dictionary=True) as cur:
        cur.execute("CALL p_FreeSeats(%s)", (screening_id,))   # the argument is still a bound parameter
        rows = cur.fetchall()                                   # first result set = the SELECT in the procedure
        while cur.nextset():                                    # read the rest (CALL also returns a status set)
            pass
    conn.commit()            # end the implicit read transaction
    return rows


def book(conn, customer_email, screening_id, seat_ids):
    """Book several seats as ONE unit: either all seats are booked or none."""
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT customer_id FROM Customers WHERE email = %s", (customer_email,))
            row = cur.fetchone()
            if row is None:
                conn.rollback()
                return False, "Unknown customer."
            cur.execute("""INSERT INTO Bookings (customer_id, screening_id, booked_at)
                           VALUES (%s, %s, NOW())""", (row[0], screening_id))
            booking_id = cur.lastrowid
            cur.executemany("""INSERT INTO BookingSeats (booking_id, screening_id, seat_id)
                               VALUES (%s, %s, %s)""", [(booking_id, screening_id, s) for s in seat_ids])
        conn.commit()
        return True, f"Booking {booking_id} confirmed for seats {seat_ids}."
    except mysql.connector.Error as e:
        conn.rollback()                                   # the booking header disappears too
        if e.errno == errorcode.ER_DUP_ENTRY:             # 1062 from UNIQUE (screening_id, seat_id)
            return False, "One of the seats was just taken — choose other seats."
        if e.errno == errorcode.ER_NO_REFERENCED_ROW_2:   # 1452 unknown screening/seat
            return False, "Unknown screening or seat."
        raise


def show(rows):
    if not rows:
        print("  (no rows)")
        return
    cols = list(rows[0].keys())
    widths = [max(len(str(c)), *(len(str(r[c])) for r in rows)) for c in cols]
    print("  " + "  ".join(str(c).ljust(w) for c, w in zip(cols, widths)))
    for r in rows:
        print("  " + "  ".join(str(r[c]).ljust(w) for c, w in zip(cols, widths)))


def main():
    try:
        conn = connect()
    except mysql.connector.Error as e:
        sys.exit(f"Could not connect ({e.errno}). Is the Docker lab running and config.json correct?")
    try:
        while True:
            c = input("\n=== CinemaDB ===\n1) Screenings  2) Free seats  3) Book seats  0) Quit\n> ").strip()
            if c == "1":
                show(screenings(conn))
            elif c == "2":
                show(free_seats(conn, int(input("screening id: "))))
            elif c == "3":
                sid = int(input("screening id: "))
                seats = [int(x) for x in input("seat ids, comma separated (e.g. 3,4): ").split(",") if x.strip()]
                ok, msg = book(conn, input("your email (e.g. edvin@cine.test): ").strip(), sid, seats)
                print(("✓ " if ok else "✗ ") + msg)
            elif c == "0":
                break
    finally:
        conn.close()


if __name__ == "__main__":
    main()
