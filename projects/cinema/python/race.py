"""Race test (guided project 3, step 7): two customers try to book the SAME seat at the SAME time.

Each thread has its own connection (= its own MySQL session). A barrier releases both at once.
Expected: exactly one booking succeeds, the other gets Error 1062 and rolls back.
The test bookings are removed afterwards so you can run it again.
"""
import threading

from app import book, connect

SCREENING, SEAT = 2, 12
EMAILS = ["agnes@cine.test", "ben@cine.test"]
barrier = threading.Barrier(len(EMAILS))
results = {}


def customer(email):
    conn = connect()
    try:
        barrier.wait()                      # both threads start the booking at the same moment
        results[email] = book(conn, email, SCREENING, [SEAT])
    finally:
        conn.close()


threads = [threading.Thread(target=customer, args=(e,)) for e in EMAILS]
for t in threads:
    t.start()
for t in threads:
    t.join()

for email, (ok, msg) in results.items():
    print(f"{email:18} {'WON ' if ok else 'LOST'}  {msg}")
print(f"Successful bookings: {sum(ok for ok, _ in results.values())} (should be exactly 1)")

# clean up the test booking(s) so the race can be repeated
conn = connect()
with conn.cursor() as cur:
    cur.execute("SELECT bs.booking_id FROM BookingSeats AS bs WHERE bs.screening_id = %s AND bs.seat_id = %s",
                (SCREENING, SEAT))
    ids = [r[0] for r in cur.fetchall()]
    for booking_id in ids:              # ON DELETE CASCADE removes the BookingSeats row too
        cur.execute("DELETE FROM Bookings WHERE booking_id = %s", (booking_id,))
conn.commit()
conn.close()
