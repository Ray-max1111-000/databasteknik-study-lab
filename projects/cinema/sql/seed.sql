-- Synthetic test data for CinemaDB.
-- Salong 1: rows A-C x 4 seats (seat_id 1-12). Salong 2: rows A-B x 3 seats (seat_id 13-18).
-- Edge cases: a movie with no screenings (Dokumentaren), a sold-out screening (4),
-- a screening with no bookings (5), a customer without bookings (Edvin).

INSERT INTO Movies (movie_id, title, minutes, age_limit) VALUES
    (1, 'Nordlicht', 112, 11), (2, 'Kodknackarna', 98, 7),
    (3, 'Skuggan i hamnen', 124, 15), (4, 'Dokumentaren', 85, 0);

INSERT INTO Halls (hall_id, name) VALUES (1, 'Salong 1'), (2, 'Salong 2');

INSERT INTO Seats (seat_id, hall_id, row_label, seat_no) VALUES
    (1,1,'A',1),(2,1,'A',2),(3,1,'A',3),(4,1,'A',4),
    (5,1,'B',1),(6,1,'B',2),(7,1,'B',3),(8,1,'B',4),
    (9,1,'C',1),(10,1,'C',2),(11,1,'C',3),(12,1,'C',4),
    (13,2,'A',1),(14,2,'A',2),(15,2,'A',3),
    (16,2,'B',1),(17,2,'B',2),(18,2,'B',3);

INSERT INTO Screenings (screening_id, movie_id, hall_id, starts_at, price) VALUES
    (1, 1, 1, '2026-12-12 18:00:00', 129.00),
    (2, 2, 1, '2026-12-12 21:00:00', 119.00),
    (3, 3, 2, '2026-12-12 19:30:00', 139.00),
    (4, 2, 2, '2026-12-13 15:00:00', 99.00),
    (5, 1, 1, '2026-12-13 18:00:00', 129.00);

INSERT INTO Customers (customer_id, full_name, email) VALUES
    (1, 'Agnes Falk', 'agnes@cine.test'), (2, 'Ben Yilmaz', 'ben@cine.test'),
    (3, 'Clara Moberg', 'clara@cine.test'), (4, 'Dawit Tesfaye', 'dawit@cine.test'),
    (5, 'Edvin Rask', 'edvin@cine.test');

INSERT INTO Bookings (booking_id, customer_id, screening_id, booked_at) VALUES
    (1, 1, 1, '2026-12-08 10:00:00'),
    (2, 2, 1, '2026-12-08 12:30:00'),
    (3, 3, 3, '2026-12-09 09:00:00'),
    (4, 4, 4, '2026-12-09 14:00:00'),
    (5, 1, 4, '2026-12-09 15:00:00'),
    (6, 2, 2, '2026-12-10 08:45:00');

INSERT INTO BookingSeats (booking_id, screening_id, seat_id) VALUES
    (1, 1, 6), (1, 1, 7),
    (2, 1, 10),
    (3, 3, 14), (3, 3, 15),
    (4, 4, 13), (4, 4, 14), (4, 4, 15),
    (5, 4, 16), (5, 4, 17), (5, 4, 18),
    (6, 2, 1);
