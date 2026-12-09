-- Views used by the Python program (same as guided step 14).
-- "Today" is fixed to 2026-12-10 so results match the guided steps; in a real system use CURDATE().
CREATE OR REPLACE VIEW v_ActiveLoans AS
SELECT l.loan_id, m.full_name AS member_name, m.email, b.title, c.barcode,
       l.loaned_on, l.due_on,
       CASE WHEN l.due_on < '2026-12-10'
            THEN DATEDIFF('2026-12-10', l.due_on) ELSE 0 END AS days_overdue
FROM Loans AS l
INNER JOIN Members AS m ON m.member_id = l.member_id
INNER JOIN Copies AS c ON c.copy_id = l.copy_id
INNER JOIN Books AS b ON b.book_id = c.book_id
WHERE l.returned_on IS NULL;
