// routes/index.js
const express = require('express');

const authRoutes = require('./auth');
const serviceRoute = require('./service');
const profileRoute = require('./profile');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/service', serviceRoute);
router.use('/profile', profileRoute);

module.exports = router; 