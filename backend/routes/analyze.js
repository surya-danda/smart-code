const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { analysisLimiter } = require('../middleware/rateLimiter');
const { analyzeCode } = require('../controllers/analyzeController');

// POST /api/analyze
router.post('/analyze', authMiddleware, analysisLimiter, analyzeCode);

module.exports = router;
