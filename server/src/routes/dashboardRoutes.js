const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const requireDB = require('../middleware/requireDB');
const { getStats } = require('../controllers/dashboardController');

const router = express.Router();

router.get('/stats', authMiddleware, requireDB, getStats);

module.exports = router;
