const express = require('express');

const {
  registerAdmin,
  loginAdmin,
  getMe,
  logoutAdmin   
} = require('../controllers/authController');

const { protect } = require('../middleware/authMiddleware');
const { limiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Public routes
router.post('/register', limiter, registerAdmin);
router.post('/login', limiter, loginAdmin);

// Private routes
router.get('/me', limiter, protect, getMe);


router.post('/logout', limiter, protect, logoutAdmin);

module.exports = router;