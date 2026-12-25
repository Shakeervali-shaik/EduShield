const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

const {
  getCareerGuidance,
  generateCareerRoadmap,
  getPersonalizedTutoring,
  getLearningSupport,
  studentGetPracticalTasks,
  studentSubmitPracticalWork,
  studentGetPracticalSubmissions,
  facultyCreatePracticalTask,
  facultyGetPracticalTasks,
  facultyGetPracticalSubmissions,
  facultyGradePracticalSubmission
} = require('../controllers/successHub.controller');

// Career Guidance
router.get('/career-guidance', protect, authorize('student'), getCareerGuidance);
router.post('/career-guidance/roadmap', protect, authorize('student'), generateCareerRoadmap);

// Personalized Tutoring
router.get('/tutoring', protect, authorize('student'), getPersonalizedTutoring);

// Learning Support
router.get('/learning-support', protect, authorize('student'), getLearningSupport);

// Practical Learning (Students)
router.get('/practical/tasks', protect, authorize('student'), studentGetPracticalTasks);
router.post('/practical/submit', protect, authorize('student'), upload.single('file'), studentSubmitPracticalWork);
router.get('/practical/submissions', protect, authorize('student'), studentGetPracticalSubmissions);

// Practical Learning (Faculty)
router.post('/faculty/practical/tasks', protect, authorize('faculty'), upload.single('file'), facultyCreatePracticalTask);
router.get('/faculty/practical/tasks', protect, authorize('faculty'), facultyGetPracticalTasks);
router.get('/faculty/practical/submissions/:taskId', protect, authorize('faculty'), facultyGetPracticalSubmissions);
router.put('/faculty/practical/submissions/:submissionId/feedback', protect, authorize('faculty'), facultyGradePracticalSubmission);

module.exports = router;
