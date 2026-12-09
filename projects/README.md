# Projects

Guided projects for the Databasteknik assignment ("Designa och implementera en databas")
and starter templates for your own submission. The website (section **Projects**) walks
through every step with automatic checks; this folder holds the SQL and the real programs.

| Folder | What | Language |
|---|---|---|
| `library/` | Library lending system — covers all 14 requirements step by step | Python |
| `webshop/` | Web shop: price snapshots, stock, order in one transaction | Java (JDBC) |
| `cinema/` | Cinema booking: double booking made impossible by constraints, race test | Python |
| `starter-python/` | Template for **your own** project | Python |
| `starter-java/` | Template for **your own** project | Java |

Each guided project has `sql/schema.sql`, `sql/seed.sql`, `sql/views.sql`.

## 1. Start the MySQL lab and install a database

```bash
cd docker && docker compose up -d
```

Open http://127.0.0.1:8787, go to the project page and press **🐬 Install** (creates `LibraryDB`,
`ShopDB` or `CinemaDB`). Or run the three .sql files yourself in DBeaver (port 3330, user `student`).

## 2a. Python (library, cinema, starter-python)

```bash
sudo apt install python3-venv          # once, if "python3 -m venv" fails
cd projects/library/python
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp config.example.json config.json     # config.json is git-ignored
python app.py
```

Cinema also has `python race.py`: two threads try to book the same seat at the same moment.
Exactly one wins — the UNIQUE constraint decides.

## 2b. Java (webshop, starter-java)

Needs Java 17+ and the MySQL JDBC driver: download `mysql-connector-j-9.x.jar`
(https://dev.mysql.com/downloads/connector/j/ → Platform Independent, or Maven Central) into `lib/`.

```bash
cd projects/webshop/java
cp config.example.properties config.properties
java -cp "lib/*" src/main/java/shop/App.java
```

(With Maven instead: `mvn -q compile exec:java`.)

## Your own assignment

1. Do the guided Library project on the website (all 14 requirements, checked).
2. Open **My assignment (studio)** on the website: write your own schema, data and queries,
   press **Check** (shows which of the 14 requirements are met), **Install in MySQL** (→ `MyProjectDB`),
   then **Export** `project.sql` and `REPORT.md`.
3. Copy `starter-python/` or `starter-java/`, point `config` at database `MyProjectDB`, and replace the TODOs.

The config files use the local lab account `student`. For requirement 13, create your own least-privilege
app account (see the security step of each guided project).
