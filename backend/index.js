
const express = require("express");
const app = express();
const cors = require("cors");
const pool = require("./db").default;
const PORT = 8080;
const bcrypt = require('bcryptjs');

app.use(cors());
app.use(express.json());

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
                "SELECT * FROM passanger WHERE phone = $1",
                [identifier]
            );
            user = result.rows[0];
        } else if(isValidEmail(identifier)) {
            queryField = 'email';
            const result = await pool.query(
                "SELECT * FROM passanger WHERE email = $1",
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
                id: user.id,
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
            "SELECT * FROM passanger WHERE email = $1",
            [phone]
        );
        if(mobileExists.rows.length > 0) {
            return res.status(400).json({ message: "Mobile Number already in use"});
        }

        const emailExists = await pool.query(
            "SELECT * FROM passanger WHERE email = $1",
            [email]
        );
        if(emailExists.rows.length > 0) {
            return res.status(400).json({ message: "Email already in use"});
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Insert new user
        const newUser = await pool.query(
            "INSERT INTO passanger (first_name, last_name, email, phone, password) VALUES ($1, $2, $3, $4, $5) RETURNING *",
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