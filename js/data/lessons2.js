// Lessons 5–8. L5–L7 follow the teacher's slides; L8 (9 Dec) is NOT in the course folder — it is written
// from the topics announced at the end of lesson 7 (INDEX, EXPLAIN ANALYZE, GRANT/REVOKE, replica, backup).
window.LESSONS.push(
{
  id: 'l5', num: 5, date: '30 nov',
  title: { en: 'Aggregates, GROUP BY, CASE, subqueries & window functions', sv: 'Aggregat, GROUP BY, CASE, subqueries och fönsterfunktioner' },
  intro: { en: 'COUNT/SUM/AVG at the right level of detail, WHERE vs HAVING, CASE WHEN, date functions, subqueries (scalar, IN, EXISTS) and OVER (PARTITION BY).',
           sv: 'COUNT/SUM/AVG på rätt detaljnivå, WHERE kontra HAVING, CASE WHEN, datumfunktioner, subqueries (skalär, IN, EXISTS) och OVER (PARTITION BY).' },
  goals: {
    en: ['Count and sum data at the right level of detail', 'Tell WHERE from HAVING', 'Build reports with CASE and date conditions', 'Use subqueries for a selection', 'Explain the difference between GROUP BY and OVER'],
    sv: ['Räkna och summera data på rätt detaljnivå', 'Skilja WHERE från HAVING', 'Bygga rapporter med CASE och datumvillkor', 'Använda subqueries för ett urval', 'Förklara skillnaden mellan GROUP BY och OVER']
  },
  sections: [
    { h: { en: 'The data: Matches and PlayerMatchStats', sv: 'Datan: Matches och PlayerMatchStats' }, blocks: [
      B.table({ en: ['Table', 'Rows', 'What one row means'], sv: ['Tabell', 'Antal rader', 'Vad en rad betyder'] }, [
        ['Teams', '4', { en: 'A team', sv: 'Ett lag' }], ['Players', '6', { en: 'A player', sv: 'En spelare' }],
        ['Matches', '4', { en: 'A match occasion', sv: 'Ett matchtillfälle' }], ['PlayerMatchStats', '12', { en: 'One player\'s appearance in one match', sv: 'Ett spelardeltagande' }],
      ]),
      B.p('<code>goals = 0</code> means "played, no goal". A <b>missing</b> stats row means "no appearance data". Omar has no stats; Osterang has no players.',
          '<code>goals = 0</code> betyder ”spelade, inget mål”. En <b>saknad</b> statistikrad betyder ”inget deltagandeunderlag”. Omar saknar statistik; Osterang saknar spelare.'),
    ]},
    { h: { en: 'COUNT(*), COUNT(col), COUNT(DISTINCT col), SUM, AVG', sv: 'COUNT(*), COUNT(kol), COUNT(DISTINCT kol), SUM, AVG' }, blocks: [
      B.sql(`SELECT COUNT(*) AS player_count,
       COUNT(p.team_id) AS players_with_team,
       COUNT(DISTINCT p.team_id) AS represented_teams
FROM Players AS p;`),
      B.p('6 / 5 / 3. <b>COUNT(*) counts rows; COUNT(column) skips NULL; COUNT(DISTINCT column) counts different non-NULL values.</b>',
          '6 / 5 / 3. <b>COUNT(*) räknar rader; COUNT(kolumn) hoppar över NULL; COUNT(DISTINCT kolumn) räknar olika icke-NULL-värden.</b>'),
      B.sql(`SELECT COUNT(*) AS appearances,
       SUM(ps.goals) AS total_goals,
       ROUND(AVG(ps.goals), 2) AS goals_per_appearance
FROM PlayerMatchStats AS ps;`),
    ]},
    { h: { en: 'GROUP BY — one row per group', sv: 'GROUP BY – en rad per grupp' }, blocks: [
      B.sql(`SELECT p.player_id, p.full_name, SUM(ps.goals) AS total_goals
FROM Players AS p
INNER JOIN PlayerMatchStats AS ps ON ps.player_id = p.player_id
GROUP BY p.player_id, p.full_name
ORDER BY total_goals DESC, p.player_id ASC;`),
      B.p('Group by the <b>ID</b> (keeps two people with the same name apart) and every non-aggregated column in SELECT. MySQL 8 (ONLY_FULL_GROUP_BY) refuses columns that are neither grouped nor aggregated.',
          'Gruppera på <b>ID</b> (håller isär personer med samma namn) och alla icke-aggregerade kolumner i SELECT. MySQL 8 (ONLY_FULL_GROUP_BY) nekar kolumner som varken grupperas eller aggregeras.'),
      B.sql(`-- keep ALL players, even without stats
SELECT p.player_id, p.full_name,
       COUNT(ps.match_id) AS appearances,
       COALESCE(SUM(ps.goals), 0) AS total_goals,
       ROUND(AVG(ps.goals), 2) AS goals_per_appearance
FROM Players AS p
LEFT JOIN PlayerMatchStats AS ps ON ps.player_id = p.player_id
GROUP BY p.player_id, p.full_name
ORDER BY p.player_id ASC;`),
      B.exam('<b>Why can COUNT(*) be wrong after a LEFT JOIN?</b> Omar has no stats but the LEFT JOIN still gives him one NULL-extended row → COUNT(*) = 1. Count a column from the right table instead: <code>COUNT(ps.match_id)</code> = 0.<br><b>Maja 0 vs Omar NULL:</b> Maja played twice with 0 goals (avg 0.00); Omar has no data (avg NULL). COALESCE shows 0 for the sum, but appearances show the difference.',
             '<b>Varför kan COUNT(*) bli fel efter LEFT JOIN?</b> Omar saknar statistik men LEFT JOIN ger ändå en NULL-utökad rad → COUNT(*) = 1. Räkna en kolumn från högra tabellen: <code>COUNT(ps.match_id)</code> = 0.<br><b>Majas 0 och Omars NULL:</b> Maja spelade två gånger med 0 mål (snitt 0,00); Omar saknar underlag (snitt NULL). COALESCE visar 0 i summan, men antalet deltaganden visar skillnaden.'),
    ]},
    { h: { en: 'WHERE vs HAVING', sv: 'WHERE och HAVING' }, blocks: [
      B.list(['<b>WHERE</b> chooses <b>rows before</b> grouping (e.g. a date range).', '<b>HAVING</b> chooses <b>groups after</b> the calculation (e.g. total goals &gt; 5).'],
             ['<b>WHERE</b> väljer <b>rader före</b> gruppering (t.ex. datumintervall).', '<b>HAVING</b> väljer <b>grupper efter</b> beräkningen (t.ex. totalt antal mål &gt; 5).']),
      B.sql(`SELECT t.team_id, t.team_name, COALESCE(SUM(ps.goals), 0) AS total_goals
FROM Teams AS t
LEFT JOIN Players AS p ON p.team_id = t.team_id
LEFT JOIN PlayerMatchStats AS ps ON ps.player_id = p.player_id
GROUP BY t.team_id, t.team_name
HAVING COALESCE(SUM(ps.goals), 0) > 5
ORDER BY t.team_id ASC;`),
      B.sql(`-- November only: half-open interval (>= first day, < first day of next month)
SELECT SUM(ps.goals) AS november_goals
FROM PlayerMatchStats AS ps
INNER JOIN Matches AS m ON m.match_id = ps.match_id
WHERE m.played_on >= '2026-11-01'
  AND m.played_on <  '2026-12-01';`),
      B.tip('Logical processing order: <b>FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT</b>. That is why WHERE cannot use SUM(), and why ORDER BY can use a SELECT alias.',
            'Logisk ordning: <b>FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT</b>. Därför kan WHERE inte använda SUM(), och ORDER BY kan använda ett SELECT-alias.'),
      B.p('Sanity check: team totals 5 + 7 + 0 + 0 = 12 = all stats rows. If a new JOIN makes the sum grow, rows were <b>multiplied</b> before SUM — check keys and level of detail.',
          'Rimlighetskontroll: lagtotalerna 5 + 7 + 0 + 0 = 12 = alla statistikposter. Om en ny JOIN får summan att växa har rader <b>multiplicerats</b> före SUM – kontrollera nycklar och detaljnivå.'),
    ]},
    { h: { en: 'CASE WHEN', sv: 'CASE WHEN' }, blocks: [
      B.p('CASE picks a value for each row. WHEN conditions are tested <b>in order</b>; the first true one wins; ELSE when none matches.', 'CASE väljer ett värde för varje rad. WHEN testas <b>i skriven ordning</b>; första sanna vinner; ELSE när inget matchar.'),
      B.sql(`SELECT ps.match_id, ps.player_id, ps.goals,
       CASE WHEN ps.goals = 0 THEN 'Inga mal'
            WHEN ps.goals = 1 THEN 'Ett mal'
            ELSE 'Flera mal'
       END AS goal_category
FROM PlayerMatchStats AS ps
ORDER BY ps.match_id ASC, ps.player_id ASC;`),
      B.sql(`-- CASE inside SUM = conditional counting
SELECT ps.player_id,
       SUM(CASE WHEN ps.goals > 0 THEN 1 ELSE 0 END) AS scoring_appearances
FROM PlayerMatchStats AS ps
GROUP BY ps.player_id
ORDER BY ps.player_id ASC;`),
    ]},
    { h: { en: 'Date functions', sv: 'Datumfunktioner' }, blocks: [
      B.sql(`SELECT m.match_id, m.played_on,
       YEAR(m.played_on) AS match_year,
       MONTH(m.played_on) AS match_month,
       DATE_ADD(m.played_on, INTERVAL 7 DAY) AS next_week,
       DATEDIFF('2026-12-02', m.played_on) AS days_ago
FROM Matches AS m
ORDER BY m.match_id ASC;`),
      B.sql(`SELECT DATE_FORMAT(m.played_on, '%Y-%m') AS month_key,
       SUM(ps.goals) AS total_goals
FROM Matches AS m
INNER JOIN PlayerMatchStats AS ps ON ps.match_id = m.match_id
GROUP BY DATE_FORMAT(m.played_on, '%Y-%m')
ORDER BY month_key ASC;`),
      B.p('Oct 3, Nov 9, Dec 0. Grouping by year+month keeps different years\' Novembers apart. Also: <code>DATE_SUB</code>, <code>TIMESTAMPDIFF(MINUTE, start, end)</code>.',
          'Okt 3, nov 9, dec 0. År + månad håller olika års november isär. Även: <code>DATE_SUB</code>, <code>TIMESTAMPDIFF(MINUTE, start, slut)</code>.'),
    ]},
    { h: { en: 'Subqueries: scalar, IN, EXISTS', sv: 'Subqueries: skalär, IN, EXISTS' }, blocks: [
      B.list(['A <b>scalar</b> subquery returns one value.', '<b>IN</b> compares with a result <b>column</b> (can be many rows).', '<b>EXISTS</b> tests whether at least one row exists.'],
             ['En <b>skalär</b> subquery ger ett enda värde.', '<b>IN</b> jämför med en resultat<b>kolumn</b> (kan vara flera rader).', '<b>EXISTS</b> testar om minst en rad finns.']),
      B.sql(`-- stats rows above the average (inner query returns 1.00)
SELECT ps.match_id, ps.player_id, ps.goals
FROM PlayerMatchStats AS ps
WHERE ps.goals > (SELECT AVG(ps2.goals) FROM PlayerMatchStats AS ps2)
ORDER BY ps.match_id ASC, ps.player_id ASC;`),
      B.sql(`-- players with at least two goals in some match (each player listed once)
SELECT p.player_id, p.full_name
FROM Players AS p
WHERE p.player_id IN (SELECT ps.player_id FROM PlayerMatchStats AS ps WHERE ps.goals >= 2)
ORDER BY p.player_id ASC;`),
      B.sql(`-- players WITHOUT stats: correlated NOT EXISTS
SELECT p.player_id, p.full_name
FROM Players AS p
WHERE NOT EXISTS (SELECT 1 FROM PlayerMatchStats AS ps WHERE ps.player_id = p.player_id)
ORDER BY p.player_id ASC;`),
      B.warn('<b>NOT IN with a NULL in the list</b> gives UNKNOWN for every row → empty result! Example: teams whose id is NOT IN (SELECT team_id FROM Players) returns nothing, because Omar\'s team_id is NULL. Use NOT EXISTS (or filter IS NOT NULL).',
             '<b>NOT IN med NULL i listan</b> ger UNKNOWN för varje rad → tomt resultat! Exempel: lag vars id NOT IN (SELECT team_id FROM Players) ger inget, eftersom Omars team_id är NULL. Använd NOT EXISTS (eller filtrera IS NOT NULL).'),
      B.sql(`SELECT t.team_id, t.team_name FROM Teams AS t
WHERE t.team_id NOT IN (SELECT p.team_id FROM Players AS p);   -- 0 rows (NULL trap)

SELECT t.team_id, t.team_name FROM Teams AS t
WHERE NOT EXISTS (SELECT 1 FROM Players AS p WHERE p.team_id = t.team_id);  -- Osterang`),
      B.p('A <b>correlated</b> subquery refers to the outer row\'s alias (e.g. <code>WHERE d2.type_id = d.type_id</code>) — it is evaluated per outer row.',
          'En <b>korrelerad</b> subquery refererar till den yttre radens alias (t.ex. <code>WHERE d2.type_id = d.type_id</code>) – den beräknas per yttre rad.'),
    ]},
    { h: { en: 'Window functions: OVER (PARTITION BY …)', sv: 'Fönsterfunktioner: OVER (PARTITION BY …)' }, blocks: [
      B.list(['<b>GROUP BY</b> collapses many rows into one row per group.', '<b>OVER</b> computes a value over a window of rows but <b>keeps the detail rows</b>.', '<b>PARTITION BY</b> splits the window into groups.'],
             ['<b>GROUP BY</b> slår ihop flera rader till en rad per grupp.', '<b>OVER</b> beräknar ett värde över ett fönster av rader men <b>behåller detaljraderna</b>.', '<b>PARTITION BY</b> delar upp fönstret i grupper.']),
      B.sql(`SELECT p.team_id, COUNT(*) AS player_count
FROM Players AS p
WHERE p.team_id IS NOT NULL
GROUP BY p.team_id
ORDER BY p.team_id ASC;          -- 3 rows`),
      B.sql(`SELECT p.player_id, p.full_name, p.team_id,
       COUNT(*) OVER (PARTITION BY p.team_id) AS team_player_count
FROM Players AS p
WHERE p.team_id IS NOT NULL
ORDER BY p.team_id ASC, p.player_id ASC;   -- 5 rows, count repeated`),
      B.p('The count describes the <b>team</b> while the row describes the <b>player</b>. Other window functions: <code>ROW_NUMBER()</code>, <code>RANK()</code>, <code>SUM(...) OVER (ORDER BY ...)</code> (running total).',
          'Antalet beskriver <b>laget</b> medan raden beskriver <b>spelaren</b>. Andra fönsterfunktioner: <code>ROW_NUMBER()</code>, <code>RANK()</code>, <code>SUM(...) OVER (ORDER BY ...)</code> (löpande summa).'),
      B.sql(`SELECT p.player_id, p.full_name, SUM(ps.goals) AS goals,
       RANK() OVER (ORDER BY SUM(ps.goals) DESC) AS goal_rank
FROM Players AS p
INNER JOIN PlayerMatchStats AS ps ON ps.player_id = p.player_id
GROUP BY p.player_id, p.full_name
ORDER BY goal_rank, p.player_id;`),
    ]},
  ],
  keypoints: {
    en: ['COUNT(*) counts rows, COUNT(col) skips NULL.', 'WHERE filters rows before GROUP BY; HAVING filters groups after.', 'After a LEFT JOIN count a right-table column, and COALESCE(SUM(...),0).', 'NOT IN + NULL = empty; prefer NOT EXISTS.', 'GROUP BY → one row per group; OVER → keeps every row.', 'Dates: half-open intervals (>= start AND < next start).'],
    sv: ['COUNT(*) räknar rader, COUNT(kol) hoppar över NULL.', 'WHERE filtrerar rader före GROUP BY; HAVING filtrerar grupper efter.', 'Efter LEFT JOIN: räkna en kolumn i högra tabellen och använd COALESCE(SUM(...),0).', 'NOT IN + NULL = tomt; använd hellre NOT EXISTS.', 'GROUP BY → en rad per grupp; OVER → behåller varje rad.', 'Datum: halvöppna intervall (>= start AND < nästa start).']
  },
  pitfalls: {
    en: ['Aggregate in WHERE (must be HAVING).', 'Grouping by name instead of ID.', 'A JOIN that multiplies rows before SUM.', 'BETWEEN on DATETIME with an end date (misses times during the last day).'],
    sv: ['Aggregat i WHERE (ska vara HAVING).', 'Gruppera på namn i stället för ID.', 'En JOIN som multiplicerar rader före SUM.', 'BETWEEN på DATETIME med slutdatum (missar tider under sista dagen).']
  }
},
{
  id: 'l6', num: 6, date: '2 dec',
  title: { en: 'Views, CTE & stored procedures', sv: 'Vyer, CTE och lagrade procedurer' },
  intro: { en: 'CREATE VIEW v_CourseStatistics, reading a view from SQL and an app, WITH (CTE), CREATE PROCEDURE with IN parameter, DELIMITER, CALL and multiple result sets.',
           sv: 'CREATE VIEW v_CourseStatistics, läsa en vy från SQL och app, WITH (CTE), CREATE PROCEDURE med IN-parameter, DELIMITER, CALL och flera resultatuppsättningar.' },
  goals: {
    en: ['Create and read v_CourseStatistics', 'Explain how an application reads from a view', 'Use a CTE to split up a query', 'Create a procedure with an IN parameter', 'Tell SELECT from CALL and handle several results'],
    sv: ['Skapa och läsa v_CourseStatistics', 'Förklara hur en applikation läser från en vy', 'Använda en CTE för att dela upp en SQL-fråga', 'Skapa en procedure med en IN-parameter', 'Skilja SELECT från CALL och hantera flera resultat']
  },
  sections: [
    { h: { en: 'The course report', sv: 'Kursrapporten' }, blocks: [
      B.sql(`SELECT c.course_id AS CourseID, c.title,
       COUNT(e.student_id) AS student_count
FROM Courses AS c
LEFT JOIN Enrollments AS e ON e.course_id = c.course_id
GROUP BY c.course_id, c.title;`),
      B.p('LEFT JOIN keeps course 6 (DevOps intro); <code>COUNT(e.student_id)</code> gives it 0 (COUNT(*) would give 1!).', 'LEFT JOIN behåller kurs 6 (DevOps intro); <code>COUNT(e.student_id)</code> ger 0 (COUNT(*) hade gett 1!).'),
    ]},
    { h: { en: 'VIEW — a saved query with a name', sv: 'VY – en sparad fråga med ett namn' }, blocks: [
      B.list(['CREATE VIEW gives a SELECT definition a name.', 'A normal MySQL view stores <b>no data of its own</b> — only the definition.', 'Reading the view runs its definition against the current data, so changed base data shows up next time.'],
             ['CREATE VIEW ger en SELECT-definition ett namn.', 'En vanlig MySQL-vy lagrar <b>inga egna data</b> – bara definitionen.', 'Läsning av vyn kör definitionen mot aktuell data, så ändrade grunddata syns nästa gång.']),
      B.sql(`CREATE OR REPLACE SQL SECURITY INVOKER
VIEW v_CourseStatistics AS
SELECT c.course_id AS CourseID, c.title,
       COUNT(e.student_id) AS student_count
FROM Courses AS c
LEFT JOIN Enrollments AS e ON e.course_id = c.course_id
GROUP BY c.course_id, c.title;

SELECT v.CourseID, v.title, v.student_count
FROM v_CourseStatistics AS v
ORDER BY v.CourseID ASC;`),
      B.sql(`-- the view is "live": add an enrollment and read again (run the CREATE above first)
INSERT INTO Enrollments (student_id, course_id, enrolled_on) VALUES (8, 6, '2026-12-02');
SELECT v.CourseID, v.title, v.student_count FROM v_CourseStatistics AS v WHERE v.CourseID = 6;`),
      B.p('Run the CREATE first. Filtering on top of a view uses WHERE (student_count is already a column of the view):', 'Kör CREATE först. Filtrering ovanpå vyn görs med WHERE (student_count är redan en kolumn i vyn):'),
      B.code(`SELECT v.CourseID, v.title, v.student_count
FROM v_CourseStatistics AS v
WHERE v.student_count >= 2
ORDER BY v.student_count DESC, v.CourseID ASC;`),
      B.list(['<b>Interface for the app:</b> the app sends a simple SELECT on stable column names; the JOIN and GROUP BY live in the view.', '<b>SQL SECURITY INVOKER:</b> the caller needs privileges on the view <i>and</i> the underlying tables. (DEFINER = runs with the creator\'s rights.)', 'A view with GROUP BY/COUNT is <b>not updatable</b>.', 'Schema changes can require an updated definition. <code>SHOW CREATE VIEW</code> shows it; <code>CREATE OR REPLACE VIEW</code> replaces it — keep the column names the app uses.'],
             ['<b>Gränssnitt för appen:</b> appen skickar en enkel SELECT på stabila kolumnnamn; JOIN och GROUP BY finns i vyn.', '<b>SQL SECURITY INVOKER:</b> anroparen behöver rättigheter till vyn <i>och</i> underlaget. (DEFINER = körs med skaparens rättigheter.)', 'En vy med GROUP BY/COUNT är <b>inte uppdateringsbar</b>.', 'Schemaändringar kan kräva ny definition. <code>SHOW CREATE VIEW</code> visar den; <code>CREATE OR REPLACE VIEW</code> ersätter den – bevara kolumnnamnen appen använder.']),
    ]},
    { h: { en: 'CTE — WITH name AS ( … ) for ONE statement', sv: 'CTE – WITH namn AS ( … ) för EN sats' }, blocks: [
      B.sql(`WITH CourseCounts AS (
    SELECT c.course_id AS CourseID, c.title,
           COUNT(e.student_id) AS student_count
    FROM Courses AS c
    LEFT JOIN Enrollments AS e ON e.course_id = c.course_id
    GROUP BY c.course_id, c.title
)
SELECT cc.CourseID, cc.title, cc.student_count
FROM CourseCounts AS cc
WHERE cc.student_count > (SELECT AVG(cc2.student_count) FROM CourseCounts AS cc2)
ORDER BY cc.CourseID ASC;`),
      B.list(['WITH names a temporary result <b>inside one statement</b>.', 'The next separate statement does <b>not</b> know the CTE name.', 'A CTE creates <b>no persistent</b> view or table.', 'The same CTE name can be used twice in the statement (outer query + average).'],
             ['WITH namnger ett tillfälligt resultat <b>inom en sats</b>.', 'Nästa fristående sats känner <b>inte</b> till CTE-namnet.', 'En CTE skapar <b>ingen beständig</b> vy eller tabell.', 'Samma CTE-namn kan användas två gånger i satsen (yttre fråga + medelvärde).']),
      B.table({ en: ['Form', 'Use when'], sv: ['Form', 'Använd när'] }, [
        ['Subquery', { en: 'A small inner calculation', sv: 'En liten inre beräkning' }],
        ['CTE', { en: 'Several query steps should be easier to read (in one statement)', sv: 'Flera frågesteg ska bli lättare att läsa (i en sats)' }],
        ['VIEW', { en: 'Many calls/apps need one shared, persistent data source name', sv: 'Flera anrop/appar behöver ett gemensamt, beständigt datakällenamn' }],
      ]),
    ]},
    { h: { en: 'Stored procedures: CREATE PROCEDURE + CALL', sv: 'Lagrade procedurer: CREATE PROCEDURE + CALL' }, blocks: [
      B.list(['CREATE PROCEDURE saves a <b>program</b> in the database.', 'An <b>IN parameter</b> receives a value when called.', '<b>BEGIN … END</b> can wrap several SQL statements.', '<b>CALL</b> runs the procedure with arguments.'],
             ['CREATE PROCEDURE sparar ett <b>program</b> i databasen.', '<b>IN-parametern</b> tar emot ett värde vid anropet.', '<b>BEGIN … END</b> kan omge flera SQL-kommandon.', '<b>CALL</b> kör proceduren med argument.']),
      B.sql(`DELIMITER $$
CREATE PROCEDURE p_GetCourse(IN p_CourseID INT)
SQL SECURITY INVOKER
READS SQL DATA
BEGIN
    SELECT c.course_id AS CourseID, c.title, c.starts_on
    FROM Courses AS c
    WHERE c.course_id = p_CourseID;
END$$
DELIMITER ;

CALL p_GetCourse(2);
CALL p_GetCourse(999);   -- empty result, not an error
CALL p_GetCourse(NULL);  -- NULL matches nothing with =`),
      B.note('<b>Why DELIMITER?</b> The statements inside BEGIN/END end with <code>;</code>. The mysql client would cut the definition at the first <code>;</code>, so <code>DELIMITER $$</code> temporarily changes the client\'s separator. A program driver (Python) sends the CREATE without DELIMITER lines.',
             '<b>Varför DELIMITER?</b> Satserna inne i BEGIN/END slutar med <code>;</code>. mysql-klienten skulle klippa definitionen vid första <code>;</code>, så <code>DELIMITER $$</code> byter klientens avgränsare tillfälligt. En programdriver (Python) skickar CREATE utan DELIMITER-rader.'),
      B.sql(`DELIMITER $$
CREATE PROCEDURE p_GetCourseDetails(IN p_CourseID INT)
SQL SECURITY INVOKER
READS SQL DATA
BEGIN
    SELECT c.course_id AS CourseID, c.title, COUNT(e.student_id) AS student_count
    FROM Courses AS c LEFT JOIN Enrollments AS e ON e.course_id = c.course_id
    WHERE c.course_id = p_CourseID
    GROUP BY c.course_id, c.title;

    SELECT s.student_id, s.full_name
    FROM Enrollments AS e
    INNER JOIN Students AS s ON s.student_id = e.student_id
    WHERE e.course_id = p_CourseID
    ORDER BY s.student_id ASC;
END$$
DELIMITER ;

CALL p_GetCourseDetails(2);   -- TWO result sets`),
      B.table({ en: ['Statement', 'What it does'], sv: ['Uttryck', 'Vad det gör'] }, [
        ['SELECT … FROM Courses', { en: 'Reads table rows', sv: 'Läser tabellrader' }], ['SELECT … FROM v_CourseStatistics', { en: 'Reads the view\'s result', sv: 'Läser vyns resultat' }],
        ['WITH … SELECT …', { en: 'Reads with a named query step', sv: 'Läser med namngivet frågesteg' }], ['CALL p_GetCourse(2)', { en: 'Runs a stored program (0, 1 or more result sets)', sv: 'Kör ett lagrat program (0, 1 eller flera resultat)' }],
      ]),
      B.exam('<b>Lifetimes:</b> a view or procedure stays between connections (it is a schema object). A CTE name only exists inside its statement. Read with SELECT, run with CALL. A client must read <b>all</b> result sets of a CALL.',
             '<b>Livslängd:</b> en vy eller procedure finns kvar mellan anslutningar (schemaobjekt). Ett CTE-namn gäller bara i sin sats. Läs med SELECT, kör med CALL. En klient måste läsa <b>alla</b> resultatuppsättningar från ett CALL.'),
      B.code(`SHOW CREATE PROCEDURE p_GetCourse;
DROP PROCEDURE IF EXISTS p_GetCourse;`),
    ]},
  ],
  keypoints: {
    en: ['VIEW = stored SELECT definition, no own data, always current.', 'CTE (WITH) = name valid in ONE statement only.', 'PROCEDURE = stored program, parameters, run with CALL; DELIMITER only needed in the mysql client.', 'COUNT(e.student_id) after LEFT JOIN → 0 for empty courses.', 'A missing ID in a procedure → empty result, not an error.'],
    sv: ['VY = sparad SELECT-definition, inga egna data, alltid aktuell.', 'CTE (WITH) = namn som gäller i EN sats.', 'PROCEDURE = lagrat program med parametrar, körs med CALL; DELIMITER behövs bara i mysql-klienten.', 'COUNT(e.student_id) efter LEFT JOIN → 0 för tomma kurser.', 'Saknat ID i en procedure → tomt resultat, inget fel.']
  },
  pitfalls: {
    en: ['Using COUNT(*) in the view (empty course gets 1).', 'Expecting a CTE name to exist in the next statement.', 'Forgetting DELIMITER in the mysql client / adding it in Python.', 'Reading only the first result set of a CALL.'],
    sv: ['COUNT(*) i vyn (tom kurs får 1).', 'Tro att CTE-namnet finns i nästa sats.', 'Glömma DELIMITER i mysql-klienten / lägga till det i Python.', 'Läsa bara första resultatuppsättningen från ett CALL.']
  }
},
{
  id: 'l7', num: 7, date: '7 dec',
  title: { en: 'Python, parameters, SQL injection & transactions', sv: 'Python, parametrar, SQL-injektion och transaktioner' },
  intro: { en: 'MySQL Connector/Python: connection, cursor, execute, fetch; %s parameters; SQL injection; try/except/finally with rollback; START TRANSACTION, COMMIT, ROLLBACK and the bank transfer.',
           sv: 'MySQL Connector/Python: anslutning, cursor, execute, fetch; %s-parametrar; SQL-injektion; try/except/finally med rollback; START TRANSACTION, COMMIT, ROLLBACK och banköverföringen.' },
  goals: {
    en: ['Connect from Python with MySQL Connector', 'Create, read and update students with explicit SQL', 'Bind user values as parameters', 'Handle errors and close resources', 'Use COMMIT and ROLLBACK for a transaction'],
    sv: ['Ansluta från Python med MySQL Connector', 'Skapa, hämta och uppdatera studenter med explicit SQL', 'Binda användarvärden som parametrar', 'Hantera fel och stänga resurser', 'Använda COMMIT och ROLLBACK för en transaktion']
  },
  sections: [
    { h: { en: 'Connection, cursor, execute, fetch', sv: 'Anslutning, cursor, execute, fetch' }, blocks: [
      B.code(`python -m venv .venv
# activate: source .venv/bin/activate   (Windows: .venv\\Scripts\\activate)
python -m pip install -r requirements.txt     # mysql-connector-python
cp config.example.json config.json            # secrets stay OUT of the source code`, 'bash'),
      B.list(['The <b>connection</b> is the session with MySQL.', 'A <b>cursor</b> sends SQL and holds the result.', '<code>execute()</code> runs an explicit query with given parameters.', '<code>fetchone()</code> → one row (or <code>None</code>); <code>fetchall()</code> → list of all rows.'],
             ['<b>Anslutningen</b> är sessionen mot MySQL.', 'En <b>cursor</b> skickar SQL och håller resultatet.', '<code>execute()</code> kör en explicit fråga med givna parametrar.', '<code>fetchone()</code> → en rad (eller <code>None</code>); <code>fetchall()</code> → lista med alla rader.']),
      B.code(`import mysql.connector

def connect(config):
    return mysql.connector.connect(
        host=config["host"], port=config["port"],
        user=config["user"], password=config["password"],
        database="SchoolDB",
        autocommit=False, connection_timeout=5,
    )

cnx = connect(config)
with cnx.cursor(dictionary=True) as cur:      # dictionary=True -> rows as dicts
    cur.execute("""
        SELECT s.student_id, s.full_name, s.email
        FROM Students AS s WHERE s.student_id = %s
    """, (1,))                                 # NOTE the comma: a 1-tuple
    student = cur.fetchone()                   # None if the id is missing
    print(student)
cnx.close()`, 'python'),
    ]},
    { h: { en: 'Parameters: SQL text and values are separate', sv: 'Parametrar: SQL-text och värden hålls isär' }, blocks: [
      B.list(['The SQL text describes <b>which operation</b>; the parameter tuple holds the <b>values</b>.', '<code>%s</code> is used for <b>all</b> types (also int and date).', '<b>Never</b> put quotes around <code>%s</code> yourself.', 'The tuple order follows the order of <code>%s</code> in the SQL.'],
             ['SQL-texten beskriver <b>vilken operation</b>; parametertupeln innehåller <b>värdena</b>.', '<code>%s</code> används för <b>alla</b> typer (även heltal och datum).', 'Omge <b>aldrig</b> <code>%s</code> med egna citattecken.', 'Ordningen i tupeln följer ordningen på <code>%s</code> i SQL-texten.']),
      B.code(`from datetime import date

sql = """INSERT INTO Students (full_name, email, started_on)
         VALUES (%s, %s, %s)"""
cur.execute(sql, (full_name, email, date(2026, 12, 7)))
new_id = cur.lastrowid          # the AUTO_INCREMENT id of THIS insert
cnx.commit()                    # autocommit=False -> must commit!

sql = """UPDATE Students AS s SET s.email = %s
         WHERE s.student_id = %s"""
cur.execute(sql, (email, student_id))
changed_rows = cur.rowcount     # 0 = no row matched (not an error!)
cnx.commit()`, 'python'),
      B.p('After a write, <b>read it back</b> with a new SELECT using the assigned ID to confirm what was really saved — and check another row that should not have changed.',
          'Efter en skrivning: <b>läs tillbaka</b> med en ny SELECT på det tilldelade ID:t för att bekräfta vad som sparades – och kontrollera en annan rad som inte skulle ändras.'),
    ]},
    { h: { en: 'SQL injection', sv: 'SQL-injektion' }, blocks: [
      B.p('SQL injection happens when <b>data is allowed to become SQL</b>: concatenated user input changes the intended structure of the query.', 'SQL-injektion uppstår när <b>data får bli SQL</b>: sammanfogad användarindata ändrar frågans avsedda struktur.'),
      B.code(`# ❌ DANGEROUS: string concatenation / f-string in the SQL text
term = input("Search: ")          # user types:  x' OR '1'='1
cur.execute(f"SELECT * FROM Students WHERE full_name LIKE '%{term}%'")
# -> ... LIKE '%x' OR '1'='1%'   returns EVERY row

# ✅ SAFE: constant SQL text, value bound as a parameter
sql = """SELECT s.student_id, s.full_name
         FROM Students AS s WHERE s.full_name LIKE %s
         ORDER BY s.student_id ASC"""
cur.execute(sql, (f"%{term}%",))  # the f-string only builds the VALUE
rows = cur.fetchall()`, 'python'),
      B.table({ en: ['Defence', 'What it protects'], sv: ['Skydd', 'Vad det skyddar'] }, [
        [{ en: '<b>Parameterisation</b>', sv: '<b>Parametrisering</b>' }, { en: 'The query <b>structure</b> — the value stays in the data role', sv: 'Frågans <b>struktur</b> – värdet stannar i datarollen' }],
        [{ en: '<b>Validation</b>', sv: '<b>Validering</b>' }, { en: 'That the value is reasonable (type, length, range)', sv: 'Att värdet är rimligt (typ, längd, intervall)' }],
        [{ en: '<b>Least privilege</b>', sv: '<b>Minsta behörighet</b>' }, { en: 'Limits the damage if something goes wrong (app account cannot DROP)', sv: 'Begränsar skadan om något går fel (appkontot kan inte DROP)' }],
      ]),
      B.warn('Parameters are for <b>values</b> only. A table name, column name or ASC/DESC <b>cannot</b> be a parameter — if the user may choose sorting, map their choice through a <b>hard-coded allow-list</b>: <code>{"name": "d.device_name", "price": "d.purchase_price"}</code> and reject anything else.',
             'Parametrar gäller bara <b>värden</b>. Tabellnamn, kolumnnamn eller ASC/DESC <b>kan inte</b> vara parametrar – om användaren får välja sortering, mappa valet via en <b>hårdkodad tillåten lista</b>: <code>{"name": "d.device_name", "price": "d.purchase_price"}</code> och avvisa allt annat.'),
      B.exam('Exam Q3: "Which measure best protects against the search term changing the SQL structure?" → <b>B. Parameterised queries where the user value is sent as a parameter.</b> (Hiding the DB name, min length or admin rights do not help — admin rights make it worse.)',
             'Tentafråga 3: ”Vilken åtgärd skyddar bäst mot att sökordet förändrar SQL-frågans struktur?” → <b>B. Parametriserade SQL-frågor där användarvärdet skickas som parameter.</b> (Dölja DB-namnet, minst tre tecken eller adminrättigheter hjälper inte – adminrättigheter gör det värre.)'),
      B.tip('Try it live in <b>Experiments → SQL injection lab</b>.', 'Prova live i <b>Experiment → SQL-injektionslabbet</b>.'),
    ]},
    { h: { en: 'Error handling: try / except / finally', sv: 'Felhantering: try / except / finally' }, blocks: [
      B.code(`cnx = connect(config)
try:
    with cnx.cursor() as cur:
        cur.execute(sql, params)      # the operation
    cnx.commit()                      # success -> save
except Exception:
    cnx.rollback()                    # failure -> undo this transaction's changes
    raise                             # let the caller see/log the error
finally:
    cnx.close()                       # ALWAYS release the connection`, 'python'),
      B.list(['A missing student ID can be a <b>normal empty answer</b> (None / rowcount 0) — the app decides how to show it.', 'Wrong password or a too-long value is a <b>real error</b>.', 'Logs need context but <b>no passwords or sensitive values</b>.', 'Read the result completely before the next query; always close cursor and connection.'],
             ['Ett saknat student-ID kan vara ett <b>normalt tomt svar</b> (None / rowcount 0) – appen bestämmer hur det visas.', 'Fel lösenord eller för långt värde är ett <b>riktigt fel</b>.', 'Loggen behöver sammanhang men <b>inga lösenord eller känsliga värden</b>.', 'Läs resultatet färdigt före nästa fråga; stäng alltid cursor och anslutning.']),
    ]},
    { h: { en: 'Transactions: START TRANSACTION, COMMIT, ROLLBACK', sv: 'Transaktioner: START TRANSACTION, COMMIT, ROLLBACK' }, blocks: [
      B.p('A transaction groups changes that belong together: the debit and the credit must succeed <b>together or not at all</b> (atomicity). Both must use the <b>same connection</b>.',
          'En transaktion samlar samhörande ändringar: debitering och kreditering ska lyckas <b>tillsammans eller inte alls</b> (atomicitet). Båda måste använda <b>samma anslutning</b>.'),
      B.sql(`USE BankDB;
START TRANSACTION;
UPDATE Accounts AS a SET a.balance = a.balance - 125.00 WHERE a.account_id = 1;
UPDATE Accounts AS a SET a.balance = a.balance + 125.00 WHERE a.account_id = 2;
COMMIT;
SELECT a.account_id, a.owner_name, a.balance FROM Accounts AS a ORDER BY a.account_id;`),
      B.sql(`START TRANSACTION;
UPDATE Accounts AS a SET a.balance = a.balance - 25.00 WHERE a.account_id = 1;
SELECT a.account_id, a.balance FROM Accounts AS a ORDER BY a.account_id ASC;  -- inside: 975
ROLLBACK;
SELECT a.account_id, a.balance FROM Accounts AS a ORDER BY a.account_id ASC;  -- after: 1000 again`),
      B.code(`def transfer(cnx, source_id, target_id, amount, fail_after_debit=False):
    # checks: amount > 0, max 2 decimals, accounts exist and differ, enough balance
    cur = cnx.cursor()
    try:
        cnx.start_transaction()
        for account_id in sorted((source_id, target_id)):   # lock in the same order -> no deadlock
            cur.execute("SELECT a.balance FROM Accounts AS a "
                        "WHERE a.account_id = %s FOR UPDATE", (account_id,))
            ...
        cur.execute(SQL_DEBIT, (amount, source_id))
        if fail_after_debit:
            raise RuntimeError("Simulated error after debit")
        cur.execute(SQL_CREDIT, (amount, target_id))
        cnx.commit()
    except Exception:
        cnx.rollback()       # the debit is undone -> total stays 1500.00
        raise
    finally:
        cur.close()`, 'python'),
      B.table({ en: ['State', 'Account 1', 'Account 2', 'Total'], sv: ['Läge', 'Konto 1', 'Konto 2', 'Totalt'] }, [
        [{ en: 'Start', sv: 'Start' }, '1000.00', '500.00', '1500.00'], [{ en: '125.00 succeeds', sv: '125,00 lyckas' }, '875.00', '625.00', '1500.00'], [{ en: '50.00 fails after debit → ROLLBACK', sv: '50,00 avbryts efter debitering → ROLLBACK' }, '875.00', '625.00', '1500.00'],
      ]),
      B.exam('Exam Q4 model points: both operations in <b>one transaction</b> because they must succeed together (atomicity — money must not disappear). When the second fails: <b>ROLLBACK</b> (and report/log the error). <b>COMMIT</b> only when <b>both</b> succeeded. A successful ROLLBACK returns the data to the state before the transaction: account A has its 500 kr back, B unchanged, total unchanged. Then <b>verify with a SELECT</b>.',
             'Tentafråga 4, modellpunkter: båda operationerna i <b>samma transaktion</b> eftersom de ska lyckas tillsammans (atomicitet – pengar får inte försvinna). När den andra misslyckas: <b>ROLLBACK</b> (och rapportera/logga felet). <b>COMMIT</b> först när <b>båda</b> lyckats. En lyckad ROLLBACK återför data till läget före transaktionen: konto A har sina 500 kr kvar, B oförändrat, totalsumman oförändrad. Kontrollera sedan med <b>SELECT</b>.'),
      B.list(['<b>FOR UPDATE</b> locks the rows read so nobody else changes them before COMMIT; lock in a fixed order (sorted IDs) to avoid deadlocks.', '<b>DDL</b> (CREATE/ALTER TABLE) causes an <b>implicit COMMIT</b> — keep it outside the transaction.', 'An error <b>during COMMIT</b> gives an uncertain outcome: the server might have saved. A blind retry could transfer twice → need traceability and duplicate protection.', 'ACID: <b>A</b>tomicity, <b>C</b>onsistency, <b>I</b>solation, <b>D</b>urability.'],
             ['<b>FOR UPDATE</b> låser lästa rader så ingen annan ändrar dem före COMMIT; lås i fast ordning (sorterade ID) för att undvika deadlock.', '<b>DDL</b> (CREATE/ALTER TABLE) ger <b>implicit COMMIT</b> – håll det utanför transaktionen.', 'Fel <b>under COMMIT</b> ger osäkert utfall: servern kan ha sparat. Blind återkörning kan föra över två gånger → spårbarhet och dubblettskydd behövs.', 'ACID: <b>A</b>tomicitet, <b>C</b>onsistency (konsistens), <b>I</b>solering, <b>D</b>urability (beständighet).']),
      B.tip('Click through it in <b>Experiments → Bank transaction simulator</b>.', 'Klicka igenom i <b>Experiment → Banktransaktionssimulatorn</b>.'),
    ]},
  ],
  keypoints: {
    en: ['%s placeholders + a tuple of values; never quote %s; never f-string the SQL text.', 'autocommit=False → call commit(); on error rollback(); finally close().', 'rowcount 0 / fetchone() None = normal "no hit", the app decides.', 'Identifiers (columns, ASC/DESC) via an allow-list, not parameters.', 'Transaction: all-or-nothing; COMMIT after all steps succeeded; ROLLBACK restores the previous state.'],
    sv: ['%s-platshållare + tupel med värden; citera aldrig %s; f-stringa aldrig SQL-texten.', 'autocommit=False → anropa commit(); vid fel rollback(); finally close().', 'rowcount 0 / fetchone() None = normalt ”ingen träff”, appen bestämmer.', 'Identifierare (kolumner, ASC/DESC) via tillåten lista, inte parametrar.', 'Transaktion: allt eller inget; COMMIT när alla steg lyckats; ROLLBACK återställer tidigare läge.']
  },
  pitfalls: {
    en: ['(1) instead of (1,) for a one-value tuple.', 'Forgetting commit() with autocommit=False — the write silently disappears.', 'try/except without rollback leaves the transaction open.', 'Putting the debit and credit on different connections.'],
    sv: ['(1) i stället för (1,) för en tupel med ett värde.', 'Glömma commit() med autocommit=False – skrivningen försvinner tyst.', 'try/except utan rollback lämnar transaktionen öppen.', 'Debitering och kreditering på olika anslutningar.']
  }
},
{
  id: 'l8', num: 8, date: '9 dec',
  title: { en: 'Indexes, privileges & safe operations', sv: 'Index, behörigheter och säker drift' },
  intro: { en: '⚠ This lesson\'s slides were not in your folder. Content is based on the topics announced in lesson 7: INDEX and EXPLAIN ANALYZE, GRANT/REVOKE and an account that can only read one view, Primary/Replica, backup and restore.',
           sv: '⚠ Denna lektions bilder fanns inte i din mapp. Innehållet bygger på ämnena som aviserades i lektion 7: INDEX och EXPLAIN ANALYZE, GRANT/REVOKE och ett konto för en enda vy, Primary/Replica, backup och återställning.' },
  goals: {
    en: ['Explain what an index is and when it helps', 'Read EXPLAIN output', 'Create an application account with least privilege (GRANT/REVOKE)', 'Describe primary/replica and backup/restore'],
    sv: ['Förklara vad ett index är och när det hjälper', 'Läsa EXPLAIN-resultat', 'Skapa ett applikationskonto med minsta behörighet (GRANT/REVOKE)', 'Beskriva primary/replica och backup/återställning']
  },
  sections: [
    { h: { en: 'INDEX — like the index of a book', sv: 'INDEX – som registret i en bok' }, blocks: [
      B.list(['Without an index MySQL must <b>scan every row</b> (full table scan) to find matches.', 'An index (B-tree in InnoDB) is a sorted structure that lets MySQL <b>jump</b> to matching rows.', 'PRIMARY KEY and UNIQUE automatically create indexes. InnoDB also requires an index on FK columns (it creates one if missing).', '<b>Cost:</b> indexes take space and make INSERT/UPDATE/DELETE slightly slower (the index must be updated).', 'Index columns used often in <b>WHERE, JOIN … ON, ORDER BY</b> with many rows and selective values.'],
             ['Utan index måste MySQL <b>läsa varje rad</b> (full table scan) för att hitta träffar.', 'Ett index (B-träd i InnoDB) är en sorterad struktur som låter MySQL <b>hoppa</b> till matchande rader.', 'PRIMARY KEY och UNIQUE skapar automatiskt index. InnoDB kräver även index på FK-kolumner (skapas om det saknas).', '<b>Kostnad:</b> index tar plats och gör INSERT/UPDATE/DELETE något långsammare (indexet måste uppdateras).', 'Indexera kolumner som ofta används i <b>WHERE, JOIN … ON, ORDER BY</b> med många rader och selektiva värden.']),
      B.code(`CREATE INDEX idx_students_email ON Students (email);
CREATE INDEX idx_enroll_course ON Enrollments (course_id);       -- composite PK (student_id, course_id) does not help "WHERE course_id = ?"
CREATE INDEX idx_tickets_status_created ON Tickets (status, created_at);  -- composite: leftmost column first
SHOW INDEX FROM Students;
DROP INDEX idx_students_email ON Students;`),
      B.note('<b>Composite index rule (leftmost prefix):</b> an index on (status, created_at) helps <code>WHERE status = \'open\'</code> and <code>WHERE status = \'open\' AND created_at &lt; …</code>, but not <code>WHERE created_at &lt; …</code> alone. Functions on the column (<code>WHERE YEAR(created_at) = 2026</code>) and leading wildcards (<code>LIKE \'%son\'</code>) usually prevent index use.',
             '<b>Regel för sammansatt index (vänsterprefix):</b> ett index på (status, created_at) hjälper <code>WHERE status = \'open\'</code> och <code>WHERE status = \'open\' AND created_at &lt; …</code>, men inte <code>WHERE created_at &lt; …</code> ensamt. Funktioner på kolumnen (<code>WHERE YEAR(created_at) = 2026</code>) och inledande jokertecken (<code>LIKE \'%son\'</code>) hindrar oftast indexanvändning.'),
    ]},
    { h: { en: 'EXPLAIN and EXPLAIN ANALYZE', sv: 'EXPLAIN och EXPLAIN ANALYZE' }, blocks: [
      B.list(['<code>EXPLAIN SELECT …</code> shows the <b>plan</b> without running the query: <code>type</code> (ALL = full scan, ref/range/const = index), <code>key</code> (chosen index), <code>rows</code> (estimated rows examined).', '<code>EXPLAIN ANALYZE SELECT …</code> (MySQL 8) <b>runs</b> the query and shows actual time and rows per step.', 'Compare before and after CREATE INDEX: rows examined should drop.'],
             ['<code>EXPLAIN SELECT …</code> visar <b>planen</b> utan att köra frågan: <code>type</code> (ALL = full scan, ref/range/const = index), <code>key</code> (valt index), <code>rows</code> (uppskattat antal undersökta rader).', '<code>EXPLAIN ANALYZE SELECT …</code> (MySQL 8) <b>kör</b> frågan och visar faktisk tid och rader per steg.', 'Jämför före och efter CREATE INDEX: antalet undersökta rader ska minska.']),
      B.sql(`EXPLAIN SELECT s.student_id, s.full_name FROM Students AS s WHERE s.email = 'erik@example.test';
CREATE INDEX idx_students_email ON Students (email);
EXPLAIN SELECT s.student_id, s.full_name FROM Students AS s WHERE s.email = 'erik@example.test';`),
      B.p('(The sandbox shows SQLite\'s plan: <code>SCAN</code> = full scan, <code>SEARCH … USING INDEX</code> = index used.) For a real speed test, try <b>Experiments → Index speed lab</b> with 100 000 rows.',
          '(Sandlådan visar SQLites plan: <code>SCAN</code> = full scan, <code>SEARCH … USING INDEX</code> = index används.) För ett riktigt hastighetstest, prova <b>Experiment → Indexlabbet</b> med 100 000 rader.'),
    ]},
    { h: { en: 'Users and privileges: GRANT / REVOKE', sv: 'Användare och behörigheter: GRANT / REVOKE' }, blocks: [
      B.p('<b>Principle of least privilege:</b> each account gets only what it needs. The app should never connect as root.', '<b>Principen om minsta behörighet:</b> varje konto får bara det som behövs. Appen ska aldrig ansluta som root.'),
      B.code(`-- an account that may ONLY read one view
CREATE USER 'report_reader'@'%' IDENTIFIED BY '<strong password>';
GRANT SELECT ON SchoolDB.v_CourseStatistics TO 'report_reader'@'%';

-- the student app: CRUD on its tables, nothing else (no DROP, no GRANT)
CREATE USER 'app_student'@'%' IDENTIFIED BY '<strong password>';
GRANT SELECT, INSERT, UPDATE ON SchoolDB.Students TO 'app_student'@'%';
GRANT SELECT ON SchoolDB.v_CourseStatistics TO 'app_student'@'%';

SHOW GRANTS FOR 'app_student'@'%';
REVOKE UPDATE ON SchoolDB.Students FROM 'app_student'@'%';
DROP USER 'report_reader'@'%';`),
      B.list(['Privileges can be given on levels: <code>*.*</code> (server), <code>db.*</code> (database), <code>db.table</code>, or columns.', 'Common privileges: SELECT, INSERT, UPDATE, DELETE, EXECUTE (procedures), CREATE, ALTER, DROP, ALL PRIVILEGES.', '<b>View as security layer:</b> with SQL SECURITY DEFINER, a user granted SELECT on the view can read it <i>without</i> rights on the base tables → expose only certain columns/rows. With INVOKER (used in the course) the caller also needs rights on the underlying tables.', 'Same idea for procedures: GRANT EXECUTE ON PROCEDURE db.p_GetCourse TO …'],
             ['Behörigheter kan ges på nivåer: <code>*.*</code> (server), <code>db.*</code> (databas), <code>db.tabell</code> eller kolumner.', 'Vanliga behörigheter: SELECT, INSERT, UPDATE, DELETE, EXECUTE (procedurer), CREATE, ALTER, DROP, ALL PRIVILEGES.', '<b>Vy som säkerhetslager:</b> med SQL SECURITY DEFINER kan en användare med SELECT på vyn läsa den <i>utan</i> rättigheter på grundtabellerna → exponera bara vissa kolumner/rader. Med INVOKER (som i kursen) behöver anroparen även rätt till underlaget.', 'Samma idé för procedurer: GRANT EXECUTE ON PROCEDURE db.p_GetCourse TO …']),
      B.exam('Requirement 13 of the project + likely exam topic: describe <b>privileges</b> (least privilege, separate app account), <b>SQL injection</b> (parameterised queries) and <b>referential integrity</b> (FK rules). Mention all three together.',
             'Projektkrav 13 + troligt tentaämne: beskriv <b>behörigheter</b> (minsta behörighet, separat appkonto), <b>SQL-injektion</b> (parametriserade frågor) och <b>referensintegritet</b> (FK-regler). Nämn alla tre tillsammans.'),
    ]},
    { h: { en: 'Replication, backup and restore', sv: 'Replikering, backup och återställning' }, blocks: [
      B.list(['<b>Primary/Replica:</b> the primary receives all writes; replicas copy the changes (via the binary log) and can serve <b>reads</b> → scale reads, have a standby if the primary fails. Replication is usually asynchronous: a replica can lag slightly.', '<b>Replication is not a backup:</b> a mistaken DELETE is replicated too!', '<b>Logical backup:</b> <code>mysqldump</code> writes SQL (CREATE + INSERT) to a file.', '<b>Restore</b>: run the dump into a (new/empty) database. <b>A backup is only proven when a restore has been tested.</b>', 'Point-in-time recovery: full backup + binary logs up to just before the mistake.'],
             ['<b>Primary/Replica:</b> primären tar emot alla skrivningar; replikerna kopierar ändringarna (via binärloggen) och kan betjäna <b>läsningar</b> → skala läsningar, ha reserv om primären fallerar. Replikering är oftast asynkron: en replik kan ligga lite efter.', '<b>Replikering är ingen backup:</b> en felaktig DELETE replikeras också!', '<b>Logisk backup:</b> <code>mysqldump</code> skriver SQL (CREATE + INSERT) till en fil.', '<b>Återställning</b>: kör dumpen i en (ny/tom) databas. <b>En backup är bevisad först när återställning har testats.</b>', 'Point-in-time recovery: full backup + binärloggar fram till precis före misstaget.']),
      B.code(`# backup (consistent snapshot for InnoDB, includes procedures)
mysqldump -u root -p --single-transaction --routines SchoolDB > schooldb_backup.sql

# restore into an empty database
mysql -u root -p -e "CREATE DATABASE SchoolDB_restore"
mysql -u root -p SchoolDB_restore < schooldb_backup.sql

# Docker variant used in the course labs
docker compose exec mysql mysqldump -u root -p --single-transaction SchoolDB > backup.sql`, 'bash'),
    ]},
  ],
  keypoints: {
    en: ['Index = faster reads (WHERE/JOIN/ORDER BY), slower writes, more space.', 'EXPLAIN shows the plan (type ALL = full scan); EXPLAIN ANALYZE also runs it.', 'Least privilege: app account with only the needed GRANTs; never root.', 'Replica ≠ backup. A backup counts only when the restore is tested.'],
    sv: ['Index = snabbare läsning (WHERE/JOIN/ORDER BY), långsammare skrivning, mer plats.', 'EXPLAIN visar planen (type ALL = full scan); EXPLAIN ANALYZE kör den också.', 'Minsta behörighet: appkonto med bara nödvändiga GRANT; aldrig root.', 'Replik ≠ backup. En backup räknas först när återställningen är testad.']
  },
  pitfalls: {
    en: ['Indexing every column "just in case".', 'Expecting an index on (a, b) to help a query on b alone.', 'Letting the app connect as root.', 'Never testing the restore.'],
    sv: ['Indexera varje kolumn ”för säkerhets skull”.', 'Tro att index på (a, b) hjälper en fråga på bara b.', 'Låta appen ansluta som root.', 'Aldrig testa återställningen.']
  }
}
);
