# Databasteknik Study Lab 🗄️

A bilingual (English / Svenska) study website for the **Databasteknik** course (MySQL 8.4) —
built to learn the whole course in 7 days before the written exam on **16 December 2026**.

En tvåspråkig (engelska / svenska) studiesajt för kursen **Databasteknik** (MySQL 8.4) —
byggd för att lära sig hela kursen på 7 dagar inför den skriftliga tentan **16 december 2026**.

## What's inside / Innehåll

| Section | What it does |
|---|---|
| **7-day plan** | Day-by-day plan 9–15 Dec with checkboxes (project due 13 Dec 23:59, presentation 14 Dec) |
| **Lessons 1–8** | Explanations following the teacher's slides, with runnable SQL examples |
| **Workshops** | ~90 tasks from the lab scenarios, self-study tasks (S01–S14, B01–B14) and exam tasks E1–E8. SQL answers are **checked automatically** against the reference solution on a fresh database |
| **Experiments** | JOIN visualiser, referential integrity lab, normalisation stepper, NULL traps, SQL injection lab, bank transaction simulator, index speed lab |
| **SQL Playground** | Free SQL against SchoolDB, FootballDB, BankDB and SupportStudyDB |
| **Exam prep** | Sample exam with model answers, quiz bank, SV⇄EN flashcards, cheat sheet |
| **Projects** | 3 guided projects (Library – Python, Web shop – Java/JDBC, Cinema – Python) with checked steps and real programs in `projects/`, plus a **My assignment studio** that checks your own submission against the 14 requirements and exports `project.sql` + `REPORT.md` |
| **Project helper** | The 14 project requirements, a runnable example project (gym booking) and a Python template |

## How it works

- Plain HTML/CSS/JavaScript — no build step.
- SQL runs **in the browser** with [sql.js](https://github.com/sql-js/sql.js) (SQLite compiled to WebAssembly,
  loaded from cdnjs). `js/sqlengine.js` translates the MySQL syntax used in the course
  (`AUTO_INCREMENT`, `DATE_ADD(... INTERVAL ...)`, `SHOW TABLES`, `DESCRIBE`, `CREATE PROCEDURE`/`CALL`,
  `START TRANSACTION`, MySQL error codes 1062/1451/1452 …). Small differences from real MySQL can occur.
- Progress (plan, solved tasks, quiz score, answers) is saved in the browser's `localStorage`.

## Real MySQL in Docker + DBeaver (optional)

`docker/` contains a local lab: **MySQL 8.4** with all four course databases (+ an empty `MyProjectDB` for your project)
and a tiny Python API that lets the website run SQL on it.

```bash
cd docker
docker compose up -d --build
```

- Open the site **through the lab: http://127.0.0.1:8787** (browsers don't let the public github.io page reach your own computer),
  then switch the top bar to **🐬 MySQL**: lesson examples and the Playground now run on the real server.
  The **Docker & DBeaver** page has live two-connection demos (isolation, row locks, GRANT, EXPLAIN ANALYZE).
- **DBeaver:** MySQL · host `127.0.0.1` · port `3330` · user `student` · password `LocalStudent_2026!`
  · driver properties `allowPublicKeyRetrieval=true`, `useSSL=false`.
- Course Python labs (Lektion 7): port `3330`, `app_student` / `LocalApp_2026!` or `app_bank` / `LocalBank_2026!`.
- Both containers use host networking but listen on 127.0.0.1 only (works even when UFW blocks Docker's bridge).
  Passwords are for this local lab only.

## Run it locally / Kör lokalt

```bash
cd study-site
python3 -m http.server 8000
# open http://localhost:8000
```

(Opening `index.html` directly also works in most browsers. The SQL engine needs internet the first time.)

## Sources

Content is based on the course material: *Databasutbildning Lektion 1–7* slides, lab packages
(Lektion 2–7), *Självstudier lektion 1–4 / 1–7*, *Tentamen exempel* and *Projektuppgift*.
Lesson 8 (indexes, privileges, backup) was not in the material and is written from the topics announced in lesson 7.
SupportStudyDB data is reconstructed from the task description because the original start file was missing.
