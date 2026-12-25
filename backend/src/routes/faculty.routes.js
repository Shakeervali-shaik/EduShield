const express = require('express');
const router = express.Router();

const {
    getFacultyDashboard,
    getAssignedSections,
    markAttendance,
    uploadMaterial,
    createQuiz,
    sendStudentMessage,
    sendSectionMessage,
    getAnnouncements,
    facultyAIChat,
    getFacultyAIHistory,
    shareFacultyAIChat,
    getFacultyMessages,
    replyToStudent,
    getProfile,
    updateProfile,
    getClassesToday,
    getStudentsForSection,
    getSectionAttendance,
    replyToMentor,
    getSectionRiskMatrix,
    getFacultyAnalytics,
    facultyCreateAnnouncement
} = require('../controllers/faculty.controller');

const {
    getSectionExams,
    getSectionResults,
    enterResult,
    getSectionDetailedStudentPerformance
} = require('../controllers/exam_result.controller');

const { getFacultyTimetable } = require("../controllers/timetable.controller");

const { protect, authorize } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');
const academic = require('../controllers/academic.controller');

router.use(protect, authorize('faculty'));

router.get('/dashboard', getFacultyDashboard);
router.get('/analytics', getFacultyAnalytics);
router.get('/sections', getAssignedSections);
router.get("/timetable", getFacultyTimetable);
router.post('/attendance', markAttendance);
router.get('/attendance/analytics', require('../controllers/attendance.controller').getAttendanceAnalytics);


router.post('/students/:studentId/message', sendStudentMessage);
router.post('/sections/:sectionId/community-message', sendSectionMessage);

router.get('/messages', getFacultyMessages);
router.post('/messages/:messageId/reply', replyToStudent);
router.post('/messages/:messageId/reply-mentor', replyToMentor);
router.get('/sections/:sectionId/risk-matrix', getSectionRiskMatrix);

router.get('/announcements', getAnnouncements);
router.post('/announcements', facultyCreateAnnouncement);
router.get('/performance/:sectionId', academic.getFacultyPerformance);

router.post('/ai-chat', facultyAIChat);
router.get('/ai-history', getFacultyAIHistory);
router.post('/ai-share/:chatId', shareFacultyAIChat);

// Profile
router.get('/profile', getProfile);
router.put('/profile', updateProfile);

router.post('/materials', upload.single('file'), academic.facultyUploadMaterial);
router.get('/materials', academic.facultyGetMaterials);
router.delete('/materials/:materialId', academic.facultyDeleteMaterial);

router.post('/assignments', upload.single('questionFile'), academic.facultyCreateAssignment);
router.get('/assignments', academic.facultyGetAssignments);
router.get('/assignments/:assignmentId/submissions', academic.facultyGetAssignmentSubmissions);
router.put('/assignments/submissions/:submissionId/marks', academic.facultyMarkAssignment);

router.post('/quizzes', academic.facultyCreateQuiz);
router.get('/quizzes', academic.facultyGetQuizzes);
router.get('/quizzes/:quizId/results', academic.facultyGetQuizResults);
router.put('/quizzes/:quizId/google-marks', academic.facultyManualGoogleQuizMark);

// Exams & Results
router.get('/exams/:sectionId', getSectionExams);
router.post('/results', enterResult);
router.get('/results/:sectionId', getSectionResults);
router.get('/student-results', getSectionDetailedStudentPerformance);

module.exports = router;