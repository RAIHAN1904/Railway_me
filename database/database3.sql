


CREATE TABLE trains (
    train_id INT PRIMARY KEY,
    name TEXT NOT NULL,
    journey_duration TIME,
    source_id INT NULL,
    destination_id INT NULL,
    stop_sequence INT[], 
    admin_id INT Default 1,
    description TEXT default 'Bangladesh Railway',
    FOREIGN KEY (admin_id) REFERENCES admins(admin_id),
    FOREIGN KEY (source_id) REFERENCES stations(station_id),
    FOREIGN KEY (destination_id) REFERENCES stations(station_id)
);


CREATE TABLE coaches (
    coach_id SERIAL PRIMARY KEY,
    train_id INT NOT NULL,
    coach_number VARCHAR(10) NOT NULL, 
    coach_type VARCHAR(20) NOT NULL,  
    total_seats INT NOT NULL DEFAULT 72,
    FOREIGN KEY (train_id) REFERENCES trains(train_id),
    UNIQUE(train_id, coach_number)
);

CREATE TABLE seats (
    seat_id SERIAL PRIMARY KEY,
    coach_id INT NOT NULL,
    seat_number VARCHAR(10) NOT NULL,
    is_window BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (coach_id) REFERENCES coaches(coach_id),
    UNIQUE(coach_id, seat_number)
);


CREATE TABLE schedules (
    schedule_id SERIAL PRIMARY KEY,
    station_id INT NULL,
    train_id INT NULL,
    arrival_time TIME NULL,
    departure_time TIME NULL,
    FOREIGN KEY (station_id) REFERENCES stations(station_id),
    FOREIGN KEY (train_id) REFERENCES trains(train_id)
);


CREATE TABLE routes (
    route_id SERIAL PRIMARY KEY,
    source_Id INT,
    destination_Id INT,
    ac_b REAL,
    ac_s REAL,
    f_birth REAL,
    f_chair REAL,
    f_seat REAL,
    shovan REAL,
    snigdha REAL,
    s_chair REAL,
    FOREIGN KEY (source_Id) REFERENCES stations(station_id),
    FOREIGN KEY (destination_Id) REFERENCES stations(station_id)
);



CREATE TABLE passengers (
    passenger_id SERIAL PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    phone TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    address TEXT DEFAULT '',
    date_of_birth DATE DEFAULT CURRENT_DATE,
    identification_number TEXT DEFAULT '',
    postal_code TEXT DEFAULT '',
    city TEXT DEFAULT ''
);

create table bookings (
    booking_id serial primary key,
    schedule_id int, 
    route_id int,
    passenger_id int,
    transaction_id text,
    journey_date date,
    is_refunded boolean default false,
    total_price decimal,
    booking_time timestamp default Now(),

    foreign key (schedule_id) references schedules(schedule_id),
    foreign key (route_id) references routes(route_id),
    foreign key (passenger_id) references passengers(passenger_id)
);

create table seat_bookings (
    seat_booking_id serial primary key,
    seat_id int,
    booking_id int,
    is_refunded boolean default false,

    foreign key (seat_id) references seats(seat_id),
    foreign key (booking_id) references bookings(booking_id)
);

create table refunds (
    refund_id serial primary key,
    booking_id int,
    refund_time timestamp default Now(),

    foreign key (booking_id) references bookings(booking_id)
);

drop table bookings cascade;
drop table seat_bookings cascade;
drop table refunds cascade;


-- // book seat....   
CREATE OR REPLACE FUNCTION book_seats(
    seat_ids INT[],
    p_route_id INT,
    p_journey_date DATE,
    p_passenger_id INT,
    p_transaction_id text,
    p_schedule_id INT,
    p_total_price DECIMAL
)
RETURNS TABLE(
    booking_id INT,
    schedule_id INT,
    route_id INT,
    passenger_id INT,
    transaction_id text,
    journey_date DATE,
    total_price decimal,
    booking_time TIMESTAMP
) AS $$
DECLARE
    new_booking_id INT;
    seat_id INT;
BEGIN
    INSERT INTO bookings (schedule_id, route_id, passenger_id, transaction_id, journey_date, total_price)
    VALUES (p_schedule_id, p_route_id, p_passenger_id, p_transaction_id, p_journey_date, p_total_price)
    RETURNING bookings.booking_id INTO new_booking_id;

    FOREACH seat_id IN ARRAY seat_ids
    LOOP
        INSERT INTO seat_bookings (seat_id, booking_id)
        VALUES (seat_id, new_booking_id); 
    END LOOP;

    RETURN QUERY 
    SELECT b.booking_id, b.schedule_id, b.route_id, b.passenger_id, b.transaction_id, b.journey_date, b.total_price, b.booking_time
    FROM bookings b
    WHERE b.booking_id = new_booking_id;
END;
$$ LANGUAGE plpgsql;
SELECT * FROM book_seats('{1,2,3,4}', 587, '2025-07-01', 1, 'TXN12345', 10, 1500);

select * from bookings;
select * from seat_bookings;
truncate table seat_bookings;
truncate table bookings;



-- Updated seat availability check to work with new booking structure
CREATE OR REPLACE FUNCTION check_seat_availability(
    p_seat_id INT,
    p_route_id INT,
    p_travel_date DATE
) RETURNS BOOLEAN AS $$
DECLARE
    is_available BOOLEAN := true;
BEGIN
    SELECT CASE WHEN COUNT(*) > 0 THEN false ELSE true END INTO is_available
    FROM seat_bookings sb
    JOIN bookings b ON sb.booking_id = b.booking_id
    WHERE sb.seat_id = p_seat_id 
    AND b.journey_date = p_travel_date
    AND b.route_id = p_route_id
    AND sb.is_refunded = false  -- Only consider non-refunded bookings
    AND b.is_refunded = false;  -- Only consider non-refunded bookings
    
    RETURN is_available;
END;
$$ LANGUAGE plpgsql;

drop function search_available_seats;

CREATE OR REPLACE FUNCTION search_available_seats(
    p_route_id INT,
    p_travel_date DATE,
    p_seat_class VARCHAR DEFAULT NULL
) RETURNS JSONB AS $$
BEGIN
    RETURN (
        SELECT jsonb_build_object(
            'message', 'the following seats found...',
            'journey_date', p_travel_date,
            'route_id', p_route_id,
            'trains', jsonb_agg(
                jsonb_build_object(
                    'train_id', t.train_id,
                    'train_name', t.name,
                    'departure_time', sch_src.departure_time,
                    'arrival_time', sch_dest.arrival_time,
                    'journey_duration',
                        (
                            CASE
                                WHEN sch_dest.arrival_time >= sch_src.departure_time THEN
                                    (sch_dest.arrival_time::interval - sch_src.departure_time::interval)
                                ELSE
                                    ((sch_dest.arrival_time::interval + interval '24 hours') - sch_src.departure_time::interval)
                            END
                        )::text,
                    'coaches', (
                        SELECT jsonb_agg(
                            jsonb_build_object(
                                'coach_type', c.coach_type,
                                'coach_number', c.coach_number,
                                'seats', (
                                    SELECT jsonb_agg(
                                        jsonb_build_object(
                                            'seat_id', s.seat_id,
                                            'seat_number', s.seat_number,
                                            'is_window', s.is_window,
                                            'price', get_seat_price(p_route_id, c.coach_type),
                                            'is_booked', NOT check_seat_availability(s.seat_id, p_route_id, p_travel_date)
                                        )
                                    )
                                    FROM seats s
                                    WHERE s.coach_id = c.coach_id
                                )
                            )
                        )
                        FROM coaches c
                        WHERE c.train_id = t.train_id
                        AND (p_seat_class IS NULL OR c.coach_type = p_seat_class)
                    )
                )
            )
        )
        FROM routes r
        JOIN trains t
            ON r.source_id = ANY(t.stop_sequence)
            AND r.destination_id = ANY(t.stop_sequence)
            AND array_position(t.stop_sequence, r.source_id) < array_position(t.stop_sequence, r.destination_id)
        LEFT JOIN schedules sch_src ON sch_src.train_id = t.train_id AND sch_src.station_id = r.source_id
        LEFT JOIN schedules sch_dest ON sch_dest.train_id = t.train_id AND sch_dest.station_id = r.destination_id
        WHERE r.route_id = p_route_id
    );
END;
$$ LANGUAGE plpgsql;


CREATE OR REPLACE FUNCTION get_seat_price(
    p_route_id INT,
    p_coach_type VARCHAR
) RETURNS DECIMAL AS $$
DECLARE
    price DECIMAL := 0;
BEGIN
    SELECT CASE 
        WHEN p_coach_type = 'AC_B' THEN r.ac_b
        WHEN p_coach_type = 'AC_S' THEN r.ac_s
        WHEN p_coach_type = 'F_BERTH' THEN r.f_birth
        WHEN p_coach_type = 'F_CHAIR' THEN r.f_chair
        WHEN p_coach_type = 'F_SEAT' THEN r.f_seat
        WHEN p_coach_type = 'SHOVAN' THEN r.shovan
        WHEN p_coach_type = 'SNIGDHA' THEN r.snigdha
        WHEN p_coach_type = 'S_CHAIR' THEN r.s_chair
        ELSE 0
    END INTO price
    FROM routes r
    WHERE r.route_id = p_route_id;
    
    RETURN price;
END;
$$ LANGUAGE plpgsql;

-- Example usage:
-- SELECT * FROM search_available_seats(1, '2025-07-15');
-- SELECT * FROM search_available_seats(1, '2025-07-15', 'AC_B');