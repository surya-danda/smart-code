const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { repoLimiter } = require('../middleware/rateLimiter');
const { scanRepo } = require('../controllers/repoController');

// POST /api/scan-repo
router.post('/scan-repo', authMiddleware, repoLimiter, scanRepo);

module.exports = router;
