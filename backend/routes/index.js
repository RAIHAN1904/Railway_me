// routes/index.js
const express = require('express');

const authRoutes = require('./auth');
const searchTrain = require('./search');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/service', searchTrain);

module.exports = router;