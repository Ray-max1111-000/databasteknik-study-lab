// Lessons 1–4. Content follows the teacher's slides (Databasutbildning_Lektion1–4.pdf).

// ER diagram of SchoolDB (inline SVG, uses currentColor so it works in light and dark mode)
(function () {
  const box = (x, y, w, title, rows) => {
    const h = 36 + rows.length * 20;
    let s = `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="var(--panel)" stroke="var(--accent)" stroke-width="1.5"/>`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="26" rx="8" fill="var(--accent-soft)"/>`;
    s += `<text x="${x + w / 2}" y="${y + 18}" text-anchor="middle" font-weight="700" font-size="13" fill="currentColor">${title}</text>`;
    rows.forEach((r, i) => { s += `<text x="${x + 10}" y="${y + 44 + i * 20}" font-size="12" font-family="monospace" fill="currentColor">${r}</text>`; });
    return s + '</g>';
  };
  const lbl = (x, y, t) => `<text x="${x}" y="${y}" font-size="12" font-weight="700" fill="var(--warn)">${t}</text>`;
  window.SCHOOL_ER_SVG = `<svg viewBox="0 0 760 345" xmlns="http://www.w3.org/2000/svg" style="color:var(--text);font-family:system-ui">
  ${box(20, 190, 170, 'Students', ['PK student_id', 'full_name', 'email', 'started_on'])}
  ${box(290, 190, 180, 'Enrollments', ['PK,FK student_id', 'PK,FK course_id', 'enrolled_on'])}
  ${box(570, 190, 170, 'Courses', ['PK course_id', 'title', 'starts_on', 'FK department_id'])}
  ${box(20, 20, 170, 'StudentProfiles', ['PK,FK student_id', 'bio'])}
  ${box(570, 20, 170, 'Departments', ['PK department_id', 'department_name'])}
  <line x1="190" y1="240" x2="290" y2="240" stroke="currentColor" stroke-width="1.5"/>${lbl(196, 233, '1')}${lbl(258, 233, '0..*')}
  <line x1="470" y1="240" x2="570" y2="240" stroke="currentColor" stroke-width="1.5"/>${lbl(476, 233, '0..*')}${lbl(556, 233, '1')}
  <line x1="105" y1="190" x2="105" y2="96" stroke="currentColor" stroke-width="1.5"/>${lbl(111, 182, '1')}${lbl(111, 112, '0..1')}
  <line x1="655" y1="190" x2="655" y2="96" stroke="currentColor" stroke-width="1.5"/>${lbl(661, 182, '0..*')}${lbl(661, 112, '1')}
  <text x="380" y="332" text-anchor="middle" font-size="12" fill="var(--muted)">Many-to-Many Students ⟷ Courses = two One-to-Many via Enrollments</text>
</svg>`;
})();

window.LESSONS = [
{
  id: 'l1', num: 1, date: '16 nov',
  title: { en: 'Databases, tables & data types', sv: 'Databaser, tabeller och datatyper' },
  intro: { en: 'What a database is, how it differs from a DBMS and a client, SQL vs NoSQL, and how to create your first table with a primary key.',
           sv: 'Vad en databas är, skillnaden mot DBMS och klient, SQL kontra NoSQL och hur du skapar din första tabell med primärnyckel.' },
  goals: {
    en: ['Explain the difference between database, DBMS and client', 'Recognise relational databases and NoSQL', 'Describe table, row, column and data type', 'Create a database and a table with a primary key', 'Connect and read a simple SQL result'],
    sv: ['Förklara skillnaden mellan databas, DBMS och klient', 'Känna igen relationella databaser och NoSQL', 'Beskriva tabell, rad, kolumn och datatyp', 'Skapa databas och tabell med en primärnyckel', 'Ansluta och läsa ett enkelt SQL-resultat']
  },
  sections: [
    { h: { en: 'Database, DBMS and client', sv: 'Databas, DBMS och klient' }, blocks: [
      B.p('Three words that are easy to mix up — and a classic exam question:', 'Tre ord som är lätta att blanda ihop – och en klassisk tentafråga:'),
      B.table({ en: ['Term', 'What it means', 'Our example'], sv: ['Begrepp', 'Vad det betyder', 'Vårt exempel'] }, [
        [{ en: '<b>Database</b>', sv: '<b>Databas</b>' }, { en: 'An organised collection of data', sv: 'En organiserad samling data' }, 'SchoolDB'],
        ['<b>DBMS</b>', { en: 'The software that manages the database (stores, checks rules, handles users & transactions)', sv: 'Programvaran som hanterar databasen (lagrar, kontrollerar regler, hanterar användare och transaktioner)' }, 'MySQL Server 8.4'],
        [{ en: '<b>Client</b>', sv: '<b>Klient</b>' }, { en: 'The tool that sends queries to the server and shows results', sv: 'Verktyget som skickar frågor till servern och visar resultat' }, 'DBeaver / MySQL Workbench / Python'],
      ]),
      B.exam('<b>Quiz trap:</b> "Which one is a DBMS? A) MySQL Server B) SQL C) DBeaver" → <b>A</b>. SQL is a <i>language</i>, DBeaver is a <i>client</i>.',
             '<b>Fälla:</b> ”Vilket är ett DBMS? A) MySQL Server B) SQL C) DBeaver” → <b>A</b>. SQL är ett <i>språk</i>, DBeaver är en <i>klient</i>.'),
      B.p('<b>When is Excel enough?</b> Spreadsheets are great for calculations and manual analysis. A database helps when several systems must share the same data, and the DBMS can enforce data types, permissions and controlled changes. The choice depends on the need, the amount of data and the way of working.',
          '<b>När räcker Excel?</b> Kalkylblad passar för beräkningar och manuell analys. En databas hjälper när flera system ska dela samma data, och DBMS:et kan kontrollera datatyper, rättigheter och ändringar. Valet beror på behovet, datamängden och arbetssättet.'),
    ]},
    { h: { en: 'Forms of data: structured, semi-structured, unstructured', sv: 'Dataformer: strukturerad, semistrukturerad, ostrukturerad' }, blocks: [
      B.table({ en: ['Form', 'Example', 'What we recognise'], sv: ['Form', 'Exempel', 'Vad vi känner igen'] }, [
        [{ en: 'Structured', sv: 'Strukturerad' }, { en: 'Student register in a table', sv: 'Studentregister i tabell' }, { en: 'Fixed columns and data types', sv: 'Bestämda kolumner och datatyper' }],
        [{ en: 'Semi-structured', sv: 'Semistrukturerad' }, { en: 'JSON from an API', sv: 'JSON från ett API' }, { en: 'Fields and structure can vary', sv: 'Fält och struktur kan variera' }],
        [{ en: 'Unstructured', sv: 'Ostrukturerad' }, { en: 'Image, audio, free text', sv: 'Bild, ljud eller fri text' }, { en: 'No common table schema', sv: 'Inget gemensamt tabellschema' }],
      ]),
    ]},
    { h: { en: 'Relational (SQL) vs NoSQL', sv: 'Relationellt (SQL) och NoSQL' }, blocks: [
      B.p('<b>Relational databases</b> organise data in tables with defined columns. <b>SQL</b> = Structured Query Language; used to create structure and read/change data. Examples: MySQL, PostgreSQL, SQL Server, SQLite.',
          '<b>Relationella databaser</b> organiserar data i tabeller med definierade kolumner. <b>SQL</b> = Structured Query Language; används för att skapa struktur och läsa/ändra data. Exempel: MySQL, PostgreSQL, SQL Server, SQLite.'),
      B.p('<b>NoSQL</b> is not one model but several:', '<b>NoSQL</b> är inte en modell utan flera:'),
      B.table({ en: ['Model', 'Example', 'Typical use'], sv: ['Modell', 'Exempel', 'Typisk användning'] }, [
        [{ en: 'Document', sv: 'Dokument' }, 'MongoDB', { en: 'Documents with fields, often JSON-like (e.g. product descriptions with varying properties)', sv: 'Dokument med fält, ofta JSON-liknande (t.ex. produktbeskrivningar med varierande egenskaper)' }],
        [{ en: 'Key–value', sv: 'Nyckel–värde' }, 'Redis', { en: 'Fast access via a known key (e.g. short-lived session/cache data)', sv: 'Snabb åtkomst via känd nyckel (t.ex. kortlivad sessions-/cachedata)' }],
        [{ en: 'Graph', sv: 'Graf' }, 'Neo4j', { en: 'Nodes and connections (e.g. a network of people and their relations)', sv: 'Noder och kopplingar (t.ex. ett nät av personer och deras relationer)' }],
      ]),
      B.exam('Two Mentimeter questions from class: <b>Is NoSQL always unstructured?</b> → No (documents have fields). <b>Is NoSQL always faster than SQL?</b> → No. What decides is <i>the data, the queries and the requirements</i>.',
             'Två Mentimeterfrågor från lektionen: <b>Är NoSQL alltid ostrukturerat?</b> → Nej (dokument har fält). <b>Är NoSQL alltid snabbare än SQL?</b> → Nej. Det som avgör är <i>data, frågor och krav</i>.'),
      B.p('Relational: tables + defined schema; structure can change via schema changes; rules and transactions help keep data correct. NoSQL: depends on the model; support and guarantees vary per product.',
          'Relationellt: tabeller + definierat schema; strukturen kan ändras via schemaändringar; regler och transaktioner hjälper data att vara korrekt. NoSQL: beror på modellen; stöd och garantier varierar per produkt.'),
    ]},
    { h: { en: 'Table, row, column, schema', sv: 'Tabell, rad, kolumn, schema' }, blocks: [
      B.list(['<b>Table</b>: a collection of records of the same kind, e.g. <code>Students</code>.', '<b>Row</b>: one record, e.g. one student.', '<b>Column</b>: one property, e.g. <code>email</code>.', '<b>Schema</b>: the description of the tables and their structure.'],
             ['<b>Tabell</b>: en samling poster av samma slag, t.ex. <code>Students</code>.', '<b>Rad</b>: en post, t.ex. en student.', '<b>Kolumn</b>: en egenskap, t.ex. <code>email</code>.', '<b>Schema</b>: beskrivningen av tabellerna och deras struktur.']),
    ]},
    { h: { en: 'Data types in MySQL', sv: 'Datatyper i MySQL' }, blocks: [
      B.table({ en: ['Type', 'Example', 'Good for'], sv: ['Typ', 'Exempel', 'Passar för'] }, [
        ['<code>INT</code>', '42', { en: 'Whole numbers, e.g. student_id', sv: 'Heltal, t.ex. student_id' }],
        ['<code>VARCHAR(100)</code>', 'Amina Ali', { en: 'Text with at most 100 characters', sv: 'Text med högst 100 tecken' }],
        ['<code>DATE</code>', '2026-11-16', { en: 'Calendar date (no time)', sv: 'Kalenderdatum (utan klockslag)' }],
        ['<code>DATETIME</code>', '2026-12-09 15:00:00', { en: 'Date + time', sv: 'Datum + klockslag' }],
        ['<code>DECIMAL(8,2)</code>', '1499.00', { en: 'Exact numbers with 2 decimals (money!)', sv: 'Exakta tal med två decimaler (pengar!)' }],
        ['<code>TINYINT</code>', '0 / 1', { en: 'Small numbers, flags like active', sv: 'Små tal, flaggor som active' }],
      ]),
      B.tip('<b>Phone numbers and asset tags are TEXT (VARCHAR)</b>, not INT: leading zeros (<code>000042</code>) and characters like <code>+46</code> or <code>LT0042</code> matter, and you never do maths with them. Store money as <b>DECIMAL</b>, never FLOAT (rounding errors).',
            '<b>Telefonnummer och inventarienummer lagras som TEXT (VARCHAR)</b>, inte INT: inledande nollor (<code>000042</code>) och tecken som <code>+46</code> eller <code>LT0042</code> är viktiga, och man räknar aldrig med dem. Lagra pengar som <b>DECIMAL</b>, aldrig FLOAT (avrundningsfel).'),
      B.p('Pair exercise from class — which type fits? Student name → <code>VARCHAR(100)</code>; phone with country code → <code>VARCHAR(20)</code>; start date → <code>DATE</code>; seats in a classroom → <code>INT</code>; course fee in kronor and öre → <code>DECIMAL(8,2)</code>.',
          'Parövning från lektionen – vilken typ passar? Studentens namn → <code>VARCHAR(100)</code>; telefonnummer med landskod → <code>VARCHAR(20)</code>; startdatum → <code>DATE</code>; antal platser i klassrum → <code>INT</code>; kursavgift i kronor och ören → <code>DECIMAL(8,2)</code>.'),
    ]},
    { h: { en: 'PRIMARY KEY and AUTO_INCREMENT', sv: 'PRIMARY KEY och AUTO_INCREMENT' }, blocks: [
      B.list(['<b>PRIMARY KEY</b> identifies each row uniquely.', 'A primary key can be neither <b>NULL</b> nor <b>repeated</b>.', '<b>AUTO_INCREMENT</b> lets MySQL assign the next integer ID.', 'The ID series can get <b>gaps</b> (deleted rows, failed inserts). An ID is <b>not</b> a row position.'],
             ['<b>PRIMARY KEY</b> identifierar varje rad entydigt.', 'Primärnyckeln får varken vara <b>NULL</b> eller <b>upprepas</b>.', '<b>AUTO_INCREMENT</b> låter MySQL tilldela nästa heltals-ID.', 'ID-serien kan få <b>luckor</b> (raderade rader, misslyckade INSERT). ID är <b>ingen</b> radposition.']),
      B.p('Why not use the name as key? Two students can have the same name — that is exactly the question "how do we tell two students with the same name apart?" from lesson 1.',
          'Varför inte namnet som nyckel? Två studenter kan heta likadant – just frågan ”hur skiljer vi två studenter med samma namn åt?” från lektion 1.'),
    ]},
    { h: { en: 'CREATE DATABASE, CREATE TABLE, DESCRIBE', sv: 'CREATE DATABASE, CREATE TABLE, DESCRIBE' }, blocks: [
      B.p('SQL verbs in this course: <b>CREATE</b> creates structure · <b>USE</b> selects database · <b>INSERT</b> adds rows · <b>SELECT</b> reads.',
          'SQL-verb i kursen: <b>CREATE</b> skapar struktur · <b>USE</b> väljer databas · <b>INSERT</b> lägger till rader · <b>SELECT</b> läser.'),
      B.code(`CREATE DATABASE IF NOT EXISTS SchoolDB;
USE SchoolDB;

CREATE TABLE IF NOT EXISTS Students (
    student_id INT NOT NULL AUTO_INCREMENT,
    full_name  VARCHAR(100) NOT NULL,
    email      VARCHAR(255),          -- allows NULL
    started_on DATE NOT NULL,
    PRIMARY KEY (student_id)
);`),
      B.table({ en: ['Part', 'Meaning'], sv: ['Del', 'Betydelse'] }, [
        ['<code>student_id INT</code>', { en: 'An integer ID column', sv: 'En kolumn för heltals-ID' }],
        ['<code>NOT NULL</code>', { en: 'A value must exist', sv: 'Ett värde måste finnas' }],
        ['<code>AUTO_INCREMENT</code>', { en: 'MySQL can generate the next ID', sv: 'MySQL kan generera nästa ID' }],
        ['<code>VARCHAR(100)</code>', { en: 'Text with at most 100 characters', sv: 'Text med högst 100 tecken' }],
        ['<code>PRIMARY KEY (student_id)</code>', { en: 'Unique identifier for every row', sv: 'Unik identifierare för varje rad' }],
      ]),
      B.warn('Commas separate the definitions. <b>No comma right before the last parenthesis</b> — a classic syntax error (Error 1064).',
             'Kommatecken skiljer definitionerna åt. <b>Inget kommatecken precis före sista parentesen</b> – ett klassiskt syntaxfel (Error 1064).'),
      B.p('Try it — the sandbox already has a <code>Students</code> table, so we create a new practice table and inspect it:', 'Prova – sandlådan har redan <code>Students</code>, så vi skapar en ny övningstabell och inspekterar den:'),
      B.sql(`CREATE TABLE IF NOT EXISTS Rooms (
    room_id   INT NOT NULL AUTO_INCREMENT,
    room_code VARCHAR(10) NOT NULL,
    seats     INT NOT NULL,
    PRIMARY KEY (room_id)
);
DESCRIBE Rooms;`),
      B.sql(`SHOW TABLES;
DESCRIBE Students;`),
    ]},
    { h: { en: 'INSERT and the first SELECT', sv: 'INSERT och första SELECT' }, blocks: [
      B.sql(`CREATE TABLE IF NOT EXISTS Rooms (
    room_id   INT NOT NULL AUTO_INCREMENT,
    room_code VARCHAR(10) NOT NULL,
    seats     INT NOT NULL,
    PRIMARY KEY (room_id)
);
INSERT INTO Rooms (room_code, seats)
VALUES ('A101', 30), ('B202', 24);

SELECT r.room_id, r.room_code, r.seats
FROM Rooms AS r;`),
      B.p('<code>r</code> is an <b>alias</b> for the table. The course always writes <code>AS</code> explicitly. Note that we did not give <code>room_id</code> — MySQL generated it.',
          '<code>r</code> är ett <b>alias</b> för tabellen. Kursen skriver alltid <code>AS</code> uttryckligen. Vi angav inte <code>room_id</code> – MySQL genererade det.'),
    ]},
    { h: { en: 'NULL means “value missing”', sv: 'NULL betyder ”värde saknas”' }, blocks: [
      B.list(['NULL marks that a value is <b>missing/unknown</b>.', 'An empty string <code>\'\'</code> is a <b>different</b> value. So is <code>0</code>. So is the text <code>\'okänd\'</code>.', '<code>NOT NULL</code> requires the column to get a value.'],
             ['NULL markerar att ett värde <b>saknas/är okänt</b>.', 'En tom textsträng <code>\'\'</code> är ett <b>annat</b> värde. Det är även <code>0</code> och texten <code>\'okänd\'</code>.', '<code>NOT NULL</code> kräver att kolumnen får ett värde.']),
    ]},
    { h: { en: 'The lab environment (Docker + DBeaver)', sv: 'Labbmiljön (Docker + DBeaver)' }, blocks: [
      B.p('In class MySQL 8.4 ran in Docker. <code>compose.yaml</code> starts the server the same way for everyone:', 'I kursen kördes MySQL 8.4 i Docker. <code>compose.yaml</code> startar servern likadant för alla:'),
      B.code(`docker compose version
docker compose up -d        # start in the background
docker compose ps           # status (wait for "healthy")
docker compose logs --tail=30 mysql`, 'bash'),
      B.table({ en: ['Setting', 'Value'], sv: ['Inställning', 'Värde'] }, [['Host', '127.0.0.1'], ['Port', '3307 (L1), 3308 (L2) … 3313 (L7)'], ['Database', 'SchoolDB'], ['Username', 'student'], ['Password', { en: 'see the lab README (local lab only)', sv: 'se labbens README (endast lokal labb)' }]]),
      B.table({ en: ['Symptom', 'Next check'], sv: ['Symptom', 'Nästa kontroll'] }, [
        ['Connection refused', { en: 'Is Docker running? mysql healthy? Correct port?', sv: 'Docker igång? mysql healthy? Rätt port?' }],
        ['Access denied', { en: 'User student, right password, right lab folder?', sv: 'student, rätt lösenord och rätt labbmapp?' }],
        ['Unknown database', { en: 'SchoolDB with exactly the same capital letters?', sv: 'SchoolDB med exakt samma stora bokstäver?' }],
        ['Public Key Retrieval…', { en: 'Set allowPublicKeyRetrieval=true in DBeaver driver settings (local lab)', sv: 'Sätt allowPublicKeyRetrieval=true i DBeavers drivrutinsinställningar (lokal labb)' }],
      ]),
    ]},
  ],
  keypoints: {
    en: ['Database = the data; DBMS = the software (MySQL Server); client = the tool (DBeaver/Workbench).', 'PRIMARY KEY: unique + NOT NULL. AUTO_INCREMENT generates IDs, gaps are normal.', 'Choose data types by meaning: identifiers like phone numbers → VARCHAR; money → DECIMAL.', 'NULL ≠ \'\' ≠ 0.', 'NoSQL = document / key–value / graph; not always unstructured, not always faster.'],
    sv: ['Databas = datan; DBMS = programvaran (MySQL Server); klient = verktyget (DBeaver/Workbench).', 'PRIMARY KEY: unik + NOT NULL. AUTO_INCREMENT genererar ID, luckor är normala.', 'Välj datatyp efter betydelse: identifierare som telefonnummer → VARCHAR; pengar → DECIMAL.', 'NULL ≠ \'\' ≠ 0.', 'NoSQL = dokument / nyckel–värde / graf; inte alltid ostrukturerat, inte alltid snabbare.']
  },
  pitfalls: {
    en: ['Trailing comma before the closing parenthesis in CREATE TABLE.', 'Storing phone numbers / asset tags as INT (loses leading zeros).', 'Thinking the ID is the row number.'],
    sv: ['Kommatecken före sista parentesen i CREATE TABLE.', 'Lagra telefonnummer/inventarienummer som INT (tappar inledande nollor).', 'Tro att ID är radnumret.']
  }
},
{
  id: 'l2', num: 2, date: '18 nov',
  title: { en: 'CRUD, filtering & functions', sv: 'CRUD, filtrering och funktioner' },
  intro: { en: 'INSERT, SELECT, UPDATE, DELETE; WHERE with LIKE/IN/BETWEEN/IS NULL; ORDER BY, LIMIT/OFFSET (pagination); NOW(), DATE(), CONCAT(), TRIM().',
           sv: 'INSERT, SELECT, UPDATE, DELETE; WHERE med LIKE/IN/BETWEEN/IS NULL; ORDER BY, LIMIT/OFFSET (paginering); NOW(), DATE(), CONCAT(), TRIM().' },
  goals: {
    en: ['Write SQL to add, read, change and delete rows', 'Filter with WHERE, LIKE, IN and BETWEEN', 'Sort and split results into pages', 'Use NOW(), DATE(), CONCAT() and TRIM()'],
    sv: ['Skriva SQL för att lägga till, läsa, ändra och radera rader', 'Filtrera med WHERE, LIKE, IN och BETWEEN', 'Sortera och dela upp resultat i sidor', 'Använda NOW(), DATE(), CONCAT() och TRIM()']
  },
  sections: [
    { h: { en: 'CRUD', sv: 'CRUD' }, blocks: [
      B.table({ en: ['Operation', 'SQL', 'Example in SchoolDB'], sv: ['Operation', 'SQL', 'Exempel i SchoolDB'] }, [
        ['Create', 'INSERT', { en: 'Register a student', sv: 'Registrera en student' }], ['Read', 'SELECT', { en: 'Fetch a student list', sv: 'Hämta en studentlista' }],
        ['Update', 'UPDATE', { en: 'Change an email', sv: 'Ändra en e-postadress' }], ['Delete', 'DELETE', { en: 'Remove a test registration', sv: 'Ta bort en testregistrering' }],
      ]),
      B.note('"Create" in CRUD means new <b>rows</b> (INSERT). <code>CREATE TABLE</code> creates <b>structure</b> — different thing.', '”Create” i CRUD handlar om nya <b>rader</b> (INSERT). <code>CREATE TABLE</code> skapar <b>struktur</b> – en annan sak.'),
      B.sql(`INSERT INTO Students (full_name, email, started_on)
VALUES ('Nora Vik', 'nora@example.test', '2026-11-18');

SELECT s.student_id, s.full_name, s.email
FROM Students AS s;`),
      B.p('After the INSERT there are 13 students and Nora gets ID 13. A SELECT without ORDER BY <b>promises no row order</b>.', 'Efter INSERT finns 13 studenter och Nora får ID 13. En SELECT utan ORDER BY <b>lovar ingen radordning</b>.'),
      B.tip('Always write the <b>column list</b> in INSERT. If the table later gets more columns, your INSERT still works and values cannot end up in the wrong column.',
            'Skriv alltid <b>kolumnlistan</b> i INSERT. Om tabellen senare får fler kolumner fungerar din INSERT ändå och värden hamnar inte i fel kolumn.'),
    ]},
    { h: { en: 'WHERE — choosing rows', sv: 'WHERE – välja rader' }, blocks: [
      B.sql(`SELECT s.student_id, s.full_name, s.started_on
FROM Students AS s
WHERE s.started_on = '2026-11-16';`),
      B.table({ en: ['Expression', 'Meaning'], sv: ['Uttryck', 'Betydelse'] }, [
        ['<code>=</code>, <code>&lt;&gt;</code>', { en: 'equal, not equal', sv: 'lika med, skilt från' }],
        ['<code>&gt; &gt;= &lt; &lt;=</code>', { en: 'greater/less, with or without the limit', sv: 'större/mindre, med eller utan gränsvärde' }],
        ['<code>AND</code>', { en: 'both conditions must hold', sv: 'båda villkoren ska vara uppfyllda' }],
        ['<code>OR</code>', { en: 'at least one must hold', sv: 'minst ett villkor ska vara uppfyllt' }],
        ['<code>( … )</code>', { en: 'makes the grouping explicit (AND binds harder than OR!)', sv: 'gör grupperingen tydlig (AND binder hårdare än OR!)' }],
      ]),
      B.h('LIKE, IN, BETWEEN, IS NULL', 'LIKE, IN, BETWEEN, IS NULL'),
      B.sql(`-- LIKE: % = zero or more characters, _ = exactly one character
SELECT s.student_id, s.full_name FROM Students AS s WHERE s.full_name LIKE 'A%';

-- IN: one of several fixed values
SELECT s.student_id, s.full_name FROM Students AS s WHERE s.student_id IN (2, 5, 8);

-- BETWEEN: BOTH limits are included
SELECT s.student_id, s.full_name, s.started_on FROM Students AS s
WHERE s.started_on BETWEEN '2026-11-01' AND '2026-11-30';`),
      B.exam('<b>BETWEEN includes both limits.</b> <code>\'%SQL%\'</code> finds text <i>containing</i> SQL; <code>\'SQL%\'</code> only text <i>starting</i> with SQL.',
             '<b>BETWEEN inkluderar båda gränserna.</b> <code>\'%SQL%\'</code> hittar text som <i>innehåller</i> SQL; <code>\'SQL%\'</code> bara text som <i>börjar</i> med SQL.'),
      B.sql(`-- Missing value: IS NULL. "= NULL" never matches anything!
SELECT p.player_id, p.full_name FROM Players AS p WHERE p.team_id IS NULL;
SELECT p.player_id, p.full_name FROM Players AS p WHERE p.team_id = NULL;`),
      B.warn('Why does <code>= NULL</code> return nothing? Comparing with NULL gives <b>UNKNOWN</b>, and WHERE only keeps rows where the condition is <b>TRUE</b>.',
             'Varför ger <code>= NULL</code> ingenting? Jämförelse med NULL ger <b>UNKNOWN</b>, och WHERE behåller bara rader där villkoret är <b>TRUE</b>.'),
    ]},
    { h: { en: 'ORDER BY, LIMIT and OFFSET (pagination)', sv: 'ORDER BY, LIMIT och OFFSET (paginering)' }, blocks: [
      B.sql(`SELECT s.student_id, s.full_name, s.started_on
FROM Students AS s
ORDER BY s.started_on DESC, s.student_id ASC;`),
      B.p('Several students share a start date, so we need a <b>second sort key</b> (student_id) to get a deterministic order.', 'Flera studenter har samma startdatum, så vi behöver ett <b>andra sorteringsfält</b> (student_id) för en bestämd ordning.'),
      B.sql(`-- page 1 (3 per page)
SELECT s.student_id, s.full_name FROM Students AS s
ORDER BY s.student_id ASC LIMIT 3 OFFSET 0;
-- page 2
SELECT s.student_id, s.full_name FROM Students AS s
ORDER BY s.student_id ASC LIMIT 3 OFFSET 3;`),
      B.exam('<b>OFFSET = (page − 1) × page size.</b> Page 2 with 3 per page → OFFSET 3. Both pages must use the <b>same ORDER BY</b>, otherwise rows can appear twice or be skipped.',
             '<b>OFFSET = (sida − 1) × sidstorlek.</b> Sida 2 med 3 per sida → OFFSET 3. Båda sidorna måste ha <b>samma ORDER BY</b>, annars kan rader dyka upp två gånger eller hoppas över.'),
      B.p('Order of the parts in a SELECT:', 'Ordningen på delarna i en SELECT:'),
      B.code(`SELECT   -- which columns?
FROM     -- which table?
WHERE    -- which rows?
ORDER BY -- in what order?
LIMIT … OFFSET …  -- which part of the result?`),
    ]},
    { h: { en: 'Date and text functions', sv: 'Datum- och textfunktioner' }, blocks: [
      B.sql(`SELECT NOW() AS server_time,
       DATE(NOW()) AS today,
       DATE('2026-11-18 14:35:00') AS lesson_date;`),
      B.sql(`SELECT CONCAT(s.full_name, ' (#', s.student_id, ')') AS student_label
FROM Students AS s
ORDER BY s.student_id ASC;`),
      B.sql(`SELECT CONCAT('[', s.full_name, ']') AS original_name,
       CONCAT('[', TRIM(s.full_name), ']') AS clean_name
FROM Students AS s
WHERE s.student_id = 11;`),
      B.note('A function in SELECT only changes the <b>result</b>. TRIM(full_name) shows a cleaned value but the stored text is unchanged. A permanent change needs <b>UPDATE</b>.',
             'En funktion i SELECT ändrar bara <b>resultatet</b>. TRIM(full_name) visar ett rensat värde men den lagrade texten är oförändrad. En permanent ändring kräver <b>UPDATE</b>.'),
      B.p('Also useful: <code>UPPER()</code>, <code>LOWER()</code>, <code>COALESCE(x, \'default\')</code>. Inner functions run first: <code>CONCAT(tag, \' - \', UPPER(TRIM(name)))</code>.',
          'Även användbart: <code>UPPER()</code>, <code>LOWER()</code>, <code>COALESCE(x, \'standard\')</code>. Inre funktioner körs först: <code>CONCAT(tag, \' - \', UPPER(TRIM(name)))</code>.'),
    ]},
    { h: { en: 'UPDATE and DELETE — always with the right WHERE', sv: 'UPDATE och DELETE – alltid med rätt WHERE' }, blocks: [
      B.p('Workflow taught in class: <b>1) SELECT with the WHERE → 2) UPDATE/DELETE with the same WHERE → 3) SELECT again.</b>', 'Arbetssätt från lektionen: <b>1) SELECT med WHERE → 2) UPDATE/DELETE med samma WHERE → 3) SELECT igen.</b>'),
      B.sql(`SELECT s.student_id, s.full_name, s.email FROM Students AS s WHERE s.student_id = 3;

UPDATE Students AS s
SET email = 'sara.lund@example.test'
WHERE s.student_id = 3;

SELECT s.student_id, s.full_name, s.email FROM Students AS s WHERE s.student_id = 3;`),
      B.sql(`DELETE FROM Enrollments AS e
WHERE e.student_id = 10 AND e.course_id = 5;

SELECT COUNT(*) AS enrollments_left FROM Enrollments AS e;`),
      B.warn('<b>Without WHERE, UPDATE and DELETE affect ALL rows.</b> With autocommit the change is saved immediately. MySQL Workbench "safe updates" gives <b>Error 1175</b> if there is no key condition — keep that protection on and check your selection instead.',
             '<b>Utan WHERE omfattar UPDATE och DELETE ALLA rader.</b> Med autocommit sparas ändringen direkt. Workbench ”safe updates” ger <b>fel 1175</b> om nyckelvillkor saknas – behåll skyddet och granska urvalet.'),
    ]},
  ],
  keypoints: {
    en: ['CRUD = INSERT / SELECT / UPDATE / DELETE.', 'Use IS NULL, never = NULL.', 'BETWEEN includes both limits; LIKE: % many chars, _ one char.', 'Pagination: ORDER BY + LIMIT n OFFSET (page−1)·n.', 'Preview UPDATE/DELETE with a SELECT using the same WHERE.'],
    sv: ['CRUD = INSERT / SELECT / UPDATE / DELETE.', 'Använd IS NULL, aldrig = NULL.', 'BETWEEN tar med båda gränserna; LIKE: % flera tecken, _ ett tecken.', 'Paginering: ORDER BY + LIMIT n OFFSET (sida−1)·n.', 'Förhandsgranska UPDATE/DELETE med SELECT och samma WHERE.']
  },
  pitfalls: {
    en: ['Forgetting WHERE in UPDATE/DELETE.', 'Mixing AND/OR without parentheses.', 'Pagination without ORDER BY.', 'Thinking TRIM() in SELECT changes stored data.'],
    sv: ['Glömma WHERE i UPDATE/DELETE.', 'Blanda AND/OR utan parenteser.', 'Paginering utan ORDER BY.', 'Tro att TRIM() i SELECT ändrar lagrad data.']
  }
},
{
  id: 'l3', num: 3, date: '23 nov',
  title: { en: 'Data modelling & normalisation', sv: 'Datamodellering och normalisering' },
  intro: { en: 'One-to-One, One-to-Many, Many-to-Many; FOREIGN KEY, referential integrity, CASCADE/RESTRICT/SET NULL; ER diagrams and cardinality; 1NF–3NF.',
           sv: 'One-to-One, One-to-Many, Many-to-Many; FOREIGN KEY, referensintegritet, CASCADE/RESTRICT/SET NULL; ER-diagram och kardinalitet; 1NF–3NF.' },
  goals: {
    en: ['Describe One-to-One, One-to-Many and Many-to-Many', 'Create links with FOREIGN KEY and REFERENCES', 'Explain and test CASCADE and referential integrity', 'Draw a model with keys and cardinalities', 'Improve a model with 1NF–3NF'],
    sv: ['Beskriva One-to-One, One-to-Many och Many-to-Many', 'Skapa kopplingar med FOREIGN KEY och REFERENCES', 'Förklara och testa CASCADE och referensintegritet', 'Rita en modell med nycklar och kardinaliteter', 'Förbättra en modell med 1NF–3NF']
  },
  sections: [
    { h: { en: 'Why split into several tables? (redundancy)', sv: 'Varför dela upp i flera tabeller? (redundans)' }, blocks: [
      B.p('One big table repeats names and course titles for every registration:', 'En stor tabell upprepar namn och kurstitlar för varje registrering:'),
      B.table(['student_id', 'full_name', 'course_id', 'title'], [['1', 'Amina Ali', '1', 'Databasteknik'], ['1', 'Amina Ali', '2', 'SQL grund'], ['2', 'Erik Berg', '1', 'Databasteknik']]),
      B.list(['<b>Update anomaly:</b> a course title must be fixed on many rows.', '<b>Insert anomaly:</b> how do we store a course that has no students yet?', '<b>Delete anomaly:</b> deleting the last registration also deletes the course information.'],
             ['<b>Ändringsproblem:</b> ett kursnamn måste rättas på flera rader.', '<b>Tilläggsproblem:</b> hur sparar vi en kurs som ännu saknar studenter?', '<b>Raderingsproblem:</b> sista registreringen tar med sig kursinformationen.']),
      B.p('Separate tables give each fact <b>one clear home</b>.', 'Separata tabeller ger varje uppgift <b>ett tydligt hem</b>.'),
    ]},
    { h: { en: 'Entity, attribute, key, cardinality', sv: 'Entitet, attribut, nyckel, kardinalitet' }, blocks: [
      B.table({ en: ['Concept', 'In our example'], sv: ['Begrepp', 'I vårt exempel'] }, [
        [{ en: 'Entity type', sv: 'Entitetstyp' }, { en: 'Student, course, department, enrollment', sv: 'Student, kurs, avdelning, registrering' }],
        [{ en: 'Attribute', sv: 'Attribut' }, { en: 'Name, title, enrollment date', sv: 'Namn, titel, registreringsdatum' }],
        [{ en: 'Primary key (PK)', sv: 'Primärnyckel (PK)' }, { en: 'Identifies one row uniquely', sv: 'Identifierar en rad entydigt' }],
        [{ en: 'Foreign key (FK)', sv: 'Främmande nyckel (FK)' }, { en: 'Links a row to a referenced key in another table', sv: 'Kopplar en rad till en refererad nyckel i en annan tabell' }],
      ]),
      B.table({ en: ['Notation', 'Meaning at that end'], sv: ['Notation', 'Betydelse vid den änden'] }, [
        ['1', { en: 'Exactly one', sv: 'Exakt en' }], ['0..1', { en: 'None or one', sv: 'Ingen eller en' }], ['0..*', { en: 'None, one or many', sv: 'Ingen, en eller flera' }], ['1..*', { en: 'At least one', sv: 'Minst en' }],
      ]),
      B.p('Read a relationship <b>in both directions</b>; the business rules decide the numbers.', 'Läs relationen <b>i båda riktningarna</b>; verksamhetens regler avgör antalen.'),
      B.html(`<div class="diagram">${window.SCHOOL_ER_SVG || ''}</div>`, `<div class="diagram">${window.SCHOOL_ER_SVG || ''}</div>`),
    ]},
    { h: { en: 'One-to-Many: Departments → Courses', sv: 'One-to-Many: Departments → Courses' }, blocks: [
      B.p('Each course has <b>exactly one</b> department; a department has <b>0..*</b> courses. The FK goes on the <b>many</b> side (Courses).', 'Varje kurs har <b>exakt en</b> avdelning; en avdelning har <b>0..*</b> kurser. FK ligger på <b>många</b>-sidan (Courses).'),
      B.code(`CREATE TABLE Courses (
    course_id     INT NOT NULL AUTO_INCREMENT,
    title         VARCHAR(100) NOT NULL,
    starts_on     DATE NOT NULL,
    department_id INT NOT NULL,             -- NOT NULL = a course MUST have a department
    PRIMARY KEY (course_id),
    CONSTRAINT fk_courses_department
        FOREIGN KEY (department_id)
        REFERENCES Departments(department_id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;`),
      B.list(['The parent (Departments) must exist <b>before</b> the child table is created — and parent rows before child rows.', 'FK column and referenced key need <b>compatible data types</b>.', '<b>NOT NULL</b> decides if the link may be missing.', '<b>PK/UNIQUE</b> can limit how many times a key is used.'],
             ['Föräldern (Departments) måste finnas <b>innan</b> barntabellen skapas – och föräldrarader före barnrader.', 'FK-kolumn och refererad nyckel måste ha <b>kompatibla datatyper</b>.', '<b>NOT NULL</b> avgör om kopplingen får saknas.', '<b>PK/UNIQUE</b> kan begränsa hur många gånger en nyckel används.']),
    ]},
    { h: { en: 'One-to-One: Students → StudentProfiles (shared key)', sv: 'One-to-One: Students → StudentProfiles (delad nyckel)' }, blocks: [
      B.code(`CREATE TABLE StudentProfiles (
    student_id INT NOT NULL,
    bio        VARCHAR(255),
    PRIMARY KEY (student_id),                -- PK ...
    CONSTRAINT fk_profiles_student
        FOREIGN KEY (student_id)             -- ... and FK at the same time
        REFERENCES Students(student_id)
        ON DELETE CASCADE
) ENGINE=InnoDB;`),
      B.p('<code>student_id</code> is <b>both PRIMARY KEY and FOREIGN KEY</b>: a profile belongs to exactly one student, and the PK makes sure a student has at most one profile (1 — 0..1).',
          '<code>student_id</code> är <b>både PRIMARY KEY och FOREIGN KEY</b>: en profil tillhör exakt en student, och PK gör att en student har högst en profil (1 — 0..1).'),
    ]},
    { h: { en: 'Many-to-Many: junction table Enrollments', sv: 'Many-to-Many: kopplingstabellen Enrollments' }, blocks: [
      B.p('One <code>course_id</code> column in Students is not enough for several courses. Instead: <b>one row per student–course pair</b>. M:N = two 1:N relationships.',
          'En enda <code>course_id</code> i Students räcker inte för flera kurser. I stället: <b>en rad per student–kurs-par</b>. M:N = två 1:N-relationer.'),
      B.code(`CREATE TABLE Enrollments (
    student_id  INT NOT NULL,
    course_id   INT NOT NULL,
    enrolled_on DATE NOT NULL,              -- describes the LINK itself
    PRIMARY KEY (student_id, course_id),    -- composite PK: each pair only once
    CONSTRAINT fk_enrollments_student
        FOREIGN KEY (student_id) REFERENCES Students(student_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_enrollments_course
        FOREIGN KEY (course_id) REFERENCES Courses(course_id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;`),
      B.exam('This is <b>exam question 1</b>: the same student can appear many times in Enrollments (once per course) because the PK is the <b>combination</b>; the same pair cannot appear twice (composite PK → Error 1062); a non-existing student is refused by the FK (Error 1452).',
             'Detta är <b>tentafråga 1</b>: samma student kan förekomma flera gånger i Enrollments (en gång per kurs) eftersom PK är <b>kombinationen</b>; samma par får inte förekomma två gånger (sammansatt PK → fel 1062); en student som inte finns stoppas av FK (fel 1452).'),
    ]},
    { h: { en: 'Referential integrity — try the rules', sv: 'Referensintegritet – testa reglerna' }, blocks: [
      B.sql(`-- OK: student 2 and course 2 exist, pair (2,2) does not
INSERT INTO Enrollments (student_id, course_id, enrolled_on) VALUES (2, 2, '2026-11-23');`),
      B.sql(`-- EXPECTED ERROR 1452: student 999 does not exist
INSERT INTO Enrollments (student_id, course_id, enrolled_on) VALUES (999, 1, '2026-11-23');`),
      B.sql(`-- EXPECTED ERROR 1062: pair (1,1) already exists
INSERT INTO Enrollments (student_id, course_id, enrolled_on) VALUES (1, 1, '2026-11-23');`),
      B.sql(`-- CASCADE: deleting a student removes their enrollments + profile. Courses stay.
SELECT COUNT(*) AS enrollments_of_1 FROM Enrollments AS e WHERE e.student_id = 1;
DELETE FROM Students AS s WHERE s.student_id = 1;
SELECT COUNT(*) AS enrollments_of_1 FROM Enrollments AS e WHERE e.student_id = 1;
SELECT COUNT(*) AS profile_of_1 FROM StudentProfiles AS p WHERE p.student_id = 1;`),
      B.sql(`-- EXPECTED ERROR 1451: RESTRICT protects a course that has enrollments
DELETE FROM Courses AS c WHERE c.course_id = 2;`),
      B.table({ en: ['Test', 'Rule', 'Result'], sv: ['Test', 'Regel', 'Resultat'] }, [
        [{ en: 'Missing student 999', sv: 'Saknad student 999' }, 'FOREIGN KEY', { en: 'INSERT stopped (1452)', sv: 'INSERT stoppas (1452)' }],
        [{ en: 'Same pair 1,1', sv: 'Samma par 1,1' }, 'PRIMARY KEY', { en: 'INSERT stopped (1062)', sv: 'INSERT stoppas (1062)' }],
        [{ en: 'Delete test student', sv: 'Radera teststudent' }, 'ON DELETE CASCADE', { en: 'Child rows removed', sv: 'Barnrader tas bort' }],
        [{ en: 'Delete used course 2', sv: 'Radera använd kurs 2' }, 'ON DELETE RESTRICT', { en: 'DELETE stopped (1451)', sv: 'DELETE stoppas (1451)' }],
      ]),
      B.table({ en: ['ON DELETE …', 'What happens to child rows when the parent is deleted', 'Fits when'], sv: ['ON DELETE …', 'Vad händer med barnraderna när föräldern raderas', 'Passar när'] }, [
        ['CASCADE', { en: 'Deleted too', sv: 'Raderas också' }, { en: 'Child has no meaning without parent (profile, enrollment of removed student)', sv: 'Barnet saknar mening utan föräldern (profil, registrering för borttagen student)' }],
        ['RESTRICT / NO ACTION', { en: 'Parent delete is refused', sv: 'Raderingen av föräldern nekas' }, { en: 'History must be kept (a course with enrollments)', sv: 'Historik ska bevaras (kurs med registreringar)' }],
        ['SET NULL', { en: 'FK set to NULL (column must allow NULL!)', sv: 'FK sätts till NULL (kolumnen måste tillåta NULL!)' }, { en: 'Child should stay but the link may disappear (ticket whose technician left)', sv: 'Barnet ska finnas kvar men kopplingen får försvinna (ärende vars tekniker slutat)' }],
      ]),
      B.tip('Use the <b>Experiments → Referential integrity lab</b> to click through these rules step by step.', 'Använd <b>Experiment → Referensintegritetslabbet</b> för att klicka dig igenom reglerna steg för steg.'),
    ]},
    { h: { en: 'Normalisation 1NF → 2NF → 3NF', sv: 'Normalisering 1NF → 2NF → 3NF' }, blocks: [
      B.p('Normalisation starts from <b>dependencies</b>: which key decides which value?', 'Normalisering utgår från <b>beroenden</b>: vilken nyckel bestämmer vilket värde?'),
      B.table({ en: ['Step', 'Question to ask', 'Change'], sv: ['Steg', 'Fråga att ställa', 'Förändring'] }, [
        ['1NF', { en: 'Are there lists or repeating groups in a cell? (e.g. course_ids "1, 2")', sv: 'Finns listor eller upprepade grupper i en cell? (t.ex. course_ids ”1, 2”)' }, { en: 'Atomic values: one enrollment per row', sv: 'Atomära värden: en registrering per rad' }],
        ['2NF', { en: 'Does a fact depend on only PART of a composite key?', sv: 'Beror fakta på bara en DEL av en sammansatt nyckel?' }, { en: 'Split: Students / Courses / Enrollments', sv: 'Dela upp: Students / Courses / Enrollments' }],
        ['3NF', { en: 'Does a non-key column depend on another non-key column? (transitive)', sv: 'Beror ett icke-nyckelfält på ett annat icke-nyckelfält? (transitivt)' }, { en: 'department_name gets its own table Departments', sv: 'department_name får egen tabell Departments' }],
      ]),
      B.p('<b>2NF example:</b> with key (student_id, course_id): full_name depends only on student_id, title only on course_id, enrolled_on on <i>both</i> → only enrolled_on stays in Enrollments.',
          '<b>2NF-exempel:</b> med nyckeln (student_id, course_id): full_name beror bara på student_id, title bara på course_id, enrolled_on på <i>båda</i> → bara enrolled_on stannar i Enrollments.'),
      B.p('<b>3NF example:</b> course_id → department_id → department_name. The department name depends on the key only <i>through</i> department_id → move it to Departments; Courses keeps FK department_id.',
          '<b>3NF-exempel:</b> course_id → department_id → department_name. Avdelningsnamnet beror på nyckeln bara <i>via</i> department_id → flytta till Departments; Courses behåller FK department_id.'),
      B.tip('Memory rule: every non-key attribute depends on <b>the key (1NF), the whole key (2NF), and nothing but the key (3NF)</b>.', 'Minnesregel: varje icke-nyckelattribut beror på <b>nyckeln (1NF), hela nyckeln (2NF) och inget annat än nyckeln (3NF)</b>.'),
      B.tip('Step through it visually in <b>Experiments → Normalisation stepper</b>.', 'Stega igenom visuellt i <b>Experiment → Normaliseringsstegaren</b>.'),
    ]},
    { h: { en: 'Inspect real table rules', sv: 'Inspektera de verkliga tabellreglerna' }, blocks: [
      B.sql(`SHOW CREATE TABLE Enrollments;`),
      B.p('Look for PRIMARY KEY, FOREIGN KEY, REFERENCES and ON DELETE. In DBeaver: open the schema → Diagram. In Workbench: Database → Reverse Engineer → EER diagram.',
          'Leta efter PRIMARY KEY, FOREIGN KEY, REFERENCES och ON DELETE. I DBeaver: öppna schemat → Diagram. I Workbench: Database → Reverse Engineer → EER-diagram.'),
    ]},
  ],
  keypoints: {
    en: ['FK lives on the "many" side; M:N needs a junction table with a composite PK and two FKs.', '1:1 = shared key (PK that is also FK).', 'Error 1452 = child refers to a missing parent; 1451 = parent still has children (RESTRICT); 1062 = duplicate key.', 'CASCADE deletes children, RESTRICT refuses, SET NULL clears the link (column must be nullable).', '1NF atomic; 2NF whole key; 3NF nothing but the key.'],
    sv: ['FK ligger på ”många”-sidan; M:N kräver kopplingstabell med sammansatt PK och två FK.', '1:1 = delad nyckel (PK som också är FK).', 'Fel 1452 = barn pekar på saknad förälder; 1451 = föräldern har barn (RESTRICT); 1062 = dubblettnyckel.', 'CASCADE raderar barn, RESTRICT nekar, SET NULL tömmer kopplingen (kolumnen måste tillåta NULL).', '1NF atomärt; 2NF hela nyckeln; 3NF inget annat än nyckeln.']
  },
  pitfalls: {
    en: ['Putting the FK on the wrong side of a 1:N.', 'Using SET NULL on a NOT NULL column.', 'Storing comma-separated lists (breaks 1NF).', 'Choosing CASCADE without thinking — it can silently delete history.'],
    sv: ['Lägga FK på fel sida i en 1:N.', 'Använda SET NULL på en NOT NULL-kolumn.', 'Lagra kommaseparerade listor (bryter 1NF).', 'Välja CASCADE utan eftertanke – kan tyst radera historik.']
  }
},
{
  id: 'l4', num: 4, date: '25 nov',
  title: { en: 'JOINs and junction tables', sv: 'JOINs och relationstabeller' },
  intro: { en: 'INNER, LEFT and RIGHT JOIN; reading NULL after an outer join; finding "rows without a match"; joining through Enrollments; ON vs WHERE.',
           sv: 'INNER, LEFT och RIGHT JOIN; tolka NULL efter en outer join; hitta ”rader utan matchning”; JOIN via Enrollments; ON kontra WHERE.' },
  goals: {
    en: ['Write INNER JOIN, LEFT JOIN and RIGHT JOIN', 'Explain which rows end up in the result', 'Interpret NULL for a missing match', 'Fetch information via a junction table'],
    sv: ['Skriva INNER JOIN, LEFT JOIN och RIGHT JOIN', 'Förklara vilka rader som kommer med i resultatet', 'Tolka NULL vid en saknad matchning', 'Hämta information via en kopplingstabell']
  },
  sections: [
    { h: { en: 'FootballDB: teams and players', sv: 'FootballDB: lag och spelare' }, blocks: [
      B.sql(`SELECT t.team_id, t.team_name FROM Teams AS t;
SELECT p.player_id, p.full_name, p.team_id FROM Players AS p;`),
      B.p('<b>Osterang SK (4) has no players. Omar Ali (5) has no team</b> (team_id is a nullable FK). These two are the test cases for every JOIN question.',
          '<b>Osterang SK (4) saknar spelare. Omar Ali (5) saknar lag</b> (team_id är en nullable FK). Dessa två är testfallen i alla JOIN-frågor.'),
      B.p('<code>ON</code> describes which rows match: <code>Players.team_id</code> points to <code>Teams.team_id</code>. A JOIN reads a combined result and does <b>not</b> change the tables.',
          '<code>ON</code> beskriver vilka rader som matchar: <code>Players.team_id</code> pekar på <code>Teams.team_id</code>. En JOIN läser ett kombinerat resultat och ändrar <b>inte</b> tabellerna.'),
    ]},
    { h: { en: 'INNER JOIN — only matching pairs', sv: 'INNER JOIN – bara matchande par' }, blocks: [
      B.sql(`SELECT p.player_id, p.full_name, t.team_name
FROM Players AS p
INNER JOIN Teams AS t ON t.team_id = p.team_id
ORDER BY p.player_id ASC;`),
      B.p('5 rows. Omar (no team) and Osterang (no players) disappear. Two players can belong to the same team — each row is one matching <b>pair</b>.',
          '5 rader. Omar (utan lag) och Osterang (utan spelare) försvinner. Två spelare kan tillhöra samma lag – varje rad är ett matchande <b>par</b>.'),
    ]},
    { h: { en: 'LEFT JOIN — keep every row from the left table', sv: 'LEFT JOIN – behåll alla rader från vänstra tabellen' }, blocks: [
      B.sql(`SELECT t.team_id, t.team_name, p.full_name
FROM Teams AS t
LEFT JOIN Players AS p ON p.team_id = t.team_id
ORDER BY t.team_id ASC, p.player_id ASC;`),
      B.p('6 rows: every team is kept; Osterang SK gets <b>NULL</b> because no right-side player matched. One team can give several rows.',
          '6 rader: varje lag behålls; Osterang SK får <b>NULL</b> eftersom ingen spelare matchade. Ett lag kan ge flera rader.'),
      B.h('Anti-join: rows WITHOUT a match', 'Anti-join: rader UTAN matchning'),
      B.sql(`-- teams without players
SELECT t.team_id, t.team_name
FROM Teams AS t
LEFT JOIN Players AS p ON p.team_id = t.team_id
WHERE p.player_id IS NULL
ORDER BY t.team_id ASC;`),
      B.sql(`-- players without team
SELECT p.player_id, p.full_name
FROM Players AS p
LEFT JOIN Teams AS t ON t.team_id = p.team_id
WHERE t.team_id IS NULL
ORDER BY p.player_id ASC;`),
      B.exam('<b>Pattern for "X without Y":</b> start FROM X, LEFT JOIN Y, then <code>WHERE &lt;Y\'s primary key or the NOT NULL join column&gt; IS NULL</code>. Exam question 2 is exactly this: <code>FROM Students AS s LEFT JOIN Enrollments AS e ON e.student_id = s.student_id WHERE e.student_id IS NULL</code>.',
             '<b>Mönster för ”X utan Y”:</b> börja FROM X, LEFT JOIN Y, sedan <code>WHERE &lt;Y:s primärnyckel eller NOT NULL-kopplingskolumn&gt; IS NULL</code>. Tentafråga 2 är exakt detta: <code>FROM Students AS s LEFT JOIN Enrollments AS e ON e.student_id = s.student_id WHERE e.student_id IS NULL</code>.'),
      B.warn('Test a <b>non-nullable key</b> of the right table, not an optional column like <code>email</code> — a NULL there may be stored data, not a missing match.',
             'Testa en <b>icke-nullbar nyckel</b> i högra tabellen, inte ett frivilligt fält som <code>email</code> – NULL där kan vara lagrad data, inte en saknad matchning.'),
    ]},
    { h: { en: 'Filter in ON vs WHERE (very important!)', sv: 'Filter i ON eller WHERE (mycket viktigt!)' }, blocks: [
      B.sql(`-- filter in ON: all 4 teams stay, only L-names may match
SELECT t.team_id, t.team_name, p.full_name
FROM Teams AS t
LEFT JOIN Players AS p
  ON p.team_id = t.team_id
 AND p.full_name LIKE 'L%'
ORDER BY t.team_id ASC, p.player_id ASC;`),
      B.sql(`-- filter in WHERE: the NULL rows fail the condition -> LEFT JOIN behaves like INNER
SELECT t.team_id, t.team_name, p.full_name
FROM Teams AS t
LEFT JOIN Players AS p ON p.team_id = t.team_id
WHERE p.full_name LIKE 'L%'
ORDER BY t.team_id ASC, p.player_id ASC;`),
      B.p('Rule: a condition on the <b>right</b> table of a LEFT JOIN placed in <b>WHERE</b> removes the NULL-extended rows. Put it in <b>ON</b> if you want to keep all left rows.',
          'Regel: ett villkor på <b>högra</b> tabellen i en LEFT JOIN som står i <b>WHERE</b> tar bort de NULL-utökade raderna. Lägg det i <b>ON</b> om alla vänsterrader ska behållas.'),
    ]},
    { h: { en: 'RIGHT JOIN = LEFT JOIN with the tables swapped', sv: 'RIGHT JOIN = LEFT JOIN med bytta tabeller' }, blocks: [
      B.sql(`SELECT t.team_id, t.team_name, p.full_name
FROM Players AS p
RIGHT JOIN Teams AS t ON t.team_id = p.team_id
ORDER BY t.team_id ASC, p.player_id ASC;`),
      B.table({ en: ['Query', 'What is kept?', 'Rows in our data'], sv: ['Fråga', 'Vad bevaras?', 'Rader i vår data'] }, [
        ['Players INNER JOIN Teams', { en: 'Only matching pairs', sv: 'Bara matchande par' }, '5'],
        ['Teams LEFT JOIN Players', { en: 'All teams', sv: 'Alla lag' }, '6'],
        ['Players RIGHT JOIN Teams', { en: 'All teams', sv: 'Alla lag' }, '6'],
        ['Players LEFT JOIN Teams', { en: 'All players', sv: 'Alla spelare' }, '6'],
      ]),
      B.p('To rewrite RIGHT → LEFT: keep the columns, <b>swap the tables</b>, use LEFT JOIN, keep the ON condition and ORDER BY.', 'Skriva om RIGHT → LEFT: behåll kolumnerna, <b>byt plats på tabellerna</b>, använd LEFT JOIN, behåll ON-villkor och sortering.'),
    ]},
    { h: { en: 'Two kinds of NULL', sv: 'Två sorters NULL' }, blocks: [
      B.table({ en: ['Situation', 'What happened?'], sv: ['Situation', 'Vad hände?'] }, [
        [{ en: 'Players.team_id for Omar', sv: 'Players.team_id för Omar' }, { en: 'NULL is stored in the row', sv: 'NULL finns i den lagrade raden' }],
        [{ en: 'p.player_id for an empty team in a LEFT JOIN', sv: 'p.player_id för tomt lag i LEFT JOIN' }, { en: 'No player row matched', sv: 'Ingen spelarrad matchade' }],
        [{ en: 'Optional column like email', sv: 'Frivilligt fält som email' }, { en: 'Can be NULL although the row exists', sv: 'Kan vara NULL trots att raden finns' }],
      ]),
    ]},
    { h: { en: 'SchoolDB: three tables via Enrollments', sv: 'SchoolDB: tre tabeller via Enrollments' }, blocks: [
      B.sql(`SELECT s.student_id, s.full_name, c.title
FROM Students AS s
INNER JOIN Enrollments AS e ON e.student_id = s.student_id
INNER JOIN Courses AS c ON c.course_id = e.course_id
ORDER BY s.student_id ASC, c.course_id ASC;`),
      B.p('10 rows — one per enrollment. Amina appears twice because she has two enrollments. <b>The JOIN decides the level of detail</b> of the result: repeated names can be completely correct.',
          '10 rader – en per registrering. Amina syns två gånger eftersom hon har två registreringar. <b>JOIN avgör resultatets detaljnivå</b>: upprepade namn kan vara helt korrekta.'),
      B.sql(`-- all students, even without a course: BOTH joins must be LEFT
SELECT s.student_id, s.full_name, c.title
FROM Students AS s
LEFT JOIN Enrollments AS e ON e.student_id = s.student_id
LEFT JOIN Courses AS c ON c.course_id = e.course_id
ORDER BY s.student_id ASC, c.course_id ASC;`),
      B.sql(`-- courses without registrations (Students is not even needed)
SELECT c.course_id, c.title
FROM Courses AS c
LEFT JOIN Enrollments AS e ON e.course_id = c.course_id
WHERE e.course_id IS NULL
ORDER BY c.course_id ASC;`),
      B.table({ en: ['Business question', 'Start in', 'Test missing match on'], sv: ['Verksamhetsfråga', 'Börja i', 'Saknad matchning testas på'] }, [
        [{ en: 'Students without course', sv: 'Studenter utan kurs' }, 'Students', 'e.student_id'],
        [{ en: 'Courses without students', sv: 'Kurser utan studenter' }, 'Courses', 'e.course_id'],
        [{ en: 'Teams without players', sv: 'Lag utan spelare' }, 'Teams', 'p.player_id'],
        [{ en: 'Players without team', sv: 'Spelare utan lag' }, 'Players', 't.team_id'],
      ]),
      B.tip('See it visually in <b>Experiments → JOIN visualiser</b>.', 'Se det visuellt i <b>Experiment → JOIN-visualiseraren</b>.'),
    ]},
  ],
  keypoints: {
    en: ['INNER = only matches. LEFT = all from the left + NULL where no match. RIGHT = mirror of LEFT.', '"X without Y": FROM X LEFT JOIN Y … WHERE Y.key IS NULL.', 'Condition on the right table in WHERE kills the LEFT JOIN; put it in ON.', 'When chaining joins from a LEFT JOIN, the following joins must also be LEFT.', 'One row per match — repeated names are normal.'],
    sv: ['INNER = bara matchningar. LEFT = alla från vänster + NULL där matchning saknas. RIGHT = spegelbild av LEFT.', '”X utan Y”: FROM X LEFT JOIN Y … WHERE Y.nyckel IS NULL.', 'Villkor på högra tabellen i WHERE tar död på LEFT JOIN; lägg det i ON.', 'När man kedjar efter en LEFT JOIN måste följande JOIN också vara LEFT.', 'En rad per matchning – upprepade namn är normalt.']
  },
  pitfalls: {
    en: ['Wrong columns in ON.', 'An OUTER JOIN followed by a WHERE filter that removes the NULL rows.', 'More matches than expected (duplicates).', 'Testing a nullable attribute for a missing row.'],
    sv: ['Fel kolumner i ON-villkoret.', 'En OUTER JOIN följd av ett WHERE-filter som tar bort NULL-raderna.', 'Fler matchningar än man tänkt sig (dubbletter).', 'Ett nullable attribut används som test på saknad rad.']
  }
},
];
