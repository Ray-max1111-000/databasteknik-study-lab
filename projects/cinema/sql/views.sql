-- View + procedure used by the Python program (same as guided step 5).
CREATE OR REPLACE VIEW v_FreeSeats AS
SELECT sc.screening_id, s.seat_id, s.row_label, s.seat_no
FROM Screenings AS sc
INNER JOIN Seats AS s ON s.hall_id = sc.hall_id
LEFT JOIN BookingSeats AS bs
       ON bs.seat_id = s.seat_id AND bs.screening_id = sc.screening_id
WHERE bs.seat_id IS NULL;

DROP PROCEDURE IF EXISTS p_FreeSeats;

DELIMITER $$
CREATE PROCEDURE p_FreeSeats(IN p_ScreeningID INT)
BEGIN
    SELECT f.seat_id, f.row_label, f.seat_no
    FROM v_FreeSeats AS f
    WHERE f.screening_id = p_ScreeningID
    ORDER BY f.row_label, f.seat_no;
END$$
DELIMITER ;
