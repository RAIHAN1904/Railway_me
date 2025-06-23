-- Active: 1750256571917@@127.0.0.1@5432@railway
-- create database
CREATE DATABASE railway;


-- passenger table
-- passengers will be auto inserted through registration:
CREATE TABLE passengers (
    passenger_id SERIAL PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    phone TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

select * from passengers;


-- Admin table
CREATE TABLE admins (
    admin_id SERIAL PRIMARY KEY,
    first_name text NOT NULL,
    last_name text NOT NULL,
    email text UNIQUE NOT NULL,
    phone text NOT NULL,
    password text NOT NULL
);
insert into admins (first_name, last_name, email, phone, password) values 
('sanjoy', 'kumar', 'kumarsanjoy.shuvo@gmail.com', '01521749667', '$2b$10$in7R3ADq9VBvmwORqk4GEOGlfWY0w5Ll7sf0jOTjFzR0BTy0qcYP2');


-- Station table
CREATE TABLE stations (
    station_id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);
insert into stations (name) values
('Chilahati'),
('Domar'),
('Nilphamari'),
('Saidpur'),
('Parbatipur'),
('Fulbari'),
('Birampur'),
('Joypurhat'),
('Akkelpur'),
('Santahar'),
('Ahsanganj'),
('Natore'),
('Jamuna Setu West'),
('Jamuna Setu East'),
('Ishwardi Bypass'),
('Joydebpur'),
('Biman Bandar'), 
('Dhaka');

select * from stations;


-- Train Table     
CREATE TABLE trains (
    train_id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    admin_id INT,
    source_id INT,
    destination_id INT,
    stop_sequence INT[], 
    description TEXT,
    FOREIGN KEY (admin_id) REFERENCES admins(admin_id),
    FOREIGN KEY (source_id) REFERENCES stations(station_id),
    FOREIGN KEY (destination_id) REFERENCES stations(station_id)
);
insert into trains(train_id, name, admin_id, source_id, destination_id, stop_sequence, description) values 
(765, 'NILSAGAR EXPRESS', 1, 18, 1, '{18, 12, 1}', 'dhaka to chilahati'),
(766, 'NILSAGAR EXPRESS', 1, 1, 18, '{1, 12, 18}', 'chilahati to dhaka'),
(805, 'CHILAHATI EXPRESS', 1, 18, 1, '{18, 9, 1}', 'dhaka to chilahati'),
(806, 'CHILAHATI EXPRESS', 1, 1, 18, '{1, 9, 18}', 'chilahati to dhaka');


-- Route table
CREATE TABLE routes (
    route_id SERIAL PRIMARY KEY,
    source_Id INT,
    destination_Id INT,
    s_chair INT,
    snigdha INT,
    ac_b INT,
    FOREIGN KEY (source_Id) REFERENCES stations(station_id),
    FOREIGN KEY (destination_Id) REFERENCES stations(station_id)
);
INSERT into routes (source_id, destination_id, s_chair, snigdha, ac_b) values 
(1, 12, 250, 472, 901),
(12, 1, 250, 472, 901),
(12, 18, 420, 805, 1499),
(18, 12, 420, 805, 1499);

select * from routes;


-- TrainSchedule table
CREATE TABLE schedules (
    schedule_id SERIAL PRIMARY KEY,
    station_id INT,
    train_id INT,
    arrival_time TIME,
    departure_time TIME,
    FOREIGN KEY (station_id) REFERENCES stations(station_id),
    FOREIGN KEY (train_id) REFERENCES trains(train_id)
);

drop table schedules;

INSERT INTO schedules(station_id, train_id, arrival_time, departure_time) VALUES
(18, 765, '06:00:00', '06:10:00'),
(12, 765, '09:00:00', '09:10:00'),
(1,  765, '12:00:00', '12:10:00'),

(1,  766, '06:00:00', '06:10:00'),
(12, 766, '09:00:00', '09:10:00'),
(18, 766, '12:00:00', '12:10:00'),

(18, 805, '07:00:00', '07:10:00'),
(9,  805, '10:00:00', '10:10:00'),
(1,  805, '13:00:00', '13:10:00'),

(1,  806, '07:00:00', '07:10:00'),
(9,  806, '10:00:00', '10:10:00'),
(18, 806, '13:00:00', '13:10:00');


select * from schedules;


-- Coach table
CREATE TABLE coaches (
    coach_id SERIAL PRIMARY KEY,
    train_id INT,
    admin_id INT,
    capacity INT NOT NULL,
    class TEXT CHECK (class IN ('s_chair', 'snigdha', 'ac_b')) NOT NULL,
    FOREIGN KEY (train_id) REFERENCES trains(train_id),
    FOREIGN KEY (admin_id) REFERENCES admins(admin_id)
);

INSERT INTO coaches(coach_id, train_id, admin_id, capacity, class) VALUES
(1001, 765, 1, 3, 'ac_b'),
(1002, 765, 1, 5, 'snigdha'),
(1003, 765, 1, 10, 's_chair'),

(1004, 766, 1, 3, 'ac_b'),
(1005, 766, 1, 5, 'snigdha'),
(1006, 766, 1, 10, 's_chair'),

(1007, 805, 1, 3, 'ac_b'),
(1008, 805, 1, 5, 'snigdha'),
(1009, 805, 1, 10, 's_chair'),

(1010, 806, 1, 3, 'ac_b'),
(1011, 806, 1, 5, 'snigdha'),
(1012, 806, 1, 10, 's_chair');

drop table coaches;
select * from coaches;

-- Seat table
CREATE TABLE seats (
    seat_id SERIAL PRIMARY KEY,
    coach_id INT,
    seat_number INT,  
    source_id int,
    destination_id int,
    journey_date DATE,
    is_available BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (coach_id) REFERENCES coaches(coach_id),
    FOREIGN KEY (source_id) REFERENCES stations(station_id),
    FOREIGN KEY (destination_id) REFERENCES stations(station_id)
);

select * from seats;
drop table seats;


-- Insert data for NILSAGAR EXPRESS (train_id 766, coach_id 1004 - AC_B)
-- 1 ticket fragmented: Chilahati (1) to Natore (12), and Natore (12) to Dhaka (18)
INSERT INTO seats (coach_id, seat_number, source_id, destination_id, journey_date) VALUES 
(1004, 1, 1, 12, '2025-07-01'),
(1004, 1, 12, 18, '2025-07-01'),
(1004, 2, 1, 18, '2025-07-01'),
(1004, 3, 1, 18, '2025-07-01');


-- Insert data for CHILAHATI EXPRESS (train_id 806, coach_id 1010 - AC_B)
-- 1 ticket fragmented: Chilahati (1) to Akkelpur (9), and Akkelpur (9) to Dhaka (18)
-- Note: 'Abdulpur' is assumed to be Akkelpur (station_id 9) based on the train's stop sequence.
INSERT INTO seats (coach_id, seat_number, source_id, destination_id, journey_date)
VALUES (1010, 1, 1, 9, '2025-07-01'),
 (1010, 1, 9, 18, '2025-07-01'),
 (1010, 2, 1, 18, '2025-07-01'),
 (1010, 3, 1, 18, '2025-07-01');


-- Insert data for NILSAGAR EXPRESS (train_id 765, coach_id 1001 - AC_B) - Reverse Journey
-- 1 ticket fragmented: Dhaka (18) to Natore (12), and Natore (12) to Chilahati (1)
INSERT INTO seats (coach_id, seat_number, source_id, destination_id, journey_date)
VALUES (1001, 1, 18, 12, '2025-07-01'),
 (1001, 1, 12, 1, '2025-07-01'),
 (1001, 2, 18, 1, '2025-07-01'),
 (1001, 3, 18, 1, '2025-07-01');


-- Insert data for CHILAHATI EXPRESS (train_id 805, coach_id 1007 - AC_B) - Reverse Journey
-- 1 ticket fragmented: Dhaka (18) to Akkelpur (9), and Akkelpur (9) to Chilahati (1)
INSERT INTO seats (coach_id, seat_number, source_id, destination_id, journey_date)
VALUES (1007, 1, 18, 9, '2025-07-01'),
 (1007, 1, 9, 1, '2025-07-01'),
 (1007, 2, 18, 1, '2025-07-01'),
 (1007, 3, 18, 1, '2025-07-01');




select * from seats;


-- Booking table
CREATE TABLE Booking (
    ID SERIAL PRIMARY KEY,
    Schedule_ID INT,
    Passenger_ID INT,
    Is_confirmed BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (Passenger_ID) REFERENCES Passenger(ID),
    FOREIGN KEY (Schedule_ID) REFERENCES TrainSchedule(ID)
);

-- SeatBooking table
CREATE TABLE SeatBooking (
    ID SERIAL PRIMARY KEY,
    Seat_Id INT,
    Booking_Id INT,
    Total_Price DECIMAL(10, 2),

    FOREIGN KEY(Seat_Id) REFERENCES Seat(ID),
    FOREIGN KEY(Booking_Id) REFERENCES Booking(ID),
)

-- Payment table
CREATE TABLE Payment (
    ID SERIAL PRIMARY KEY,
    Booking_ID INT,
    Is_Paid BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (Booking_ID) REFERENCES Booking(ID)
);

-- Refund table
CREATE TABLE Refund (
    ID SERIAL PRIMARY KEY,
    Booking_ID INT,
    Payment_ID INT,
    Is_Refunded BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (Booking_ID) REFERENCES Booking(ID),
    FOREIGN KEY (Payment_ID) REFERENCES Payment(ID)
);

-- Journey_Review table
CREATE TABLE Journey_Review (
    ID SERIAL PRIMARY KEY,
    Passenger_ID INT,
    Booking_ID INT,
    Rating INT CHECK (Rating >= 1 AND Rating <= 5),
    Comments TEXT,
    ReviewTimeStamp DATE,
    FOREIGN KEY (Passenger_ID) REFERENCES Passenger(ID),
    FOREIGN KEY (Booking_ID) REFERENCES Booking(ID)
);