// routes/auth.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require("./db").default;
const jwt = require("jsonwebtoken");

const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Expecting: Bearer <token>

  if (!token) return res.status(401).json({ message: "Token missing" });

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.status(403).json({ message: "Invalid or expired token" });

    req.user = user; // add decoded user to request
    next();
  });
};

// POST /auth/login
router.post('/login', async (req, res) => {
    const { identifier, password } = req.body;
    let user = null, queryField = '';
    console.log('login hit');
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
            return res.status(401).json({ message: "User not found." });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if(!isMatch) {
            return res.status(401).json({ message: "Invalid credentials." });
        }

        const SECRET_KEY = process.env.JWT_SECRET_KEY;
        const jwtToken = jwt.sign({ id: user.passenger_id, username: user.first_name, email: user.email, 
            phone: user.phone }, SECRET_KEY, { expiresIn: '100h' });
        
        return res.status(200).json({ message: "Login Successful",
            user: {
                id: user.passenger_id,
                firstName: user.first_name,
                lastName: user.last_name,
                email: user.email,
                phone: user.phone
            },
            passenger_id: user.passenger_id, token: jwtToken });
    } catch (err) {
        console.error("Error during login:", err);
        return res.status(500).json({ message: "Internal Server Error." });
    }
});


// POST /auth/register
router.post("/register", async (req, res) => {
    const { firstName, lastName, email, phone,dateOfBirth,identificationNumber,address,city,
       postalCode,password } = req.body;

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

        const identificationNumberExist = await pool.query(
            "SELECT * FROM passengers WHERE email = $1",
            [identificationNumber]
        );

        if(identificationNumberExist.rows.length > 0) {
            return res.status(400).json({ message: "Identification Number already in use"});
        }
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Insert new user
        const newUser = await pool.query(
            "INSERT INTO passengers (first_name, last_name, email,password, phone,date_of_birth,identification_number,address,postal_code,city) VALUES ($1, $2, $3, $4, $5,$6, $7, $8, $9, $10) RETURNING *",
            [firstName, lastName, email, hashedPassword,phone,dateOfBirth,identificationNumber,address,postalCode,city]
        );

        res.status(200).json({ message: "User registered successfully", user: newUser.rows[0] });
    } catch (err) {
        console.error("Error inserting user:", err);
        res.status(500).json({ message: "Internal Server Error" });
    }
});

// POST /auth/logout
router.post('/logout', verifyToken, (req, res) => {
    return res.status(200).json({ message: 'Logged out successfully' });
});

const isValidEmail = (identifier) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
};

const isValidPhone = (identifier) => {
    return /^01[0-9]{9}$/.test(identifier);
};


module.exports = router;