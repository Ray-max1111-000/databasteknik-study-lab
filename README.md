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
| **Project helper** | The 14 project requirements, a runnable example project (gym booking) and a Python template |

## How it works

- Plain HTML/CSS/JavaScript — no build step.
- SQL runs **in the browser** with [sql.js](https://github.com/sql-js/sql.js) (SQLite compiled to WebAssembly,
  loaded from cdnjs). `js/sqlengine.js` translates the MySQL syntax used in the course
  (`AUTO_INCREMENT`, `DATE_ADD(... INTERVAL ...)`, `SHOW TABLES`, `DESCRIBE`, `CREATE PROCEDURE`/`CALL`,
  `START TRANSACTION`, MySQL error codes 1062/1451/1452 …). Small differences from real MySQL can occur.
- Progress (plan, solved tasks, quiz score, answers) is saved in the browser's `localStorage`.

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
