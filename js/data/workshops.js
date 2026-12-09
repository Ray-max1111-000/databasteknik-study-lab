// Workshop tasks. Sources: class lab scenarios (Scenarier.md L2–L6), self-study S01–S14 / B01–B14,
// and the sample exam tasks E1–E8 (Tentamen exempel / FacitRefresher).
// check: 'result'  -> compare the last result table with the reference solution
//        {verify}  -> run user SQL, then the verify script; compare with the same for the solution
//        'error'   -> the statement is expected to be refused by the database
//        null      -> theory / python: self-assessed against the model answer
// kind 'blanks': fill-in-the-gaps like on the exam
(function () {
  const W = [];
  const add = (o) => W.push(o);
  const tx = (en, sv) => ({ en, sv });

  // ======================= LESSON 1 =======================
  add({ id: 'l1-a', lesson: 'l1', src: 'Lab 2', title: tx('Create a Teachers table', 'Skapa tabellen Teachers'),
    task: tx('Create <code>Teachers</code>: <code>teacher_id</code> integer, primary key, AUTO_INCREMENT; <code>full_name</code> text max 100, required; <code>email</code> text max 255, optional; <code>hired_on</code> date, required. Then run <code>DESCRIBE Teachers;</code>',
             'Skapa <code>Teachers</code>: <code>teacher_id</code> heltal, primärnyckel, AUTO_INCREMENT; <code>full_name</code> text max 100, obligatorisk; <code>email</code> text max 255, frivillig; <code>hired_on</code> datum, obligatoriskt. Kör sedan <code>DESCRIBE Teachers;</code>'),
    hint: tx('Look at the Students table from lesson 1. Commas between definitions, none before the last parenthesis.', 'Titta på Students från lektion 1. Kommatecken mellan definitionerna, inget före sista parentesen.'),
    solution: `CREATE TABLE Teachers (
    teacher_id INT NOT NULL AUTO_INCREMENT,
    full_name  VARCHAR(100) NOT NULL,
    email      VARCHAR(255),
    hired_on   DATE NOT NULL,
    PRIMARY KEY (teacher_id)
);
DESCRIBE Teachers;`,
    check: { verify: 'DESCRIBE Teachers;' },
    explain: tx('NOT NULL makes a column required; leaving it out allows NULL. AUTO_INCREMENT + PRIMARY KEY lets MySQL generate unique IDs.', 'NOT NULL gör kolumnen obligatorisk; utelämnat tillåter NULL. AUTO_INCREMENT + PRIMARY KEY låter MySQL generera unika ID:n.') });

  add({ id: 'l1-s02', lesson: 'l1', src: 'S02', title: tx('Room check log with combined UNIQUE', 'Kontrolljournal med kombinerad UNIQUE'),
    task: tx('Create <code>RoomChecks</code>: <code>check_id</code> INT primary key (given manually), <code>room_code</code> max 10 chars, <code>checked_at</code> date+time, optional <code>comment</code> max 200. All fields except comment are required. The same room must not have two checks at exactly the same time (combined UNIQUE), but may have several at different times.',
             'Skapa <code>RoomChecks</code>: <code>check_id</code> INT primärnyckel (anges manuellt), <code>room_code</code> högst 10 tecken, <code>checked_at</code> datum och tid, valfri <code>comment</code> högst 200. Alla fält utom kommentaren är obligatoriska. Samma rum får inte ha två kontroller vid exakt samma tidpunkt (kombinerad UNIQUE), men flera vid olika tidpunkter.'),
    hint: tx('UNIQUE can cover two columns: <code>UNIQUE (room_code, checked_at)</code>. It is separate from the primary key.', 'UNIQUE kan omfatta två kolumner: <code>UNIQUE (room_code, checked_at)</code>. Den är skild från primärnyckeln.'),
    solution: `CREATE TABLE RoomChecks (
    check_id   INT NOT NULL,
    room_code  VARCHAR(10) NOT NULL,
    checked_at DATETIME NOT NULL,
    comment    VARCHAR(200),
    PRIMARY KEY (check_id),
    CONSTRAINT uq_room_time UNIQUE (room_code, checked_at)
);
SHOW CREATE TABLE RoomChecks;`,
    check: { verify: `INSERT INTO RoomChecks (check_id, room_code, checked_at) VALUES (1, 'A101', '2026-12-01 10:00:00');
INSERT INTO RoomChecks (check_id, room_code, checked_at) VALUES (2, 'A101', '2026-12-01 11:00:00');
SELECT COUNT(*) FROM RoomChecks;
INSERT INTO RoomChecks (check_id, room_code, checked_at) VALUES (3, 'A101', '2026-12-01 10:00:00');` },
    explain: tx('The checker inserts two checks for A101 at different times (allowed) and then a third at the same time as the first (must fail with Error 1062).', 'Rättningen lägger in två kontroller för A101 vid olika tider (tillåtet) och sedan en tredje vid samma tid som den första (ska ge fel 1062).') });

  add({ id: 'l1-b01', lesson: 'l1', src: 'B01', kind: 'blanks', title: tx('Choose the working database', 'Välj rätt arbetsdatabas'),
    task: tx('Create a separate database <code>SupportSandbox</code> without an error if it already exists, make it active and list its tables.', 'Skapa en separat databas <code>SupportSandbox</code> utan fel om den redan finns, välj den som aktiv och lista dess tabeller.'),
    template: `CREATE DATABASE IF [1] SupportSandbox;
[2] SupportSandbox;
SHOW [3];`,
    answers: { 1: ['NOT EXISTS'], 2: ['USE'], 3: ['TABLES'] },
    hint: tx('The first blank is two words.', 'Första luckan består av två ord.'),
    explain: tx('An empty list after SHOW TABLES is a valid result for a new database.', 'En tom lista efter SHOW TABLES är ett giltigt resultat för en ny databas.') });

  add({ id: 'l1-b02', lesson: 'l1', src: 'B02', kind: 'blanks', title: tx('Add a column to an existing table', 'Komplettera en befintlig tabell'),
    task: tx('Add an optional warranty end date (no time) to Devices, then list the columns.', 'Lägg till ett frivilligt garantislutdatum (utan klockslag) i Devices och visa kolumnerna.'),
    template: `ALTER TABLE Devices
  [1] COLUMN warranty_until [2] NULL;
SHOW [3] FROM Devices;`,
    answers: { 1: ['ADD'], 2: ['DATE'], 3: ['COLUMNS', 'FULL COLUMNS'] },
    hint: tx('The table already exists — you change it, you do not create it again.', 'Tabellen finns redan – du ska ändra den, inte skapa den på nytt.') });

  add({ id: 'l1-s01', lesson: 'l1', src: 'S01', kind: 'theory', title: tx('The asset tag that lost its zeros', 'Inventarienumret som tappade sina nollor'),
    task: tx('Asset tags look like <code>000042</code> or <code>LT0042</code>. A colleague wants INT. Another field stores the time of a check (with clock time) and a comment may be missing. a) Suggest data types. b) What is lost if the tag is a number? c) Which two rules stop the tag from missing or being reused? What is the difference between a missing value and the text \'okänd\'?',
             'Inventarienummer ser ut som <code>000042</code> eller <code>LT0042</code>. En kollega vill använda INT. Ett annat fält lagrar tidpunkt för kontroll (med klockslag) och en kommentar får saknas. a) Föreslå datatyper. b) Vad går förlorat om numret är ett tal? c) Vilka två regler hindrar att numret saknas eller återanvänds? Skillnaden mellan saknat värde och texten \'okänd\'?'),
    model: tx('a) <code>asset_tag VARCHAR(20)</code>, <code>checked_at DATETIME</code>, <code>comment VARCHAR(200) NULL</code>. b) Leading zeros disappear (000042 → 42) and letters cannot be stored at all; the tag is used for <b>identification</b>, not maths. c) <code>NOT NULL</code> (must exist) and <code>UNIQUE</code> (cannot be reused). NULL means "no value/unknown" and is handled by IS NULL; \'okänd\' is a real text value that will be counted, sorted and matched like any text.',
             'a) <code>asset_tag VARCHAR(20)</code>, <code>checked_at DATETIME</code>, <code>comment VARCHAR(200) NULL</code>. b) Inledande nollor försvinner (000042 → 42) och bokstäver kan inte lagras alls; numret används för <b>identifiering</b>, inte matematik. c) <code>NOT NULL</code> (måste finnas) och <code>UNIQUE</code> (får inte återanvändas). NULL betyder ”inget värde/okänt” och hanteras med IS NULL; \'okänd\' är ett riktigt textvärde som räknas, sorteras och matchas som vilken text som helst.') });

  add({ id: 'l1-t1', lesson: 'l1', kind: 'theory', title: tx('Explain: database, DBMS, client, SQL', 'Förklara: databas, DBMS, klient, SQL'),
    task: tx('In 3–4 sentences, explain the difference between a database, a DBMS, a client and SQL using the course environment as example.', 'Förklara på 3–4 meningar skillnaden mellan databas, DBMS, klient och SQL med kursmiljön som exempel.'),
    model: tx('The <b>database</b> (SchoolDB) is the organised collection of data. The <b>DBMS</b> (MySQL Server 8.4 in Docker) is the software that stores it, enforces data types, keys and permissions and runs transactions. The <b>client</b> (DBeaver, Workbench or a Python program) connects to the server, sends queries and shows the results. <b>SQL</b> is the language the client uses to describe what it wants (CREATE, INSERT, SELECT…).',
             '<b>Databasen</b> (SchoolDB) är den organiserade samlingen data. <b>DBMS:et</b> (MySQL Server 8.4 i Docker) är programvaran som lagrar den, kontrollerar datatyper, nycklar och rättigheter och kör transaktioner. <b>Klienten</b> (DBeaver, Workbench eller ett Pythonprogram) ansluter till servern, skickar frågor och visar resultaten. <b>SQL</b> är språket klienten använder för att beskriva vad den vill (CREATE, INSERT, SELECT…).') });

  // ======================= LESSON 2 =======================
  add({ id: 'l2-1', lesson: 'l2', src: 'Scenario 1', title: tx('Register Nora Vik', 'Registrera Nora Vik'),
    task: tx('Insert the student Nora Vik, email <code>nora@example.test</code>, start date 2026-11-18. Let MySQL assign the ID.', 'Lägg till studenten Nora Vik, e-post <code>nora@example.test</code>, startdatum 2026-11-18. Låt MySQL tilldela ID.'),
    solution: `INSERT INTO Students (full_name, email, started_on)
VALUES ('Nora Vik', 'nora@example.test', '2026-11-18');`,
    check: { verify: `SELECT s.student_id, s.full_name, s.email, s.started_on FROM Students AS s WHERE s.full_name LIKE '%Nora%';
SELECT COUNT(*) FROM Students;` } });

  add({ id: 'l2-3', lesson: 'l2', src: 'Scenario 3', title: tx('Started exactly 16 November', 'Startdatum exakt 16 november'),
    task: tx('Show student_id, full_name and started_on for students who started 2026-11-16.', 'Visa student_id, full_name och started_on för studenter som började 2026-11-16.'),
    solution: `SELECT s.student_id, s.full_name, s.started_on
FROM Students AS s
WHERE s.started_on = '2026-11-16'
ORDER BY s.student_id ASC;`, check: 'result' });

  add({ id: 'l2-4', lesson: 'l2', src: 'Scenario 4', title: tx('Name starts with A', 'Namnet börjar med A'),
    task: tx('Show student_id and full_name for students whose name starts with A, ordered by student_id.', 'Visa student_id och full_name för studenter vars namn börjar med A, sorterat på student_id.'),
    hint: tx('% = zero or more characters.', '% matchar noll eller fler tecken.'),
    solution: `SELECT s.student_id, s.full_name
FROM Students AS s
WHERE s.full_name LIKE 'A%'
ORDER BY s.student_id ASC;`, check: 'result' });

  add({ id: 'l2-5', lesson: 'l2', src: 'Scenario 5', title: tx('Student ID 2, 5 or 8', 'Student-ID 2, 5 eller 8'),
    task: tx('Show student_id and full_name for students 2, 5 and 8 using IN.', 'Visa student_id och full_name för student 2, 5 och 8 med IN.'),
    solution: `SELECT s.student_id, s.full_name
FROM Students AS s
WHERE s.student_id IN (2, 5, 8)
ORDER BY s.student_id ASC;`, check: 'result' });

  add({ id: 'l2-6', lesson: 'l2', src: 'Scenario 6', title: tx('Started in November 2026', 'Började under november 2026'),
    task: tx('Show student_id, full_name, started_on for students who started some time in November 2026 (both limit days included). Order by student_id.', 'Visa student_id, full_name, started_on för studenter som började någon gång i november 2026 (båda gränsdagarna ingår). Sortera på student_id.'),
    solution: `SELECT s.student_id, s.full_name, s.started_on
FROM Students AS s
WHERE s.started_on BETWEEN '2026-11-01' AND '2026-11-30'
ORDER BY s.student_id ASC;`, check: 'result',
    explain: tx('Alex (2026-11-01) is included because BETWEEN includes the limits; Alice (10-31) and David (12-01) are outside.', 'Alex (2026-11-01) kommer med eftersom BETWEEN inkluderar gränserna; Alice (10-31) och David (12-01) ligger utanför.') });

  add({ id: 'l2-7', lesson: 'l2', src: 'Scenario 7', title: tx('Latest start date first', 'Senaste startdatum först'),
    task: tx('Show student_id, full_name, started_on: latest start date first, then student_id ascending.', 'Visa student_id, full_name, started_on: senaste startdatum först, därefter student_id stigande.'),
    solution: `SELECT s.student_id, s.full_name, s.started_on
FROM Students AS s
ORDER BY s.started_on DESC, s.student_id ASC;`, check: 'result' });

  add({ id: 'l2-9', lesson: 'l2', src: 'Scenario 8–9', title: tx('Page 2 with three per page', 'Sida 2 med tre per sida'),
    task: tx('Show the SECOND page of students (student_id, full_name), 3 per page, in ID order.', 'Visa ANDRA sidan av studenter (student_id, full_name), 3 per sida, i ID-ordning.'),
    hint: tx('OFFSET = (page − 1) × page size.', 'OFFSET = (sida − 1) × sidstorlek.'),
    solution: `SELECT s.student_id, s.full_name
FROM Students AS s
ORDER BY s.student_id ASC
LIMIT 3 OFFSET 3;`, check: 'result' });

  add({ id: 'l2-10', lesson: 'l2', src: 'Scenario 10', title: tx('Build a label', 'Bygg en etikett'),
    task: tx('Show one column <code>student_label</code> like <code>Amina Ali (#1)</code> for every student, ordered by ID.', 'Visa en kolumn <code>student_label</code> som <code>Amina Ali (#1)</code> för varje student, sorterat på ID.'),
    solution: `SELECT CONCAT(s.full_name, ' (#', s.student_id, ')') AS student_label
FROM Students AS s
ORDER BY s.student_id ASC;`, check: 'result' });

  add({ id: 'l2-11', lesson: 'l2', src: 'Scenario 11', title: tx('Noah before and after TRIM', 'Noah före och efter TRIM'),
    task: tx('For student 11 show <code>original_name</code> and <code>clean_name</code> (with TRIM).', 'För student 11, visa <code>original_name</code> och <code>clean_name</code> (med TRIM).'),
    solution: `SELECT s.full_name AS original_name,
       TRIM(s.full_name) AS clean_name
FROM Students AS s
WHERE s.student_id = 11;`, check: 'result',
    explain: tx('TRIM changes only the result. The stored value still has the spaces.', 'TRIM ändrar bara resultatet. Det lagrade värdet har fortfarande blankstegen.') });

  add({ id: 'l2-13', lesson: 'l2', src: 'Scenario 13', title: tx('Change Sara\'s email', 'Ändra Saras e-post'),
    task: tx('Give Sara (ID 3) the email <code>sara.lund@example.test</code>. Only her row may change.', 'Ge Sara (ID 3) e-postadressen <code>sara.lund@example.test</code>. Bara hennes rad får ändras.'),
    hint: tx('SELECT first with the same WHERE as the UPDATE.', 'Gör först SELECT med samma WHERE som UPDATE.'),
    solution: `UPDATE Students AS s
SET email = 'sara.lund@example.test'
WHERE s.student_id = 3;`,
    check: { verify: 'SELECT s.student_id, s.email FROM Students AS s ORDER BY s.student_id;' } });

  add({ id: 'l2-14', lesson: 'l2', src: 'Scenario 14', title: tx('Delete one enrollment', 'Radera en registrering'),
    task: tx('Remove the enrollment of student 10 on course 5 — nothing else.', 'Ta bort registreringen för student 10 på kurs 5 – inget annat.'),
    solution: `DELETE FROM Enrollments AS e
WHERE e.student_id = 10 AND e.course_id = 5;`,
    check: { verify: 'SELECT e.student_id, e.course_id FROM Enrollments AS e ORDER BY 1, 2;' } });

  add({ id: 'l2-15', lesson: 'l2', src: 'Scenario 15', title: tx('Course list for the app', 'Kurslista för appen'),
    task: tx('From Courses show course_id, title, starts_on. Title contains SQL, start between 23 Nov and 31 Dec 2026. Sort starts_on ASC, then course_id ASC. Max two rows, OFFSET 0.', 'Från Courses, visa course_id, title, starts_on. Titeln innehåller SQL, start mellan 23 nov och 31 dec 2026. Sortera starts_on ASC, därefter course_id ASC. Högst två rader, OFFSET 0.'),
    solution: `SELECT c.course_id, c.title, c.starts_on
FROM Courses AS c
WHERE c.title LIKE '%SQL%'
  AND c.starts_on BETWEEN '2026-11-23' AND '2026-12-31'
ORDER BY c.starts_on ASC, c.course_id ASC
LIMIT 2 OFFSET 0;`, check: 'result' });

  add({ id: 'l2-e1', lesson: 'l2', src: 'Exam E1', exam: true, title: tx('E1 · All players', 'E1 · Alla spelare'),
    task: tx('FootballDB: show player_id and full_name for all players, sorted by player_id ascending.', 'FootballDB: visa player_id och full_name för samtliga spelare, sorterat på player_id stigande.'),
    solution: `USE FootballDB;
SELECT p.player_id, p.full_name
FROM Players AS p
ORDER BY p.player_id ASC;`, check: 'result' });

  add({ id: 'l2-e2', lesson: 'l2', src: 'Exam E2', exam: true, title: tx('E2 · SQL courses', 'E2 · SQL-kurser'),
    task: tx('SchoolDB: show course_id and title for courses whose title contains SQL, sorted by course_id.', 'SchoolDB: visa course_id och title för kurser vars titel innehåller SQL, sorterat på course_id.'),
    solution: `SELECT c.course_id, c.title
FROM Courses AS c
WHERE c.title LIKE '%SQL%'
ORDER BY c.course_id ASC;`, check: 'result' });

  add({ id: 'l2-e3', lesson: 'l2', src: 'Exam E3', exam: true, title: tx('E3 · Page two of the player list', 'E3 · Sida två i spelarlistan'),
    task: tx('FootballDB: show page two of a player list with two players per page (ID and name), sorted on player_id before paging.', 'FootballDB: visa sida två i en spelarlista med två spelare per sida (ID och namn), sorterat på player_id före sidindelningen.'),
    solution: `SELECT p.player_id, p.full_name
FROM Players AS p
ORDER BY p.player_id ASC
LIMIT 2 OFFSET 2;`, check: 'result' });

  add({ id: 'l2-s03', lesson: 'l2', src: 'S03', title: tx('Three new laptops in one INSERT', 'Tre nya datorer i en INSERT'),
    task: tx('SupportStudyDB: add LT004/ThinkPad E14, LT005/Latitude 5440, LT006/ProBook 450 with ONE INSERT and an explicit column list. All: type_id 1, location Lab C, price 8000.00. Let MySQL set device_id and let DEFAULT set active. Then show asset_tag, device_name, active for just these three with IN, sorted on asset_tag.',
             'SupportStudyDB: lägg till LT004/ThinkPad E14, LT005/Latitude 5440, LT006/ProBook 450 med EN INSERT och uttrycklig kolumnlista. Alla: type_id 1, plats Lab C, pris 8000.00. Låt MySQL sätta device_id och DEFAULT sätta active. Visa sedan asset_tag, device_name, active för bara dessa tre med IN, sorterat på asset_tag.'),
    hint: tx('Several parentheses after VALUES = several rows. Leave out device_id and active.', 'Flera parentespar efter VALUES = flera rader. Utelämna device_id och active.'),
    solution: `INSERT INTO Devices (asset_tag, device_name, type_id, location, purchase_price)
VALUES ('LT004', 'ThinkPad E14', 1, 'Lab C', 8000.00),
       ('LT005', 'Latitude 5440', 1, 'Lab C', 8000.00),
       ('LT006', 'ProBook 450', 1, 'Lab C', 8000.00);

SELECT d.asset_tag, d.device_name, d.active
FROM Devices AS d
WHERE d.asset_tag IN ('LT004', 'LT005', 'LT006')
ORDER BY d.asset_tag ASC;`,
    check: { verify: 'SELECT d.device_id, d.asset_tag, d.device_name, d.type_id, d.location, d.purchase_price, d.active FROM Devices AS d ORDER BY d.device_id;' },
    explain: tx('With a column list the INSERT keeps working if the table later gets more columns (they get their DEFAULT/NULL), and values cannot end up in the wrong column.', 'Med kolumnlista fungerar INSERT även om tabellen senare får fler kolumner (de får DEFAULT/NULL), och värden kan inte hamna i fel kolumn.') });

  add({ id: 'l2-s04', lesson: 'l2', src: 'S04', title: tx('Mass update with preview', 'Massändring med förhandsvisning'),
    task: tx('Close the OPEN tickets for device 1 or 3 created before 2026-12-04 00:00: set status = \'closed\' and closed_at = \'2026-12-09 15:00:00\'. First write the SELECT with the exact condition and predict which ticket_id appear, then the UPDATE, then check again.',
             'Stäng ÖPPNA ärenden för enhet 1 eller 3 skapade före 2026-12-04 00:00: sätt status = \'closed\' och closed_at = \'2026-12-09 15:00:00\'. Skriv först SELECT med exakt villkoret och förutse vilka ticket_id som visas, sedan UPDATE, sedan kontroll.'),
    hint: tx('IN for the devices and a separate condition for status. Expected preview: tickets 1, 3, 5.', 'IN för enheterna och ett separat villkor för status. Förväntad förhandsvisning: ärende 1, 3, 5.'),
    solution: `SELECT t.ticket_id, t.device_id, t.status, t.created_at
FROM Tickets AS t
WHERE t.device_id IN (1, 3) AND t.status = 'open'
  AND t.created_at < '2026-12-04 00:00:00';

UPDATE Tickets AS t
SET status = 'closed', closed_at = '2026-12-09 15:00:00'
WHERE t.device_id IN (1, 3) AND t.status = 'open'
  AND t.created_at < '2026-12-04 00:00:00';`,
    check: { verify: 'SELECT t.ticket_id, t.status, t.closed_at FROM Tickets AS t ORDER BY t.ticket_id;' },
    explain: tx('Without WHERE every ticket would be closed and overwrite closed_at for tickets already closed — with autocommit it is saved immediately.', 'Utan WHERE skulle alla ärenden stängas och closed_at skrivas över för redan stängda – med autocommit sparas det direkt.') });

  add({ id: 'l2-b03', lesson: 'l2', src: 'B03', kind: 'blanks', title: tx('Short list for the technician', 'En kort lista för teknikern'),
    task: tx('Show max three active devices in Lab A or Lab B. Most expensive first, lowest device_id first on equal price.', 'Visa högst tre aktiva enheter i Lab A eller Lab B. Dyrast först, lägst device_id först vid lika pris.'),
    template: `SELECT d.device_id, d.device_name, d.purchase_price
FROM Devices AS d
WHERE d.active = 1 AND d.location [1] ('Lab A','Lab B')
[2] BY d.purchase_price [3], d.device_id ASC
LIMIT [4];`,
    answers: { 1: ['IN'], 2: ['ORDER'], 3: ['DESC'], 4: ['3'] } });

  add({ id: 'l2-b04', lesson: 'l2', src: 'B04', kind: 'blanks', title: tx('Labels without extra spaces', 'Etiketter utan extra blanksteg'),
    task: tx('Format: <code>LT001 - LENOVO T14</code>. Asset tag unchanged; device name trimmed and in capitals.', 'Format: <code>LT001 - LENOVO T14</code>. Inventarienumret oförändrat; enhetsnamnet rensat och med versaler.'),
    template: `SELECT d.device_id,
  [1](d.asset_tag, ' - ', [2]([3](d.device_name))) AS label
FROM Devices AS d
ORDER BY d.device_id ASC;`,
    answers: { 1: ['CONCAT'], 2: ['UPPER', 'UCASE'], 3: ['TRIM'] },
    hint: tx('The innermost function runs first: clean, change case, join.', 'Den innersta funktionen körs först: rensa, byt skiftläge, sätt ihop.') });

  // ======================= LESSON 3 =======================
  add({ id: 'l3-ok', lesson: 'l3', src: 'Lab B', title: tx('A valid enrollment', 'En giltig registrering'),
    task: tx('Register student 2 on course 2 with enrolled_on 2026-11-23.', 'Registrera student 2 på kurs 2 med enrolled_on 2026-11-23.'),
    solution: `INSERT INTO Enrollments (student_id, course_id, enrolled_on)
VALUES (2, 2, '2026-11-23');`,
    check: { verify: 'SELECT e.student_id, e.course_id, e.enrolled_on FROM Enrollments AS e ORDER BY 1, 2;' } });

  add({ id: 'l3-fk', lesson: 'l3', src: 'Lab B', title: tx('Expected error: student that does not exist', 'Förväntat fel: student som inte finns'),
    task: tx('Write an INSERT that tries to enroll student 999 on course 1. Predict the error before you run it.', 'Skriv en INSERT som försöker registrera student 999 på kurs 1. Förutse felet innan du kör.'),
    solution: `INSERT INTO Enrollments (student_id, course_id, enrolled_on)
VALUES (999, 1, '2026-11-23');`, check: 'error',
    explain: tx('FK error 1452: the child row refers to a parent (Students.student_id = 999) that does not exist. Nothing is saved.', 'FK-fel 1452: barnraden pekar på en förälder (Students.student_id = 999) som inte finns. Inget sparas.') });

  add({ id: 'l3-pk', lesson: 'l3', src: 'Lab B', title: tx('Expected error: the same pair again', 'Förväntat fel: samma par igen'),
    task: tx('Try to enroll student 1 on course 1 again.', 'Försök registrera student 1 på kurs 1 igen.'),
    solution: `INSERT INTO Enrollments (student_id, course_id, enrolled_on)
VALUES (1, 1, '2026-11-23');`, check: 'error',
    explain: tx('Duplicate key, error 1062: the composite PRIMARY KEY (student_id, course_id) stops a repeated pair.', 'Duplicate key, fel 1062: den sammansatta PRIMARY KEY (student_id, course_id) stoppar ett upprepat par.') });

  add({ id: 'l3-restrict', lesson: 'l3', src: 'Lab B', title: tx('Expected error: delete a used course', 'Förväntat fel: radera en använd kurs'),
    task: tx('Try to delete course 2 (it has enrollments).', 'Försök radera kurs 2 (den har registreringar).'),
    solution: `DELETE FROM Courses AS c WHERE c.course_id = 2;`, check: 'error',
    explain: tx('FK error 1451 because fk_enrollments_course is ON DELETE RESTRICT: a parent with children may not be deleted.', 'FK-fel 1451 eftersom fk_enrollments_course är ON DELETE RESTRICT: en förälder med barn får inte raderas.') });

  add({ id: 'l3-cascade', lesson: 'l3', src: 'Lab B', title: tx('CASCADE: delete student 3', 'CASCADE: radera student 3'),
    task: tx('Delete student 3. Afterwards, what happened to her enrollments and her profile? (Predict first!)', 'Radera student 3. Vad hände sedan med hennes registreringar och profil? (Förutse först!)'),
    solution: `DELETE FROM Students AS s WHERE s.student_id = 3;
SELECT COUNT(*) AS enrollments_left FROM Enrollments AS e WHERE e.student_id = 3;
SELECT COUNT(*) AS profile_left FROM StudentProfiles AS p WHERE p.student_id = 3;`,
    check: { verify: `SELECT COUNT(*) FROM Students; SELECT COUNT(*) FROM Enrollments; SELECT COUNT(*) FROM StudentProfiles; SELECT COUNT(*) FROM Courses;` },
    explain: tx('Both FKs to Students are ON DELETE CASCADE, so her enrollment (3,2) and her profile disappear. The course stays.', 'Båda FK mot Students är ON DELETE CASCADE, så hennes registrering (3,2) och profil försvinner. Kursen ligger kvar.') });

  add({ id: 'l3-tags', lesson: 'l3', src: 'S05 / B06', title: tx('Normalise tags: Tags + TicketTags', 'Normalisera taggar: Tags + TicketTags'),
    task: tx('Instead of a comma list in a column, create <code>Tags</code> (tag_id INT PK, tag_name max 40, required and unique) and junction table <code>TicketTags</code> (ticket_id, tag_id) with a composite PK and FKs to Tickets and Tags.',
             'I stället för en kommaseparerad lista, skapa <code>Tags</code> (tag_id INT PK, tag_name högst 40, obligatorisk och unik) och kopplingstabellen <code>TicketTags</code> (ticket_id, tag_id) med sammansatt PK och FK mot Tickets och Tags.'),
    solution: `CREATE TABLE Tags (
    tag_id   INT PRIMARY KEY,
    tag_name VARCHAR(40) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE TicketTags (
    ticket_id INT NOT NULL,
    tag_id    INT NOT NULL,
    PRIMARY KEY (ticket_id, tag_id),
    FOREIGN KEY (ticket_id) REFERENCES Tickets(ticket_id),
    FOREIGN KEY (tag_id) REFERENCES Tags(tag_id)
) ENGINE=InnoDB;`,
    check: { verify: `INSERT INTO Tags (tag_id, tag_name) VALUES (1, 'skarm'), (2, 'bradskande');
INSERT INTO TicketTags (ticket_id, tag_id) VALUES (1, 1), (1, 2);
SELECT COUNT(*) FROM TicketTags;
INSERT INTO Tags (tag_id, tag_name) VALUES (3, 'skarm');` },
    explain: tx('Each tag name is stored once (UNIQUE). Ticket 1 can have two different tags, but the same pair cannot be stored twice (composite PK). Searching "all tickets tagged skarm" is now a simple JOIN instead of LIKE on a text list.', 'Varje taggnamn lagras en gång (UNIQUE). Ärende 1 kan ha två olika taggar, men samma par kan inte lagras två gånger (sammansatt PK). ”Alla ärenden med taggen skarm” blir en enkel JOIN i stället för LIKE på en textlista.') });

  add({ id: 'l3-s06', lesson: 'l3', src: 'S06', title: tx('Technician leaves: ON DELETE SET NULL', 'Teknikern slutar: ON DELETE SET NULL'),
    task: tx('Tickets.technician_id is a nullable FK with ON DELETE SET NULL. Delete technician 3 (Tove). Check that all 10 tickets still exist and what ticket 6 looks like.', 'Tickets.technician_id är en nullable FK med ON DELETE SET NULL. Radera tekniker 3 (Tove). Kontrollera att alla 10 ärenden finns kvar och hur ärende 6 ser ut.'),
    solution: `DELETE FROM Technicians AS tech WHERE tech.technician_id = 3;
SELECT t.ticket_id, t.technician_id FROM Tickets AS t ORDER BY t.ticket_id;`,
    check: { verify: 'SELECT t.ticket_id, t.technician_id FROM Tickets AS t ORDER BY t.ticket_id; SELECT COUNT(*) FROM Technicians;' },
    explain: tx('The ticket survives; only its link is cleared (technician_id → NULL). If you then try UPDATE … technician_id = 99 it is refused (error 1452): NULL is allowed, but a non-NULL value must exist in Technicians. With NOT NULL, SET NULL would be impossible — you would need RESTRICT (refuse) or CASCADE (delete the tickets).', 'Ärendet finns kvar; bara kopplingen töms (technician_id → NULL). Försöker du sedan UPDATE … technician_id = 99 nekas det (fel 1452): NULL är tillåtet, men ett icke-NULL-värde måste finnas i Technicians. Med NOT NULL vore SET NULL omöjligt – då behövs RESTRICT (neka) eller CASCADE (radera ärendena).') });

  add({ id: 'l3-b05', lesson: 'l3', src: 'B05', kind: 'blanks', title: tx('A link that can be removed', 'En koppling som kan tas bort'),
    task: tx('The assignment must stay if the technician is removed and the reference is then cleared.', 'Uppdraget ska behållas om teknikern tas bort, och referensen ska då tömmas.'),
    template: `CREATE TABLE PracticeAssignments (
  assignment_id INT PRIMARY KEY,
  technician_id INT [1],
  FOREIGN KEY (technician_id)
    [2] Technicians(technician_id)
    ON [3] SET [4]
) ENGINE=InnoDB;`,
    answers: { 1: ['NULL'], 2: ['REFERENCES'], 3: ['DELETE'], 4: ['NULL'] },
    hint: tx('Choose a column rule that fits the last line.', 'Välj en kolumnregel som går ihop med sista raden.') });

  add({ id: 'l3-b06', lesson: 'l3', src: 'B06', kind: 'blanks', title: tx('Tag names in the right place', 'Taggnamn på rätt plats'),
    task: tx('Each tag gets a numeric ID and a required, unique name of max 40 chars — use column rules.', 'Varje tagg får ett numeriskt ID och ett obligatoriskt, unikt namn på högst 40 tecken – använd kolumnregler.'),
    template: `CREATE TABLE Tags (
  tag_id INT PRIMARY KEY,
  tag_name [1](40) [2] [3]
) ENGINE=InnoDB;`,
    answers: { 1: ['VARCHAR'], 2: ['NOT NULL', 'UNIQUE'], 3: ['UNIQUE', 'NOT NULL'] },
    explain: tx('A PK on tag_id does not stop two IDs from getting the same name — UNIQUE on tag_name does. NOT NULL stops a NULL name.', 'En PK på tag_id hindrar inte två ID från samma namn – UNIQUE på tag_name gör det. NOT NULL stoppar NULL.') });

  add({ id: 'l3-norm', lesson: 'l3', kind: 'theory', src: 'Normalisering', title: tx('Normalise the mixed table', 'Normalisera blandtabellen'),
    task: tx('Table: <code>(student_id, full_name, course_ids "1, 2", title, department_id, department_name, enrolled_on)</code>. Take it to 1NF, 2NF and 3NF. Say which key decides each fact.', 'Tabell: <code>(student_id, full_name, course_ids "1, 2", title, department_id, department_name, enrolled_on)</code>. Ta den till 1NF, 2NF och 3NF. Ange vilken nyckel som bestämmer varje uppgift.'),
    model: tx('<b>1NF:</b> no lists — one row per student+course, key (student_id, course_id). <b>2NF:</b> full_name depends only on student_id → Students; title, department_id depend only on course_id → Courses; enrolled_on depends on the whole key → Enrollments(student_id, course_id, enrolled_on). <b>3NF:</b> in Courses, department_name depends on department_id (not the key directly) → Departments(department_id, department_name); Courses keeps FK department_id. Solves: renaming a department = one row; a department/course can exist without students.',
             '<b>1NF:</b> inga listor – en rad per student+kurs, nyckel (student_id, course_id). <b>2NF:</b> full_name beror bara på student_id → Students; title, department_id bara på course_id → Courses; enrolled_on på hela nyckeln → Enrollments(student_id, course_id, enrolled_on). <b>3NF:</b> i Courses beror department_name på department_id (inte direkt på nyckeln) → Departments(department_id, department_name); Courses behåller FK department_id. Löser: byta namn på avdelning = en rad; avdelning/kurs kan finnas utan studenter.') });

  add({ id: 'l3-rules', lesson: 'l3', kind: 'theory', title: tx('Which delete rule fits?', 'Vilken raderingsregel passar?'),
    task: tx('Choose CASCADE, RESTRICT or SET NULL and motivate: a) a temporary profile when its test student is deleted, b) a course with history other parts need, c) an enrollment whose student is removed, d) a ticket whose technician quits.', 'Välj CASCADE, RESTRICT eller SET NULL och motivera: a) en tillfällig profil när teststudenten raderas, b) en kurs med historik som andra delar behöver, c) en registrering vars student tas bort, d) ett ärende vars tekniker slutar.'),
    model: tx('a) CASCADE — the profile has no meaning without the student. b) RESTRICT — refuse deleting the course so history is not lost. c) CASCADE (course model) — the enrollment describes a link to a student who no longer exists. d) SET NULL (nullable FK) — keep the ticket history, clear the link.',
             'a) CASCADE – profilen saknar mening utan studenten. b) RESTRICT – neka radering så historiken inte försvinner. c) CASCADE (kursens modell) – registreringen beskriver en koppling till en student som inte finns längre. d) SET NULL (nullbar FK) – behåll ärendehistoriken, töm kopplingen.') });

  // ======================= LESSON 4 =======================
  const fb = 'USE FootballDB;\n';
  add({ id: 'l4-1', lesson: 'l4', src: 'Scenario 1', title: tx('Players with their team name', 'Spelare och deras lagnamn'),
    task: tx('Show player_id, full_name, team_name for players that have a team. Sort by player_id.', 'Visa player_id, full_name, team_name för spelare som har lag. Sortera på player_id.'),
    solution: fb + `SELECT p.player_id, p.full_name, t.team_name
FROM Players AS p
INNER JOIN Teams AS t ON t.team_id = p.team_id
ORDER BY p.player_id ASC;`, check: 'result' });

  add({ id: 'l4-3', lesson: 'l4', src: 'Scenario 3', title: tx('Matching players whose name starts with L', 'Matchande spelare vars namn börjar med L'),
    task: tx('Show player_id, full_name, team_name for players with a team whose name starts with L.', 'Visa player_id, full_name, team_name för spelare med lag vars namn börjar med L.'),
    solution: fb + `SELECT p.player_id, p.full_name, t.team_name
FROM Players AS p
INNER JOIN Teams AS t ON t.team_id = p.team_id
WHERE p.full_name LIKE 'L%'
ORDER BY p.player_id ASC;`, check: 'result' });

  add({ id: 'l4-4', lesson: 'l4', src: 'Scenario 4', title: tx('All teams, with players where they exist', 'Alla lag, med spelare där de finns'),
    task: tx('Show team_id, team_name, full_name for ALL teams. Sort team_id, player_id.', 'Visa team_id, team_name, full_name för ALLA lag. Sortera team_id, player_id.'),
    solution: fb + `SELECT t.team_id, t.team_name, p.full_name
FROM Teams AS t
LEFT JOIN Players AS p ON p.team_id = t.team_id
ORDER BY t.team_id ASC, p.player_id ASC;`, check: 'result' });

  add({ id: 'l4-e5', lesson: 'l4', src: 'Exam E5', exam: true, title: tx('E5 · Teams without players', 'E5 · Lag utan spelare'),
    task: tx('Show team_id and team_name for teams that have no players. Solve with LEFT JOIN.', 'Visa lag-ID och lagnamn för lag som saknar spelare. Lös med LEFT JOIN.'),
    solution: fb + `SELECT t.team_id, t.team_name
FROM Teams AS t
LEFT JOIN Players AS p ON p.team_id = t.team_id
WHERE p.player_id IS NULL
ORDER BY t.team_id ASC;`, check: 'result' });

  add({ id: 'l4-6', lesson: 'l4', src: 'Scenario 6', title: tx('Players without a team', 'Spelare som saknar lag'),
    task: tx('Show player_id and full_name for players without a team — with a LEFT JOIN (not just WHERE team_id IS NULL).', 'Visa player_id och full_name för spelare som saknar lag – med LEFT JOIN (inte bara WHERE team_id IS NULL).'),
    solution: fb + `SELECT p.player_id, p.full_name
FROM Players AS p
LEFT JOIN Teams AS t ON t.team_id = p.team_id
WHERE t.team_id IS NULL
ORDER BY p.player_id ASC;`, check: 'result' });

  add({ id: 'l4-e4', lesson: 'l4', src: 'Exam E4', exam: true, title: tx('E4 · All players with possible team', 'E4 · Alla spelare med eventuellt lag'),
    task: tx('Show player ID, player name and team name for all players, also players without a team. Sort by player ID.', 'Visa spelar-ID, spelarnamn och lagnamn för alla spelare, även spelare utan lag. Sortera på spelar-ID.'),
    solution: fb + `SELECT p.player_id, p.full_name, t.team_name
FROM Players AS p
LEFT JOIN Teams AS t ON t.team_id = p.team_id
ORDER BY p.player_id ASC;`, check: 'result' });

  add({ id: 'l4-7', lesson: 'l4', src: 'Scenario 7–8', title: tx('RIGHT JOIN → rewrite as LEFT JOIN', 'RIGHT JOIN → skriv om till LEFT JOIN'),
    task: tx('Given: <code>Players AS p RIGHT JOIN Teams AS t</code> showing team_id, team_name, full_name. Write the SAME result with Teams LEFT JOIN Players. Sort team_id, player_id.', 'Givet: <code>Players AS p RIGHT JOIN Teams AS t</code> som visar team_id, team_name, full_name. Skriv SAMMA resultat med Teams LEFT JOIN Players. Sortera team_id, player_id.'),
    solution: fb + `SELECT t.team_id, t.team_name, p.full_name
FROM Teams AS t
LEFT JOIN Players AS p ON p.team_id = t.team_id
ORDER BY t.team_id ASC, p.player_id ASC;`, check: 'result',
    explain: tx('Keep the selected columns, swap the tables, use LEFT JOIN, keep ON and ORDER BY. Osterang SK gets NULL.', 'Behåll kolumnerna, byt plats på tabellerna, använd LEFT JOIN, behåll ON och sortering. Osterang SK får NULL.') });

  add({ id: 'l4-9', lesson: 'l4', src: 'Scenario 9', title: tx('Registered students with course titles', 'Registrerade studenter med kurstitlar'),
    task: tx('SchoolDB: show student_id, full_name, title for every enrollment. Sort student_id, course_id.', 'SchoolDB: visa student_id, full_name, title för varje registrering. Sortera student_id, course_id.'),
    solution: `SELECT s.student_id, s.full_name, c.title
FROM Students AS s
INNER JOIN Enrollments AS e ON e.student_id = s.student_id
INNER JOIN Courses AS c ON c.course_id = e.course_id
ORDER BY s.student_id ASC, c.course_id ASC;`, check: 'result' });

  add({ id: 'l4-e6', lesson: 'l4', src: 'Exam E6', exam: true, title: tx('E6 · Students on SQL courses', 'E6 · Studenter på SQL-kurser'),
    task: tx('Show student ID, student name and course title for enrollments on courses whose title contains SQL. Sort by student ID, then course ID.', 'Visa student-ID, studentnamn och kurstitel för registreringar på kurser vars titel innehåller SQL. Sortera på student-ID och sedan kurs-ID.'),
    solution: `SELECT s.student_id, s.full_name, c.title
FROM Students AS s
INNER JOIN Enrollments AS e ON e.student_id = s.student_id
INNER JOIN Courses AS c ON c.course_id = e.course_id
WHERE c.title LIKE '%SQL%'
ORDER BY s.student_id ASC, c.course_id ASC;`, check: 'result' });

  add({ id: 'l4-11', lesson: 'l4', src: 'Scenario 11', title: tx('All students, with course where it exists', 'Alla studenter, med kurs där den finns'),
    task: tx('Show student_id, full_name, title for ALL 12 students (students without a course get NULL). Sort student_id, course_id.', 'Visa student_id, full_name, title för ALLA 12 studenter (utan kurs får NULL). Sortera student_id, course_id.'),
    solution: `SELECT s.student_id, s.full_name, c.title
FROM Students AS s
LEFT JOIN Enrollments AS e ON e.student_id = s.student_id
LEFT JOIN Courses AS c ON c.course_id = e.course_id
ORDER BY s.student_id ASC, c.course_id ASC;`, check: 'result',
    explain: tx('BOTH joins must be LEFT. An INNER JOIN to Courses after the LEFT JOIN would remove the NULL rows again.', 'BÅDA kopplingarna måste vara LEFT. En INNER JOIN mot Courses efter LEFT JOIN skulle ta bort NULL-raderna igen.') });

  add({ id: 'l4-e7', lesson: 'l4', src: 'Exam E7 / Q2', exam: true, title: tx('E7 · Students without any enrollment', 'E7 · Studenter utan registrering'),
    task: tx('Show student ID and name for students without any course enrollment.', 'Visa student-ID och studentnamn för studenter utan någon kursregistrering.'),
    solution: `SELECT s.student_id, s.full_name
FROM Students AS s
LEFT JOIN Enrollments AS e ON e.student_id = s.student_id
WHERE e.student_id IS NULL
ORDER BY s.student_id ASC;`, check: 'result',
    explain: tx('Expected: David Ivarsson (8), Noah Lind (11), Ella Malm (12).', 'Förväntat: David Ivarsson (8), Noah Lind (11), Ella Malm (12).') });

  add({ id: 'l4-e8', lesson: 'l4', src: 'Exam E8', exam: true, title: tx('E8 · All courses with possible students', 'E8 · Alla kurser med eventuella studenter'),
    task: tx('Show course ID, course title and student name for ALL courses, also courses without students. Sort by course ID, then student ID.', 'Visa kurs-ID, kurstitel och studentnamn för samtliga kurser, även kurser utan studenter. Sortera på kurs-ID och sedan student-ID.'),
    solution: `SELECT c.course_id, c.title, s.full_name
FROM Courses AS c
LEFT JOIN Enrollments AS e ON e.course_id = c.course_id
LEFT JOIN Students AS s ON s.student_id = e.student_id
ORDER BY c.course_id ASC, s.student_id ASC;`, check: 'result',
    explain: tx('11 rows. DevOps intro (6) gets NULL as student name.', '11 rader. DevOps intro (6) får NULL som studentnamn.') });

  add({ id: 'l4-14', lesson: 'l4', src: 'Scenario 14', title: tx('Courses without enrollments', 'Kurser utan registreringar'),
    task: tx('Show course_id and title for courses with no enrollment.', 'Visa course_id och title för kurser utan registrering.'),
    solution: `SELECT c.course_id, c.title
FROM Courses AS c
LEFT JOIN Enrollments AS e ON e.course_id = c.course_id
WHERE e.course_id IS NULL
ORDER BY c.course_id ASC;`, check: 'result' });

  add({ id: 'l4-15', lesson: 'l4', src: 'Scenario 15', title: tx('All students with their optional profile', 'Alla studenter med eventuell profil'),
    task: tx('Show student_id, full_name and bio for all 12 students.', 'Visa student_id, full_name och bio för alla 12 studenter.'),
    solution: `SELECT s.student_id, s.full_name, p.bio
FROM Students AS s
LEFT JOIN StudentProfiles AS p ON p.student_id = s.student_id
ORDER BY s.student_id ASC;`, check: 'result' });

  add({ id: 'l4-on', lesson: 'l4', src: 'Extra', title: tx('Filter in ON: all teams, only L-names', 'Filter i ON: alla lag, bara L-namn'),
    task: tx('Show team_id, team_name, full_name for ALL four teams, but only players whose name starts with L may match. Sort team_id, player_id.', 'Visa team_id, team_name, full_name för ALLA fyra lag, men bara spelare vars namn börjar med L får matcha. Sortera team_id, player_id.'),
    solution: fb + `SELECT t.team_id, t.team_name, p.full_name
FROM Teams AS t
LEFT JOIN Players AS p
  ON p.team_id = t.team_id
 AND p.full_name LIKE 'L%'
ORDER BY t.team_id ASC, p.player_id ASC;`, check: 'result',
    explain: tx('With the name condition in WHERE only Kustens FK/Liam would remain — the NULL-extended rows of the other teams fail the condition.', 'Med namnkravet i WHERE återstår bara Kustens FK/Liam – de andra lagens NULL-utökade rader klarar inte villkoret.') });

  add({ id: 'l4-s07', lesson: 'l4', src: 'S07', title: tx('The missing technician in the staffing list', 'Den försvunna teknikern i bemanningslistan'),
    task: tx('This query loses technicians:<br><code>SELECT tech.full_name, t.ticket_id FROM Technicians AS tech LEFT JOIN Tickets AS t ON t.technician_id = tech.technician_id WHERE t.status = \'open\';</code><br>Fix it so ALL technicians are shown with their open tickets (NULL if none). Sort technician_id, ticket_id.', 'Frågan tappar tekniker:<br><code>SELECT tech.full_name, t.ticket_id FROM Technicians AS tech LEFT JOIN Tickets AS t ON t.technician_id = tech.technician_id WHERE t.status = \'open\';</code><br>Rätta den så att ALLA tekniker visas med sina öppna ärenden (NULL om inga). Sortera technician_id, ticket_id.'),
    solution: `SELECT tech.full_name, t.ticket_id
FROM Technicians AS tech
LEFT JOIN Tickets AS t
  ON t.technician_id = tech.technician_id
 AND t.status = 'open'
ORDER BY tech.technician_id ASC, t.ticket_id ASC;`, check: 'result',
    explain: tx('Tove has only a closed ticket: with the condition in WHERE her matched (closed) row is removed and she vanishes. Nils has none and gets a NULL row. Adding "OR t.ticket_id IS NULL" saves Nils but NOT Tove (her row is not NULL-extended, it is closed).', 'Tove har bara ett stängt ärende: med villkoret i WHERE tas hennes matchade (stängda) rad bort och hon försvinner. Nils har inga och får en NULL-rad. ”OR t.ticket_id IS NULL” räddar Nils men INTE Tove (hennes rad är inte NULL-utökad, den är stängd).') });

  add({ id: 'l4-s08', lesson: 'l4', src: 'S08', title: tx('Support card with optional assignment', 'Supportkort med frivillig tilldelning'),
    task: tx('For every ticket show ticket_id, summary, device_name and assigned_to (technician name, or the text <code>Ej tilldelad</code>). INNER JOIN Devices, LEFT JOIN Technicians, COALESCE. Sort ticket_id.', 'För varje ärende visa ticket_id, summary, device_name och assigned_to (teknikerns namn, eller texten <code>Ej tilldelad</code>). INNER JOIN Devices, LEFT JOIN Technicians, COALESCE. Sortera ticket_id.'),
    solution: `SELECT t.ticket_id, t.summary, d.device_name,
       COALESCE(tech.full_name, 'Ej tilldelad') AS assigned_to
FROM Tickets AS t
INNER JOIN Devices AS d ON d.device_id = t.device_id
LEFT JOIN Technicians AS tech ON tech.technician_id = t.technician_id
ORDER BY t.ticket_id ASC;`, check: 'result',
    explain: tx('INNER JOIN to Technicians would drop tickets 9 and 10 (unassigned) — incomplete cards.', 'INNER JOIN mot Technicians skulle tappa ärende 9 och 10 (otilldelade) – ofullständiga kort.') });

  add({ id: 'l4-b07', lesson: 'l4', src: 'B07', kind: 'blanks', title: tx('Inventory with or without tickets', 'Inventarielista med eller utan ärenden'),
    task: tx('All devices with their possible tickets. Tickets on the left, Devices on the right, no WHERE. Which ticket_id does router NW002 show? (NULL)', 'Alla enheter med eventuella ärenden. Tickets till vänster, Devices till höger, inget WHERE. Vilken ticket_id visas för routern NW002? (NULL)'),
    template: `SELECT d.asset_tag, t.ticket_id
FROM Tickets AS t
[1] JOIN Devices AS d ON t.[2] = d.[3]
ORDER BY d.device_id ASC, t.ticket_id ASC;`,
    answers: { 1: ['RIGHT', 'RIGHT OUTER'], 2: ['device_id'], 3: ['device_id'] } });

  add({ id: 'l4-b08', lesson: 'l4', src: 'B08', kind: 'blanks', title: tx('Each device type only once', 'Varje enhetstyp bara en gång'),
    task: tx('List type names that have at least one open ticket, without repeated names.', 'Lista namnen på enhetstyper med minst ett öppet ärende, utan upprepade namn.'),
    template: `SELECT [1] dt.type_name
FROM DeviceTypes AS dt
INNER JOIN Devices AS d ON d.type_id = dt.type_id
INNER JOIN Tickets AS t ON t.device_id = d.device_id
[2] t.status = 'open'
ORDER BY dt.type_name [3];`,
    answers: { 1: ['DISTINCT'], 2: ['WHERE'], 3: ['ASC'] },
    explain: tx('Several matching tickets per type would otherwise repeat the name — the JOIN produces one row per ticket.', 'Flera matchande ärenden per typ skulle annars upprepa namnet – JOIN ger en rad per ärende.') });

  // ======================= LESSON 5 =======================
  add({ id: 'l5-1', lesson: 'l5', src: 'Scenario 1', title: tx('Count players three ways', 'Räkna spelare på tre sätt'),
    task: tx('In one row: player_count (all players), players_with_team, represented_teams.', 'På en rad: player_count (alla), players_with_team, represented_teams.'),
    solution: fb + `SELECT COUNT(*) AS player_count,
       COUNT(p.team_id) AS players_with_team,
       COUNT(DISTINCT p.team_id) AS represented_teams
FROM Players AS p;`, check: 'result' });

  add({ id: 'l5-3', lesson: 'l5', src: 'Scenario 3', title: tx('Goals per player (with stats)', 'Mål per spelare (med statistik)'),
    task: tx('player_id, full_name, total_goals for players that have stats. Most goals first, then player_id.', 'player_id, full_name, total_goals för spelare med statistik. Flest mål först, sedan player_id.'),
    solution: fb + `SELECT p.player_id, p.full_name, SUM(ps.goals) AS total_goals
FROM Players AS p
INNER JOIN PlayerMatchStats AS ps ON ps.player_id = p.player_id
GROUP BY p.player_id, p.full_name
ORDER BY total_goals DESC, p.player_id ASC;`, check: 'result' });

  add({ id: 'l5-4', lesson: 'l5', src: 'Scenario 4', title: tx('All six players: appearances and goals', 'Alla sex spelare: deltaganden och mål'),
    task: tx('player_id, full_name, appearances, total_goals (0 instead of NULL) for ALL players. Sort player_id.', 'player_id, full_name, appearances, total_goals (0 i stället för NULL) för ALLA spelare. Sortera player_id.'),
    hint: tx('LEFT JOIN, COUNT a column from the stats table, COALESCE(SUM(...), 0).', 'LEFT JOIN, COUNT på en kolumn i statistiktabellen, COALESCE(SUM(...), 0).'),
    solution: fb + `SELECT p.player_id, p.full_name,
       COUNT(ps.match_id) AS appearances,
       COALESCE(SUM(ps.goals), 0) AS total_goals
FROM Players AS p
LEFT JOIN PlayerMatchStats AS ps ON ps.player_id = p.player_id
GROUP BY p.player_id, p.full_name
ORDER BY p.player_id ASC;`, check: 'result' });

  add({ id: 'l5-6', lesson: 'l5', src: 'Scenario 6', title: tx('Goals per team, also empty teams', 'Mål per lag, även tomma lag'),
    task: tx('team_id, team_name, total_goals for all four teams (0 where none). Sort team_id.', 'team_id, team_name, total_goals för alla fyra lag (0 där inga). Sortera team_id.'),
    solution: fb + `SELECT t.team_id, t.team_name, COALESCE(SUM(ps.goals), 0) AS total_goals
FROM Teams AS t
LEFT JOIN Players AS p ON p.team_id = t.team_id
LEFT JOIN PlayerMatchStats AS ps ON ps.player_id = p.player_id
GROUP BY t.team_id, t.team_name
ORDER BY t.team_id ASC;`, check: 'result' });

  add({ id: 'l5-7', lesson: 'l5', src: 'Scenario 7', title: tx('Teams with more than five goals', 'Lag med fler än fem mål'),
    task: tx('Same report, but only teams with more than 5 goals.', 'Samma rapport men bara lag med fler än 5 mål.'),
    solution: fb + `SELECT t.team_id, t.team_name, COALESCE(SUM(ps.goals), 0) AS total_goals
FROM Teams AS t
LEFT JOIN Players AS p ON p.team_id = t.team_id
LEFT JOIN PlayerMatchStats AS ps ON ps.player_id = p.player_id
GROUP BY t.team_id, t.team_name
HAVING COALESCE(SUM(ps.goals), 0) > 5
ORDER BY t.team_id ASC;`, check: 'result' });

  add({ id: 'l5-9', lesson: 'l5', src: 'Scenario 8–9', title: tx('November players with more than two goals', 'Novemberspelare med fler än två mål'),
    task: tx('For matches in November 2026 only: player_id and november_goals per player, only players with more than 2 goals. Sort player_id.', 'Bara matcher i november 2026: player_id och november_goals per spelare, bara spelare med fler än 2 mål. Sortera player_id.'),
    hint: tx('Date range in WHERE (rows), goal limit in HAVING (groups). Half-open interval.', 'Datumurval i WHERE (rader), målgräns i HAVING (grupper). Halvöppet intervall.'),
    solution: fb + `SELECT ps.player_id, SUM(ps.goals) AS november_goals
FROM PlayerMatchStats AS ps
INNER JOIN Matches AS m ON m.match_id = ps.match_id
WHERE m.played_on >= '2026-11-01' AND m.played_on < '2026-12-01'
GROUP BY ps.player_id
HAVING SUM(ps.goals) > 2
ORDER BY ps.player_id ASC;`, check: 'result' });

  add({ id: 'l5-10', lesson: 'l5', src: 'Scenario 10', title: tx('Goal category with CASE', 'Målkategori med CASE'),
    task: tx('For every stats row: match_id, player_id, goals and goal_category: \'Inga mal\' (0), \'Ett mal\' (1), otherwise \'Flera mal\'. Sort match_id, player_id.', 'För varje statistikrad: match_id, player_id, goals och goal_category: \'Inga mal\' (0), \'Ett mal\' (1), annars \'Flera mal\'. Sortera match_id, player_id.'),
    solution: fb + `SELECT ps.match_id, ps.player_id, ps.goals,
       CASE WHEN ps.goals = 0 THEN 'Inga mal'
            WHEN ps.goals = 1 THEN 'Ett mal'
            ELSE 'Flera mal'
       END AS goal_category
FROM PlayerMatchStats AS ps
ORDER BY ps.match_id ASC, ps.player_id ASC;`, check: 'result' });

  add({ id: 'l5-11', lesson: 'l5', src: 'Scenario 11', title: tx('How often did each player score?', 'Hur ofta gjorde varje spelare mål?'),
    task: tx('player_id and scoring_appearances (number of matches with at least one goal). Sort player_id.', 'player_id och scoring_appearances (antal matcher med minst ett mål). Sortera player_id.'),
    solution: fb + `SELECT ps.player_id,
       SUM(CASE WHEN ps.goals > 0 THEN 1 ELSE 0 END) AS scoring_appearances
FROM PlayerMatchStats AS ps
GROUP BY ps.player_id
ORDER BY ps.player_id ASC;`, check: 'result' });

  add({ id: 'l5-12', lesson: 'l5', src: 'Scenario 12', title: tx('Goals per year and month', 'Mål per år och månad'),
    task: tx('month_key (format YYYY-MM) and total_goals. Sort month_key.', 'month_key (format ÅÅÅÅ-MM) och total_goals. Sortera month_key.'),
    solution: fb + `SELECT DATE_FORMAT(m.played_on, '%Y-%m') AS month_key,
       SUM(ps.goals) AS total_goals
FROM Matches AS m
INNER JOIN PlayerMatchStats AS ps ON ps.match_id = m.match_id
GROUP BY DATE_FORMAT(m.played_on, '%Y-%m')
ORDER BY month_key ASC;`, check: 'result' });

  add({ id: 'l5-13', lesson: 'l5', src: 'Scenario 13', title: tx('Stats rows above the average', 'Statistikposter över medelvärdet'),
    task: tx('match_id, player_id, goals for rows with more goals than the average of all rows. Sort match_id, player_id.', 'match_id, player_id, goals för rader med fler mål än genomsnittet av alla rader. Sortera match_id, player_id.'),
    solution: fb + `SELECT ps.match_id, ps.player_id, ps.goals
FROM PlayerMatchStats AS ps
WHERE ps.goals > (SELECT AVG(ps2.goals) FROM PlayerMatchStats AS ps2)
ORDER BY ps.match_id ASC, ps.player_id ASC;`, check: 'result' });

  add({ id: 'l5-14', lesson: 'l5', src: 'Scenario 14', title: tx('Players with ≥ 2 goals in some match (IN)', 'Spelare med ≥ 2 mål i någon match (IN)'),
    task: tx('player_id, full_name — each player once. Use IN with a subquery.', 'player_id, full_name – varje spelare en gång. Använd IN med subquery.'),
    solution: fb + `SELECT p.player_id, p.full_name
FROM Players AS p
WHERE p.player_id IN (SELECT ps.player_id FROM PlayerMatchStats AS ps WHERE ps.goals >= 2)
ORDER BY p.player_id ASC;`, check: 'result' });

  add({ id: 'l5-ne', lesson: 'l5', src: 'Extra', title: tx('Players without stats (NOT EXISTS)', 'Spelare utan statistik (NOT EXISTS)'),
    task: tx('player_id, full_name for players with no stats row. Use NOT EXISTS.', 'player_id, full_name för spelare utan statistikrad. Använd NOT EXISTS.'),
    solution: fb + `SELECT p.player_id, p.full_name
FROM Players AS p
WHERE NOT EXISTS (SELECT 1 FROM PlayerMatchStats AS ps WHERE ps.player_id = p.player_id)
ORDER BY p.player_id ASC;`, check: 'result' });

  add({ id: 'l5-15', lesson: 'l5', src: 'Scenario 15', title: tx('Team size with OVER', 'Lagstorlek med OVER'),
    task: tx('For players WITH a team: player_id, full_name, team_id and team_player_count (number of players in the same team) — keep one row per player. Sort team_id, player_id.', 'För spelare MED lag: player_id, full_name, team_id och team_player_count (antal spelare i samma lag) – behåll en rad per spelare. Sortera team_id, player_id.'),
    solution: fb + `SELECT p.player_id, p.full_name, p.team_id,
       COUNT(*) OVER (PARTITION BY p.team_id) AS team_player_count
FROM Players AS p
WHERE p.team_id IS NOT NULL
ORDER BY p.team_id ASC, p.player_id ASC;`, check: 'result' });

  add({ id: 'l5-s09', lesson: 'l5', src: 'S09', title: tx('Daily report for the support meeting', 'Dagrapporten till supportmötet'),
    task: tx('Tickets created 1–8 Dec 2026: one row per creation date with created_date, total_tickets, still_open (status open now). Lower limit included, upper excluded (2026-12-09 00:00:00). Only days with at least two tickets. Sort date.', 'Ärenden skapade 1–8 dec 2026: en rad per skapandedatum med created_date, total_tickets, still_open (status open nu). Nedre gräns inkluderad, övre exkluderad (2026-12-09 00:00:00). Bara dagar med minst två ärenden. Sortera datum.'),
    solution: `SELECT DATE(t.created_at) AS created_date,
       COUNT(*) AS total_tickets,
       SUM(CASE WHEN t.status = 'open' THEN 1 ELSE 0 END) AS still_open
FROM Tickets AS t
WHERE t.created_at >= '2026-12-01 00:00:00'
  AND t.created_at <  '2026-12-09 00:00:00'
GROUP BY DATE(t.created_at)
HAVING COUNT(*) >= 2
ORDER BY created_date ASC;`, check: 'result' });

  add({ id: 'l5-s10', lesson: 'l5', src: 'S10', title: tx('Average without losing the ticket rows', 'Medelvärde utan att förlora ärenderaderna'),
    task: tx('Closed tickets WITH a technician: ticket_id, technician_id, minutes_to_close (TIMESTAMPDIFF MINUTE) and technician_average = AVG over the same technician (window function). Sort technician_id, ticket_id.', 'Stängda ärenden MED tekniker: ticket_id, technician_id, minutes_to_close (TIMESTAMPDIFF MINUTE) och technician_average = AVG över samma tekniker (fönsterfunktion). Sortera technician_id, ticket_id.'),
    solution: `SELECT t.ticket_id, t.technician_id,
       TIMESTAMPDIFF(MINUTE, t.created_at, t.closed_at) AS minutes_to_close,
       AVG(TIMESTAMPDIFF(MINUTE, t.created_at, t.closed_at))
           OVER (PARTITION BY t.technician_id) AS technician_average
FROM Tickets AS t
WHERE t.status = 'closed' AND t.technician_id IS NOT NULL
ORDER BY t.technician_id ASC, t.ticket_id ASC;`, check: 'result',
    explain: tx('GROUP BY would give one row per technician (3 rows); OVER keeps every ticket (4 rows) and still shows the average next to it.', 'GROUP BY ger en rad per tekniker (3 rader); OVER behåller varje ärende (4 rader) och visar ändå snittet bredvid.') });

  add({ id: 'l5-b09', lesson: 'l5', src: 'B09', kind: 'blanks', title: tx('Tickets older than seven days', 'Ärenden äldre än sju dygn'),
    task: tx('Fixed control time 2026-12-10 00:00:00. Open tickets created strictly before seven days earlier; age_days = difference of the date parts.', 'Fast kontrolltid 2026-12-10 00:00:00. Öppna ärenden skapade strikt före sju dygn tidigare; age_days = skillnad mellan datumdelarna.'),
    template: `SELECT t.ticket_id,
  [1]('2026-12-10', t.created_at) AS age_days
FROM Tickets AS t
WHERE t.status = 'open'
  AND t.created_at < [2]('2026-12-10 00:00:00', INTERVAL 7 [3])
ORDER BY t.ticket_id ASC;`,
    answers: { 1: ['DATEDIFF'], 2: ['DATE_SUB', 'SUBDATE'], 3: ['DAY'] } });

  add({ id: 'l5-b10', lesson: 'l5', src: 'B10', kind: 'blanks', title: tx('More expensive than its own type\'s average', 'Dyrare än den egna typens snitt'),
    task: tx('Devices whose price is higher than the average of their own type (correlated subquery).', 'Enheter vars pris är högre än genomsnittet för deras egen typ (korrelerad subquery).'),
    template: `SELECT d.device_id, d.device_name, d.purchase_price
FROM Devices AS d
WHERE d.purchase_price [1] (
  SELECT [2](d2.purchase_price)
  FROM Devices AS d2
  WHERE d2.type_id = [3].type_id
)
ORDER BY d.device_id ASC;`,
    answers: { 1: ['>'], 2: ['AVG'], 3: ['d'] },
    explain: tx('d.type_id refers to the OUTER row, so each device is compared with the average of its own type.', 'd.type_id refererar till den YTTRE raden, så varje enhet jämförs med snittet för sin egen typ.') });

  // ======================= LESSON 6 =======================
  const VIEW = `CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_CourseStatistics AS
SELECT c.course_id AS CourseID, c.title, COUNT(e.student_id) AS student_count
FROM Courses AS c LEFT JOIN Enrollments AS e ON e.course_id = c.course_id
GROUP BY c.course_id, c.title;`;
  add({ id: 'l6-2', lesson: 'l6', src: 'Task 1–2', title: tx('Create v_CourseStatistics', 'Skapa v_CourseStatistics'),
    task: tx('Create the view <code>v_CourseStatistics</code> with CourseID, title, student_count for ALL courses (course 6 must have 0).', 'Skapa vyn <code>v_CourseStatistics</code> med CourseID, title, student_count för ALLA kurser (kurs 6 ska ha 0).'),
    solution: VIEW, check: { verify: 'SELECT v.CourseID, v.title, v.student_count FROM v_CourseStatistics AS v ORDER BY v.CourseID;' } });

  add({ id: 'l6-4', lesson: 'l6', src: 'Task 3–4', setup: VIEW, title: tx('Read the view: at least two students', 'Läs vyn: minst två studenter'),
    task: tx('The view already exists. Show CourseID, title, student_count for courses with at least 2 students, most students first, then CourseID.', 'Vyn finns redan. Visa CourseID, title, student_count för kurser med minst 2 studenter, flest först, sedan CourseID.'),
    solution: `SELECT v.CourseID, v.title, v.student_count
FROM v_CourseStatistics AS v
WHERE v.student_count >= 2
ORDER BY v.student_count DESC, v.CourseID ASC;`, check: 'result' });

  add({ id: 'l6-5', lesson: 'l6', src: 'Task 5', title: tx('Course count as a CTE', 'Kursräkningen som CTE'),
    task: tx('Write the course count as a CTE named CourseCounts and select courses with student_count ≥ 2, sorted CourseID.', 'Skriv kursräkningen som en CTE med namnet CourseCounts och välj kurser med student_count ≥ 2, sorterat på CourseID.'),
    solution: `WITH CourseCounts AS (
    SELECT c.course_id AS CourseID, c.title, COUNT(e.student_id) AS student_count
    FROM Courses AS c
    LEFT JOIN Enrollments AS e ON e.course_id = c.course_id
    GROUP BY c.course_id, c.title
)
SELECT cc.CourseID, cc.title, cc.student_count
FROM CourseCounts AS cc
WHERE cc.student_count >= 2
ORDER BY cc.CourseID ASC;`, check: 'result' });

  add({ id: 'l6-7', lesson: 'l6', src: 'Task 7', setup: VIEW, title: tx('Courses above the course average', 'Kurser över kursmedel'),
    task: tx('Using a CTE on the view: courses with more students than the average course. Sort CourseID.', 'Med en CTE på vyn: kurser med fler studenter än kursmedel. Sortera CourseID.'),
    solution: `WITH CourseCounts AS (
    SELECT v.CourseID, v.title, v.student_count FROM v_CourseStatistics AS v
)
SELECT cc.CourseID, cc.title, cc.student_count
FROM CourseCounts AS cc
WHERE cc.student_count > (SELECT AVG(cc2.student_count) FROM CourseCounts AS cc2)
ORDER BY cc.CourseID ASC;`, check: 'result' });

  add({ id: 'l6-8', lesson: 'l6', src: 'Task 8–9', title: tx('Procedure p_GetCourse', 'Proceduren p_GetCourse'),
    task: tx('Create <code>p_GetCourse(IN p_CourseID INT)</code> returning CourseID (alias), title, starts_on for one course. Then <code>CALL p_GetCourse(2);</code>', 'Skapa <code>p_GetCourse(IN p_CourseID INT)</code> som returnerar CourseID (alias), title, starts_on för en kurs. Kör sedan <code>CALL p_GetCourse(2);</code>'),
    solution: `DELIMITER $$
CREATE PROCEDURE p_GetCourse(IN p_CourseID INT)
SQL SECURITY INVOKER
READS SQL DATA
BEGIN
    SELECT c.course_id AS CourseID, c.title, c.starts_on
    FROM Courses AS c
    WHERE c.course_id = p_CourseID;
END$$
DELIMITER ;

CALL p_GetCourse(2);`,
    check: { verify: 'CALL p_GetCourse(2); CALL p_GetCourse(6); CALL p_GetCourse(999);' } });

  add({ id: 'l6-s11', lesson: 'l6', src: 'S11', title: tx('Dashboard queue view v_OpenQueue', 'Dashboardvyn v_OpenQueue'),
    task: tx('Create <code>v_OpenQueue</code> with ticket_id, asset_tag, location, technician_id, created_at for OPEN tickets only (Devices + Tickets). No ORDER BY in the view.', 'Skapa <code>v_OpenQueue</code> med ticket_id, asset_tag, location, technician_id, created_at för bara ÖPPNA ärenden (Devices + Tickets). Ingen ORDER BY i vyn.'),
    solution: `CREATE VIEW v_OpenQueue AS
SELECT t.ticket_id, d.asset_tag, d.location, t.technician_id, t.created_at
FROM Tickets AS t
INNER JOIN Devices AS d ON d.device_id = t.device_id
WHERE t.status = 'open';

SELECT q.ticket_id, q.asset_tag, q.created_at
FROM v_OpenQueue AS q
WHERE q.location = 'Lab A'
ORDER BY q.created_at ASC, q.ticket_id ASC;`,
    check: { verify: `SELECT q.ticket_id, q.asset_tag, q.location FROM v_OpenQueue AS q WHERE q.location = 'Lab A' ORDER BY q.created_at, q.ticket_id;
UPDATE Tickets SET status = 'closed', closed_at = '2026-12-09 16:00:00' WHERE ticket_id = 1;
SELECT q.ticket_id FROM v_OpenQueue AS q WHERE q.location = 'Lab A' ORDER BY q.created_at, q.ticket_id;` },
    explain: tx('After closing ticket 1, the same view query no longer shows it — the view stores no data, it runs its definition on current data. The app does not need to recreate it.', 'Efter att ärende 1 stängts visar samma vyfråga det inte längre – vyn lagrar inga data utan kör sin definition på aktuell data. Appen behöver inte återskapa den.') });

  add({ id: 'l6-s12', lesson: 'l6', src: 'S12', title: tx('Close a ticket with a procedure', 'Stäng ett ärende med en procedure'),
    task: tx('Create <code>p_CloseTicket(IN p_TicketID INT, IN p_ClosedAt DATETIME)</code>: UPDATE only if the ticket exists, is open and p_ClosedAt is not before created_at; set status and closed_at. Directly after: <code>SELECT ROW_COUNT() AS changed_rows;</code>. Test <code>CALL p_CloseTicket(5, \'2026-12-09 17:00:00\')</code> twice, and with id 999.', 'Skapa <code>p_CloseTicket(IN p_TicketID INT, IN p_ClosedAt DATETIME)</code>: UPDATE bara om ärendet finns, är öppet och p_ClosedAt inte ligger före created_at; sätt status och closed_at. Direkt efter: <code>SELECT ROW_COUNT() AS changed_rows;</code>. Testa <code>CALL p_CloseTicket(5, \'2026-12-09 17:00:00\')</code> två gånger, och med id 999.'),
    solution: `DELIMITER $$
CREATE PROCEDURE p_CloseTicket(IN p_TicketID INT, IN p_ClosedAt DATETIME)
BEGIN
    UPDATE Tickets AS t
    SET t.status = 'closed', t.closed_at = p_ClosedAt
    WHERE t.ticket_id = p_TicketID
      AND t.status = 'open'
      AND p_ClosedAt >= t.created_at;
    SELECT ROW_COUNT() AS changed_rows;
END$$
DELIMITER ;

CALL p_CloseTicket(5, '2026-12-09 17:00:00');
CALL p_CloseTicket(5, '2026-12-09 17:00:00');
CALL p_CloseTicket(999, '2026-12-09 17:00:00');`,
    check: { verify: `CALL p_CloseTicket(5, '2026-12-09 17:00:00');
CALL p_CloseTicket(5, '2026-12-09 17:00:00');
CALL p_CloseTicket(3, '2026-11-01 00:00:00');
SELECT t.ticket_id, t.status, t.closed_at FROM Tickets AS t ORDER BY t.ticket_id;` },
    explain: tx('1 the first time, 0 the second (already closed), 0 for 999. 0 is not an SQL error: the UPDATE ran correctly, it just matched no row — the caller decides what to show.', '1 första gången, 0 andra gången (redan stängt), 0 för 999. 0 är inget SQL-fel: UPDATE kördes korrekt men matchade ingen rad – anroparen bestämmer vad som visas.') });

  add({ id: 'l6-b11', lesson: 'l6', src: 'B11', kind: 'blanks', title: tx('Calculate first, filter afterwards', 'Beräkna först, filtrera sedan'),
    task: tx('Closed tickets that took more than one hour, using a CTE.', 'Stängda ärenden som tog mer än en timme, med en CTE.'),
    template: `[1] Durations AS (
  SELECT t.ticket_id,
    TIMESTAMPDIFF(MINUTE, t.created_at, t.closed_at) AS minutes_to_close
  FROM Tickets AS t WHERE t.status = 'closed'
)
SELECT dur.ticket_id, dur.minutes_to_close
FROM [2] AS dur
WHERE dur.minutes_to_close [3] 60
ORDER BY dur.ticket_id ASC;`,
    answers: { 1: ['WITH'], 2: ['Durations'], 3: ['>'] } });

  add({ id: 'l6-b12', lesson: 'l6', src: 'B12', kind: 'blanks', title: tx('Two statements in one procedure', 'Två kommandon i samma procedure'),
    task: tx('Move a device and return its asset tag and new location. (Then call it yourself: <code>CALL p_MoveDevice(6, \'Lab C\');</code>)', 'Flytta en enhet och returnera inventarienummer och ny plats. (Anropa sedan själv: <code>CALL p_MoveDevice(6, \'Lab C\');</code>)'),
    template: `CREATE PROCEDURE p_MoveDevice(
  [1] p_DeviceID INT, IN p_Location VARCHAR(50)
)
[2]
  UPDATE Devices AS d
  SET d.location = p_Location WHERE d.device_id = p_DeviceID;
  SELECT d.asset_tag, d.location
  FROM Devices AS d WHERE d.device_id = p_DeviceID;
[3];`,
    answers: { 1: ['IN'], 2: ['BEGIN'], 3: ['END'] } });

  add({ id: 'l6-t', lesson: 'l6', kind: 'theory', title: tx('View vs CTE vs procedure', 'Vy, CTE eller procedure'),
    task: tx('Explain: what does a normal view store? How long does a CTE name live? When do you use SELECT and when CALL? What must a client do with a CALL that returns two results?', 'Förklara: vad sparar en vanlig vy? Hur länge finns ett CTE-namn? När används SELECT och när CALL? Vad måste klienten göra med ett CALL som ger två resultat?'),
    model: tx('A view stores only its SELECT <b>definition</b> (no data); reading it runs the definition on current data. A CTE name exists only inside the <b>one statement</b> that defines it. SELECT reads tables/views/CTEs; CALL runs a stored procedure (a program with parameters, possibly several statements). The client must read <b>all</b> result sets (e.g. loop with nextset()/stored_results() in Python) before sending the next query.',
             'En vy sparar bara sin SELECT-<b>definition</b> (inga data); läsning kör definitionen på aktuell data. Ett CTE-namn finns bara i <b>den sats</b> som definierar det. SELECT läser tabeller/vyer/CTE; CALL kör en lagrad procedure (ett program med parametrar, ev. flera satser). Klienten måste läsa <b>alla</b> resultatuppsättningar (t.ex. loopa med nextset()/stored_results() i Python) innan nästa fråga skickas.') });

  // ======================= LESSON 7 =======================
  add({ id: 'l7-tx', lesson: 'l7', src: 'Bank', title: tx('Transfer 125.00 in a transaction', 'För över 125,00 i en transaktion'),
    task: tx('BankDB: move 125.00 from account 1 to account 2 inside ONE transaction and save it.', 'BankDB: flytta 125,00 från konto 1 till konto 2 i EN transaktion och spara den.'),
    solution: `USE BankDB;
START TRANSACTION;
UPDATE Accounts AS a SET a.balance = a.balance - 125.00 WHERE a.account_id = 1;
UPDATE Accounts AS a SET a.balance = a.balance + 125.00 WHERE a.account_id = 2;
COMMIT;`,
    check: { verify: 'SELECT a.account_id, a.balance FROM Accounts AS a ORDER BY a.account_id; SELECT SUM(balance) FROM Accounts;' } });

  add({ id: 'l7-rb', lesson: 'l7', src: 'Task 9', title: tx('Your own ROLLBACK test', 'Ett eget ROLLBACK-test'),
    task: tx('Start a transaction, take 25.00 from account 1, read the balances (inside the transaction), then ROLLBACK and read again. The final state must equal the start.', 'Starta en transaktion, dra 25,00 från konto 1, läs saldona (inne i transaktionen), gör ROLLBACK och läs igen. Slutläget ska vara som startläget.'),
    solution: `START TRANSACTION;
UPDATE Accounts AS a SET a.balance = a.balance - 25.00 WHERE a.account_id = 1;
SELECT a.account_id, a.balance FROM Accounts AS a ORDER BY a.account_id ASC;
ROLLBACK;
SELECT a.account_id, a.balance FROM Accounts AS a ORDER BY a.account_id ASC;`,
    check: { verify: 'SELECT a.account_id, a.balance FROM Accounts AS a ORDER BY a.account_id;' }, mustSee: '975',
    explain: tx('With COMMIT instead of ROLLBACK the 25.00 would have been permanently withdrawn (975.00) — and with no credit the total would no longer be 1500.', 'Med COMMIT i stället för ROLLBACK hade 25,00 dragits permanent (975,00) – och utan kreditering vore totalen inte längre 1500.') });

  add({ id: 'l7-s14sql', lesson: 'l7', src: 'S14 (SQL)', title: tx('Assignment + event log together', 'Tilldelning och händelselogg tillsammans'),
    task: tx('SupportStudyDB: in one transaction, give ticket 9 to technician 4 ONLY if it is open and unassigned, and write a TicketEvents row (ticket 9, message \'Nils tog arendet\', created_at \'2026-12-09 12:00:00\'). Commit.', 'SupportStudyDB: i en transaktion, ge ärende 9 till tekniker 4 BARA om det är öppet och otilldelat, och skriv en TicketEvents-rad (ärende 9, meddelande \'Nils tog arendet\', created_at \'2026-12-09 12:00:00\'). Gör COMMIT.'),
    solution: `START TRANSACTION;
UPDATE Tickets AS t SET t.technician_id = 4
WHERE t.ticket_id = 9 AND t.status = 'open' AND t.technician_id IS NULL;
INSERT INTO TicketEvents (ticket_id, message, created_at)
VALUES (9, 'Nils tog arendet', '2026-12-09 12:00:00');
COMMIT;`,
    check: { verify: 'SELECT t.ticket_id, t.technician_id FROM Tickets AS t WHERE t.ticket_id = 9; SELECT ev.ticket_id, ev.message FROM TicketEvents AS ev;' },
    explain: tx('In Python you check cur.rowcount after the UPDATE: if it is 0, roll back and do NOT write the event (see S14 model answer).', 'I Python kontrollerar du cur.rowcount efter UPDATE: är den 0, gör rollback och skriv INTE händelsen (se S14-modellsvaret).') });

  add({ id: 'l7-b13', lesson: 'l7', src: 'B13', kind: 'blanks', title: tx('Read several rows and close the cursor', 'Läs flera rader och stäng cursorn'),
    task: tx('Return a list of dictionaries, one per open queue item, and always close the cursor. Keep the connection open for the caller.', 'Returnera en lista av dictionaries, en per öppen köpost, och stäng alltid cursorn. Behåll anslutningen öppen för anroparen.'),
    template: `def read_queue(cnx):
    cur = cnx.cursor([1]=True)
    try:
        cur.execute(
            "SELECT t.ticket_id, t.summary FROM Tickets AS t "
            "WHERE t.status = 'open' ORDER BY t.ticket_id ASC"
        )
        return cur.[2]()
    finally:
        cur.[3]()`,
    answers: { 1: ['dictionary'], 2: ['fetchall'], 3: ['close'] },
    explain: tx('fetchone() returns only one row; the whole queue needs fetchall(). dictionary=True decides the row FORMAT, fetchall decides HOW MANY rows.', 'fetchone() ger bara en rad; hela kön kräver fetchall(). dictionary=True avgör rad<b>formatet</b>, fetchall avgör <b>hur många</b> rader.') });

  add({ id: 'l7-b14', lesson: 'l7', src: 'B14', kind: 'blanks', title: tx('No hit is an application decision', 'Ingen träff är ett applikationsbeslut'),
    task: tx('Save only when exactly one row was assigned.', 'Spara bara när exakt en rad tilldelats.'),
    template: `cnx.start_transaction()
cur.execute(
    "UPDATE Tickets AS t SET t.technician_id = %s "
    "WHERE t.ticket_id = %s AND t.status = 'open' "
    "AND t.technician_id IS NULL",
    (1, ticket_id),
)
if cur.[1] != 1:
    cnx.[2]()
    outcome = "Ingen tilldelning"
else:
    cnx.[3]()
    outcome = "Tilldelad"`,
    answers: { 1: ['rowcount'], 2: ['rollback'], 3: ['commit'] },
    explain: tx('ticket 9 → "Tilldelad" (open and unassigned). 999 → "Ingen tilldelning": the UPDATE runs without SQL error but matches 0 rows.', 'ärende 9 → ”Tilldelad” (öppet och otilldelat). 999 → ”Ingen tilldelning”: UPDATE körs utan SQL-fel men matchar 0 rader.') });

  add({ id: 'l7-s13', lesson: 'l7', src: 'S13', kind: 'theory', title: tx('Search filter + sorting from a web form (Python)', 'Sökfilter och sortering från webbformulär (Python)'),
    task: tx('Write <code>search_devices(cnx, min_price, max_price, sort_key)</code>: device_id, device_name, purchase_price within the inclusive price range; sort_key "name" or "price" (ascending, then device_id). Bind prices as parameters, choose the column from a hard-coded allow-list, reject other keys, always close the cursor.', 'Skriv <code>search_devices(cnx, min_price, max_price, sort_key)</code>: device_id, device_name, purchase_price inom det inkluderande prisintervallet; sort_key ”name” eller ”price” (stigande, sedan device_id). Bind priser som parametrar, välj kolumn från en hårdkodad lista, avvisa andra nycklar, stäng alltid cursorn.'),
    model: { en: `<pre class="code">SORT_COLUMNS = {"name": "d.device_name", "price": "d.purchase_price"}

def search_devices(cnx, min_price, max_price, sort_key):
    if sort_key not in SORT_COLUMNS:          # reject e.g. "price; DROP TABLE Devices"
        raise ValueError("Invalid sort key")
    order_col = SORT_COLUMNS[sort_key]        # identifier comes from OUR constant, not the user
    sql = ("SELECT d.device_id, d.device_name, d.purchase_price "
           "FROM Devices AS d "
           "WHERE d.purchase_price BETWEEN %s AND %s "
           f"ORDER BY {order_col} ASC, d.device_id ASC")
    cur = cnx.cursor(dictionary=True)
    try:
        cur.execute(sql, (min_price, max_price))   # VALUES bound as parameters
        return cur.fetchall()
    finally:
        cur.close()                                 # the owner of cnx closes the connection</pre>Why different? A parameter can only stand for a <b>value</b>; a column name is part of the SQL <b>structure</b>, so it must come from a fixed allow-list. Test 7000–12000 with "price" → Epson 6500 excluded, HP EliteBook 7000, Lenovo 9500, Dell 12000.`,
      sv: `<pre class="code">SORT_COLUMNS = {"name": "d.device_name", "price": "d.purchase_price"}

def search_devices(cnx, min_price, max_price, sort_key):
    if sort_key not in SORT_COLUMNS:          # avvisa t.ex. "price; DROP TABLE Devices"
        raise ValueError("Otillåten sorteringsnyckel")
    order_col = SORT_COLUMNS[sort_key]        # identifieraren kommer från VÅR konstant
    sql = ("SELECT d.device_id, d.device_name, d.purchase_price "
           "FROM Devices AS d "
           "WHERE d.purchase_price BETWEEN %s AND %s "
           f"ORDER BY {order_col} ASC, d.device_id ASC")
    cur = cnx.cursor(dictionary=True)
    try:
        cur.execute(sql, (min_price, max_price))   # VÄRDEN binds som parametrar
        return cur.fetchall()
    finally:
        cur.close()                                 # ägaren av cnx stänger anslutningen</pre>Varför olika? En parameter kan bara stå för ett <b>värde</b>; ett kolumnnamn är del av SQL-<b>strukturen</b> och måste komma från en fast lista. Test 7000–12000 med ”price” → Epson 6500 utesluts, HP EliteBook 7000, Lenovo 9500, Dell 12000.` } });

  add({ id: 'l7-s14', lesson: 'l7', src: 'S14', kind: 'theory', title: tx('assign_ticket in Python with a transaction', 'assign_ticket i Python med transaktion'),
    task: tx('Write <code>assign_ticket(cnx, ticket_id, technician_id, message)</code>: conditional UPDATE (open + unassigned), check rowcount, insert TicketEvents, COMMIT; ROLLBACK on any error; do not close the caller\'s connection.', 'Skriv <code>assign_ticket(cnx, ticket_id, technician_id, message)</code>: villkorad UPDATE (öppet + otilldelat), kontrollera rowcount, INSERT i TicketEvents, COMMIT; ROLLBACK vid fel; stäng inte anroparens anslutning.'),
    model: { en: `<pre class="code">def assign_ticket(cnx, ticket_id, technician_id, message):
    cur = cnx.cursor()
    try:
        cnx.start_transaction()
        cur.execute(
            "UPDATE Tickets AS t SET t.technician_id = %s "
            "WHERE t.ticket_id = %s AND t.status = 'open' AND t.technician_id IS NULL",
            (technician_id, ticket_id))
        if cur.rowcount != 1:                 # already taken / closed / missing
            cnx.rollback()
            return False
        cur.execute(
            "INSERT INTO TicketEvents (ticket_id, message) VALUES (%s, %s)",
            (ticket_id, message))              # message=None -> NOT NULL error
        cnx.commit()                          # both succeeded -> save both
        return True
    except Exception:
        cnx.rollback()                        # the assignment is undone too
        raise
    finally:
        cur.close()</pre>Test: ticket 9, technician 4, message=None → error in the INSERT → rollback → ticket 9 is still unassigned and no event. Valid text → assigned + 1 event. Taking it again → rowcount 0 → False, no new event.`,
      sv: `<pre class="code">def assign_ticket(cnx, ticket_id, technician_id, message):
    cur = cnx.cursor()
    try:
        cnx.start_transaction()
        cur.execute(
            "UPDATE Tickets AS t SET t.technician_id = %s "
            "WHERE t.ticket_id = %s AND t.status = 'open' AND t.technician_id IS NULL",
            (technician_id, ticket_id))
        if cur.rowcount != 1:                 # redan tagen / stängd / saknas
            cnx.rollback()
            return False
        cur.execute(
            "INSERT INTO TicketEvents (ticket_id, message) VALUES (%s, %s)",
            (ticket_id, message))              # message=None -> NOT NULL-fel
        cnx.commit()                          # båda lyckades -> spara båda
        return True
    except Exception:
        cnx.rollback()                        # tilldelningen ångras också
        raise
    finally:
        cur.close()</pre>Test: ärende 9, tekniker 4, message=None → fel i INSERT → rollback → ärende 9 fortfarande otilldelat och ingen händelse. Giltig text → tilldelat + 1 händelse. Ta det igen → rowcount 0 → False, ingen ny händelse.` } });

  add({ id: 'l7-t', lesson: 'l7', kind: 'theory', title: tx('Explain %s, try/except and the bank transaction', 'Förklara %s, try/except och banktransaktionen'),
    task: tx('a) What does %s mean in Connector/Python? b) Why is a plain try/except without ROLLBACK not enough? c) Why are the bank\'s two UPDATEs in the same transaction? d) How do you check what was really saved?', 'a) Vad betyder %s i Connector/Python? b) Varför räcker inte try/except utan ROLLBACK? c) Varför ligger bankens två UPDATE i samma transaktion? d) Hur kontrollerar du vad som verkligen sparats?'),
    model: tx('a) A placeholder for a <b>value</b> sent separately (parameter binding) — any type, never quoted. b) Catching the error does not undo the debit already executed; the transaction stays open with half the change — ROLLBACK restores the state. c) Atomicity: debit and credit must succeed together or not at all, so money never disappears or is created. d) Run a new SELECT (ideally from a new connection) after COMMIT/ROLLBACK and compare balances and the total (1500.00).',
             'a) En platshållare för ett <b>värde</b> som skickas separat (parameterbindning) – alla typer, aldrig citerad. b) Att fånga felet ångrar inte den redan körda debiteringen; transaktionen står öppen med halva ändringen – ROLLBACK återställer läget. c) Atomicitet: debitering och kreditering ska lyckas tillsammans eller inte alls, så pengar aldrig försvinner eller skapas. d) Kör en ny SELECT (helst från ny anslutning) efter COMMIT/ROLLBACK och jämför saldon och totalen (1500,00).') });

  // ======================= LESSON 8 =======================
  add({ id: 'l8-idx', lesson: 'l8', title: tx('Create an index and compare the plan', 'Skapa ett index och jämför planen'),
    task: tx('Run EXPLAIN for <code>SELECT t.ticket_id FROM Tickets AS t WHERE t.status = \'open\' AND t.created_at &lt; \'2026-12-05\'</code>, create a composite index on (status, created_at), then EXPLAIN again. Which column must be first in the index, and why?', 'Kör EXPLAIN för <code>SELECT t.ticket_id FROM Tickets AS t WHERE t.status = \'open\' AND t.created_at &lt; \'2026-12-05\'</code>, skapa ett sammansatt index på (status, created_at) och kör EXPLAIN igen. Vilken kolumn ska stå först, och varför?'),
    solution: `EXPLAIN SELECT t.ticket_id FROM Tickets AS t
WHERE t.status = 'open' AND t.created_at < '2026-12-05';

CREATE INDEX idx_tickets_status_created ON Tickets (status, created_at);

EXPLAIN SELECT t.ticket_id FROM Tickets AS t
WHERE t.status = 'open' AND t.created_at < '2026-12-05';`,
    model: tx('Before: full scan (SCAN / type ALL). After: SEARCH using the index (type range/ref). status first: the equality column goes first, the range column (created_at) last — leftmost-prefix rule.', 'Före: full scan (SCAN / type ALL). Efter: SEARCH med indexet (type range/ref). status först: likhetskolumnen först, intervallkolumnen (created_at) sist – vänsterprefixregeln.'), kind: 'run' });

  add({ id: 'l8-grant', lesson: 'l8', kind: 'theory', title: tx('An account that may only read one view', 'Ett konto som bara får läsa en vy'),
    task: tx('Write the SQL to create <code>report_reader</code> that can only SELECT from <code>SchoolDB.v_CourseStatistics</code>, show its privileges, and then remove the right again. Why is this safer than giving the app root?', 'Skriv SQL som skapar <code>report_reader</code> som bara får SELECT från <code>SchoolDB.v_CourseStatistics</code>, visa behörigheterna och ta sedan bort rätten igen. Varför är detta säkrare än att ge appen root?'),
    model: { en: `<pre class="code">CREATE USER 'report_reader'@'%' IDENTIFIED BY '&lt;strong password&gt;';
GRANT SELECT ON SchoolDB.v_CourseStatistics TO 'report_reader'@'%';
SHOW GRANTS FOR 'report_reader'@'%';
REVOKE SELECT ON SchoolDB.v_CourseStatistics FROM 'report_reader'@'%';</pre>Least privilege: if the account leaks or an injection bug exists, the attacker can only read course statistics — not change data, read other tables, DROP or create users. (With SQL SECURITY INVOKER the account would also need SELECT on Courses and Enrollments; with DEFINER the view alone is enough.)`,
      sv: `<pre class="code">CREATE USER 'report_reader'@'%' IDENTIFIED BY '&lt;starkt lösenord&gt;';
GRANT SELECT ON SchoolDB.v_CourseStatistics TO 'report_reader'@'%';
SHOW GRANTS FOR 'report_reader'@'%';
REVOKE SELECT ON SchoolDB.v_CourseStatistics FROM 'report_reader'@'%';</pre>Minsta behörighet: om kontot läcker eller en injektionsbugg finns kan angriparen bara läsa kursstatistik – inte ändra data, läsa andra tabeller, köra DROP eller skapa användare. (Med SQL SECURITY INVOKER behöver kontot även SELECT på Courses och Enrollments; med DEFINER räcker vyn.)` } });

  add({ id: 'l8-backup', lesson: 'l8', kind: 'theory', title: tx('Replica vs backup', 'Replik kontra backup'),
    task: tx('A colleague says: "We have a replica, so we don\'t need backups." Answer in 3 sentences.', 'En kollega säger: ”Vi har en replik, så vi behöver ingen backup.” Svara med 3 meningar.'),
    model: tx('A replica copies every change from the primary — including mistakes like an accidental DELETE or DROP — within seconds, so it does not protect against them. A backup (e.g. mysqldump --single-transaction, plus binary logs for point-in-time recovery) lets you go back to an earlier state. And a backup only counts once a restore has actually been tested.',
             'En replik kopierar varje ändring från primären – även misstag som en oavsiktlig DELETE eller DROP – inom sekunder, så den skyddar inte mot dem. En backup (t.ex. mysqldump --single-transaction plus binärloggar för point-in-time recovery) låter dig gå tillbaka till ett tidigare läge. Och en backup räknas först när en återställning faktiskt har testats.') });

  window.WORKSHOPS = W;
})();
