
const express = require("express");
const app = express();
const cors = require("cors");
const pool = require("./db").default;
const PORT = 8080;
const bcrypt = require('bcryptjs');

app.use(cors());
app.use(express.json());

app.post('/search-train', async (req, res) => {
    let { source_station, destination_station, journey_date, ticket_class } = req.body;

    try {
        // Get station IDs for source and destination (case insensitive)
        const data = await pool.query(
            `SELECT station_id, name FROM stations 
             WHERE UPPER(name) = UPPER($1) OR UPPER(name) = UPPER($2)`,
            [source_station.trim(), destination_station.trim()]
        );

        let source_station_id = null;
        let destination_station_id = null;

        data.rows.forEach(row => {
            if (row.name.toUpperCase() === source_station.toUpperCase()) {
                source_station_id = row.station_id;
                source_station = row.name; // Correct casing from DB
            } else if (row.name.toUpperCase() === destination_station.toUpperCase()) {
                destination_station_id = row.station_id;
                destination_station = row.name;
            }
        });

        if (source_station_id === null || destination_station_id === null) {
            return res.status(404).json({ message: 'One or both stations not found' });
        }

        // Find seat details along with calculated price
        const found_tickets = await pool.query(
            `
            WITH RECURSIVE route_path AS (
                SELECT 
                    source_id,
                    destination_id,
                    s_chair,
                    snigdha,
                    ac_b,
                    ARRAY[source_id, destination_id] AS path
                FROM routes
                WHERE source_id = $1

                UNION ALL

                SELECT
                    r.source_id,
                    r.destination_id,
                    rp.s_chair + r.s_chair AS s_chair,
                    rp.snigdha + r.snigdha AS snigdha,
                    rp.ac_b + r.ac_b AS ac_b,
                    path || r.destination_id
                FROM routes r
                INNER JOIN route_path rp
                    ON r.source_id = rp.destination_id
                WHERE NOT r.destination_id = ANY(path)
            ),
            total_price AS (
                SELECT 
                    CASE 
                        WHEN $3 ILIKE 's_chair' THEN s_chair
                        WHEN $3 ILIKE 'snigdha' THEN snigdha
                        WHEN $3 ILIKE 'ac_b' THEN ac_b
                        ELSE NULL
                    END AS seat_price
                FROM route_path
                WHERE destination_id = $2
                ORDER BY s_chair ASC  -- optional: adjust order if needed
                LIMIT 1
            )
            SELECT 
                seats.seat_id, 
                seats.seat_number, 
                seats.coach_id, 
                coaches.train_id,
                coaches.class,
                trains.name,
                tp.seat_price
            FROM seats
            JOIN coaches ON seats.coach_id = coaches.coach_id
            JOIN trains ON coaches.train_id = trains.train_id,
                total_price tp
            WHERE seats.source_id = $1 
            AND seats.destination_id = $2
            AND coaches.class ILIKE $3
            `,
            [source_station_id, destination_station_id, ticket_class]
        );

        console.log(found_tickets.rows);
        return res.status(200).json({ message: 'tickets found', tickets: found_tickets.rows });

    } catch (err) {
        console.log("Error during ticket search:", err);
        return res.status(500).json({ message: 'Server error while searching for tickets' });
    }
});

const isValidEmail = (identifier) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
};

const isValidPhone = (identifier) => {
    return /^01[0-9]{9}$/.test(identifier);
};

app.post("/login", async (req, res) => {
    const { identifier, password } = req.body;
    console.log(identifier, password);
    let user = null;
    let queryField = '';

    try {
        if(isValidPhone(identifier)) {
            queryField = 'phone';
            const result = await pool.query(
                "SELECT * FROM passengers WHERE phone = $1",
                [identifier]
            );
            user = result.rows[0];
        } else if(isValidEmail(identifier)) {
            queryField = 'email';
            const result = await pool.query(
                "SELECT * FROM passengers WHERE email = $1",
                [identifier]
            );
            user = result.rows[0];
        } else {
            return res.status(400).json({ message: "Invalid email or phone number format." });
        }

        if (!user) {
            return res.status(401).json({ message: "Invalid credentials." });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        console.log(isMatch);

        if(!isMatch) {
            return res.status(401).json({ message: "Invalid credentials." });
        }

        res.status(200).json({
            message: "Login successful!",
            user: {
                id: user.passenger_id,
                firstName: user.first_name,
                lastName: user.last_name,
                email: user.email,
                phone: user.phone
            }
        });
    } catch (err) {
        console.error("Error during login:", err);
        res.status(500).json({ message: "Internal Server Error." });
    }
});

app.post("/register", async (req, res) => {
    const { firstName, lastName, email, phone, password } = req.body;

    try {
        const mobileExists = await pool.query(
            "SELECT * FROM passengers WHERE email = $1",
            [phone]
        );
        if(mobileExists.rows.length > 0) {
            return res.status(400).json({ message: "Mobile Number already in use"});
        }

        const emailExists = await pool.query(
            "SELECT * FROM passengers WHERE email = $1",
            [email]
        );
        if(emailExists.rows.length > 0) {
            return res.status(400).json({ message: "Email already in use"});
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Insert new user
        const newUser = await pool.query(
            "INSERT INTO passengers (first_name, last_name, email, phone, password) VALUES ($1, $2, $3, $4, $5) RETURNING *",
            [firstName, lastName, email, phone, hashedPassword]
        );

        res.status(200).json({ message: "User registered successfully", user: newUser.rows[0] });
    } catch (err) {
        console.error("Error inserting user:", err);
        res.status(500).json({ message: "Internal Server Error" });
    }
});



app.listen(PORT, () => {
    console.log(`Server started at port ${PORT}`);
});