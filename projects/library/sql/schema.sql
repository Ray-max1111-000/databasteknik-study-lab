-- LibraryDB – guided project 1 (Python)
-- A library that lends physical copies of books to members.
-- 1:N  Genres -> Books, Books -> Copies, Members -> Loans, Copies -> Loans
-- M:N  Books <-> Authors (junction table BookAuthors)

CREATE TABLE Genres (
    genre_id INT NOT NULL AUTO_INCREMENT,
    name     VARCHAR(50) NOT NULL,
    PRIMARY KEY (genre_id),
    CONSTRAINT uq_genres_name UNIQUE (name)
) ENGINE=InnoDB;

CREATE TABLE Authors (
    author_id INT NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    born_year SMALLINT NULL,
    PRIMARY KEY (author_id)
) ENGINE=InnoDB;

CREATE TABLE Books (
    book_id        INT NOT NULL AUTO_INCREMENT,
    isbn           VARCHAR(17) NOT NULL,          -- text: hyphens, leading zeros, never used for maths
    title          VARCHAR(200) NOT NULL,
    published_year SMALLINT NULL,
    genre_id       INT NOT NULL,                  -- every book has exactly one genre
    PRIMARY KEY (book_id),
    CONSTRAINT uq_books_isbn UNIQUE (isbn),
    CONSTRAINT fk_books_genre FOREIGN KEY (genre_id)
        REFERENCES Genres(genre_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE BookAuthors (                        -- M:N: a book can have several authors and vice versa
    book_id   INT NOT NULL,
    author_id INT NOT NULL,
    PRIMARY KEY (book_id, author_id),
    CONSTRAINT fk_ba_book FOREIGN KEY (book_id)
        REFERENCES Books(book_id) ON DELETE CASCADE,
    CONSTRAINT fk_ba_author FOREIGN KEY (author_id)
        REFERENCES Authors(author_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE Copies (                             -- the physical item on the shelf, not the "work"
    copy_id INT NOT NULL AUTO_INCREMENT,
    book_id INT NOT NULL,
    barcode VARCHAR(20) NOT NULL,
    shelf   VARCHAR(10) NULL,
    PRIMARY KEY (copy_id),
    CONSTRAINT uq_copies_barcode UNIQUE (barcode),
    CONSTRAINT fk_copies_book FOREIGN KEY (book_id)
        REFERENCES Books(book_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE Members (
    member_id INT NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email     VARCHAR(255) NOT NULL,
    phone     VARCHAR(20) NULL,
    joined_on DATE NOT NULL,
    PRIMARY KEY (member_id),
    CONSTRAINT uq_members_email UNIQUE (email)
) ENGINE=InnoDB;

CREATE TABLE Loans (                              -- history: one row per lending, returned_on NULL = still out
    loan_id     INT NOT NULL AUTO_INCREMENT,
    copy_id     INT NOT NULL,
    member_id   INT NOT NULL,
    loaned_on   DATE NOT NULL,
    due_on      DATE NOT NULL,
    returned_on DATE NULL,
    PRIMARY KEY (loan_id),
    CONSTRAINT chk_loans_due CHECK (due_on >= loaned_on),
    CONSTRAINT fk_loans_copy FOREIGN KEY (copy_id)
        REFERENCES Copies(copy_id) ON DELETE RESTRICT,
    CONSTRAINT fk_loans_member FOREIGN KEY (member_id)
        REFERENCES Members(member_id) ON DELETE RESTRICT
) ENGINE=InnoDB;
