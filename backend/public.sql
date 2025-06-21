-- Active: 1750256571917@@127.0.0.1@5432@railway
CREATE TABLE passanger (
    id SERIAL PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    phone TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);


select * from passanger;

delete from passanger;

-- drop table passanger;

INSERT INTO passanger (first_name, last_name, email, password, phone)
VALUES ('John', 'Doe', 'kk', 'password123', '1234567890');