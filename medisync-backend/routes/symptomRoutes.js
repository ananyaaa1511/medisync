const express = require('express');
const router = express.Router();
const { analyzeSymptoms } = require('../controllers/symptomcontroller');
const { rateLimit } = require('express-rate-limit');

// The analyzer works without an account, so limit each visitor to protect the Gemini quota
const analyzeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many symptom checks. Please try again in a few minutes.' }
});

// AI Symptom Analyzer (public route)
router.post('/analyze', analyzeLimiter, analyzeSymptoms);

module.exports = router;