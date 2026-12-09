-- Synthetic test data for LibraryDB. "Today" in all examples is 2026-12-10.
-- Edge cases on purpose: a genre without books (Poesi), a member without loans (Elin),
-- a book with two authors, a book without copies, overdue + returned + active loans.

INSERT INTO Genres (genre_id, name) VALUES
    (1, 'Programmering'), (2, 'Databaser'), (3, 'Roman'), (4, 'Poesi');

INSERT INTO Authors (author_id, full_name, born_year) VALUES
    (1, 'Anna Lind', 1975), (2, 'Bo Ek', 1968), (3, 'Cecilia Holm', 1982),
    (4, 'David Berg', NULL), (5, 'Eva Nord', 1990), (6, 'Fredrik Sand', 1959);

INSERT INTO Books (book_id, isbn, title, published_year, genre_id) VALUES
    (1, '978-91-0000-001-1', 'SQL fran grunden', 2021, 2),
    (2, '978-91-0000-002-8', 'Datamodellering i praktiken', 2019, 2),
    (3, '978-91-0000-003-5', 'Python for nyborjare', 2022, 1),
    (4, '978-91-0000-004-2', 'Java och objekt', 2018, 1),
    (5, '978-91-0000-005-9', 'Morkret over Malaren', 2020, 3),
    (6, '978-91-0000-006-6', 'Sommaren i Visby', 2023, 3),
    (7, '978-91-0000-007-3', 'Databaser med MySQL', 2024, 2),
    (8, '978-91-0000-008-0', 'C for systemutvecklare', 2016, 1);

INSERT INTO BookAuthors (book_id, author_id) VALUES
    (1, 1), (2, 1), (2, 2), (3, 3), (4, 4), (5, 5), (6, 5), (7, 2), (8, 6);

INSERT INTO Copies (copy_id, book_id, barcode, shelf) VALUES
    (1, 1, 'LIB-0001', 'A1'), (2, 1, 'LIB-0002', 'A1'), (3, 2, 'LIB-0003', 'A2'),
    (4, 3, 'LIB-0004', 'B1'), (5, 3, 'LIB-0005', 'B1'), (6, 4, 'LIB-0006', 'B2'),
    (7, 5, 'LIB-0007', 'C1'), (8, 6, 'LIB-0008', 'C1'), (9, 6, 'LIB-0009', 'C1'),
    (10, 7, 'LIB-0010', 'A3'), (11, 7, 'LIB-0011', 'A3');
    -- book 8 has no copies yet (ordered, not arrived)

INSERT INTO Members (member_id, full_name, email, phone, joined_on) VALUES
    (1, 'Amir Hassan', 'amir@mail.test', '0701112233', '2025-09-01'),
    (2, 'Beatrice Lund', 'bea@mail.test', NULL, '2026-01-15'),
    (3, 'Carl Wikstrom', 'carl@mail.test', '+46702223344', '2026-03-03'),
    (4, 'Dana Olsson', 'dana@mail.test', '0703334455', '2026-08-20'),
    (5, 'Elin Strand', 'elin@mail.test', NULL, '2026-11-30'),
    (6, 'Farid Karimi', 'farid@mail.test', '0704445566', '2026-10-05');

INSERT INTO Loans (loan_id, copy_id, member_id, loaned_on, due_on, returned_on) VALUES
    (1, 1, 1, '2026-10-01', '2026-10-22', '2026-10-20'),
    (2, 4, 1, '2026-11-20', '2026-12-11', NULL),
    (3, 3, 2, '2026-11-01', '2026-11-22', NULL),
    (4, 7, 2, '2026-11-25', '2026-12-16', NULL),
    (5, 10, 3, '2026-10-15', '2026-11-05', '2026-11-04'),
    (6, 6, 3, '2026-11-10', '2026-12-01', NULL),
    (7, 8, 4, '2026-12-01', '2026-12-22', NULL),
    (8, 2, 4, '2026-09-10', '2026-10-01', '2026-10-08'),
    (9, 11, 6, '2026-12-05', '2026-12-26', NULL),
    (10, 1, 6, '2026-11-02', '2026-11-23', '2026-11-21');
