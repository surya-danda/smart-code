const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { getHistory, getReview } = require('../controllers/historyController');

// GET /api/history
router.get('/history', authMiddleware, getHistory);

// GET /api/history/:id
router.get('/history/:id', authMiddleware, getReview);

module.exports = router;
