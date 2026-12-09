// Seed data for the in-browser sandbox.
// SchoolDB, FootballDB and BankDB are copied from the course lab files (Lektion 5-7 init scripts).
// SupportStudyDB is a reconstruction based on the description in
// "MySQL_Sjalvstudier_Lektion_1_7_Uppgifter.pdf" (the original start file was not in the folder).
// All databases live in ONE SQLite database in the browser, so `USE X;` is accepted but does nothing.
window.SEED_SQL = `
-- ================= SchoolDB =================
CREATE TABLE Departments (
  department_id INTEGER PRIMARY KEY AUTOINCREMENT,
  department_name VARCHAR(100) NOT NULL
);
CREATE TABLE Students (
  student_id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(255),
  started_on DATE NOT NULL
);
CREATE TABLE Courses (
  course_id INTEGER PRIMARY KEY AUTOINCREMENT,
  title VARCHAR(100) NOT NULL,
  starts_on DATE NOT NULL,
  department_id INT NOT NULL,
  CONSTRAINT fk_courses_department FOREIGN KEY (department_id)
    REFERENCES Departments(department_id) ON DELETE RESTRICT
);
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
);
CREATE TABLE Enrollments (
  student_id INT NOT NULL,
  course_id INT NOT NULL,
  enrolled_on DATE NOT NULL,
  PRIMARY KEY (student_id, course_id),
  CONSTRAINT fk_enrollments_student FOREIGN KEY (student_id)
    REFERENCES Students(student_id) ON DELETE CASCADE,
  CONSTRAINT fk_enrollments_course FOREIGN KEY (course_id)
    REFERENCES Courses(course_id) ON DELETE RESTRICT
);
INSERT INTO StudentProfiles (student_id, bio) VALUES
  (1, 'Gillar Linux'), (2, 'Bygger appar'), (3, 'Nyfiken pa databaser');
INSERT INTO Enrollments (student_id, course_id, enrolled_on) VALUES
  (1, 1, '2026-11-16'), (1, 2, '2026-11-18'),
  (2, 1, '2026-11-16'), (3, 2, '2026-11-19'),
  (4, 3, '2026-11-20'), (5, 1, '2026-11-18'),
  (6, 3, '2026-11-20'), (7, 4, '2026-11-23'),
  (9, 2, '2026-11-21'), (10, 5, '2026-11-22');

-- ================= FootballDB =================
CREATE TABLE Teams (
  team_id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_name VARCHAR(100) NOT NULL
);
CREATE TABLE Players (
  player_id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name VARCHAR(100) NOT NULL,
  team_id INT,
  CONSTRAINT fk_players_team FOREIGN KEY (team_id)
    REFERENCES Teams(team_id) ON DELETE RESTRICT
);
INSERT INTO Teams (team_id, team_name) VALUES
  (1,'Kustens FK'), (2,'Norrby IF'), (3,'Soderstad FC'), (4,'Osterang SK');
INSERT INTO Players (player_id, full_name, team_id) VALUES
  (1,'Liam Holm',1), (2,'Noah Berg',1), (3,'Ella Lund',2),
  (4,'Maja Ek',3), (5,'Omar Ali',NULL), (6,'Sara Dahl',2);
CREATE TABLE Matches (
  match_id INTEGER PRIMARY KEY AUTOINCREMENT,
  played_on DATE NOT NULL
);
CREATE TABLE PlayerMatchStats (
  match_id INT NOT NULL,
  player_id INT NOT NULL,
  goals INT NOT NULL,
  PRIMARY KEY (match_id, player_id),
  CONSTRAINT chk_goals CHECK (goals >= 0),
  CONSTRAINT fk_stats_match FOREIGN KEY (match_id) REFERENCES Matches(match_id) ON DELETE RESTRICT,
  CONSTRAINT fk_stats_player FOREIGN KEY (player_id) REFERENCES Players(player_id) ON DELETE RESTRICT
);
INSERT INTO Matches (match_id, played_on) VALUES
  (1,'2026-10-31'),(2,'2026-11-07'),(3,'2026-11-14'),(4,'2026-12-01');
INSERT INTO PlayerMatchStats (match_id, player_id, goals) VALUES
  (1,1,2),(1,2,0),(1,3,1),(1,4,0),
  (2,1,1),(2,3,1),(2,6,3),
  (3,2,2),(3,3,2),(3,4,0),
  (4,1,0),(4,6,0);

-- ================= BankDB =================
CREATE TABLE Accounts (
  account_id INT NOT NULL PRIMARY KEY,
  owner_name VARCHAR(100) NOT NULL,
  balance DECIMAL(12,2) NOT NULL,
  CONSTRAINT chk_balance CHECK (balance >= 0)
);
INSERT INTO Accounts (account_id, owner_name, balance) VALUES
  (1, 'Amina', 1000.00), (2, 'Erik', 500.00);

-- ================= SupportStudyDB =================
CREATE TABLE DeviceTypes (
  type_id INT PRIMARY KEY,
  type_name VARCHAR(50) NOT NULL UNIQUE
);
CREATE TABLE Devices (
  device_id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_tag VARCHAR(20) NOT NULL UNIQUE,
  device_name VARCHAR(100) NOT NULL,
  type_id INT NOT NULL REFERENCES DeviceTypes(type_id) ON DELETE RESTRICT,
  location VARCHAR(50) NOT NULL,
  purchase_price DECIMAL(10,2) NOT NULL CHECK (purchase_price >= 0),
  active TINYINT NOT NULL DEFAULT 1 CHECK (active IN (0,1))
);
CREATE TABLE Technicians (
  technician_id INT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE
);
CREATE TABLE Tickets (
  ticket_id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_id INT NOT NULL REFERENCES Devices(device_id) ON DELETE RESTRICT,
  technician_id INT NULL REFERENCES Technicians(technician_id) ON DELETE SET NULL,
  summary VARCHAR(200) NOT NULL,
  status VARCHAR(10) NOT NULL CHECK (status IN ('open','closed')),
  created_at DATETIME NOT NULL,
  closed_at DATETIME NULL
);
CREATE TABLE TicketEvents (
  event_id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id INT NOT NULL REFERENCES Tickets(ticket_id) ON DELETE RESTRICT,
  message VARCHAR(200) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO DeviceTypes (type_id, type_name) VALUES
  (1,'Laptop'), (2,'Projektor'), (3,'Router'), (4,'Skrivare');
INSERT INTO Devices (device_id, asset_tag, device_name, type_id, location, purchase_price, active) VALUES
  (1,'LT001','Lenovo T14',1,'Lab A',9500.00,1),
  (2,'LT002','Dell XPS 13',1,'Lab B',12000.00,1),
  (3,'PJ001','Epson EB-W51',2,'Lab A',6500.00,1),
  (4,'PR001','HP LaserJet',4,'Lab B',4200.00,1),
  (5,'LT003','HP EliteBook',1,'Lab A',7000.00,0),
  (6,'NW002','Cisco RV340',3,'Serverrum',3500.00,1);
INSERT INTO Technicians (technician_id, full_name, email) VALUES
  (1,'Iris Nord','iris@example.test'), (2,'Malik Sand','malik@example.test'),
  (3,'Tove Ek','tove@example.test'), (4,'Nils Berg','nils@example.test');
INSERT INTO Tickets (ticket_id, device_id, technician_id, summary, status, created_at, closed_at) VALUES
  (1,1,1,'Skarmen flimrar','open','2026-12-01 08:15:00',NULL),
  (2,2,2,'Batteriet laddar inte','closed','2026-12-01 09:30:00','2026-12-01 11:00:00'),
  (3,3,1,'Lampan ar trasig','open','2026-12-02 10:00:00',NULL),
  (4,4,2,'Papper fastnar','closed','2026-12-02 13:20:00','2026-12-02 13:50:00'),
  (5,1,2,'Tangent saknas','open','2026-12-03 14:00:00',NULL),
  (6,3,3,'HDMI-kabel saknas','closed','2026-12-05 09:00:00','2026-12-05 09:45:00'),
  (7,5,1,'Startar inte','closed','2026-12-05 11:00:00','2026-12-05 14:30:00'),
  (8,2,1,'Wifi tappar anslutning','open','2026-12-07 08:00:00',NULL),
  (9,4,NULL,'Toner slut','open','2026-12-08 10:15:00',NULL),
  (10,5,NULL,'Ominstallation','closed','2026-12-08 12:00:00','2026-12-08 13:30:00');
`;

// Which tables belong to which "database" (used by the schema browser)
window.SCHEMA_GROUPS = {
  SchoolDB: ['Departments', 'Students', 'Courses', 'StudentProfiles', 'Enrollments'],
  FootballDB: ['Teams', 'Players', 'Matches', 'PlayerMatchStats'],
  BankDB: ['Accounts'],
  SupportStudyDB: ['DeviceTypes', 'Devices', 'Technicians', 'Tickets', 'TicketEvents']
};
