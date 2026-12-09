// Project helper, 7-day plan and cheat sheet content.
(function () {
  const tx = (en, sv) => ({ en, sv });

  // ---------------- 7-day plan (9 Dec → 15 Dec, exam 16 Dec) ----------------
  // items: [text, link]
  window.PLAN = [
    { date: '2026-12-09', title: tx('Day 1 · Foundations + project idea', 'Dag 1 · Grunder + projektidé'), items: [
      [tx('Read Lesson 1 (DB/DBMS/client, data types, PK)', 'Läs lektion 1 (DB/DBMS/klient, datatyper, PK)'), '#/lesson/l1'],
      [tx('Read Lesson 2 (CRUD, WHERE, LIKE, IN, BETWEEN, pagination)', 'Läs lektion 2 (CRUD, WHERE, LIKE, IN, BETWEEN, paginering)'), '#/lesson/l2'],
      [tx('Workshops L1 + L2 (incl. exam tasks E1–E3)', 'Workshops L1 + L2 (inkl. tentauppgifterna E1–E3)'), '#/workshops/l1'],
      [tx('Project: choose your app idea and list the data it needs (requirement 1)', 'Projekt: välj appidé och lista datan den behöver (krav 1)'), '#/studio'],
      [tx('Quiz: L1–L2 questions', 'Quiz: frågor L1–L2'), '#/quiz'],
      [tx('Guided project Library: steps 1–9 (model, tables, data, CRUD, search)', 'Guidat projekt Bibliotek: steg 1–9 (modell, tabeller, data, CRUD, sökning)'), '#/gp/library'],
    ]},
    { date: '2026-12-10', title: tx('Day 2 · Modelling, keys & normalisation', 'Dag 2 · Modellering, nycklar och normalisering'), items: [
      [tx('Read Lesson 3 (1:1, 1:N, M:N, FK, CASCADE/RESTRICT/SET NULL, 1NF–3NF)', 'Läs lektion 3 (1:1, 1:N, M:N, FK, CASCADE/RESTRICT/SET NULL, 1NF–3NF)'), '#/lesson/l3'],
      [tx('Experiment: Referential integrity lab', 'Experiment: Referensintegritetslabbet'), '#/experiment/integrity'],
      [tx('Experiment: Normalisation stepper', 'Experiment: Normaliseringsstegaren'), '#/experiment/normal'],
      [tx('Workshops L3', 'Workshops L3'), '#/workshops/l3'],
      [tx('Project: ER diagram + CREATE TABLE script with PK/FK (requirements 2–4)', 'Projekt: ER-diagram + CREATE TABLE-skript med PK/FK (krav 2–4)'), '#/studio'],
      [tx('Sample exam Q1 (keys) — write your answer', 'Exempeltenta fråga 1 (nycklar) – skriv ditt svar'), '#/exam'],
    ]},
    { date: '2026-12-11', title: tx('Day 3 · JOINs (big exam topic)', 'Dag 3 · JOINs (stort tentaämne)'), items: [
      [tx('Read Lesson 4 (INNER/LEFT/RIGHT, anti-join, ON vs WHERE)', 'Läs lektion 4 (INNER/LEFT/RIGHT, anti-join, ON kontra WHERE)'), '#/lesson/l4'],
      [tx('Experiment: JOIN visualiser — try every combination', 'Experiment: JOIN-visualiseraren – prova varje kombination'), '#/experiment/join'],
      [tx('Workshops L4 (incl. E4–E8 and Q2)', 'Workshops L4 (inkl. E4–E8 och fråga 2)'), '#/workshops/l4'],
      [tx('Guided project Library: steps 10–18 + run the Python program', 'Guidat projekt Bibliotek: steg 10–18 + kör Pythonprogrammet'), '#/gp/library'],
      [tx('Project: realistic test data + CRUD + search/sort/pagination + JOINs (req. 5–8)', 'Projekt: realistisk testdata + CRUD + sök/sortering/paginering + JOINs (krav 5–8)'), '#/studio'],
    ]},
    { date: '2026-12-12', title: tx('Day 4 · Reports, views, CTE, procedures', 'Dag 4 · Rapporter, vyer, CTE, procedurer'), items: [
      [tx('Read Lesson 5 (COUNT/SUM/AVG, GROUP BY, HAVING, CASE, subqueries, OVER)', 'Läs lektion 5 (COUNT/SUM/AVG, GROUP BY, HAVING, CASE, subqueries, OVER)'), '#/lesson/l5'],
      [tx('Experiment: NULL traps + GROUP BY vs OVER', 'Experiment: NULL-fällor + GROUP BY kontra OVER'), '#/experiment/nulls'],
      [tx('Read Lesson 6 (VIEW, CTE, PROCEDURE, CALL)', 'Läs lektion 6 (VIEW, CTE, PROCEDURE, CALL)'), '#/lesson/l6'],
      [tx('Workshops L5 + L6', 'Workshops L5 + L6'), '#/workshops/l5'],
      [tx('Project: GROUP BY report + at least one VIEW (req. 9–10)', 'Projekt: GROUP BY-rapport + minst en VY (krav 9–10)'), '#/studio'],
    ]},
    { date: '2026-12-13', title: tx('Day 5 · Python, security, transactions — PROJECT DEADLINE 23:59', 'Dag 5 · Python, säkerhet, transaktioner – PROJEKTINLÄMNING 23:59'), items: [
      [tx('Read Lesson 7 (Connector, %s, injection, COMMIT/ROLLBACK)', 'Läs lektion 7 (Connector, %s, injektion, COMMIT/ROLLBACK)'), '#/lesson/l7'],
      [tx('Experiments: SQL injection lab + Bank transaction simulator', 'Experiment: SQL-injektionslabbet + Banktransaktionssimulatorn'), '#/experiment/injection'],
      [tx('Project: Python program with parameterised queries (req. 11–12)', 'Projekt: Pythonprogram med parametriserade frågor (krav 11–12)'), '#/studio'],
      [tx('Project: security text + design motivations, README (req. 13–14)', 'Projekt: säkerhetstext + motiveringar, README (krav 13–14)'), '#/studio'],
      [tx('SUBMIT the project before 23:59', 'LÄMNA IN projektet före 23:59'), '#/studio'],
    ]},
    { date: '2026-12-14', title: tx('Day 6 · Presentation + Lesson 8 + weak spots', 'Dag 6 · Presentation + lektion 8 + svaga punkter'), items: [
      [tx('Present your project (prepare: model, one JOIN, the view, Python demo, security)', 'Presentera projektet (förbered: modell, en JOIN, vyn, Pythondemo, säkerhet)'), '#/project'],
      [tx('Read Lesson 8 (indexes, EXPLAIN, GRANT/REVOKE, backup)', 'Läs lektion 8 (index, EXPLAIN, GRANT/REVOKE, backup)'), '#/lesson/l8'],
      [tx('Experiment: Index speed lab', 'Experiment: Indexlabbet'), '#/experiment/index'],
      [tx('Workshops L7 + L8', 'Workshops L7 + L8'), '#/workshops/l7'],
      [tx('Flashcards: go through all, re-do the "practise again" pile', 'Flashcards: gå igenom alla, gör om ”öva igen”-högen'), '#/flashcards'],
    ]},
    { date: '2026-12-15', title: tx('Day 7 · Full mock exam', 'Dag 7 · Hel provtenta'), items: [
      [tx('Do the whole sample exam (Q1–Q4) on paper, then compare with model answers', 'Gör hela exempeltentan (fråga 1–4) på papper, jämför sedan med modellsvaren'), '#/exam'],
      [tx('All exam tasks E1–E8 without hints', 'Alla tentauppgifter E1–E8 utan ledtrådar'), '#/workshops/exam'],
      [tx('Full quiz — aim for 90 %+', 'Hela quizet – sikta på 90 %+'), '#/quiz'],
      [tx('Read the cheat sheet twice, sleep well 😴', 'Läs fusklappen två gånger, sov gott 😴'), '#/cheatsheet'],
    ]},
  ];

  // ---------------- Project requirements ----------------
  window.PROJECT = {
    intro: tx('Deadline <b>13 December 23:59</b>, presentation <b>14 December</b>. You build the database part of an app of your choice (web shop, booking system, gym, library, ticket system…) in MySQL and show how a program uses it. <b>The number of tables does not decide quality</b> — a thought-through model does. You may use AI/external services for <i>synthetic test data</i>, but you must be able to explain everything.',
              'Inlämning <b>13 december 23:59</b>, presentation <b>14 december</b>. Du bygger databasdelen till en valfri app (webbshop, bokningssystem, gym, bibliotek, ärendesystem…) i MySQL och visar hur ett program använder den. <b>Antalet tabeller avgör inte kvaliteten</b> – en genomtänkt modell gör det. Du får använda AI/externa tjänster för <i>syntetisk testdata</i>, men du ska kunna förklara allt.'),
    reqs: [
      [tx('Describe the application and the information it handles', 'Beskriv applikationen och informationen den hanterar'), tx('Purpose, users, information, actions. Teacher\'s example: gym booking — members book and cancel classes; staff see participants. Info: members, classes, bookings, instructors.', 'Syfte, användare, information, handlingar. Lärarens exempel: gymbokning – medlemmar bokar och avbokar pass; personal ser deltagare. Info: medlemmar, pass, bokningar, instruktörer.')],
      [tx('Draw an ER/EER diagram', 'Rita ett ER/EER-diagram'), tx('Tables, PK/FK, cardinalities (1, 0..1, 0..*). DBeaver → Diagram, or Workbench → Reverse Engineer. Diagram and SQL must describe the same links.', 'Tabeller, PK/FK, kardinaliteter (1, 0..1, 0..*). DBeaver → Diagram eller Workbench → Reverse Engineer. Diagram och SQL ska beskriva samma kopplingar.')],
      [tx('Create tables with data types, PKs and FKs', 'Skapa tabeller med datatyper, PK och FK'), tx('Create in dependency order (parents first). Choose ON DELETE rules and motivate them. Script must run in an empty database.', 'Skapa i beroendeordning (föräldrar först). Välj ON DELETE-regler och motivera. Skriptet ska gå att köra i en tom databas.')],
      [tx('At least one One-to-Many and one Many-to-Many', 'Minst en One-to-Many och en Many-to-Many'), tx('E.g. Instructors 1—0..* Classes; Members M:N Classes via Bookings (composite PK or UNIQUE pair).', 'T.ex. Instructors 1—0..* Classes; Members M:N Classes via Bookings (sammansatt PK eller UNIQUE-par).')],
      [tx('Generate and import realistic test data', 'Generera och importera realistiska testdata'), tx('Include edge cases: a parent with many children, a parent with none, NULL in optional fields, dates on both sides of a report limit.', 'Ta med kantfall: förälder med många barn, förälder utan barn, NULL i frivilliga fält, datum på båda sidor om en rapportgräns.')],
      [tx('INSERT, SELECT, UPDATE, DELETE', 'INSERT, SELECT, UPDATE, DELETE'), tx('Show the SELECT-before-UPDATE/DELETE habit with the same WHERE.', 'Visa vanan SELECT före UPDATE/DELETE med samma WHERE.')],
      [tx('Search with WHERE and LIKE, sorting and pagination', 'Sökning med WHERE och LIKE, sortering och paginering'), tx('ORDER BY with a tie-breaker + LIMIT/OFFSET.', 'ORDER BY med andra sorteringsfält + LIMIT/OFFSET.')],
      [tx('Combine tables with JOIN', 'Kombinera tabeller med JOIN'), tx('At least one INNER and one LEFT JOIN (e.g. "classes with no bookings").', 'Minst en INNER och en LEFT JOIN (t.ex. ”pass utan bokningar”).')],
      [tx('A report with GROUP BY and an aggregate', 'En rapport med GROUP BY och aggregat'), tx('E.g. bookings per class with COUNT(b.member_id) and LEFT JOIN so empty classes show 0.', 'T.ex. bokningar per pass med COUNT(b.member_id) och LEFT JOIN så tomma pass visar 0.')],
      [tx('At least one VIEW', 'Minst en VY'), tx('Wrap the report in a view and show a SELECT from it.', 'Kapsla rapporten i en vy och visa en SELECT från den.')],
      [tx('Connect from Python (or C#) with explicit SQL', 'Anslut från Python (eller C#) med explicit SQL'), tx('mysql-connector-python, config outside the code, close resources.', 'mysql-connector-python, konfiguration utanför koden, stäng resurser.')],
      [tx('Parameterised queries for user input', 'Parametriserade frågor för användarindata'), tx('%s + tuple; allow-list for sort columns; commit/rollback.', '%s + tupel; tillåten lista för sorteringskolumner; commit/rollback.')],
      [tx('Describe security: privileges, SQL injection, referential integrity', 'Beskriv säkerhet: behörigheter, SQL-injektion, referensintegritet'), tx('App account with least privilege (GRANT), parameterisation, FK rules and what they protect.', 'Appkonto med minsta behörighet (GRANT), parametrisering, FK-regler och vad de skyddar.')],
      [tx('Document and motivate your design choices', 'Dokumentera och motivera dina designval'), tx('Why these tables, keys, data types, delete rules, the view; normalisation; what you would do next.', 'Varför dessa tabeller, nycklar, datatyper, raderingsregler, vyn; normalisering; vad du skulle göra härnäst.')],
    ],
    exampleSQL: `-- ===== Example project skeleton: Gym booking (run it here, then adapt to YOUR idea) =====
CREATE TABLE Instructors (
    instructor_id INT NOT NULL AUTO_INCREMENT,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(255) NOT NULL UNIQUE,
    PRIMARY KEY (instructor_id)
) ENGINE=InnoDB;

CREATE TABLE Members (
    member_id  INT NOT NULL AUTO_INCREMENT,
    full_name  VARCHAR(100) NOT NULL,
    email      VARCHAR(255) NOT NULL UNIQUE,
    phone      VARCHAR(20),                       -- text: leading zeros / +46
    joined_on  DATE NOT NULL,
    PRIMARY KEY (member_id)
) ENGINE=InnoDB;

CREATE TABLE GymClasses (                         -- One-to-Many: instructor 1 — 0..* classes
    class_id      INT NOT NULL AUTO_INCREMENT,
    title         VARCHAR(100) NOT NULL,
    starts_at     DATETIME NOT NULL,
    capacity      INT NOT NULL CHECK (capacity > 0),
    instructor_id INT NULL,                       -- class survives if instructor leaves
    PRIMARY KEY (class_id),
    CONSTRAINT fk_class_instructor FOREIGN KEY (instructor_id)
        REFERENCES Instructors(instructor_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE Bookings (                           -- Many-to-Many: members ⟷ classes
    member_id INT NOT NULL,
    class_id  INT NOT NULL,
    booked_at DATETIME NOT NULL,
    PRIMARY KEY (member_id, class_id),            -- no double booking
    CONSTRAINT fk_booking_member FOREIGN KEY (member_id)
        REFERENCES Members(member_id) ON DELETE CASCADE,
    CONSTRAINT fk_booking_class FOREIGN KEY (class_id)
        REFERENCES GymClasses(class_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

INSERT INTO Instructors (full_name, email) VALUES ('Kim Lund', 'kim@gym.test'), ('Ali Noor', 'ali@gym.test');
INSERT INTO Members (full_name, email, phone, joined_on) VALUES
  ('Sofia Berg', 'sofia@mail.test', '0701234567', '2026-09-01'),
  ('Jonas Ek', 'jonas@mail.test', NULL, '2026-10-15'),
  ('Lea Holm', 'lea@mail.test', '+46709876543', '2026-11-20');
INSERT INTO GymClasses (title, starts_at, capacity, instructor_id) VALUES
  ('Spinning', '2026-12-14 18:00:00', 20, 1),
  ('Yoga', '2026-12-15 07:00:00', 12, 2),
  ('Boxning', '2026-12-16 19:00:00', 10, NULL);
INSERT INTO Bookings (member_id, class_id, booked_at) VALUES
  (1, 1, '2026-12-10 09:00:00'), (2, 1, '2026-12-10 10:30:00'), (1, 2, '2026-12-11 08:00:00');

-- report: bookings per class, empty classes too (req. 8–9)
CREATE VIEW v_ClassOverview AS
SELECT gc.class_id, gc.title, gc.starts_at, gc.capacity,
       COUNT(b.member_id) AS booked,
       gc.capacity - COUNT(b.member_id) AS free_spots
FROM GymClasses AS gc
LEFT JOIN Bookings AS b ON b.class_id = gc.class_id
GROUP BY gc.class_id, gc.title, gc.starts_at, gc.capacity;

SELECT v.class_id, v.title, v.booked, v.free_spots
FROM v_ClassOverview AS v
ORDER BY v.starts_at ASC;`,
    examplePy: `# app.py — minimal console program for the gym example (requirements 11–12)
import json
import mysql.connector

def connect():
    with open("config.json") as f:          # secrets outside the source code
        cfg = json.load(f)
    return mysql.connector.connect(host=cfg["host"], port=cfg["port"], user=cfg["user"],
                                   password=cfg["password"], database="GymDB", autocommit=False)

def search_members(cnx, term, page=1, page_size=10):
    sql = ("SELECT m.member_id, m.full_name, m.email FROM Members AS m "
           "WHERE m.full_name LIKE %s ORDER BY m.full_name ASC, m.member_id ASC "
           "LIMIT %s OFFSET %s")
    with cnx.cursor(dictionary=True) as cur:
        cur.execute(sql, (f"%{term}%", page_size, (page - 1) * page_size))
        return cur.fetchall()

def book_class(cnx, member_id, class_id):
    cur = cnx.cursor()
    try:
        cnx.start_transaction()
        cur.execute("SELECT v.free_spots FROM v_ClassOverview AS v WHERE v.class_id = %s",
                    (class_id,))
        row = cur.fetchone()
        if row is None or row[0] <= 0:
            cnx.rollback()
            return "Class missing or full"
        cur.execute("INSERT INTO Bookings (member_id, class_id, booked_at) VALUES (%s, %s, NOW())",
                    (member_id, class_id))
        cnx.commit()
        return "Booked"
    except mysql.connector.IntegrityError:      # duplicate booking (1062) or missing member (1452)
        cnx.rollback()
        return "Not allowed: already booked or unknown member/class"
    except Exception:
        cnx.rollback()
        raise
    finally:
        cur.close()

if __name__ == "__main__":
    cnx = connect()
    try:
        print(search_members(cnx, input("Search member: ")))
        print(book_class(cnx, 3, 1))
    finally:
        cnx.close()`,
    security: tx(`<ul>
<li><b>Privileges:</b> the app connects with its own account (e.g. <code>gym_app</code>) that only has SELECT/INSERT/UPDATE/DELETE on the needed tables and SELECT on the view — never root, no DROP/GRANT. A reporting user can get SELECT on just <code>v_ClassOverview</code>.</li>
<li><b>SQL injection:</b> all user input goes through <code>%s</code> parameters; the SQL text is constant; sort options come from an allow-list; input is validated (length, type).</li>
<li><b>Referential integrity:</b> FKs make bookings impossible for non-existent members/classes; the composite PK prevents double bookings; ON DELETE CASCADE removes a deleted member's bookings, RESTRICT protects classes with bookings, SET NULL keeps a class if the instructor leaves.</li>
<li><b>Transactions</b> keep the "check free spots + insert booking" step together.</li></ul>`,
`<ul>
<li><b>Behörigheter:</b> appen ansluter med ett eget konto (t.ex. <code>gym_app</code>) som bara har SELECT/INSERT/UPDATE/DELETE på nödvändiga tabeller och SELECT på vyn – aldrig root, ingen DROP/GRANT. En rapportanvändare kan få SELECT på bara <code>v_ClassOverview</code>.</li>
<li><b>SQL-injektion:</b> all användarindata går via <code>%s</code>-parametrar; SQL-texten är konstant; sorteringsval kommer från en tillåten lista; indata valideras (längd, typ).</li>
<li><b>Referensintegritet:</b> FK gör bokningar omöjliga för medlemmar/pass som inte finns; sammansatt PK förhindrar dubbelbokning; ON DELETE CASCADE tar bort en raderad medlems bokningar, RESTRICT skyddar pass med bokningar, SET NULL behåller passet om instruktören slutar.</li>
<li><b>Transaktioner</b> håller ihop stegen ”kontrollera lediga platser + lägg in bokning”.</li></ul>`),
    presentation: tx(['1 min: what the app does and who uses it', 'Show the ER diagram: one 1:N and one M:N, explain the keys', 'Run one JOIN and the GROUP BY report / view', 'Demo the Python program: a search (parameterised) and a write with commit', 'Show an FK error being stopped and explain your delete rules', 'Security in 3 bullets: privileges, injection, integrity'],
                       ['1 min: vad appen gör och vem som använder den', 'Visa ER-diagrammet: en 1:N och en M:N, förklara nycklarna', 'Kör en JOIN och GROUP BY-rapporten / vyn', 'Demo av Pythonprogrammet: en sökning (parametriserad) och en skrivning med commit', 'Visa ett FK-fel som stoppas och förklara raderingsreglerna', 'Säkerhet i 3 punkter: behörigheter, injektion, integritet']),
  };

  // ---------------- Cheat sheet ----------------
  window.CHEAT = [
    { h: tx('SELECT skeleton & logical order', 'SELECT-skelett och logisk ordning'), code: `SELECT   t.col, AGG(x) AS alias        -- 5
FROM     TableA AS t                    -- 1
[INNER|LEFT|RIGHT] JOIN TableB AS b ON b.fk = t.pk   -- 1
WHERE    row_condition                  -- 2  (no aggregates here)
GROUP BY t.col                          -- 3
HAVING   group_condition                -- 4  (aggregates OK)
ORDER BY alias DESC, t.id ASC           -- 6
LIMIT n OFFSET (page-1)*n;              -- 7` },
    { h: tx('Data types', 'Datatyper'), code: `INT            whole numbers, IDs
VARCHAR(n)     text ≤ n chars (names, emails, phone numbers, asset tags)
DATE           2026-12-16          DATETIME  2026-12-16 09:00:00
DECIMAL(p,s)   exact numbers, money: DECIMAL(10,2)
TINYINT        flags 0/1` },
    { h: tx('DDL', 'DDL'), code: `CREATE DATABASE IF NOT EXISTS SchoolDB;  USE SchoolDB;
CREATE TABLE Child (
  child_id  INT NOT NULL AUTO_INCREMENT,
  parent_id INT NOT NULL,
  name      VARCHAR(100) NOT NULL UNIQUE,
  PRIMARY KEY (child_id),
  CONSTRAINT fk_child_parent FOREIGN KEY (parent_id)
    REFERENCES Parent(parent_id) ON DELETE RESTRICT   -- | CASCADE | SET NULL
) ENGINE=InnoDB;
ALTER TABLE Child ADD COLUMN note VARCHAR(200) NULL;
SHOW TABLES;  DESCRIBE Child;  SHOW CREATE TABLE Child;` },
    { h: tx('CRUD', 'CRUD'), code: `INSERT INTO T (a, b) VALUES (1, 'x'), (2, 'y');
UPDATE T AS t SET b = 'z' WHERE t.a = 1;      -- SELECT with the same WHERE first!
DELETE FROM T AS t WHERE t.a = 2;` },
    { h: tx('Filters', 'Filter'), code: `=  <>  <  <=  >  >=   AND  OR  NOT  ( )
LIKE 'A%'  '%SQL%'  '_b%'     % = 0+ chars, _ = exactly 1
IN (2, 5, 8)        BETWEEN a AND b  (inclusive!)
IS NULL / IS NOT NULL         (never = NULL)
dates: >= '2026-11-01' AND < '2026-12-01'  (half-open)` },
    { h: tx('JOIN patterns', 'JOIN-mönster'), code: `-- only matches
FROM A AS a INNER JOIN B AS b ON b.a_id = a.id
-- all A (+ NULL)
FROM A AS a LEFT JOIN B AS b ON b.a_id = a.id
-- A WITHOUT B (anti-join)
FROM A AS a LEFT JOIN B AS b ON b.a_id = a.id WHERE b.a_id IS NULL
-- keep all A but only some B: condition in ON, not WHERE
LEFT JOIN B AS b ON b.a_id = a.id AND b.status = 'open'
-- M:N
FROM Students s JOIN Enrollments e ON e.student_id = s.student_id
                JOIN Courses c ON c.course_id = e.course_id` },
    { h: tx('Aggregates & friends', 'Aggregat m.m.'), code: `COUNT(*) rows | COUNT(col) non-NULL | COUNT(DISTINCT col)
SUM AVG MIN MAX    ROUND(AVG(x), 2)    COALESCE(SUM(x), 0)
CASE WHEN x = 0 THEN 'a' WHEN x = 1 THEN 'b' ELSE 'c' END
SUM(CASE WHEN cond THEN 1 ELSE 0 END)        -- conditional count
COUNT(*) OVER (PARTITION BY team_id)          -- keeps rows
RANK() OVER (ORDER BY total DESC)` },
    { h: tx('Subqueries', 'Subqueries'), code: `WHERE x > (SELECT AVG(x) FROM T)                    -- scalar
WHERE id IN (SELECT fk FROM T2 WHERE ...)            -- column
WHERE NOT EXISTS (SELECT 1 FROM T2 WHERE T2.fk = t.id) -- absence (NULL-safe)
-- NOT IN + NULL in the list = empty result!` },
    { h: tx('Functions', 'Funktioner'), code: `NOW()  CURDATE()  DATE(dt)  YEAR(d)  MONTH(d)
DATE_ADD(d, INTERVAL 7 DAY)  DATE_SUB(d, INTERVAL 1 MONTH)
DATEDIFF(a, b) → days    TIMESTAMPDIFF(MINUTE, start, end)
DATE_FORMAT(d, '%Y-%m')
CONCAT(a, ' ', b)  TRIM(s)  UPPER(s)  LOWER(s)  LENGTH(s)` },
    { h: tx('View, CTE, procedure', 'Vy, CTE, procedure'), code: `CREATE OR REPLACE VIEW v_X AS SELECT ...;   SELECT * FROM v_X;
WITH Step AS (SELECT ...) SELECT ... FROM Step;   -- one statement only
DELIMITER $$
CREATE PROCEDURE p_X(IN p_id INT)
BEGIN
  SELECT ... WHERE id = p_id;
END$$
DELIMITER ;
CALL p_X(2);` },
    { h: tx('Transactions', 'Transaktioner'), code: `START TRANSACTION;
UPDATE Accounts SET balance = balance - 500 WHERE account_id = 1;
UPDATE Accounts SET balance = balance + 500 WHERE account_id = 2;
COMMIT;            -- or ROLLBACK; on any error
-- ACID: Atomicity Consistency Isolation Durability
-- DDL (CREATE/ALTER) = implicit COMMIT` },
    { h: tx('Python (mysql-connector)', 'Python (mysql-connector)'), code: `cnx = mysql.connector.connect(host=..., port=..., user=..., password=...,
                              database="SchoolDB", autocommit=False)
cur = cnx.cursor(dictionary=True)
try:
    cur.execute("SELECT ... WHERE s.student_id = %s", (sid,))   # tuple!
    row = cur.fetchone()          # or fetchall(); None = no hit
    cur.execute("UPDATE ... SET email = %s WHERE student_id = %s", (email, sid))
    if cur.rowcount != 1: cnx.rollback()
    else: cnx.commit()            # lastrowid after INSERT
except Exception:
    cnx.rollback(); raise
finally:
    cur.close(); cnx.close()` },
    { h: tx('Security & ops', 'Säkerhet och drift'), code: `CREATE USER 'app'@'%' IDENTIFIED BY '...';
GRANT SELECT, INSERT, UPDATE ON SchoolDB.Students TO 'app'@'%';
GRANT SELECT ON SchoolDB.v_CourseStatistics TO 'reader'@'%';
REVOKE UPDATE ON SchoolDB.Students FROM 'app'@'%';   SHOW GRANTS FOR 'app'@'%';
CREATE INDEX idx_t_col ON T (col);   EXPLAIN SELECT ...;   EXPLAIN ANALYZE SELECT ...;
mysqldump --single-transaction --routines SchoolDB > backup.sql
mysql SchoolDB_restore < backup.sql` },
    { h: tx('Error codes worth knowing', 'Felkoder värda att kunna'), code: `1062  Duplicate entry (PK/UNIQUE)
1452  Cannot add/update a CHILD row: FK fails (parent missing)
1451  Cannot delete/update a PARENT row: FK fails (RESTRICT)
1048  Column cannot be null
1054  Unknown column      1146  Table doesn't exist
1064  SQL syntax error    1175  Safe update mode (no key in WHERE)` },
  ];
})();
