const express = require('express');
const router = express.Router();
const {
  applyLeave,
  getMyLeaves,
  getAnnouncements,
  getMyMessages,
  getStudentDashboard,
  studentAIChat,
  getStudentAIHistory,
  sendMessageToFaculty,
  getSectionFaculty,
  sendMessageToMentor,
  getSectionMentor,
  getProfile,
  updateProfile,
  getAttendanceOverview,
  getSubjectWiseAttendance,
  getAttendanceHistory,
  getStudentAIInsights,
  getStudentRiskRecommendations,
  getStudentAnalytics,
  getStudentSubjects
} = require('../controllers/student.controller');

const {
    getStudentExams,
    getStudentResults,
    studentEnterResult
} = require('../controllers/exam_result.controller');

const { protect, authorize } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');
const academic = require('../controllers/academic.controller');

router.use(protect, authorize('student'));

router.get('/dashboard', getStudentDashboard);
router.get('/subjects', getStudentSubjects);
router.get('/analytics', getStudentAnalytics);
router.post('/leaves', upload.single('proof'), applyLeave);
router.get('/leaves', getMyLeaves);
router.get('/announcements', getAnnouncements);
router.get('/messages', getMyMessages);
router.post('/messages/faculty', sendMessageToFaculty);
router.get('/faculty-list', getSectionFaculty);
router.post('/messages/mentor', sendMessageToMentor);
router.get('/mentor-details', getSectionMentor);
router.get('/materials', academic.studentGetMaterials);
router.get('/attendance', getAttendanceOverview);
router.get('/attendance/subject-wise', getSubjectWiseAttendance);
router.get('/attendance/history', getAttendanceHistory);
router.get('/attendance/analytics', require('../controllers/attendance.controller').getAttendanceAnalytics);



router.get('/assignments', academic.studentGetAssignments);
router.post('/assignments/:assignmentId/submit', upload.single('answerFile'), academic.studentSubmitAssignment);

router.get('/quizzes', academic.studentGetQuizzes);
router.post('/quizzes/:quizId/submit', academic.studentSubmitQuiz);

router.post('/ai-chat', studentAIChat);
router.get('/ai-history', getStudentAIHistory);
router.get('/ai-insights', getStudentAIInsights);
router.get('/risk-recommendations', getStudentRiskRecommendations);

// Profile
router.get('/profile', getProfile);
router.put('/profile', upload.single('profilePhoto'), updateProfile);

// Timetable
router.get('/timetable', require('../controllers/timetable.controller').getStudentTimetable);

// Exams & Results
router.get('/exams', getStudentExams);
router.get('/results', getStudentResults);
router.post('/results', studentEnterResult);

module.exports = router;

