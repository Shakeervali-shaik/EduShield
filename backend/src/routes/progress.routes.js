const express = require('express');
const router = express.Router();
const { getStudentProgress, getMyProgress } = require('../controllers/progress.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);

router.get('/student/:studentId', authorize('faculty', 'mentor'), getStudentProgress);
router.get('/me', authorize('student'), getMyProgress);

module.exports = router;
