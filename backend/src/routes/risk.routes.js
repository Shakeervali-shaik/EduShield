const express = require('express');
const router = express.Router();
const { getStudentRisk, getMyRisk, getSectionRisk } = require('../controllers/risk.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);

router.get('/student/:studentId', authorize('faculty', 'mentor'), getStudentRisk);
router.get('/section/:sectionId', authorize('faculty', 'mentor'), getSectionRisk);
router.get('/me', authorize('student'), getMyRisk);

module.exports = router;
