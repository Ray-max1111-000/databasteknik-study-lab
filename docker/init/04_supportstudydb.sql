-- SupportStudyDB (self-study tasks S01-S14 / B01-B14).
-- Reconstructed from the task description: 4 device types, 6 devices, 4 technicians, 10 tickets, no events.
DROP DATABASE IF EXISTS SupportStudyDB;
CREATE DATABASE SupportStudyDB CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE SupportStudyDB;

CREATE TABLE DeviceTypes (
    type_id INT NOT NULL,
    type_name VARCHAR(50) NOT NULL UNIQUE,
    PRIMARY KEY (type_id)
) ENGINE=InnoDB;

CREATE TABLE Devices (
    device_id INT NOT NULL AUTO_INCREMENT,
    asset_tag VARCHAR(20) NOT NULL UNIQUE,
    device_name VARCHAR(100) NOT NULL,
    type_id INT NOT NULL,
    location VARCHAR(50) NOT NULL,
    purchase_price DECIMAL(10,2) NOT NULL,
    active TINYINT NOT NULL DEFAULT 1,
    PRIMARY KEY (device_id),
    CONSTRAINT chk_price CHECK (purchase_price >= 0),
    CONSTRAINT chk_active CHECK (active IN (0, 1)),
    CONSTRAINT fk_devices_type FOREIGN KEY (type_id) REFERENCES DeviceTypes(type_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE Technicians (
    technician_id INT NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    PRIMARY KEY (technician_id)
) ENGINE=InnoDB;

CREATE TABLE Tickets (
    ticket_id INT NOT NULL AUTO_INCREMENT,
    device_id INT NOT NULL,
    technician_id INT NULL,
    summary VARCHAR(200) NOT NULL,
    status VARCHAR(10) NOT NULL,
    created_at DATETIME NOT NULL,
    closed_at DATETIME NULL,
    PRIMARY KEY (ticket_id),
    CONSTRAINT chk_status CHECK (status IN ('open', 'closed')),
    CONSTRAINT fk_tickets_device FOREIGN KEY (device_id) REFERENCES Devices(device_id) ON DELETE RESTRICT,
    CONSTRAINT fk_tickets_technician FOREIGN KEY (technician_id) REFERENCES Technicians(technician_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE TicketEvents (
    event_id INT NOT NULL AUTO_INCREMENT,
    ticket_id INT NOT NULL,
    message VARCHAR(200) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (event_id),
    CONSTRAINT fk_events_ticket FOREIGN KEY (ticket_id) REFERENCES Tickets(ticket_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

INSERT INTO DeviceTypes (type_id, type_name) VALUES
    (1,'Laptop'), (2,'Projektor'), (3,'Router'), (4,'Skrivare');
INSERT INTO Devices (device_id, asset_tag, device_name, type_id, location, purchase_price, active) VALUES
    (1,'LT001','Lenovo T14',1,'Lab A',9500.00,1),
    (2,'LT002','Dell XPS 13',1,'Lab B',12000.00,1),
    (3,'PJ001','Epson EB-W51',2,'Lab A',6500.00,1),
    (4,'PR001','HP LaserJet',4,'Lab B',4200.00,1),
    (5,'LT003','HP EliteBook',1,'Lab A',7000.00,0),
    (6,'NW002','Cisco RV340',3,'Serverrum',3500.00,1);
INSERT INTO Technicians (technician_id, full_name, email) VALUES
    (1,'Iris Nord','iris@example.test'), (2,'Malik Sand','malik@example.test'),
    (3,'Tove Ek','tove@example.test'), (4,'Nils Berg','nils@example.test');
INSERT INTO Tickets (ticket_id, device_id, technician_id, summary, status, created_at, closed_at) VALUES
    (1,1,1,'Skarmen flimrar','open','2026-12-01 08:15:00',NULL),
    (2,2,2,'Batteriet laddar inte','closed','2026-12-01 09:30:00','2026-12-01 11:00:00'),
    (3,3,1,'Lampan ar trasig','open','2026-12-02 10:00:00',NULL),
    (4,4,2,'Papper fastnar','closed','2026-12-02 13:20:00','2026-12-02 13:50:00'),
    (5,1,2,'Tangent saknas','open','2026-12-03 14:00:00',NULL),
    (6,3,3,'HDMI-kabel saknas','closed','2026-12-05 09:00:00','2026-12-05 09:45:00'),
    (7,5,1,'Startar inte','closed','2026-12-05 11:00:00','2026-12-05 14:30:00'),
    (8,2,1,'Wifi tappar anslutning','open','2026-12-07 08:00:00',NULL),
    (9,4,NULL,'Toner slut','open','2026-12-08 10:15:00',NULL),
    (10,5,NULL,'Ominstallation','closed','2026-12-08 12:00:00','2026-12-08 13:30:00');
