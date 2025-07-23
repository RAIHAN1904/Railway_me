
// middleware/authentication.js
const jwt = require('jsonwebtoken');
const jwtSecret = process.env.JWT_SECRET_KEY; // IMPORTANT: Use a strong secret from environment variables

const auth = (req, res, next) => {
    const token = req.header('Authorization');
    if (!token) {
        return res.status(401).json({ message: 'No token, authorization denied' });
    }

    if (!token.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Invalid token format' });
    }

    const tokenString = token.slice(7); // Remove 'Bearer ' prefix

    try {
        const decoded = jwt.verify(tokenString, jwtSecret);

        req.user = decoded; // Or req.userId = decoded.id; based on your JWT payload structure
        next(); // Move to the next middleware/route handler
    } catch (err) {
        console.error('JWT verification failed:', err.message);
        res.status(401).json({ message: 'Token is not valid' });
    }
};

module.exports = auth;