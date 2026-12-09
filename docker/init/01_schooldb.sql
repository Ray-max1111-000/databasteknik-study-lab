-- SchoolDB as in the course labs (Lektion 4-7 base data)
DROP DATABASE IF EXISTS SchoolDB;
CREATE DATABASE SchoolDB CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE SchoolDB;

CREATE TABLE Departments (
    department_id INT NOT NULL AUTO_INCREMENT,
    department_name VARCHAR(100) NOT NULL,
    PRIMARY KEY (department_id)
) ENGINE=InnoDB;

CREATE TABLE Students (
    student_id INT NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    started_on DATE NOT NULL,
    PRIMARY KEY (student_id)
) ENGINE=InnoDB;

CREATE TABLE Courses (
    course_id INT NOT NULL AUTO_INCREMENT,
    title VARCHAR(100) NOT NULL,
    starts_on DATE NOT NULL,
    department_id INT NOT NULL,
    PRIMARY KEY (course_id),
    CONSTRAINT fk_courses_department FOREIGN KEY (department_id)
        REFERENCES Departments(department_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

INSERT INTO Departments (department_id, department_name) VALUES (1, 'IT'), (2, 'Ledarskap');

INSERT INTO Students (student_id, full_name, email, started_on) VALUES
    (1, 'Amina Ali', 'amina@example.test', '2026-11-16'),
    (2, 'Erik Berg', 'erik@example.test', '2026-11-16'),
    (3, 'Sara Lund', 'sara@example.test', '2026-11-17'),
    (4, 'Alex Dahl', 'alex@example.test', '2026-11-01'),
    (5, 'Lina Ek', 'lina@example.test', '2026-11-16'),
    (6, 'Omar Farah', 'omar@example.test', '2026-11-30'),
    (7, 'Alice Holm', 'alice@example.test', '2026-10-31'),
    (8, 'David Ivarsson', 'david@example.test', '2026-12-01'),
    (9, 'Maja Johansson', 'maja@example.test', '2026-11-18'),
    (10, 'Leo Karlsson', 'leo@example.test', '2026-11-18'),
    (11, '  Noah Lind  ', 'noah@example.test', '2026-11-19'),
    (12, 'Ella Malm', 'ella@example.test', '2026-11-20');

INSERT INTO Courses (course_id, title, starts_on, department_id) VALUES
    (1, 'Databasteknik', '2026-11-16', 1),
    (2, 'SQL grund', '2026-11-23', 1),
    (3, 'Linux grunder', '2026-12-02', 1),
    (4, 'SQL fordjupning', '2026-12-07', 1),
    (5, 'Python grund', '2026-11-30', 1),
    (6, 'DevOps intro', '2026-12-09', 1);

CREATE TABLE StudentProfiles (
    student_id INT NOT NULL,
    bio VARCHAR(255),
    PRIMARY KEY (student_id),
    CONSTRAINT fk_profiles_student FOREIGN KEY (student_id)
        REFERENCES Students(student_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE Enrollments (
    student_id INT NOT NULL,
    course_id INT NOT NULL,
    enrolled_on DATE NOT NULL,
    PRIMARY KEY (student_id, course_id),
    CONSTRAINT fk_enrollments_student FOREIGN KEY (student_id)
        REFERENCES Students(student_id) ON DELETE CASCADE,
    CONSTRAINT fk_enrollments_course FOREIGN KEY (course_id)
        REFERENCES Courses(course_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

INSERT INTO StudentProfiles (student_id, bio) VALUES
    (1, 'Gillar Linux'), (2, 'Bygger appar'), (3, 'Nyfiken pa databaser');

INSERT INTO Enrollments (student_id, course_id, enrolled_on) VALUES
    (1, 1, '2026-11-16'), (1, 2, '2026-11-18'),
    (2, 1, '2026-11-16'), (3, 2, '2026-11-19'),
    (4, 3, '2026-11-20'), (5, 1, '2026-11-18'),
    (6, 3, '2026-11-20'), (7, 4, '2026-11-23'),
    (9, 2, '2026-11-21'), (10, 5, '2026-11-22');
