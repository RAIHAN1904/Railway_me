// profile/** 
const express = require('express');
const router = express.Router();
const pool = require('./db').default; // Assuming this is correct for your setup
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken'); // Import jsonwebtoken
const jwt_secret_key = process.env.JWT_SECRET_KEY;

const authMiddleware = (req, res, next) => {
    // Get token from header
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
        return res.status(401).json({ message: 'Authorization token not provided' });
    }

    const token = authHeader.split(' ')[1]; // Expects "Bearer TOKEN"
    if (!token) {
        return res.status(401).json({ message: 'Token format is "Bearer <token>"' });
    }

    try {
        const decoded = jwt.verify(token, jwt_secret_key);
        req.user = decoded; 
        next(); 
    } catch (err) {
        console.error("JWT Verification Error:", err.message);
        return res.status(403).json({ message: 'Invalid or expired token' });
    }
};

// Apply authMiddleware to routes that require authentication
// For example, both /user-account and /update-user-account should be protected.

router.post('/update-password', authMiddleware, async (req, res) => {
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
    const nameParts = fullName.split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts[1];
    return {
        firstName: firstName,
        lastName: lastName
    };
}

router.post('/update-user-account', authMiddleware, async (req, res) => {
    // No longer needing 'id' from req.body
    const { name, email, phone, address, postal_code, city } = req.body;
    const id = req.user.id; // Get ID from token payload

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
            [ nameParts.firstName, nameParts.lastName, email, phone, address, postal_code, city, id ]
        );
        res.status(200).json({ message: 'Account updated successfully', status: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to update account', error: error.message });
    }
});

router.get('/purchase-history/:id', authMiddleware, async (req, res) => { // Consider using req.user.id here too
    // For consistency and security, you might want to use the ID from the token here
    // rather than the URL parameter, if this route is for the currently logged-in user.
    // const passenger_id = req.user.id; // Use this instead of req.params.id for protected routes
    const passenger_id = req.params.id; // Keep if this route is for admin to view any user's history
    console.log(passenger_id);

    try {
        const result = await pool.query('SELECT * FROM get_passenger_journey_details($1)', [ parseInt(passenger_id) ]);
        res.json(result.rows); 
    } catch (err) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

router.post('/user-account', authMiddleware, async (req, res) => {
    // No longer needing 'passenger_id' from req.body
    const passenger_id = req.user.id; // Get the ID from the decoded token
    console.log("Received passenger_id from token:", passenger_id);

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

        const capitalize = (str) =>
            typeof str === 'string' ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : '';

        const full_name = capitalize(first_name + ' ' + last_name);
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


function capitalize(str) {
    if (typeof str !== 'string') return '';
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}


module.exports = router;