-- BankDB as in Lektion 7
DROP DATABASE IF EXISTS BankDB;
CREATE DATABASE BankDB CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE BankDB;

CREATE TABLE Accounts (
    account_id INT NOT NULL,
    owner_name VARCHAR(100) NOT NULL,
    balance DECIMAL(12,2) NOT NULL,
    PRIMARY KEY (account_id),
    CONSTRAINT chk_balance CHECK (balance >= 0)
) ENGINE=InnoDB;

INSERT INTO Accounts (account_id, owner_name, balance) VALUES
    (1, 'Amina', 1000.00), (2, 'Erik', 500.00);
