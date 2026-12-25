const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

const {
  saveBulkMarks,
  getBulkMarks,
  getStudentResults,
  getSuccessHubInsights,
  getSectionAnalytics,
  getStudentDetailedProgress,
  uploadSupportResource,
  getSupportResources,
  getFacultySupportResources,
  createHelpRequest,
  getHelpRequests,
  getFacultyHelpRequests,
  getMentorHelpRequests,
  replyHelpRequest
} = require('../controllers/performance.controller');

// Bulk Marks
router.post('/faculty/bulk-marks', protect, authorize('faculty'), saveBulkMarks);
router.get('/faculty/bulk-marks', protect, authorize('faculty'), getBulkMarks);

// Student Results
router.get('/student/results', protect, authorize('student'), getStudentResults);

// Success Hub Insights
router.get('/success-hub/insights', protect, authorize('student'), getSuccessHubInsights);

// Mentor Dashboards
router.get('/mentor/section-analytics', protect, authorize('mentor'), getSectionAnalytics);
router.get('/mentor/student-progress/:studentProfileId', protect, authorize('mentor'), getStudentDetailedProgress);

// Academic Support Resources
router.post('/resources', protect, authorize('faculty', 'mentor'), upload.single('file'), uploadSupportResource);
router.get('/resources/student', protect, authorize('student'), getSupportResources);
router.get('/resources/faculty', protect, authorize('faculty', 'mentor'), getFacultySupportResources);

// Help Requests
router.post('/help-requests', protect, authorize('student'), createHelpRequest);
router.get('/help-requests/student', protect, authorize('student'), getHelpRequests);
router.get('/help-requests/faculty', protect, authorize('faculty'), getFacultyHelpRequests);
router.get('/help-requests/mentor', protect, authorize('mentor'), getMentorHelpRequests);
router.post('/help-requests/:requestId/reply', protect, authorize('faculty', 'mentor', 'student'), replyHelpRequest);

module.exports = router;
