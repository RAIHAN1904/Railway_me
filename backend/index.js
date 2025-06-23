const express = require("express");
const app = express();
const cors = require("cors");
const pool = require("./db").default;
const PORT = 8080;
const bcrypt = require('bcryptjs');
const bodyParser = require('body-parser');
require('dotenv').config();
const { randomUUID } = require('crypto');

const SSLCommerzPayment = require('sslcommerz-lts');
const store_id = process.env.STORE_ID;
const store_passwd = process.env.STORE_PASSWORD;
const is_live = false; 

app.use(cors());
app.use(express.json());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));

function generateRandId() {
  return randomUUID().slice(0, 8).toUpperCase();
}

const getTicketPrice = async (source_station_id, destination_station_id, ticket_class) => {
  try {
    const query = `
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
          ORDER BY s_chair ASC
          LIMIT 1
      )
      SELECT seat_price FROM total_price;
    `;

    const result = await pool.query(query, [source_station_id, destination_station_id, ticket_class]);

    if (result.rows.length === 0 || result.rows[0].seat_price === null) {
      throw new Error('Ticket price not found for given parameters.');
    }

    return result.rows[0].seat_price;

  } catch (error) {
    console.error('Error fetching ticket price:', error);
    throw error;
  }
};

app.post('/buy-tickets', async (req, res)=> {
    let { tickets } = req.body;
    // console.log(tickets);

    let totalPrice = 0;
    try {
        for (const ticket of tickets) {
            const price = await getTicketPrice(
                ticket.source_id, // Correct field from client
                ticket.destination_id, // Correct field from client
                ticket.class // ticket_class field matches
            );
            totalPrice += price;
        }
        const description = 'tickets';

        const data = {
            total_amount: totalPrice,
            currency: 'BDT',
            tran_id: generateRandId(),
            success_url: 'http://localhost:8080',
            fail_url: 'http://localhost:8080',
            cancel_url: 'http://localhost:8080',
            ipn_url: 'http://localhost:8080',
            shipping_method: 'Courier',
            product_name: description || 'Computer.', // UPDATED: put description into product_name
            product_category: 'Electronic',
            product_profile: 'general',
            cus_name: 'Customer Name',
            cus_email: 'customer@example.com',
            cus_add1: 'Dhaka',
            cus_add2: 'Dhaka',
            cus_city: 'Dhaka',
            cus_state: 'Dhaka',
            cus_postcode: '1000',
            cus_country: 'Bangladesh',
            cus_phone: '01711111111',
            cus_fax: '01711111111',
            ship_name: 'Ship Name',
            ship_add1: 'Dhaka',
            ship_add2: 'Dhaka',
            ship_city: 'Dhaka',
            ship_state: 'Dhaka',
            ship_postcode: 1000,
            ship_country: 'Bangladesh',
          };
        
          try {
            const sslcz = new SSLCommerzPayment(store_id, store_passwd, is_live);
            const apiResponse = await sslcz.init(data);
        
            let GatewayPageURL = apiResponse.GatewayPageURL;
            console.log('Redirecting to:', GatewayPageURL);
        
            // UPDATED: Instead of 302 redirect, send JSON containing the URL
            return res.status(200).json({ url: GatewayPageURL }); // ADDED
          } catch (err) {
            console.error('SSL Init Error:', err);
            return res.status(500).json({
              error: 'Payment initiation failed',
            });
          }

        return res.status(200).json({ message: 'Success booking ticket', price: totalPrice });
    } catch (error) {
        console.error('Error processing tickets:', error);
        return res.status(500).json({ message: 'Error booking tickets', error: error.message });
    }
});

app.post('/search-train', async (req, res) => {
    let { source_station, destination_station, journey_date, ticket_class } = req.body;

    try {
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
                source_station = row.name;
            } else if (row.name.toUpperCase() === destination_station.toUpperCase()) {
                destination_station_id = row.station_id;
                destination_station = row.name;
            }
        });

        if (!source_station_id || !destination_station_id) {
            return res.status(404).json({ message: 'Stations not found' });
        }

        // Get the price once for all tickets
        const priceQuery = `
            WITH RECURSIVE route_path AS (
                SELECT source_id, destination_id, s_chair, snigdha, ac_b, ARRAY[source_id, destination_id] AS path
                FROM routes WHERE source_id = $1
                UNION ALL
                SELECT r.source_id, r.destination_id,
                       rp.s_chair + r.s_chair,
                       rp.snigdha + r.snigdha,
                       rp.ac_b + r.ac_b,
                       path || r.destination_id
                FROM routes r
                JOIN route_path rp ON r.source_id = rp.destination_id
                WHERE NOT r.destination_id = ANY(path)
            )
            SELECT
                CASE
                    WHEN $3 ILIKE 's_chair' THEN s_chair
                    WHEN $3 ILIKE 'snigdha' THEN snigdha
                    WHEN $3 ILIKE 'ac_b' THEN ac_b
                    ELSE NULL
                END AS seat_price
            FROM route_path
            WHERE destination_id = $2
            LIMIT 1;
        `;
        const priceResult = await pool.query(priceQuery, [source_station_id, destination_station_id, ticket_class]);
        const seat_price = priceResult.rows[0]?.seat_price;

        if (seat_price === null) {
            return res.status(404).json({ message: 'Ticket price not found' });
        }

        // Attach price directly to every ticket
        const found_tickets = await pool.query(
            `
            SELECT 
                seats.seat_id, 
                seats.seat_number, 
                seats.source_id, 
                seats.destination_id,
                seats.coach_id, 
                coaches.train_id,
                coaches.class,
                trains.name
            FROM seats
            JOIN coaches ON seats.coach_id = coaches.coach_id
            JOIN trains ON coaches.train_id = trains.train_id
            WHERE seats.source_id = $1 
            AND seats.destination_id = $2
            AND coaches.class ILIKE $3
            `,
            [source_station_id, destination_station_id, ticket_class]
        );

        const ticketsWithPrice = found_tickets.rows.map(ticket => ({
            ...ticket,
            seat_price // Attach the computed price to each ticket
        }));

        return res.status(200).json({ message: 'tickets found', tickets: ticketsWithPrice });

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