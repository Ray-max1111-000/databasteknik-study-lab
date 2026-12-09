// Guided projects. The SQL lives in projects/<id>/sql/schema.sql + seed.sql (single source of truth,
// also used by the Python/Java programs); this file holds the steps, which reference it by tokens:
//   'schema' | 'seed' | 'schema-Loans' (schema without table Loans) | 'seed-Loans' (seed without Loans rows)
(function () {
  const tx = (en, sv) => ({ en, sv });
  const S = (o) => o; // step

  // ---------- ER diagram helper ----------
  window.erSvg = function (ents, rels, w, h) {
    const BW = 170, RH = 17;
    const pos = {};
    ents.forEach((e) => { pos[e.name] = { x: e.x, y: e.y, w: BW, h: 30 + e.cols.length * RH }; });
    const ctr = (p) => ({ x: p.x + p.w / 2, y: p.y + p.h / 2 });
    const edge = (p, toward) => { // intersection of the box border with the line toward another point
      const c = ctr(p), dx = toward.x - c.x, dy = toward.y - c.y;
      const sx = dx === 0 ? Infinity : (p.w / 2) / Math.abs(dx), sy = dy === 0 ? Infinity : (p.h / 2) / Math.abs(dy);
      const s = Math.min(sx, sy); return { x: c.x + dx * s, y: c.y + dy * s };
    };
    let lines = '';
    rels.forEach(([a, b, ca, cb]) => {
      const pa = pos[a], pb = pos[b]; const A = edge(pa, ctr(pb)), Bp = edge(pb, ctr(pa));
      lines += `<line x1="${A.x}" y1="${A.y}" x2="${Bp.x}" y2="${Bp.y}" stroke="currentColor" stroke-width="1.4"/>`;
      const la = { x: A.x + (Bp.x - A.x) * 0.16, y: A.y + (Bp.y - A.y) * 0.16 }, lb = { x: A.x + (Bp.x - A.x) * 0.84, y: A.y + (Bp.y - A.y) * 0.84 };
      lines += `<text x="${la.x + 4}" y="${la.y - 4}" font-size="11" font-weight="700" fill="var(--warn)">${ca}</text><text x="${lb.x + 4}" y="${lb.y - 4}" font-size="11" font-weight="700" fill="var(--warn)">${cb}</text>`;
    });
    let boxes = '';
    ents.forEach((e) => {
      const p = pos[e.name];
      boxes += `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="7" fill="var(--panel)" stroke="var(--accent)" stroke-width="1.5"/>
        <rect x="${p.x}" y="${p.y}" width="${p.w}" height="24" rx="7" fill="var(--accent-soft)"/>
        <text x="${p.x + p.w / 2}" y="${p.y + 16}" text-anchor="middle" font-weight="700" font-size="12.5" fill="currentColor">${e.name}</text>`;
      e.cols.forEach((c, i) => { boxes += `<text x="${p.x + 8}" y="${p.y + 40 + i * RH}" font-size="11" font-family="monospace" fill="currentColor">${c}</text>`; });
    });
    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="color:var(--text);font-family:system-ui;max-width:${w}px">${lines}${boxes}</svg>`;
  };

  const P = [];

  // =====================================================================
  // 1. LIBRARY (Python) — beginner, every requirement step by step
  // =====================================================================
  P.push({
    id: 'library', icon: '📚', db: 'LibraryDB', lang: 'Python', level: tx('Beginner → solid', 'Nybörjare → stabil'),
    title: tx('Library lending system', 'Bibliotekets utlåningssystem'),
    pitch: tx('Books, authors, physical copies, members and loans. Covers all 14 assignment requirements one by one, with a Python console program.', 'Böcker, författare, fysiska exemplar, medlemmar och lån. Går igenom alla 14 krav ett i taget, med ett konsolprogram i Python.'),
    learn: tx(['The difference between a <b>work</b> (Book) and a <b>physical item</b> (Copy)', 'M:N with a junction table (Book ⟷ Author)', 'History tables: a loan row is never deleted, <code>returned_on IS NULL</code> means "still out"', 'Safe lending with <code>INSERT … SELECT … WHERE NOT EXISTS</code>', 'Python + parameterised queries + transactions'],
              ['Skillnaden mellan ett <b>verk</b> (Book) och ett <b>fysiskt exemplar</b> (Copy)', 'M:N med kopplingstabell (Book ⟷ Author)', 'Historiktabeller: en lånerad raderas aldrig, <code>returned_on IS NULL</code> betyder ”fortfarande utlånad”', 'Säker utlåning med <code>INSERT … SELECT … WHERE NOT EXISTS</code>', 'Python + parametriserade frågor + transaktioner']),
    er: () => erSvg([
      { name: 'Genres', x: 20, y: 20, cols: ['PK genre_id', 'name (UNIQUE)'] },
      { name: 'Books', x: 270, y: 20, cols: ['PK book_id', 'isbn (UNIQUE)', 'title', 'published_year', 'FK genre_id'] },
      { name: 'BookAuthors', x: 520, y: 20, cols: ['PK,FK book_id', 'PK,FK author_id'] },
      { name: 'Authors', x: 760, y: 20, cols: ['PK author_id', 'full_name', 'born_year'] },
      { name: 'Copies', x: 270, y: 200, cols: ['PK copy_id', 'FK book_id', 'barcode (UNIQUE)', 'shelf'] },
      { name: 'Loans', x: 520, y: 200, cols: ['PK loan_id', 'FK copy_id', 'FK member_id', 'loaned_on', 'due_on', 'returned_on'] },
      { name: 'Members', x: 760, y: 200, cols: ['PK member_id', 'full_name', 'email (UNIQUE)', 'phone', 'joined_on'] },
    ], [['Genres', 'Books', '1', '0..*'], ['Books', 'BookAuthors', '1', '0..*'], ['Authors', 'BookAuthors', '1', '0..*'], ['Books', 'Copies', '1', '0..*'], ['Copies', 'Loans', '1', '0..*'], ['Members', 'Loans', '1', '0..*']], 940, 340),
    program: { path: 'projects/library/python', run: 'cd projects/library/python\npython3 -m venv .venv && source .venv/bin/activate\npip install -r requirements.txt\ncp config.example.json config.json\npython app.py' },
    steps: [
      S({ id: 'lib-1', req: [1], kind: 'theory', title: tx('Describe the application', 'Beskriv applikationen'),
        task: tx('Before any SQL: who uses the system, what must it remember, and what actions do users take? Write 4–6 sentences (this becomes requirement 1 of the report).', 'Före all SQL: vem använder systemet, vad måste det komma ihåg och vilka handlingar gör användarna? Skriv 4–6 meningar (blir krav 1 i rapporten).'),
        model: tx('A municipal library lends books to its members. <b>Staff</b> register books (with ISBN, title, year, genre and one or more authors), add physical copies with barcodes, register members and handle loans and returns. <b>Members</b> search the catalogue and see their active loans and due dates. The database must remember every loan (also returned ones) to report popular genres and overdue loans. Actions: search books, lend a copy, return a copy, register/update/remove members, list overdue loans, report loans per genre.',
                  'Ett kommunalt bibliotek lånar ut böcker till sina medlemmar. <b>Personal</b> registrerar böcker (ISBN, titel, år, genre och en eller flera författare), lägger till fysiska exemplar med streckkod, registrerar medlemmar och hanterar lån och återlämningar. <b>Medlemmar</b> söker i katalogen och ser sina aktiva lån och förfallodatum. Databasen måste minnas varje lån (även återlämnade) för att kunna rapportera populära genrer och försenade lån. Handlingar: söka böcker, låna ut ett exemplar, återlämna, registrera/ändra/ta bort medlemmar, lista försenade lån, rapportera lån per genre.') }),
      S({ id: 'lib-2', req: [2, 4], kind: 'theory', title: tx('Read the ER diagram', 'Läs ER-diagrammet'),
        task: tx('Look at the diagram above. a) Which relationships are One-to-Many and which is Many-to-Many? b) Why is <b>Copies</b> a separate table from Books? c) Why does Loans point to a <i>copy</i> and not to a <i>book</i>? d) Why is a loan never deleted when the book is returned?', 'Titta på diagrammet ovan. a) Vilka relationer är One-to-Many och vilken är Many-to-Many? b) Varför är <b>Copies</b> en egen tabell? c) Varför pekar Loans på ett <i>exemplar</i> och inte på en <i>bok</i>? d) Varför raderas aldrig ett lån när boken lämnas tillbaka?'),
        model: tx('a) 1:N: Genres→Books, Books→Copies, Copies→Loans, Members→Loans. M:N: Books⟷Authors through BookAuthors (one row per book–author pair, composite PK). b) A book (the work: ISBN, title) can exist in many physical copies; data about the work is stored once (no redundancy, 2NF/3NF) and each copy gets its own barcode and shelf. c) You lend out a specific physical item — two members can borrow two copies of the same book at the same time, and we must know which item is missing. d) Loans is a <b>history</b> table: returned_on is set instead of deleting, so we keep statistics (loans per genre) and a trail of who had what. FKs use RESTRICT so history can\'t silently disappear.',
                  'a) 1:N: Genres→Books, Books→Copies, Copies→Loans, Members→Loans. M:N: Books⟷Authors via BookAuthors (en rad per bok–författar-par, sammansatt PK). b) En bok (verket: ISBN, titel) kan finnas i många fysiska exemplar; uppgifter om verket lagras en gång (ingen redundans, 2NF/3NF) och varje exemplar får egen streckkod och hylla. c) Man lånar ut ett specifikt fysiskt exemplar – två medlemmar kan låna två exemplar av samma bok samtidigt, och vi måste veta vilket som saknas. d) Loans är en <b>historiktabell</b>: returned_on sätts i stället för att radera, så vi behåller statistik (lån per genre) och spårbarhet. FK använder RESTRICT så att historik inte försvinner i tysthet.') }),
      S({ id: 'lib-3', req: [3, 4], title: tx('Create Genres and Books (One-to-Many)', 'Skapa Genres och Books (One-to-Many)'),
        task: tx('Create <code>Genres</code> (genre_id auto PK, name max 50, required, unique) and <code>Books</code> (book_id auto PK, isbn max 17 required unique, title max 200 required, published_year SMALLINT optional, genre_id required FK → Genres with ON DELETE RESTRICT).', 'Skapa <code>Genres</code> (genre_id auto-PK, name högst 50, obligatorisk, unik) och <code>Books</code> (book_id auto-PK, isbn högst 17 obligatorisk unik, title högst 200 obligatorisk, published_year SMALLINT frivillig, genre_id obligatorisk FK → Genres med ON DELETE RESTRICT).'),
        hint: tx('Parent before child. The FK lives on the "many" side (Books). Why is isbn VARCHAR and not a number?', 'Förälder före barn. FK ligger på ”många”-sidan (Books). Varför är isbn VARCHAR och inte ett tal?'),
        solution: { tables: ['Genres', 'Books'] }, setup: [],
        check: { verify: `INSERT INTO Genres (genre_id, name) VALUES (1, 'Databaser');
INSERT INTO Books (book_id, isbn, title, published_year, genre_id) VALUES (1, '978-0', 'A', 2020, 1);
INSERT INTO Books (book_id, isbn, title, genre_id) VALUES (2, '978-1', 'B', 1);
SELECT COUNT(*) FROM Books;
INSERT INTO Books (book_id, isbn, title, genre_id) VALUES (3, '978-2', 'C', 99);
INSERT INTO Books (book_id, isbn, title, genre_id) VALUES (4, '978-0', 'D', 1);
INSERT INTO Genres (genre_id, name) VALUES (2, 'Databaser');
INSERT INTO Books (book_id, isbn, title, genre_id) VALUES (5, '978-5', NULL, 1);
DELETE FROM Genres WHERE genre_id = 1;` },
        explain: tx('The checker inserts valid rows, then tries a missing genre (FK), a duplicate ISBN (UNIQUE), a duplicate genre name, a NULL title and deleting a used genre (RESTRICT) — each must be refused.', 'Rättningen lägger in giltiga rader och provar sedan saknad genre (FK), dubblett-ISBN (UNIQUE), dubblett genrenamn, NULL-titel och att radera en använd genre (RESTRICT) – alla ska nekas.') }),
      S({ id: 'lib-4', req: [3, 4], title: tx('Create BookAuthors (Many-to-Many)', 'Skapa BookAuthors (Many-to-Many)'),
        task: tx('All other tables exist. Create the junction table <code>BookAuthors(book_id, author_id)</code>: composite PK, FK to Books with <b>CASCADE</b> (if a book record is removed its author links go too), FK to Authors with <b>RESTRICT</b> (an author who has books can\'t be deleted).', 'Alla andra tabeller finns. Skapa kopplingstabellen <code>BookAuthors(book_id, author_id)</code>: sammansatt PK, FK till Books med <b>CASCADE</b> (tas en bok bort försvinner dess författarkopplingar), FK till Authors med <b>RESTRICT</b> (en författare med böcker kan inte raderas).'),
        solution: { tables: ['BookAuthors'] }, setup: ['schema-BookAuthors', 'seed-BookAuthors'],
        check: { verify: `INSERT INTO BookAuthors (book_id, author_id) VALUES (1, 1), (2, 1), (2, 2), (8, 6);
INSERT INTO BookAuthors (book_id, author_id) VALUES (1, 3);
SELECT COUNT(*) FROM BookAuthors;
INSERT INTO BookAuthors (book_id, author_id) VALUES (1, 3);
INSERT INTO BookAuthors (book_id, author_id) VALUES (1, 99);
DELETE FROM Books WHERE book_id = 8;
SELECT COUNT(*) FROM BookAuthors WHERE book_id = 8;
DELETE FROM Authors WHERE author_id = 1;` } }),
      S({ id: 'lib-5', req: [3], title: tx('Create Loans (a history table with a CHECK)', 'Skapa Loans (historiktabell med CHECK)'),
        task: tx('Create <code>Loans</code>: loan_id auto PK; copy_id and member_id required FKs (both RESTRICT); loaned_on and due_on required DATEs; returned_on optional DATE; a CHECK that due_on is not before loaned_on.', 'Skapa <code>Loans</code>: loan_id auto-PK; copy_id och member_id obligatoriska FK (båda RESTRICT); loaned_on och due_on obligatoriska DATE; returned_on frivilligt DATE; en CHECK att due_on inte ligger före loaned_on.'),
        hint: tx('<code>CONSTRAINT chk_loans_due CHECK (due_on &gt;= loaned_on)</code>', '<code>CONSTRAINT chk_loans_due CHECK (due_on &gt;= loaned_on)</code>'),
        solution: { tables: ['Loans'] }, setup: ['schema-Loans', 'seed-Loans'],
        check: { verify: `INSERT INTO Loans (loan_id, copy_id, member_id, loaned_on, due_on) VALUES (1, 1, 1, '2026-12-01', '2026-12-22');
SELECT COUNT(*) FROM Loans WHERE returned_on IS NULL;
INSERT INTO Loans (loan_id, copy_id, member_id, loaned_on, due_on) VALUES (2, 1, 1, '2026-12-10', '2026-12-01');
INSERT INTO Loans (loan_id, copy_id, member_id, loaned_on, due_on) VALUES (3, 99, 1, '2026-12-01', '2026-12-22');
INSERT INTO Loans (loan_id, copy_id, member_id, loaned_on, due_on) VALUES (4, 1, 99, '2026-12-01', '2026-12-22');
DELETE FROM Members WHERE member_id = 1;
DELETE FROM Copies WHERE copy_id = 1;` } }),
      S({ id: 'lib-6', req: [5], title: tx('Test data: add a new book with two authors', 'Testdata: lägg till en ny bok med två författare'),
        task: tx('The seed data is loaded (8 books, 11 copies, 6 members, 10 loans). Add the book <i>Databaser for nyborjare</i> (book_id 9, isbn <code>978-91-0000-009-7</code>, 2026, genre 2) written by Anna Lind (1) <b>and</b> Eva Nord (5), and two copies: copy_id 12 <code>LIB-0012</code> and 13 <code>LIB-0013</code>, both on shelf A3.', 'Seed-datan är inläst (8 böcker, 11 exemplar, 6 medlemmar, 10 lån). Lägg till boken <i>Databaser for nyborjare</i> (book_id 9, isbn <code>978-91-0000-009-7</code>, 2026, genre 2) skriven av Anna Lind (1) <b>och</b> Eva Nord (5), samt två exemplar: copy_id 12 <code>LIB-0012</code> och 13 <code>LIB-0013</code>, båda på hylla A3.'),
        hint: tx('Order matters: Books first, then BookAuthors and Copies (they reference the book).', 'Ordningen spelar roll: Books först, sedan BookAuthors och Copies (de refererar till boken).'),
        solution: `INSERT INTO Books (book_id, isbn, title, published_year, genre_id)
VALUES (9, '978-91-0000-009-7', 'Databaser for nyborjare', 2026, 2);
INSERT INTO BookAuthors (book_id, author_id) VALUES (9, 1), (9, 5);
INSERT INTO Copies (copy_id, book_id, barcode, shelf)
VALUES (12, 9, 'LIB-0012', 'A3'), (13, 9, 'LIB-0013', 'A3');`, setup: ['schema', 'seed'],
        check: { verify: `SELECT b.book_id, b.isbn, b.title, b.published_year, b.genre_id FROM Books AS b ORDER BY b.book_id;
SELECT ba.book_id, ba.author_id FROM BookAuthors AS ba ORDER BY 1, 2;
SELECT c.copy_id, c.book_id, c.barcode, c.shelf FROM Copies AS c ORDER BY 1;` },
        explain: tx('For your own project: generate data that tests the edge cases — a parent with many children, a parent with none, NULL in optional columns, dates on both sides of report limits. AI may generate it, but you must understand it.', 'För ditt eget projekt: generera data som testar kantfallen – förälder med många barn, förälder utan barn, NULL i frivilliga kolumner, datum på båda sidor om rapportgränser. AI får generera den, men du måste förstå den.') }),
      S({ id: 'lib-7', req: [6], title: tx('CRUD: the four operations', 'CRUD: de fyra operationerna'),
        task: tx('In one script: <b>Create</b> member Gustav Ahl (<code>gustav@mail.test</code>, no phone, joined 2026-12-10). <b>Update</b> Beatrice (member 2) phone to <code>0709998877</code>. <b>Update</b> loan 3 as returned on 2026-12-10. <b>Delete</b> member Elin (5) — she has no loans. Finish with a <b>Read</b> of all members.', 'I ett skript: <b>Create</b> medlemmen Gustav Ahl (<code>gustav@mail.test</code>, ingen telefon, gick med 2026-12-10). <b>Update</b> Beatrice (medlem 2) telefon till <code>0709998877</code>. <b>Update</b> lån 3 som återlämnat 2026-12-10. <b>Delete</b> medlemmen Elin (5) – hon har inga lån. Avsluta med <b>Read</b> av alla medlemmar.'),
        hint: tx('Every UPDATE/DELETE needs a WHERE on the primary key. Try deleting member 1 too — what happens and why?', 'Varje UPDATE/DELETE behöver WHERE på primärnyckeln. Prova att radera medlem 1 också – vad händer och varför?'),
        solution: `INSERT INTO Members (full_name, email, phone, joined_on)
VALUES ('Gustav Ahl', 'gustav@mail.test', NULL, '2026-12-10');
UPDATE Members AS m SET phone = '0709998877' WHERE m.member_id = 2;
UPDATE Loans AS l SET returned_on = '2026-12-10' WHERE l.loan_id = 3;
DELETE FROM Members AS m WHERE m.member_id = 5;
SELECT m.member_id, m.full_name, m.email, m.phone FROM Members AS m ORDER BY m.member_id;`, setup: ['schema', 'seed'],
        check: { verify: `SELECT m.full_name, m.email, m.phone, m.joined_on FROM Members AS m ORDER BY m.full_name;
SELECT l.loan_id, l.returned_on FROM Loans AS l ORDER BY 1;` },
        explain: tx('Deleting member 1 fails with Error 1451 — fk_loans_member is RESTRICT, so a member with loan history can\'t vanish. In a real system you would add an <code>active</code> flag instead of deleting.', 'Att radera medlem 1 ger fel 1451 – fk_loans_member är RESTRICT, så en medlem med lånehistorik kan inte försvinna. I ett riktigt system lägger man hellre till en <code>active</code>-flagga än raderar.') }),
      S({ id: 'lib-8', req: [7], title: tx('Search with WHERE + LIKE + ORDER BY', 'Sökning med WHERE + LIKE + ORDER BY'),
        task: tx('Catalogue search: show book_id, title, published_year for books whose title contains <b>data</b> (any case), newest first, then book_id.', 'Katalogsökning: visa book_id, title, published_year för böcker vars titel innehåller <b>data</b> (oavsett skiftläge), nyast först, sedan book_id.'),
        solution: `SELECT b.book_id, b.title, b.published_year
FROM Books AS b
WHERE b.title LIKE '%data%'
ORDER BY b.published_year DESC, b.book_id ASC;`, setup: ['schema', 'seed'], check: 'result',
        explain: tx('MySQL\'s default collation (utf8mb4_0900_ai_ci) is case-insensitive, so LIKE \'%data%\' also matches "Databaser". In Python the search word is bound: <code>cur.execute(sql, (f"%{term}%",))</code>.', 'MySQL:s standardkollation (utf8mb4_0900_ai_ci) är skiftlägesokänslig, så LIKE \'%data%\' matchar även ”Databaser”. I Python binds sökordet: <code>cur.execute(sql, (f"%{term}%",))</code>.') }),
      S({ id: 'lib-9', req: [7], title: tx('Pagination', 'Paginering'),
        task: tx('The catalogue shows 3 books per page sorted by title (then book_id). Show <b>page 2</b>: book_id and title.', 'Katalogen visar 3 böcker per sida sorterat på titel (sedan book_id). Visa <b>sida 2</b>: book_id och title.'),
        solution: `SELECT b.book_id, b.title
FROM Books AS b
ORDER BY b.title ASC, b.book_id ASC
LIMIT 3 OFFSET 3;`, setup: ['schema', 'seed'], check: 'result' }),
      S({ id: 'lib-10', req: [8], title: tx('JOIN: who has which book right now?', 'JOIN: vem har vilken bok just nu?'),
        task: tx('List active loans (not returned): member full_name, book title, barcode, due_on — earliest due date first, then loan_id. Four tables!', 'Lista aktiva lån (ej återlämnade): medlemmens full_name, bokens title, barcode, due_on – tidigast förfallodatum först, sedan loan_id. Fyra tabeller!'),
        hint: tx('Loans → Members (member_id), Loans → Copies (copy_id) → Books (book_id). Filter <code>returned_on IS NULL</code>.', 'Loans → Members (member_id), Loans → Copies (copy_id) → Books (book_id). Filtrera <code>returned_on IS NULL</code>.'),
        solution: `SELECT m.full_name, b.title, c.barcode, l.due_on
FROM Loans AS l
INNER JOIN Members AS m ON m.member_id = l.member_id
INNER JOIN Copies AS c ON c.copy_id = l.copy_id
INNER JOIN Books AS b ON b.book_id = c.book_id
WHERE l.returned_on IS NULL
ORDER BY l.due_on ASC, l.loan_id ASC;`, setup: ['schema', 'seed'], check: 'result' }),
      S({ id: 'lib-11', req: [8], title: tx('JOIN: books without copies (anti-join)', 'JOIN: böcker utan exemplar (anti-join)'),
        task: tx('The library wants to know which books have been registered but have <b>no physical copy</b> yet. Show book_id and title using LEFT JOIN.', 'Biblioteket vill veta vilka böcker som registrerats men <b>saknar fysiskt exemplar</b>. Visa book_id och title med LEFT JOIN.'),
        solution: `SELECT b.book_id, b.title
FROM Books AS b
LEFT JOIN Copies AS c ON c.book_id = b.book_id
WHERE c.copy_id IS NULL
ORDER BY b.book_id;`, setup: ['schema', 'seed'], check: 'result' }),
      S({ id: 'lib-12', req: [9], title: tx('Report: loans per genre (GROUP BY)', 'Rapport: lån per genre (GROUP BY)'),
        task: tx('For <b>every</b> genre (also Poesi with none): genre name and total_loans (all loans ever). Most loans first, then name.', 'För <b>varje</b> genre (även Poesi utan lån): genrens namn och total_loans (alla lån någonsin). Flest lån först, sedan namn.'),
        hint: tx('Genres LEFT JOIN Books LEFT JOIN Copies LEFT JOIN Loans; count <code>l.loan_id</code>, not *.', 'Genres LEFT JOIN Books LEFT JOIN Copies LEFT JOIN Loans; räkna <code>l.loan_id</code>, inte *.'),
        solution: `SELECT g.name, COUNT(l.loan_id) AS total_loans
FROM Genres AS g
LEFT JOIN Books AS b ON b.genre_id = g.genre_id
LEFT JOIN Copies AS c ON c.book_id = b.book_id
LEFT JOIN Loans AS l ON l.copy_id = c.copy_id
GROUP BY g.genre_id, g.name
ORDER BY total_loans DESC, g.name ASC;`, setup: ['schema', 'seed'], check: 'result',
        explain: tx('COUNT(*) would give Poesi 1 (the NULL-extended row). Checking: the totals must add up to 10 = all loans.', 'COUNT(*) hade gett Poesi 1 (den NULL-utökade raden). Kontroll: totalerna ska bli 10 = alla lån.') }),
      S({ id: 'lib-13', req: [9], title: tx('Report: members with overdue loans (HAVING)', 'Rapport: medlemmar med försenade lån (HAVING)'),
        task: tx('Today is 2026-12-10. Per member: full_name and overdue_count = number of active loans with due_on before today. Only members with at least one. Sort by overdue_count desc, then name.', 'Idag är 2026-12-10. Per medlem: full_name och overdue_count = antal aktiva lån med due_on före idag. Bara medlemmar med minst ett. Sortera overdue_count fallande, sedan namn.'),
        solution: `SELECT m.full_name, COUNT(*) AS overdue_count
FROM Members AS m
INNER JOIN Loans AS l ON l.member_id = m.member_id
WHERE l.returned_on IS NULL
  AND l.due_on < '2026-12-10'
GROUP BY m.member_id, m.full_name
HAVING COUNT(*) >= 1
ORDER BY overdue_count DESC, m.full_name ASC;`, setup: ['schema', 'seed'], check: 'result',
        explain: tx('WHERE picks the rows (active and late) before grouping; HAVING filters the groups. With INNER JOIN the HAVING is technically redundant — but it shows the rule. In a real app use CURDATE() instead of the fixed date.', 'WHERE väljer raderna (aktiva och sena) före gruppering; HAVING filtrerar grupperna. Med INNER JOIN är HAVING egentligen överflödig – men den visar regeln. I en riktig app används CURDATE() i stället för fast datum.') }),
      S({ id: 'lib-14', req: [10], title: tx('VIEW: v_ActiveLoans for the app', 'VY: v_ActiveLoans för appen'),
        task: tx('Create <code>v_ActiveLoans</code> with loan_id, member_name, email, title, barcode, loaned_on, due_on and <code>days_overdue</code> (days after due_on as of 2026-12-10, 0 if not late) for loans not returned. The Python program will just do <code>SELECT … FROM v_ActiveLoans WHERE email = %s</code>.', 'Skapa <code>v_ActiveLoans</code> med loan_id, member_name, email, title, barcode, loaned_on, due_on och <code>days_overdue</code> (dagar efter due_on per 2026-12-10, 0 om inte sen) för ej återlämnade lån. Pythonprogrammet gör bara <code>SELECT … FROM v_ActiveLoans WHERE email = %s</code>.'),
        solution: `CREATE VIEW v_ActiveLoans AS
SELECT l.loan_id, m.full_name AS member_name, m.email, b.title, c.barcode,
       l.loaned_on, l.due_on,
       CASE WHEN l.due_on < '2026-12-10'
            THEN DATEDIFF('2026-12-10', l.due_on) ELSE 0 END AS days_overdue
FROM Loans AS l
INNER JOIN Members AS m ON m.member_id = l.member_id
INNER JOIN Copies AS c ON c.copy_id = l.copy_id
INNER JOIN Books AS b ON b.book_id = c.book_id
WHERE l.returned_on IS NULL;`, setup: ['schema', 'seed'],
        check: { verify: 'SELECT v.loan_id, v.member_name, v.title, v.barcode, v.days_overdue FROM v_ActiveLoans AS v ORDER BY v.loan_id;' } }),
      S({ id: 'lib-15', req: [6, 12], title: tx('Deep dive: lend a copy safely', 'Fördjupning: låna ut ett exemplar säkert'),
        task: tx('A copy may only be lent if it has no active loan. Write ONE INSERT that lends copy 5 to Elin (member 5), loaned 2026-12-10, due 2026-12-31 — but inserts <b>nothing</b> if the copy is already out. Then write the same statement for copy 4 (which is out) and confirm 0 rows are affected.', 'Ett exemplar får bara lånas ut om det saknar aktivt lån. Skriv EN INSERT som lånar ut exemplar 5 till Elin (medlem 5), lånat 2026-12-10, åter 2026-12-31 – men lägger in <b>inget</b> om exemplaret redan är utlånat. Skriv sedan samma sats för exemplar 4 (som är utlånat) och bekräfta att 0 rader påverkas.'),
        hint: tx('<code>INSERT INTO Loans (…) SELECT c.copy_id, 5, … FROM Copies AS c WHERE c.copy_id = 5 AND NOT EXISTS (SELECT 1 FROM Loans AS l WHERE l.copy_id = c.copy_id AND l.returned_on IS NULL);</code>', '<code>INSERT INTO Loans (…) SELECT c.copy_id, 5, … FROM Copies AS c WHERE c.copy_id = 5 AND NOT EXISTS (SELECT 1 FROM Loans AS l WHERE l.copy_id = c.copy_id AND l.returned_on IS NULL);</code>'),
        solution: `INSERT INTO Loans (copy_id, member_id, loaned_on, due_on)
SELECT c.copy_id, 5, '2026-12-10', '2026-12-31'
FROM Copies AS c
WHERE c.copy_id = 5
  AND NOT EXISTS (SELECT 1 FROM Loans AS l
                  WHERE l.copy_id = c.copy_id AND l.returned_on IS NULL);

INSERT INTO Loans (copy_id, member_id, loaned_on, due_on)
SELECT c.copy_id, 5, '2026-12-10', '2026-12-31'
FROM Copies AS c
WHERE c.copy_id = 4
  AND NOT EXISTS (SELECT 1 FROM Loans AS l
                  WHERE l.copy_id = c.copy_id AND l.returned_on IS NULL);`, setup: ['schema', 'seed'],
        check: { verify: 'SELECT l.copy_id, l.member_id, l.returned_on FROM Loans AS l ORDER BY l.loan_id;' },
        explain: tx('The check and the write happen in <b>one statement</b>, so the app doesn\'t first SELECT and then INSERT (two people could both see "free" in between). In Python, <code>cur.rowcount</code> tells you if the loan was created (1) or refused (0). Under heavy concurrency you would also lock the copy row with <code>SELECT … FOR UPDATE</code> in a transaction.', 'Kontrollen och skrivningen sker i <b>en sats</b>, så appen gör inte först SELECT och sedan INSERT (två personer kunde båda se ”ledig” emellan). I Python berättar <code>cur.rowcount</code> om lånet skapades (1) eller nekades (0). Vid hög samtidighet låser man även exemplarraden med <code>SELECT … FOR UPDATE</code> i en transaktion.') }),
      S({ id: 'lib-16', req: [11, 12], kind: 'theory', title: tx('The Python program', 'Pythonprogrammet'),
        task: tx('Open <code>projects/library/python/app.py</code> in the repo (shown below). Find: a) where the connection settings come from, b) one parameterised search, c) the function that lends a copy and how it uses COMMIT/ROLLBACK and rowcount, d) where the cursor and connection are closed. Then run it against the Docker lab.', 'Öppna <code>projects/library/python/app.py</code> i repot (visas nedan). Hitta: a) var anslutningsinställningarna kommer ifrån, b) en parametriserad sökning, c) funktionen som lånar ut ett exemplar och hur den använder COMMIT/ROLLBACK och rowcount, d) var cursor och anslutning stängs. Kör det sedan mot Docker-labbet.'),
        model: tx('a) <code>config.json</code> (not in git — secrets stay out of the code). b) <code>search_books</code>: constant SQL text with <code>LIKE %s</code> and the value bound as <code>(f"%{term}%",)</code>. c) <code>lend_copy</code>: the safe INSERT…SELECT from step 15; if <code>rowcount != 1</code> → rollback and tell the user, otherwise commit; any exception → rollback + re-raise. d) <code>with conn.cursor(...)</code> closes the cursor automatically; <code>main()</code> closes the connection in <code>finally</code>.',
                  'a) <code>config.json</code> (inte i git – hemligheter hålls utanför koden). b) <code>search_books</code>: konstant SQL-text med <code>LIKE %s</code> och värdet bundet som <code>(f"%{term}%",)</code>. c) <code>lend_copy</code>: den säkra INSERT…SELECT från steg 15; om <code>rowcount != 1</code> → rollback och meddela användaren, annars commit; vid undantag → rollback + raise. d) <code>with conn.cursor(...)</code> stänger cursorn automatiskt; <code>main()</code> stänger anslutningen i <code>finally</code>.') }),
      S({ id: 'lib-17', req: [13], kind: 'theory', title: tx('Security: privileges, injection, integrity', 'Säkerhet: behörigheter, injektion, integritet'),
        task: tx('Write the SQL for an account <code>library_app</code> with only what the program needs, and explain in 3 bullets how this project handles privileges, SQL injection and referential integrity.', 'Skriv SQL för kontot <code>library_app</code> med bara det programmet behöver, och förklara i 3 punkter hur projektet hanterar behörigheter, SQL-injektion och referensintegritet.'),
        model: tx(`<pre class="code">CREATE USER 'library_app'@'%' IDENTIFIED BY '&lt;strong password&gt;';
GRANT SELECT ON LibraryDB.* TO 'library_app'@'%';
GRANT INSERT, UPDATE ON LibraryDB.Loans TO 'library_app'@'%';
GRANT INSERT, UPDATE ON LibraryDB.Members TO 'library_app'@'%';
-- no DELETE, no DROP, no GRANT</pre><ul><li><b>Privileges:</b> the program never uses root; library_app can read everything but only write loans and members. A leaked password can't drop tables or delete history.</li><li><b>SQL injection:</b> every user value (search word, member id, email) is a <code>%s</code> parameter; the SQL text is constant.</li><li><b>Referential integrity:</b> FKs make loans for non-existent copies/members impossible; RESTRICT keeps history (no deleting members/copies with loans); CASCADE only where the child is meaningless alone (BookAuthors); CHECK stops due dates before loan dates; UNIQUE on isbn, barcode, email.</li></ul>`,
`<pre class="code">CREATE USER 'library_app'@'%' IDENTIFIED BY '&lt;starkt lösenord&gt;';
GRANT SELECT ON LibraryDB.* TO 'library_app'@'%';
GRANT INSERT, UPDATE ON LibraryDB.Loans TO 'library_app'@'%';
GRANT INSERT, UPDATE ON LibraryDB.Members TO 'library_app'@'%';
-- ingen DELETE, ingen DROP, ingen GRANT</pre><ul><li><b>Behörigheter:</b> programmet använder aldrig root; library_app kan läsa allt men bara skriva lån och medlemmar. Ett läckt lösenord kan inte radera tabeller eller historik.</li><li><b>SQL-injektion:</b> varje användarvärde (sökord, medlems-id, e-post) är en <code>%s</code>-parameter; SQL-texten är konstant.</li><li><b>Referensintegritet:</b> FK gör lån för exemplar/medlemmar som inte finns omöjliga; RESTRICT bevarar historik; CASCADE bara där barnet saknar mening ensamt (BookAuthors); CHECK stoppar förfallodatum före lånedatum; UNIQUE på isbn, barcode, email.</li></ul>`) }),
      S({ id: 'lib-18', req: [14], kind: 'theory', title: tx('Document your design choices', 'Dokumentera dina designval'),
        task: tx('List the 5 most important design decisions of this database and motivate each in one sentence (this is requirement 14 and a great presentation slide).', 'Lista de 5 viktigaste designbesluten i databasen och motivera vart och ett med en mening (krav 14 och en bra presentationsbild).'),
        model: tx('<ol><li><b>Book vs Copy</b> — the work is stored once, each physical item has its own barcode → no redundancy, loans point to the exact item.</li><li><b>BookAuthors junction table</b> — books can have several authors (M:N); composite PK stops duplicate links.</li><li><b>Loans as history</b> (returned_on instead of DELETE) — enables statistics and traceability.</li><li><b>Delete rules:</b> RESTRICT on everything with history, CASCADE only for BookAuthors.</li><li><b>Data types:</b> ISBN/barcode/phone as VARCHAR (identifiers, not numbers), DATE for dates, CHECK for due dates, UNIQUE for natural keys; surrogate INT AUTO_INCREMENT PKs because emails/ISBNs can change or be mistyped.</li></ol>',
                  '<ol><li><b>Book kontra Copy</b> – verket lagras en gång, varje fysiskt exemplar har egen streckkod → ingen redundans, lån pekar på exakt exemplar.</li><li><b>Kopplingstabellen BookAuthors</b> – böcker kan ha flera författare (M:N); sammansatt PK stoppar dubbletter.</li><li><b>Loans som historik</b> (returned_on i stället för DELETE) – ger statistik och spårbarhet.</li><li><b>Raderingsregler:</b> RESTRICT på allt med historik, CASCADE bara för BookAuthors.</li><li><b>Datatyper:</b> ISBN/streckkod/telefon som VARCHAR (identifierare, inte tal), DATE för datum, CHECK för förfallodatum, UNIQUE för naturliga nycklar; surrogat-PK INT AUTO_INCREMENT eftersom e-post/ISBN kan ändras eller skrivas fel.</li></ol>') }),
    ],
    questions: tx([['Why not put author_id directly in Books?', 'Then a book could only have one author; a list in a column breaks 1NF. M:N needs a junction table.'], ['What does returned_on IS NULL mean?', 'The loan is still active — NULL here means "not happened yet", not "unknown".'], ['Why RESTRICT on fk_loans_member?', 'Deleting a member would otherwise delete or orphan their loan history.'], ['How do you stop two people borrowing the same copy?', 'Check and insert in one statement (INSERT…SELECT…NOT EXISTS), check rowcount, ideally lock the copy with FOR UPDATE inside a transaction.']],
                   [['Varför inte author_id direkt i Books?', 'Då kunde en bok bara ha en författare; en lista i en kolumn bryter 1NF. M:N kräver en kopplingstabell.'], ['Vad betyder returned_on IS NULL?', 'Lånet är fortfarande aktivt – NULL betyder här ”har inte hänt än”, inte ”okänt”.'], ['Varför RESTRICT på fk_loans_member?', 'Annars skulle radering av en medlem radera eller göra deras lånehistorik föräldralös.'], ['Hur hindrar du två personer från att låna samma exemplar?', 'Kontroll och INSERT i en sats (INSERT…SELECT…NOT EXISTS), kontrollera rowcount, gärna lås exemplaret med FOR UPDATE i en transaktion.']]),
  });

  // =====================================================================
  // 2. WEBSHOP (Java + JDBC) — intermediate
  // =====================================================================
  P.push({
    id: 'webshop', icon: '🛒', db: 'ShopDB', lang: 'Java (JDBC)', level: tx('Intermediate', 'Medel'),
    title: tx('Web shop with orders and stock', 'Webbshop med ordrar och lager'),
    pitch: tx('Customers, products, orders, order lines and reviews. The hard parts: price snapshots, stock that never goes negative, and placing an order as one transaction — from Java with JDBC.', 'Kunder, produkter, ordrar, orderrader och recensioner. Det svåra: prisögonblicksbilder, lager som aldrig blir negativt och en order som en transaktion – från Java med JDBC.'),
    learn: tx(['Why OrderItems stores <b>unit_price</b> even though Products has a price', 'M:N <i>with attributes</i> (quantity, price) and a second M:N with a UNIQUE rule (reviews)', 'The LEFT JOIN + filter trap in revenue reports', 'Placing an order in one transaction; <code>UPDATE … WHERE stock &gt;= ?</code> + rowcount', 'JDBC: PreparedStatement, setAutoCommit(false), commit/rollback, try-with-resources'],
              ['Varför OrderItems lagrar <b>unit_price</b> fast Products har ett pris', 'M:N <i>med attribut</i> (antal, pris) och en andra M:N med UNIQUE-regel (recensioner)', 'Fällan LEFT JOIN + filter i intäktsrapporter', 'Lägga en order i en transaktion; <code>UPDATE … WHERE stock &gt;= ?</code> + rowcount', 'JDBC: PreparedStatement, setAutoCommit(false), commit/rollback, try-with-resources']),
    er: () => erSvg([
      { name: 'Categories', x: 20, y: 20, cols: ['PK category_id', 'name (UNIQUE)'] },
      { name: 'Products', x: 270, y: 20, cols: ['PK product_id', 'sku (UNIQUE)', 'name', 'FK category_id', 'price', 'stock', 'active'] },
      { name: 'OrderItems', x: 520, y: 20, cols: ['PK,FK order_id', 'PK,FK product_id', 'quantity', 'unit_price'] },
      { name: 'Orders', x: 760, y: 20, cols: ['PK order_id', 'FK customer_id', 'ordered_at', 'status'] },
      { name: 'Reviews', x: 400, y: 230, cols: ['PK review_id', 'FK product_id', 'FK customer_id', 'rating 1-5', 'comment', 'UNIQUE(product,customer)'] },
      { name: 'Customers', x: 760, y: 230, cols: ['PK customer_id', 'full_name', 'email (UNIQUE)', 'city', 'created_at'] },
    ], [['Categories', 'Products', '1', '0..*'], ['Products', 'OrderItems', '1', '0..*'], ['Orders', 'OrderItems', '1', '1..*'], ['Customers', 'Orders', '1', '0..*'], ['Products', 'Reviews', '1', '0..*'], ['Customers', 'Reviews', '1', '0..*']], 940, 380),
    program: { path: 'projects/webshop/java', run: 'cd projects/webshop/java\n# download mysql-connector-j once (see README), then:\ncp config.example.properties config.properties\njava -cp "lib/*" src/main/java/shop/App.java' },
    steps: [
      S({ id: 'shop-1', req: [1, 2, 14], kind: 'theory', title: tx('Why store the price twice?', 'Varför lagra priset två gånger?'),
        task: tx('Products has <code>price</code>, but OrderItems also has <code>unit_price</code>. Isn\'t that redundancy that normalisation should remove? Look at order 2 (Tangentbord bought for 549.00, now 599.00) and explain.', 'Products har <code>price</code>, men OrderItems har också <code>unit_price</code>. Är inte det redundans som normaliseringen ska ta bort? Titta på order 2 (Tangentbord köpt för 549,00, nu 599,00) och förklara.'),
        model: tx('It is <b>not</b> redundancy: they are two different facts. <code>Products.price</code> is the price <i>now</i>; <code>OrderItems.unit_price</code> is the price the customer <i>agreed to</i> at that moment and depends on the whole key (order_id, product_id). If we only joined to Products, every old order and receipt would change when a price changes — legally and financially wrong. Same idea: delivery address on the order, VAT rate at that time.',
                  'Det är <b>inte</b> redundans: det är två olika fakta. <code>Products.price</code> är priset <i>nu</i>; <code>OrderItems.unit_price</code> är priset kunden <i>gick med på</i> just då och beror på hela nyckeln (order_id, product_id). Om vi bara joinade mot Products skulle varje gammal order och kvitto ändras när ett pris ändras – juridiskt och ekonomiskt fel. Samma idé: leveransadress på ordern, momssats vid tillfället.') }),
      S({ id: 'shop-2', req: [3, 4], title: tx('Create OrderItems (M:N with attributes)', 'Skapa OrderItems (M:N med attribut)'),
        task: tx('Create <code>OrderItems(order_id, product_id, quantity, unit_price)</code>: composite PK; quantity must be &gt; 0; unit_price DECIMAL(10,2) required; FK to Orders with CASCADE (cancel-and-delete an order removes its lines), FK to Products with RESTRICT (a sold product can\'t be deleted — set active = 0 instead).', 'Skapa <code>OrderItems(order_id, product_id, quantity, unit_price)</code>: sammansatt PK; quantity måste vara &gt; 0; unit_price DECIMAL(10,2) obligatorisk; FK till Orders med CASCADE, FK till Products med RESTRICT (en såld produkt kan inte raderas – sätt active = 0 i stället).'),
        solution: { tables: ['OrderItems'] }, setup: ['schema-OrderItems', 'seed-OrderItems'],
        check: { verify: `INSERT INTO OrderItems (order_id, product_id, quantity, unit_price) VALUES (6, 3, 3, 299.00), (6, 8, 1, 199.00);
SELECT COUNT(*) FROM OrderItems;
INSERT INTO OrderItems (order_id, product_id, quantity, unit_price) VALUES (6, 1, 0, 8999.00);
INSERT INTO OrderItems (order_id, product_id, quantity, unit_price) VALUES (6, 3, 1, 299.00);
INSERT INTO OrderItems (order_id, product_id, quantity, unit_price) VALUES (6, 99, 1, 1.00);
DELETE FROM Products WHERE product_id = 3;
DELETE FROM Orders WHERE order_id = 6;
SELECT COUNT(*) FROM OrderItems;` } }),
      S({ id: 'shop-3', req: [3, 4], title: tx('Create Reviews (one per customer and product)', 'Skapa Reviews (en per kund och produkt)'),
        task: tx('Create <code>Reviews</code>: review_id auto PK; product_id and customer_id required FKs (CASCADE); rating TINYINT 1–5 (CHECK); comment max 500 optional; created_at DATETIME required; and a rule that the same customer can review the same product only once.', 'Skapa <code>Reviews</code>: review_id auto-PK; product_id och customer_id obligatoriska FK (CASCADE); rating TINYINT 1–5 (CHECK); comment högst 500 frivillig; created_at DATETIME obligatorisk; och en regel att samma kund bara kan recensera samma produkt en gång.'),
        hint: tx('A surrogate PK <i>plus</i> <code>UNIQUE (product_id, customer_id)</code>. Why might you prefer that over a composite PK here?', 'En surrogat-PK <i>plus</i> <code>UNIQUE (product_id, customer_id)</code>. Varför kan det vara bättre än sammansatt PK här?'),
        solution: { tables: ['Reviews'] }, setup: ['schema-Reviews', 'seed-Reviews'],
        check: { verify: `INSERT INTO Reviews (review_id, product_id, customer_id, rating, created_at) VALUES (1, 1, 1, 5, '2026-12-01 10:00:00');
INSERT INTO Reviews (review_id, product_id, customer_id, rating, comment, created_at) VALUES (2, 8, 5, 3, 'ok', '2026-12-01 10:00:00');
SELECT COUNT(*) FROM Reviews;
INSERT INTO Reviews (review_id, product_id, customer_id, rating, created_at) VALUES (3, 1, 1, 4, '2026-12-02 10:00:00');
INSERT INTO Reviews (review_id, product_id, customer_id, rating, created_at) VALUES (4, 2, 1, 6, '2026-12-02 10:00:00');
INSERT INTO Reviews (review_id, product_id, customer_id, rating, created_at) VALUES (5, 2, 1, 0, '2026-12-02 10:00:00');
INSERT INTO Reviews (review_id, product_id, customer_id, rating, created_at) VALUES (6, 2, 99, 4, '2026-12-02 10:00:00');` },
        explain: tx('A single-column PK is easier to reference later (e.g. "helpful" votes on a review) and to use in an app URL, while UNIQUE still enforces the business rule.', 'En PK med en kolumn är lättare att referera till senare (t.ex. ”hjälpsam”-röster på en recension) och använda i en app-URL, medan UNIQUE ändå upprätthåller affärsregeln.') }),
      S({ id: 'shop-4', req: [7], title: tx('Product search with price range, sorting, paging', 'Produktsök med prisintervall, sortering, sidor'),
        task: tx('Shop page: active products <b>in stock</b>, price between 250 and 2000 (inclusive), name contains the letter <b>a</b>. Show product_id, name, price — cheapest first, then product_id; first page of 3.', 'Butikssidan: aktiva produkter <b>i lager</b>, pris mellan 250 och 2000 (inkl.), namnet innehåller bokstaven <b>a</b>. Visa product_id, name, price – billigast först, sedan product_id; första sidan med 3.'),
        solution: `SELECT p.product_id, p.name, p.price
FROM Products AS p
WHERE p.active = 1 AND p.stock > 0
  AND p.price BETWEEN 250 AND 2000
  AND p.name LIKE '%a%'
ORDER BY p.price ASC, p.product_id ASC
LIMIT 3 OFFSET 0;`, setup: ['schema', 'seed'], check: 'result',
        explain: tx('In Java: <code>ps.setBigDecimal(1, min); ps.setBigDecimal(2, max); ps.setString(3, "%" + term + "%"); ps.setInt(4, pageSize); ps.setInt(5, (page-1)*pageSize);</code>', 'I Java: <code>ps.setBigDecimal(1, min); ps.setBigDecimal(2, max); ps.setString(3, "%" + term + "%"); ps.setInt(4, pageSize); ps.setInt(5, (page-1)*pageSize);</code>') }),
      S({ id: 'shop-5', req: [8], title: tx('JOIN: an order receipt', 'JOIN: ett orderkvitto'),
        task: tx('Receipt for order 2: order_id, customer full_name, product name, quantity, unit_price, and line_total (quantity × unit_price). Sort by product name.', 'Kvitto för order 2: order_id, kundens full_name, produktens name, quantity, unit_price och line_total (quantity × unit_price). Sortera på produktnamn.'),
        solution: `SELECT o.order_id, c.full_name, p.name, oi.quantity, oi.unit_price,
       oi.quantity * oi.unit_price AS line_total
FROM Orders AS o
INNER JOIN Customers AS c ON c.customer_id = o.customer_id
INNER JOIN OrderItems AS oi ON oi.order_id = o.order_id
INNER JOIN Products AS p ON p.product_id = oi.product_id
WHERE o.order_id = 2
ORDER BY p.name ASC;`, setup: ['schema', 'seed'], check: 'result',
        explain: tx('Note: the receipt uses oi.unit_price (549.00), not p.price (599.00).', 'Obs: kvittot använder oi.unit_price (549,00), inte p.price (599,00).') }),
      S({ id: 'shop-6', req: [9], title: tx('Report: revenue per category (the LEFT JOIN trap)', 'Rapport: intäkt per kategori (LEFT JOIN-fällan)'),
        task: tx('For <b>every</b> category (also Spel): name and revenue = sum of quantity × unit_price for orders that are <b>not cancelled</b> (0 if none). Highest revenue first, then name.', 'För <b>varje</b> kategori (även Spel): name och revenue = summan av quantity × unit_price för ordrar som <b>inte är avbrutna</b> (0 om inga). Högst intäkt först, sedan namn.'),
        hint: tx('If you put <code>o.status &lt;&gt; \'cancelled\'</code> in WHERE, Spel disappears. If you put it in the ON of the Orders join, the cancelled order\'s <i>items</i> are still joined… so sum only when <code>o.order_id IS NOT NULL</code>.', 'Lägger du <code>o.status &lt;&gt; \'cancelled\'</code> i WHERE försvinner Spel. Lägger du det i ON för Orders-joinen joinas den avbrutna orderns <i>rader</i> ändå… så summera bara när <code>o.order_id IS NOT NULL</code>.'),
        solution: `SELECT cat.name,
       COALESCE(SUM(CASE WHEN o.order_id IS NOT NULL
                         THEN oi.quantity * oi.unit_price END), 0) AS revenue
FROM Categories AS cat
LEFT JOIN Products AS p ON p.category_id = cat.category_id
LEFT JOIN OrderItems AS oi ON oi.product_id = p.product_id
LEFT JOIN Orders AS o ON o.order_id = oi.order_id AND o.status <> 'cancelled'
GROUP BY cat.category_id, cat.name
ORDER BY revenue DESC, cat.name ASC;`, setup: ['schema', 'seed'], check: 'result',
        explain: tx('Expected: Skarmar 9696, Datorer 8999 (the cancelled 14 999 is excluded), Tillbehor 3491, Spel 0. Always sanity-check a report by hand on a small sample.', 'Förväntat: Skarmar 9696, Datorer 8999 (den avbrutna 14 999 utesluts), Tillbehor 3491, Spel 0. Rimlighetskontrollera alltid en rapport för hand på ett litet urval.') }),
      S({ id: 'shop-7', req: [9], title: tx('Report: best rated products', 'Rapport: bäst betygsatta produkter'),
        task: tx('Products with at least one review: product name, review_count, avg_rating (2 decimals). Best average first, then more reviews, then name.', 'Produkter med minst en recension: produktens name, review_count, avg_rating (2 decimaler). Bäst snitt först, sedan fler recensioner, sedan namn.'),
        solution: `SELECT p.name, COUNT(r.review_id) AS review_count,
       ROUND(AVG(r.rating), 2) AS avg_rating
FROM Products AS p
INNER JOIN Reviews AS r ON r.product_id = p.product_id
GROUP BY p.product_id, p.name
HAVING COUNT(r.review_id) >= 1
ORDER BY avg_rating DESC, review_count DESC, p.name ASC;`, setup: ['schema', 'seed'], check: 'result' }),
      S({ id: 'shop-8', req: [10], title: tx('VIEW: order totals for the app', 'VY: ordersummor för appen'),
        task: tx('Create <code>v_OrderTotals</code>: order_id, customer_name, ordered_at, status, item_count (sum of quantities) and order_total (sum of quantity × unit_price), one row per order.', 'Skapa <code>v_OrderTotals</code>: order_id, customer_name, ordered_at, status, item_count (summa antal) och order_total (summa quantity × unit_price), en rad per order.'),
        solution: `CREATE VIEW v_OrderTotals AS
SELECT o.order_id, c.full_name AS customer_name, o.ordered_at, o.status,
       SUM(oi.quantity) AS item_count,
       SUM(oi.quantity * oi.unit_price) AS order_total
FROM Orders AS o
INNER JOIN Customers AS c ON c.customer_id = o.customer_id
INNER JOIN OrderItems AS oi ON oi.order_id = o.order_id
GROUP BY o.order_id, c.full_name, o.ordered_at, o.status;`, setup: ['schema', 'seed'],
        check: { verify: 'SELECT v.order_id, v.customer_name, v.status, v.item_count, v.order_total FROM v_OrderTotals AS v ORDER BY v.order_id;' } }),
      S({ id: 'shop-9', req: [6, 12], title: tx('Deep dive: place an order in ONE transaction', 'Fördjupning: lägg en order i EN transaktion'),
        task: tx('Hugo (customer 5) buys 1 × Tradlos mus (3) and 1 × USB-hubb (8). In one transaction: create order 7 (2026-12-10 12:00:00, status new); for each product, reduce stock <b>only if enough</b> (<code>WHERE stock &gt;= qty</code>) and insert the order line with the <b>current</b> price copied from Products; COMMIT.', 'Hugo (kund 5) köper 1 × Tradlos mus (3) och 1 × USB-hubb (8). I en transaktion: skapa order 7 (2026-12-10 12:00:00, status new); för varje produkt, minska lagret <b>bara om det räcker</b> (<code>WHERE stock &gt;= qty</code>) och lägg in orderraden med <b>aktuellt</b> pris kopierat från Products; COMMIT.'),
        hint: tx('<code>INSERT INTO OrderItems (…) SELECT 7, p.product_id, 1, p.price FROM Products AS p WHERE p.product_id = 3;</code>', '<code>INSERT INTO OrderItems (…) SELECT 7, p.product_id, 1, p.price FROM Products AS p WHERE p.product_id = 3;</code>'),
        solution: `START TRANSACTION;
INSERT INTO Orders (order_id, customer_id, ordered_at, status)
VALUES (7, 5, '2026-12-10 12:00:00', 'new');

UPDATE Products SET stock = stock - 1 WHERE product_id = 3 AND stock >= 1;
INSERT INTO OrderItems (order_id, product_id, quantity, unit_price)
SELECT 7, p.product_id, 1, p.price FROM Products AS p WHERE p.product_id = 3;

UPDATE Products SET stock = stock - 1 WHERE product_id = 8 AND stock >= 1;
INSERT INTO OrderItems (order_id, product_id, quantity, unit_price)
SELECT 7, p.product_id, 1, p.price FROM Products AS p WHERE p.product_id = 8;
COMMIT;`, setup: ['schema', 'seed'],
        check: { verify: `SELECT p.product_id, p.stock FROM Products AS p ORDER BY 1;
SELECT oi.order_id, oi.product_id, oi.quantity, oi.unit_price FROM OrderItems AS oi WHERE oi.order_id = 7 ORDER BY 2;` },
        explain: tx('In the Java program each UPDATE\'s <code>executeUpdate()</code> returns the number of rows changed. 0 means "not enough stock" (e.g. Webbkamera with stock 0) → <code>conn.rollback()</code>, so the order header and the other lines disappear too. The CHECK (stock &gt;= 0) is the last safety net if the app forgets the condition.', 'I Javaprogrammet returnerar varje UPDATE:s <code>executeUpdate()</code> antal ändrade rader. 0 betyder ”inte tillräckligt i lager” (t.ex. Webbkamera med lager 0) → <code>conn.rollback()</code>, så orderhuvudet och övriga rader försvinner också. CHECK (stock &gt;= 0) är sista skyddsnätet om appen glömmer villkoret.') }),
      S({ id: 'shop-10', req: [11, 12], kind: 'theory', title: tx('The Java program (JDBC)', 'Javaprogrammet (JDBC)'),
        task: tx('Open <code>projects/webshop/java/src/main/java/shop/App.java</code> (shown below). Find a) how the connection is opened and closed (try-with-resources), b) a PreparedStatement with ? placeholders, c) <code>placeOrder</code>: setAutoCommit(false), the stock check via executeUpdate(), commit and rollback. What would go wrong with <code>"… WHERE name LIKE \'%" + term + "%\'"</code>?', 'Öppna <code>projects/webshop/java/src/main/java/shop/App.java</code> (visas nedan). Hitta a) hur anslutningen öppnas och stängs (try-with-resources), b) en PreparedStatement med ?-platshållare, c) <code>placeOrder</code>: setAutoCommit(false), lagerkontrollen via executeUpdate(), commit och rollback. Vad hade gått fel med <code>"… WHERE name LIKE \'%" + term + "%\'"</code>?'),
        model: tx('a) <code>DriverManager.getConnection(url, user, pass)</code> inside <code>try (Connection conn = …)</code> — closed automatically, also on exceptions. b) <code>conn.prepareStatement("… WHERE p.name LIKE ? …")</code> + <code>ps.setString(1, "%" + term + "%")</code>: the driver sends the value separately from the SQL. c) <code>conn.setAutoCommit(false)</code> starts the transaction; for each line <code>executeUpdate()</code> on the stock UPDATE must return 1, otherwise throw → the catch block calls <code>conn.rollback()</code>; after all lines <code>conn.commit()</code>. String concatenation lets a term like <code>x\' OR \'1\'=\'1</code> change the query — SQL injection.',
                  'a) <code>DriverManager.getConnection(url, user, pass)</code> i <code>try (Connection conn = …)</code> – stängs automatiskt, även vid undantag. b) <code>conn.prepareStatement("… WHERE p.name LIKE ? …")</code> + <code>ps.setString(1, "%" + term + "%")</code>: drivrutinen skickar värdet separat från SQL:en. c) <code>conn.setAutoCommit(false)</code> startar transaktionen; för varje rad måste <code>executeUpdate()</code> på lager-UPDATE:n returnera 1, annars kastas ett undantag → catch anropar <code>conn.rollback()</code>; efter alla rader <code>conn.commit()</code>. Strängsammanfogning låter ett sökord som <code>x\' OR \'1\'=\'1</code> ändra frågan – SQL-injektion.') }),
      S({ id: 'shop-11', req: [13, 14], kind: 'theory', title: tx('Security and design choices', 'Säkerhet och designval'),
        task: tx('Give a GRANT set for a <code>shop_app</code> account and list 4 design decisions of ShopDB with motivation.', 'Ge en GRANT-uppsättning för kontot <code>shop_app</code> och lista 4 designbeslut i ShopDB med motivering.'),
        model: tx(`<pre class="code">CREATE USER 'shop_app'@'%' IDENTIFIED BY '&lt;strong password&gt;';
GRANT SELECT ON ShopDB.* TO 'shop_app'@'%';
GRANT INSERT ON ShopDB.Orders TO 'shop_app'@'%';
GRANT INSERT ON ShopDB.OrderItems TO 'shop_app'@'%';
GRANT INSERT ON ShopDB.Reviews TO 'shop_app'@'%';
GRANT UPDATE (stock) ON ShopDB.Products TO 'shop_app'@'%';   -- column-level!
GRANT UPDATE (status) ON ShopDB.Orders TO 'shop_app'@'%';</pre>
<ol><li><b>unit_price snapshot</b> — orders keep the agreed price.</li><li><b>active flag</b> instead of deleting products that appear in orders (RESTRICT protects history).</li><li><b>CHECK constraints</b> (stock ≥ 0, quantity &gt; 0, rating 1–5, status list) — the database refuses impossible data even if the app has a bug.</li><li><b>Order placement as one transaction</b> with conditional stock UPDATE — no overselling, no half orders.</li></ol>`,
`<pre class="code">CREATE USER 'shop_app'@'%' IDENTIFIED BY '&lt;starkt lösenord&gt;';
GRANT SELECT ON ShopDB.* TO 'shop_app'@'%';
GRANT INSERT ON ShopDB.Orders TO 'shop_app'@'%';
GRANT INSERT ON ShopDB.OrderItems TO 'shop_app'@'%';
GRANT INSERT ON ShopDB.Reviews TO 'shop_app'@'%';
GRANT UPDATE (stock) ON ShopDB.Products TO 'shop_app'@'%';   -- kolumnnivå!
GRANT UPDATE (status) ON ShopDB.Orders TO 'shop_app'@'%';</pre>
<ol><li><b>unit_price-ögonblicksbild</b> – ordrar behåller överenskommet pris.</li><li><b>active-flagga</b> i stället för att radera produkter som finns i ordrar (RESTRICT skyddar historik).</li><li><b>CHECK-villkor</b> (lager ≥ 0, antal &gt; 0, betyg 1–5, statuslista) – databasen nekar omöjlig data även om appen har en bugg.</li><li><b>Orderläggning som en transaktion</b> med villkorad lager-UPDATE – ingen överförsäljning, inga halva ordrar.</li></ol>`) }),
    ],
    questions: tx([['Why is unit_price not redundant?', 'It is the price at order time, a different fact from the current price.'], ['How do you prevent selling more than in stock?', 'UPDATE … SET stock = stock - ? WHERE product_id = ? AND stock >= ? and check the affected-row count; CHECK (stock >= 0) as a safety net; all inside one transaction.'], ['Why does Spel disappear if the status filter is in WHERE?', 'Its NULL-extended rows fail the condition — filters on the right side of a LEFT JOIN belong in ON (or in a CASE inside the aggregate).']],
                   [['Varför är unit_price inte redundant?', 'Det är priset vid ordertillfället, en annan uppgift än nuvarande pris.'], ['Hur hindrar du att man säljer mer än lagret?', 'UPDATE … SET stock = stock - ? WHERE product_id = ? AND stock >= ? och kontrollera antalet ändrade rader; CHECK (stock >= 0) som skyddsnät; allt i en transaktion.'], ['Varför försvinner Spel om statusfiltret står i WHERE?', 'Dess NULL-utökade rader klarar inte villkoret – filter på högersidan av en LEFT JOIN hör hemma i ON (eller i en CASE i aggregatet).']]),
  });

  // =====================================================================
  // 3. CINEMA (Python) — advanced
  // =====================================================================
  P.push({
    id: 'cinema', icon: '🎬', db: 'CinemaDB', lang: 'Python', level: tx('Advanced', 'Avancerad'),
    title: tx('Cinema seat booking without double bookings', 'Biobokning utan dubbelbokningar'),
    pitch: tx('Halls, seats, screenings and bookings. Make the database itself guarantee that a seat can never be sold twice — even with two customers clicking at the same moment. Composite foreign keys, CTEs, a stored procedure, indexes and a real concurrency test in the MySQL lab.', 'Salonger, platser, föreställningar och bokningar. Låt databasen själv garantera att en plats aldrig säljs två gånger – även när två kunder klickar samtidigt. Sammansatta främmande nycklar, CTE, lagrad procedur, index och ett riktigt samtidighetstest i MySQL-labbet.'),
    learn: tx(['Enforcing a business rule with a <b>UNIQUE constraint</b> instead of app code', 'Composite FK: <code>(booking_id, screening_id) → Bookings(booking_id, screening_id)</code>', 'Free-seat queries (anti-join with a condition in ON)', 'Occupancy report with CTEs, a VIEW and a stored procedure', 'Two connections racing for the same seat — and who wins'],
              ['Upprätthålla en affärsregel med ett <b>UNIQUE-villkor</b> i stället för appkod', 'Sammansatt FK: <code>(booking_id, screening_id) → Bookings(booking_id, screening_id)</code>', 'Frågor om lediga platser (anti-join med villkor i ON)', 'Beläggningsrapport med CTE, en VY och en lagrad procedur', 'Två anslutningar som tävlar om samma plats – och vem som vinner']),
    er: () => erSvg([
      { name: 'Movies', x: 20, y: 20, cols: ['PK movie_id', 'title', 'minutes', 'age_limit'] },
      { name: 'Screenings', x: 260, y: 20, cols: ['PK screening_id', 'FK movie_id', 'FK hall_id', 'starts_at', 'price', 'UNIQUE(hall,starts_at)'] },
      { name: 'Halls', x: 500, y: 20, cols: ['PK hall_id', 'name (UNIQUE)'] },
      { name: 'Seats', x: 740, y: 20, cols: ['PK seat_id', 'FK hall_id', 'row_label', 'seat_no'] },
      { name: 'Customers', x: 20, y: 250, cols: ['PK customer_id', 'full_name', 'email (UNIQUE)'] },
      { name: 'Bookings', x: 260, y: 250, cols: ['PK booking_id', 'FK customer_id', 'FK screening_id', 'booked_at', 'UNIQUE(id,screening)'] },
      { name: 'BookingSeats', x: 560, y: 250, cols: ['PK,FK booking_id', 'FK screening_id', 'PK,FK seat_id', 'UNIQUE(screening,seat)'] },
    ], [['Movies', 'Screenings', '1', '0..*'], ['Halls', 'Screenings', '1', '0..*'], ['Halls', 'Seats', '1', '1..*'], ['Customers', 'Bookings', '1', '0..*'], ['Screenings', 'Bookings', '1', '0..*'], ['Bookings', 'BookingSeats', '1', '1..*'], ['Seats', 'BookingSeats', '1', '0..*']], 930, 390),
    program: { path: 'projects/cinema/python', run: 'cd projects/cinema/python\npython3 -m venv .venv && source .venv/bin/activate\npip install -r requirements.txt\ncp config.example.json config.json\npython app.py\npython race.py      # two threads try to book the same seat' },
    steps: [
      S({ id: 'cin-1', req: [2, 14], kind: 'theory', title: tx('Why copy screening_id into BookingSeats?', 'Varför kopiera screening_id till BookingSeats?'),
        task: tx('BookingSeats has <code>screening_id</code> although the booking already knows its screening. Explain why it is there, and what the composite FK <code>(booking_id, screening_id) → Bookings(booking_id, screening_id)</code> guarantees.', 'BookingSeats har <code>screening_id</code> fast bokningen redan vet sin föreställning. Förklara varför den finns där och vad den sammansatta FK:n <code>(booking_id, screening_id) → Bookings(booking_id, screening_id)</code> garanterar.'),
        model: tx('The rule "a seat may be sold once <i>per screening</i>" must be a constraint, and a UNIQUE constraint can only use columns <b>in the same table</b> — so BookingSeats needs screening_id to declare <code>UNIQUE (screening_id, seat_id)</code>. Copying a value normally risks inconsistency (it could differ from the booking\'s screening). The composite FK removes that risk: the pair (booking_id, screening_id) must exist in Bookings, so the copy can never disagree. This is <b>controlled redundancy</b>: a deliberate, constraint-protected exception to 3NF to let the DBMS enforce a business rule. (Extra challenge: seats must belong to the screening\'s hall — that would need hall_id with two more composite FKs.)',
                  'Regeln ”en plats får säljas en gång <i>per föreställning</i>” måste vara ett villkor, och ett UNIQUE-villkor kan bara använda kolumner <b>i samma tabell</b> – därför behöver BookingSeats screening_id för att deklarera <code>UNIQUE (screening_id, seat_id)</code>. Att kopiera ett värde riskerar normalt inkonsistens (det kunde skilja sig från bokningens föreställning). Den sammansatta FK:n tar bort risken: paret (booking_id, screening_id) måste finnas i Bookings, så kopian kan aldrig avvika. Detta är <b>kontrollerad redundans</b>: ett medvetet, villkorsskyddat undantag från 3NF så att DBMS:et kan upprätthålla en affärsregel. (Extrautmaning: platser måste tillhöra föreställningens salong – det kräver hall_id med två sammansatta FK till.)') }),
      S({ id: 'cin-2', req: [3, 4], title: tx('Create BookingSeats', 'Skapa BookingSeats'),
        task: tx('Create <code>BookingSeats(booking_id, screening_id, seat_id)</code>: PK (booking_id, seat_id); UNIQUE (screening_id, seat_id); composite FK (booking_id, screening_id) → Bookings(booking_id, screening_id) ON DELETE CASCADE; FK seat_id → Seats RESTRICT.', 'Skapa <code>BookingSeats(booking_id, screening_id, seat_id)</code>: PK (booking_id, seat_id); UNIQUE (screening_id, seat_id); sammansatt FK (booking_id, screening_id) → Bookings(booking_id, screening_id) ON DELETE CASCADE; FK seat_id → Seats RESTRICT.'),
        solution: { tables: ['BookingSeats'] }, setup: ['schema-BookingSeats', 'seed-BookingSeats'],
        check: { verify: `INSERT INTO BookingSeats (booking_id, screening_id, seat_id) VALUES (1, 1, 6), (1, 1, 7), (2, 1, 10);
SELECT COUNT(*) FROM BookingSeats;
INSERT INTO BookingSeats (booking_id, screening_id, seat_id) VALUES (2, 1, 6);
INSERT INTO BookingSeats (booking_id, screening_id, seat_id) VALUES (6, 1, 3);
INSERT INTO BookingSeats (booking_id, screening_id, seat_id) VALUES (2, 1, 99);
INSERT INTO BookingSeats (booking_id, screening_id, seat_id) VALUES (6, 2, 6);
DELETE FROM Bookings WHERE booking_id = 1;
SELECT COUNT(*) FROM BookingSeats;` },
        explain: tx('The checker tries: the same seat twice in screening 1 (UNIQUE), booking 6 claiming screening 1 although it belongs to screening 2 (composite FK), an unknown seat (FK) — all refused; the same seat 6 in a <i>different</i> screening is fine; deleting booking 1 cascades its seats.', 'Rättningen provar: samma plats två gånger i föreställning 1 (UNIQUE), bokning 6 som påstår föreställning 1 fast den hör till 2 (sammansatt FK), okänd plats (FK) – alla nekas; plats 6 i en <i>annan</i> föreställning är okej; att radera bokning 1 kaskadraderar dess platser.') }),
      S({ id: 'cin-3', req: [8], title: tx('Free seats for a screening', 'Lediga platser för en föreställning'),
        task: tx('Show the free seats for screening 1: seat_id, row_label, seat_no, ordered by row and seat. (Seats of the screening\'s hall that have no BookingSeats row <i>for that screening</i>.)', 'Visa lediga platser för föreställning 1: seat_id, row_label, seat_no, sorterat på rad och plats. (Platser i föreställningens salong som saknar BookingSeats-rad <i>för just den föreställningen</i>.)'),
        hint: tx('Screenings → Seats (same hall_id), then LEFT JOIN BookingSeats ON seat AND screening — the screening condition must be in ON — then <code>WHERE bs.seat_id IS NULL</code>.', 'Screenings → Seats (samma hall_id), sedan LEFT JOIN BookingSeats ON plats OCH föreställning – föreställningsvillkoret måste stå i ON – sedan <code>WHERE bs.seat_id IS NULL</code>.'),
        solution: `SELECT s.seat_id, s.row_label, s.seat_no
FROM Screenings AS sc
INNER JOIN Seats AS s ON s.hall_id = sc.hall_id
LEFT JOIN BookingSeats AS bs
       ON bs.seat_id = s.seat_id
      AND bs.screening_id = sc.screening_id
WHERE sc.screening_id = 1
  AND bs.seat_id IS NULL
ORDER BY s.row_label ASC, s.seat_no ASC;`, setup: ['schema', 'seed'], check: 'result' }),
      S({ id: 'cin-4', req: [9], title: tx('Occupancy report with CTEs', 'Beläggningsrapport med CTE'),
        task: tx('Per screening: screening_id, movie title, hall name, starts_at, booked (seats sold), capacity (seats in the hall) and occupancy_pct rounded to 1 decimal. All screenings, also with 0 sold. Sort by starts_at, then screening_id.', 'Per föreställning: screening_id, filmtitel, salongsnamn, starts_at, booked (sålda platser), capacity (platser i salongen) och occupancy_pct avrundat till 1 decimal. Alla föreställningar, även med 0 sålda. Sortera på starts_at, sedan screening_id.'),
        hint: tx('Two CTEs: capacity per hall and sold seats per screening; LEFT JOIN the sold one and COALESCE to 0. Use 100.0 to avoid integer division.', 'Två CTE: kapacitet per salong och sålda platser per föreställning; LEFT JOIN den sålda och COALESCE till 0. Använd 100.0 för att undvika heltalsdivision.'),
        solution: `WITH capacity AS (
    SELECT s.hall_id, COUNT(*) AS seats
    FROM Seats AS s GROUP BY s.hall_id
), sold AS (
    SELECT bs.screening_id, COUNT(*) AS booked
    FROM BookingSeats AS bs GROUP BY bs.screening_id
)
SELECT sc.screening_id, m.title, h.name AS hall, sc.starts_at,
       COALESCE(so.booked, 0) AS booked, ca.seats AS capacity,
       ROUND(100.0 * COALESCE(so.booked, 0) / ca.seats, 1) AS occupancy_pct
FROM Screenings AS sc
INNER JOIN Movies AS m ON m.movie_id = sc.movie_id
INNER JOIN Halls AS h ON h.hall_id = sc.hall_id
INNER JOIN capacity AS ca ON ca.hall_id = sc.hall_id
LEFT JOIN sold AS so ON so.screening_id = sc.screening_id
ORDER BY sc.starts_at ASC, sc.screening_id ASC;`, setup: ['schema', 'seed'], check: 'result',
        explain: tx('Screening 4 is 100 % (sold out), screening 5 is 0 %. Why not COUNT the BookingSeats directly in the main query with joins to Seats? Because joining two "many" tables (Seats and BookingSeats) on the same screening multiplies rows — aggregating each in its own CTE avoids that.', 'Föreställning 4 är 100 % (utsåld), föreställning 5 är 0 %. Varför inte räkna BookingSeats direkt i huvudfrågan med join mot Seats? För att join av två ”många”-tabeller (Seats och BookingSeats) på samma föreställning multiplicerar rader – att aggregera var och en i egen CTE undviker det.') }),
      S({ id: 'cin-5', req: [10], title: tx('VIEW + stored procedure for the app', 'VY + lagrad procedur för appen'),
        task: tx('Create <code>v_FreeSeats</code> listing (screening_id, seat_id, row_label, seat_no) for every free seat of every screening, and a procedure <code>p_FreeSeats(IN p_ScreeningID INT)</code> that selects from the view for one screening, sorted by row and seat.', 'Skapa <code>v_FreeSeats</code> som listar (screening_id, seat_id, row_label, seat_no) för varje ledig plats i varje föreställning, och en procedur <code>p_FreeSeats(IN p_ScreeningID INT)</code> som väljer från vyn för en föreställning, sorterat på rad och plats.'),
        solution: `CREATE VIEW v_FreeSeats AS
SELECT sc.screening_id, s.seat_id, s.row_label, s.seat_no
FROM Screenings AS sc
INNER JOIN Seats AS s ON s.hall_id = sc.hall_id
LEFT JOIN BookingSeats AS bs
       ON bs.seat_id = s.seat_id AND bs.screening_id = sc.screening_id
WHERE bs.seat_id IS NULL;

DELIMITER $$
CREATE PROCEDURE p_FreeSeats(IN p_ScreeningID INT)
BEGIN
    SELECT f.seat_id, f.row_label, f.seat_no
    FROM v_FreeSeats AS f
    WHERE f.screening_id = p_ScreeningID
    ORDER BY f.row_label, f.seat_no;
END$$
DELIMITER ;

CALL p_FreeSeats(3);`, setup: ['schema', 'seed'],
        check: { verify: 'CALL p_FreeSeats(4); CALL p_FreeSeats(3); SELECT COUNT(*) FROM v_FreeSeats;' } }),
      S({ id: 'cin-6', req: [6, 12], title: tx('Book two seats in one transaction', 'Boka två platser i en transaktion'),
        task: tx('Edvin (customer 5) books seats 5 and 9 for screening 1 at 2026-12-10 13:00:00. One transaction: booking 7 + two BookingSeats rows, then COMMIT. Then try (in a new transaction) to book seat 6 for screening 1 for Edvin as booking 8 — it is taken: what error do you get, and what should the program do?', 'Edvin (kund 5) bokar plats 5 och 9 för föreställning 1 kl. 2026-12-10 13:00:00. En transaktion: bokning 7 + två BookingSeats-rader, sedan COMMIT. Försök sedan (i en ny transaktion) boka plats 6 för föreställning 1 åt Edvin som bokning 8 – den är tagen: vilket fel får du och vad ska programmet göra?'),
        solution: `START TRANSACTION;
INSERT INTO Bookings (booking_id, customer_id, screening_id, booked_at)
VALUES (7, 5, 1, '2026-12-10 13:00:00');
INSERT INTO BookingSeats (booking_id, screening_id, seat_id) VALUES (7, 1, 5), (7, 1, 9);
COMMIT;`, setup: ['schema', 'seed'],
        check: { verify: `SELECT b.booking_id, b.customer_id, b.screening_id FROM Bookings AS b ORDER BY 1;
SELECT bs.booking_id, bs.screening_id, bs.seat_id FROM BookingSeats AS bs ORDER BY 1, 3;` },
        explain: tx('Seat 6 → Error 1062 (duplicate entry for uq_seat_once_per_screening). The program catches it, calls ROLLBACK (so booking 8 is not left without seats) and tells the customer "seat taken, choose another". The database decided — no race condition possible.', 'Plats 6 → fel 1062 (dubblett för uq_seat_once_per_screening). Programmet fångar felet, kör ROLLBACK (så bokning 8 inte blir kvar utan platser) och säger till kunden ”platsen är tagen, välj en annan”. Databasen avgjorde – inget kapplöpningsproblem möjligt.') }),
      S({ id: 'cin-7', req: [11, 12], kind: 'theory', title: tx('Race test: two customers, one seat', 'Kapplöpningstest: två kunder, en plats'),
        task: tx('Run <code>projects/cinema/python/race.py</code> against the Docker lab (or use the two-connection boxes on the <a href="#/mysql">Docker &amp; DBeaver</a> page). Two threads try to book seat 12 for screening 2 at the same time. Predict the output first: how many succeed? What would happen if the program instead did "SELECT to check if free, then INSERT" and the UNIQUE constraint did not exist?', 'Kör <code>projects/cinema/python/race.py</code> mot Docker-labbet (eller använd tvåanslutningsrutorna på sidan <a href="#/mysql">Docker &amp; DBeaver</a>). Två trådar försöker boka plats 12 för föreställning 2 samtidigt. Förutse resultatet: hur många lyckas? Vad hade hänt om programmet gjorde ”SELECT för att se om ledig, sedan INSERT” och UNIQUE-villkoret inte fanns?'),
        model: tx('Exactly <b>one</b> thread succeeds; the other gets Error 1062 and rolls back its whole booking. InnoDB checks the unique index when the row is inserted, so the second insert waits for the first transaction and then fails. Without the constraint, both threads could SELECT "free" before either inserts (a check-then-act race), and both would sell the same seat. Rule: <b>let the database enforce invariants</b>; app checks are for nice error messages only.',
                  'Exakt <b>en</b> tråd lyckas; den andra får fel 1062 och gör rollback på hela sin bokning. InnoDB kontrollerar det unika indexet när raden läggs in, så den andra INSERT:en väntar på den första transaktionen och misslyckas sedan. Utan villkoret kunde båda trådarna göra SELECT ”ledig” innan någon av dem lagt in (ett kontroll-sedan-handling-race), och båda skulle sälja samma plats. Regel: <b>låt databasen upprätthålla invarianter</b>; appkontroller är bara för snygga felmeddelanden.') }),
      S({ id: 'cin-8', req: [13], kind: 'run', title: tx('Index for the "what\'s on tonight" query', 'Index för frågan ”vad går ikväll”'),
        task: tx('The app\'s start page runs <code>SELECT … FROM Screenings WHERE starts_at &gt;= ? AND starts_at &lt; ? ORDER BY starts_at</code> constantly. Look at EXPLAIN, add a suitable index, look again. Which existing index already helps a query on <code>hall_id</code>?', 'Appens startsida kör ständigt <code>SELECT … FROM Screenings WHERE starts_at &gt;= ? AND starts_at &lt; ? ORDER BY starts_at</code>. Titta på EXPLAIN, lägg till ett lämpligt index, titta igen. Vilket befintligt index hjälper redan en fråga på <code>hall_id</code>?'),
        solution: `EXPLAIN SELECT sc.screening_id, sc.starts_at FROM Screenings AS sc
WHERE sc.starts_at >= '2026-12-12' AND sc.starts_at < '2026-12-13' ORDER BY sc.starts_at;
CREATE INDEX idx_screenings_starts_at ON Screenings (starts_at);
EXPLAIN SELECT sc.screening_id, sc.starts_at FROM Screenings AS sc
WHERE sc.starts_at >= '2026-12-12' AND sc.starts_at < '2026-12-13' ORDER BY sc.starts_at;`, setup: ['schema', 'seed'],
        model: tx('Before: full scan. After: range scan on idx_screenings_starts_at (and no extra sort, the index is already ordered). The UNIQUE (hall_id, starts_at) index already serves <code>WHERE hall_id = ?</code> (leftmost column) — but not a query on starts_at alone. With only 5 rows the optimiser may still scan; the plan changes with real data volumes.',
                  'Före: full scan. Efter: range scan på idx_screenings_starts_at (och ingen extra sortering, indexet är redan ordnat). UNIQUE (hall_id, starts_at)-indexet hjälper redan <code>WHERE hall_id = ?</code> (vänstraste kolumn) – men inte en fråga på bara starts_at. Med bara 5 rader kan optimeraren ändå skanna; planen ändras med riktiga datamängder.') }),
    ],
    questions: tx([['How does the database prevent double booking?', 'UNIQUE (screening_id, seat_id) in BookingSeats; the second insert fails with 1062 even under concurrency.'], ['Isn\'t screening_id in BookingSeats redundant?', 'Controlled redundancy: needed for the UNIQUE constraint, kept consistent by the composite FK to Bookings(booking_id, screening_id).'], ['Why CTEs in the occupancy report?', 'To aggregate seats and bookings separately and avoid row multiplication from joining two many-sides.']],
                   [['Hur hindrar databasen dubbelbokning?', 'UNIQUE (screening_id, seat_id) i BookingSeats; den andra INSERT:en får 1062 även vid samtidighet.'], ['Är inte screening_id i BookingSeats redundant?', 'Kontrollerad redundans: behövs för UNIQUE-villkoret, hålls konsekvent av den sammansatta FK:n mot Bookings(booking_id, screening_id).'], ['Varför CTE i beläggningsrapporten?', 'För att aggregera platser och bokningar var för sig och undvika radmultiplikation från join av två många-sidor.']]),
  });

  window.GUIDED = P;
  // let the sandbox and the MySQL auto-USE know about the project tables
  Object.assign(window.SCHEMA_GROUPS, {
    LibraryDB: ['Genres', 'Authors', 'Books', 'BookAuthors', 'Copies', 'Members', 'Loans'],
    ShopDB: ['Categories', 'Products', 'Orders', 'OrderItems', 'Reviews'],
    CinemaDB: ['Movies', 'Halls', 'Seats', 'Screenings', 'Bookings', 'BookingSeats'],
  });
})();
