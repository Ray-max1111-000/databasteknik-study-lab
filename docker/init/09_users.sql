-- Accounts for the LOCAL lab (same style as the course lab packages).
-- An empty database for YOUR project. "Reset" on the website never touches it.
CREATE DATABASE IF NOT EXISTS MyProjectDB CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- student: what you use in DBeaver/Workbench. app_student / app_bank: the Python lab accounts from Lektion 7.
CREATE USER IF NOT EXISTS 'student'@'%' IDENTIFIED BY 'LocalStudent_2026!';
GRANT ALL ON SchoolDB.* TO 'student'@'%';
GRANT ALL ON FootballDB.* TO 'student'@'%';
GRANT ALL ON BankDB.* TO 'student'@'%';
GRANT ALL ON SupportStudyDB.* TO 'student'@'%';
GRANT ALL ON SupportSandbox.* TO 'student'@'%';
GRANT ALL ON MyProjectDB.* TO 'student'@'%';
GRANT ALL ON LibraryDB.* TO 'student'@'%';
GRANT ALL ON ShopDB.* TO 'student'@'%';
GRANT ALL ON CinemaDB.* TO 'student'@'%';

CREATE USER IF NOT EXISTS 'app_student'@'%' IDENTIFIED BY 'LocalApp_2026!';
GRANT SELECT, INSERT, UPDATE ON SchoolDB.Students TO 'app_student'@'%';
GRANT SELECT ON SchoolDB.Courses TO 'app_student'@'%';
GRANT SELECT ON SchoolDB.Enrollments TO 'app_student'@'%';

CREATE USER IF NOT EXISTS 'app_bank'@'%' IDENTIFIED BY 'LocalBank_2026!';
GRANT SELECT, UPDATE (balance) ON BankDB.Accounts TO 'app_bank'@'%';
