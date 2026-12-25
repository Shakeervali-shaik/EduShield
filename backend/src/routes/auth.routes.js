const express = require('express');
const router = express.Router();
const { registerUser, loginUser, changePassword } = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth.middleware');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/change-password', protect, changePassword);

module.exports = router;
