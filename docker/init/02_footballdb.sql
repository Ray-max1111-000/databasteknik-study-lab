-- FootballDB as in the course labs (Lektion 4-5)
DROP DATABASE IF EXISTS FootballDB;
CREATE DATABASE FootballDB CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE FootballDB;

CREATE TABLE Teams (
    team_id INT NOT NULL AUTO_INCREMENT,
    team_name VARCHAR(100) NOT NULL,
    PRIMARY KEY (team_id)
) ENGINE=InnoDB;

CREATE TABLE Players (
    player_id INT NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    team_id INT,
    PRIMARY KEY (player_id),
    CONSTRAINT fk_players_team FOREIGN KEY (team_id)
        REFERENCES Teams(team_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

INSERT INTO Teams (team_id, team_name) VALUES
    (1,'Kustens FK'), (2,'Norrby IF'), (3,'Soderstad FC'), (4,'Osterang SK');
INSERT INTO Players (player_id, full_name, team_id) VALUES
    (1,'Liam Holm',1), (2,'Noah Berg',1), (3,'Ella Lund',2),
    (4,'Maja Ek',3), (5,'Omar Ali',NULL), (6,'Sara Dahl',2);

CREATE TABLE Matches (
    match_id INT NOT NULL AUTO_INCREMENT,
    played_on DATE NOT NULL,
    PRIMARY KEY (match_id)
) ENGINE=InnoDB;

CREATE TABLE PlayerMatchStats (
    match_id INT NOT NULL,
    player_id INT NOT NULL,
    goals INT NOT NULL,
    PRIMARY KEY (match_id, player_id),
    CONSTRAINT chk_goals CHECK (goals >= 0),
    CONSTRAINT fk_stats_match FOREIGN KEY (match_id) REFERENCES Matches(match_id) ON DELETE RESTRICT,
    CONSTRAINT fk_stats_player FOREIGN KEY (player_id) REFERENCES Players(player_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

INSERT INTO Matches (match_id, played_on) VALUES
    (1,'2026-10-31'),(2,'2026-11-07'),(3,'2026-11-14'),(4,'2026-12-01');
INSERT INTO PlayerMatchStats (match_id, player_id, goals) VALUES
    (1,1,2),(1,2,0),(1,3,1),(1,4,0),
    (2,1,1),(2,3,1),(2,6,3),
    (3,2,2),(3,3,2),(3,4,0),
    (4,1,0),(4,6,0);
