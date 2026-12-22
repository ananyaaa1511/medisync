const express = require('express');
const router = express.Router();
const { rateLimit } = require('express-rate-limit');
const { registerUser, loginUser, getMe } = require('../controllers/authcontroller');
const protect = require('../middleware/authMiddleware');

// Limit failed logins from each IP address, so passwords cannot be guessed endlessly
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,        // 15 minutes
    limit: 10,                       // 10 failed attempts
    skipSuccessfulRequests: true,    // correct logins are not counted
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many failed login attempts. Please try again in 15 minutes.' }
});

router.post('/register', registerUser);
router.post('/login', loginLimiter, loginUser);
router.get('/me', protect, getMe);

module.exports = router;