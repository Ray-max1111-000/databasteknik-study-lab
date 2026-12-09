-- CinemaDB – guided project 3 (advanced, Python)
-- Cinema seat booking. The big idea: the DATABASE makes double booking impossible,
-- even when two customers click "book" at the same moment.
-- 1:N  Halls -> Seats, Halls -> Screenings, Movies -> Screenings, Customers -> Bookings
-- M:N  Bookings <-> Seats (BookingSeats), unique per screening

CREATE TABLE Movies (
    movie_id  INT NOT NULL AUTO_INCREMENT,
    title     VARCHAR(150) NOT NULL,
    minutes   SMALLINT NOT NULL,
    age_limit TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (movie_id),
    CONSTRAINT chk_movies_minutes CHECK (minutes > 0)
) ENGINE=InnoDB;

CREATE TABLE Halls (
    hall_id INT NOT NULL AUTO_INCREMENT,
    name    VARCHAR(40) NOT NULL,
    PRIMARY KEY (hall_id),
    CONSTRAINT uq_halls_name UNIQUE (name)
) ENGINE=InnoDB;

CREATE TABLE Seats (
    seat_id   INT NOT NULL AUTO_INCREMENT,
    hall_id   INT NOT NULL,
    row_label CHAR(1) NOT NULL,
    seat_no   TINYINT NOT NULL,
    PRIMARY KEY (seat_id),
    CONSTRAINT uq_seats_position UNIQUE (hall_id, row_label, seat_no),
    CONSTRAINT fk_seats_hall FOREIGN KEY (hall_id)
        REFERENCES Halls(hall_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE Screenings (
    screening_id INT NOT NULL AUTO_INCREMENT,
    movie_id     INT NOT NULL,
    hall_id      INT NOT NULL,
    starts_at    DATETIME NOT NULL,
    price        DECIMAL(6,2) NOT NULL,
    PRIMARY KEY (screening_id),
    CONSTRAINT uq_screenings_slot UNIQUE (hall_id, starts_at),    -- one film per hall and start time
    CONSTRAINT fk_screenings_movie FOREIGN KEY (movie_id)
        REFERENCES Movies(movie_id) ON DELETE RESTRICT,
    CONSTRAINT fk_screenings_hall FOREIGN KEY (hall_id)
        REFERENCES Halls(hall_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE Customers (
    customer_id INT NOT NULL AUTO_INCREMENT,
    full_name   VARCHAR(100) NOT NULL,
    email       VARCHAR(255) NOT NULL,
    PRIMARY KEY (customer_id),
    CONSTRAINT uq_customers_email UNIQUE (email)
) ENGINE=InnoDB;

CREATE TABLE Bookings (
    booking_id   INT NOT NULL AUTO_INCREMENT,
    customer_id  INT NOT NULL,
    screening_id INT NOT NULL,
    booked_at    DATETIME NOT NULL,
    PRIMARY KEY (booking_id),
    CONSTRAINT uq_bookings_id_screening UNIQUE (booking_id, screening_id),   -- target for the composite FK below
    CONSTRAINT fk_bookings_customer FOREIGN KEY (customer_id)
        REFERENCES Customers(customer_id) ON DELETE RESTRICT,
    CONSTRAINT fk_bookings_screening FOREIGN KEY (screening_id)
        REFERENCES Screenings(screening_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE BookingSeats (
    booking_id   INT NOT NULL,
    screening_id INT NOT NULL,                    -- copied from the booking so the rule below can be a constraint
    seat_id      INT NOT NULL,
    PRIMARY KEY (booking_id, seat_id),
    CONSTRAINT uq_seat_once_per_screening UNIQUE (screening_id, seat_id),   -- <- no double booking, ever
    CONSTRAINT fk_bs_booking FOREIGN KEY (booking_id, screening_id)        -- the copy must match the booking
        REFERENCES Bookings(booking_id, screening_id) ON DELETE CASCADE,
    CONSTRAINT fk_bs_seat FOREIGN KEY (seat_id)
        REFERENCES Seats(seat_id) ON DELETE RESTRICT
) ENGINE=InnoDB;
