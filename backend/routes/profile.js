// profile/** 
const express = require('express');
const router = express.Router();
const pool = require('./db').default; // Assuming this is correct for your setup
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const authentication = require('../middleware/authentication');

// const authMiddleware = (req, res, next) => {
//     // Get token from header
//     const authHeader = req.headers['authorization'];
//     if (!authHeader) {
//         return res.status(401).json({ message: 'Authorization token not provided' });
//     }

//     const token = authHeader.split(' ')[1]; // Expects "Bearer TOKEN"
//     if (!token) {
//         return res.status(401).json({ message: 'Token format is "Bearer <token>"' });
//     }

//     try {
//         const decoded = jwt.verify(token, jwt_secret_key);
//         req.user = decoded; 
//         next(); 
//     } catch (err) {
//         console.error("JWT Verification Error:", err.message);
//         return res.status(403).json({ message: 'Invalid or expired token' });
//     }
// };

// Apply authMiddleware to routes that require authentication
// For example, both /user-account and /update-user-account should be protected.

const transporter = nodemailer.createTransport({
  service: 'gmail', // or your email provider
  auth: {
    user: process.env.EMAIL_SENDER,        // Your email address
    pass: process.env.EMAIL_SENDER_PASS    // App-specific password
  }
});

function capitalize(str) {
  if (typeof str !== 'string') return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}


router.post('/update-password', authentication, async (req, res) => {
  // req.user.id will contain the passenger_id from the token
  const { password } = req.body;
  const id = req.user.id; // Get ID from token payload

  try {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const response = await pool.query(
      `UPDATE passengers
          SET password = $1
          WHERE passenger_id = $2`,
      [hashedPassword, id]
    );
    console.log(response);
    res.status(200).json({ message: 'Password updated successfully', status: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to update account', error: error.message });
  }
});


function getNameParts(fullName) {
  const nameParts = fullName.trim().split(/\s+/);
  const lastName = nameParts.pop();
  const firstName = nameParts.join(' ');
  return {
    firstName: capitalize(firstName),
    lastName: capitalize(lastName)
  };
}


router.post('/update-user-account', authentication, async (req, res) => {
  const { name, email, phone, address, postal_code, city } = req.body;
  const id = req.user.id;

  const nameParts = getNameParts(name);

  try {
    const response = await pool.query(`
            UPDATE passengers
            SET 
                first_name = $1,
                last_name = $2,
                email = $3,
                phone = $4,
                address = $5,
                postal_code = $6,
                city = $7
            WHERE passenger_id = $8`,
      [nameParts.firstName, nameParts.lastName, email, phone, address, postal_code, city, id]
    );
    res.status(200).json({ message: 'Account updated successfully', status: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to update account', error: error.message });
  }
});

router.get('/my-tickets', authentication, async (req, res) => {
  const passenger_id = req.user.id;

  try {
    const result = await pool.query('SELECT * FROM get_passenger_tickets($1)', [parseInt(passenger_id)]);
    res.json(result.rows[0].get_passenger_tickets);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/user-account', authentication, async (req, res) => {
  const passenger_id = req.user.id;

  try {
    const passengerData = await pool.query(
      `SELECT * FROM passengers WHERE passenger_id = $1`,
      [parseInt(passenger_id)]
    );

    if (passengerData.rows.length === 0) {
      return res.status(404).json({ message: 'Passenger not found' });
    }

    const {
      first_name,
      last_name,
      email,
      date_of_birth,
      address,
      identification_number,
      postal_code,
      phone,
      city
    } = passengerData.rows[0];

    const full_name = first_name + ' ' + last_name;
    const formattedDateOfBirth = date_of_birth
      ? new Date(date_of_birth).toISOString().split('T')[0]
      : null;
    const capitalizedCity = capitalize(city);

    return res.status(200).json({
      full_name,
      email,
      date_of_birth: formattedDateOfBirth,
      phone,
      address,
      identification_number,
      postal_code,
      city: capitalizedCity
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error while fetching passenger details' });
  }
});

router.post('/cancel-ticket', authentication, async (req, res) => {
  const { ticket_id } = req.body;
  const email_id = req.user.email;
  const passenger_name = req.user.username;
  console.log('cancel-ticket hit');
  try {
    const cancellation_data = await pool.query(
      `select * from refund_ticket_pg($1)`, [ticket_id]
    );
    const refunded = cancellation_data.rows[0].refund_ticket_pg.status;
    const fare_amount = cancellation_data.rows[0].refund_ticket_pg.fare_paid;
    console.log(refunded, fare_amount);
    if (refunded) {
      const mailOptions = {
        from: process.env.EMAIL_SENDER,
        to: email_id,
        subject: '🎫 Your Ticket Refund is on the way...',
        html:
          `
          <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f9f9f9; padding: 30px;">
              <div style="max-width: 600px; margin: auto; background-color: white; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); overflow: hidden;">
                  <div style="background-color: #004aad; padding: 20px; color: white; text-align: center;">
                      <h2>Your Refund Has Been Initiated</h2>
                  </div>
                  <div style="padding: 20px; color: #333;">
                      <p>Hello <strong>Mr. ${passenger_name}</strong>,</p>
                      <p>We wanted to let you know that your ticket with ID <strong>#${ticket_id}</strong> has been successfully cancelled and is now under refund process.</p>
                      <p>You will receive <strong>BDT ${fare_amount}</strong> refunded to your original payment method shortly.</p>

                      <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">

                      <p style="font-size: 14px; color: #666;">
                          If you have any questions or concerns, feel free to reply to this email or contact our support team.
                      </p>

                      <p style="margin-top: 30px;">Thank you for choosing our service!</p>
                      <p style="font-weight: bold; color: #004aad;">Team Railway</p>
                  </div>
                  <div style="background-color: #f0f0f0; padding: 10px; text-align: center; font-size: 12px; color: #999;">
                      &copy; 2025 Railway Ticketing System. All rights reserved.
                  </div>
              </div>
          </div>
        `
      };


      await transporter.sendMail(mailOptions);

      return res.status(200).json({ message: 'refund successful you will get an email shortly' });
    } else {
      return res.status(404).json({ message: 'ticket cancellation failed' });
    }
  } catch (error) {
    console.log(error);
    return res.status(500);
  }
});


router.get('/stats', async (req, res) => {

  const recent_bookings_data = await pool.query(`
    select * from recent_bookings()
  `);

  const top_performing_stations_date = await pool.query(`
    select * from top_performing_stations()
  `);

  const top_routes_data = await pool.query(`
    select * from top_routes()
  `);

  const booking_pattern_data = await pool.query(`
    select * from booking_pattern()
    `);

  const revenue_pattern_data = await pool.query(`
    select * from revenue_pattern()
    `);

  const tickets_sold_data = await pool.query(`
    select * from tickets_sold()
    `);

  const sold_by_class_data = await pool.query(`
    select * from sold_by_class()
    `);


  return res.status(200).json({
    recent_bookings: recent_bookings_data.rows[0].recent_bookings.recent_bookings,
    top_performing_stations: top_performing_stations_date.rows[0].top_performing_stations,
    top_routes: top_routes_data.rows[0].top_routes,
    booking_pattern: booking_pattern_data.rows[0].booking_pattern,
    revenue_pattern: revenue_pattern_data.rows[0].revenue_pattern,
    tickets_sold: tickets_sold_data.rows[0].tickets_sold,
    sold_by_class: sold_by_class_data.rows[0].sold_by_class
  });
});


module.exports = router;