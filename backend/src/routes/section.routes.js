const express = require('express');
const router = express.Router();
const { joinSection } = require('../controllers/academic.controller');
const { protect } = require('../middleware/auth.middleware');

router.post('/join', protect, joinSection);

module.exports = router;
