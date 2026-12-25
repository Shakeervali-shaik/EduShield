const express = require('express');
const router = express.Router();
const {
  createSection,
  getSections,
  getSectionById,
  deleteSection,
  updateSection,
  addStudentToSection,
  deleteStudent,
  updateStudent,
  addFacultyToSection,
  deleteFaculty,
  updateFaculty,
  getStudentProgress,
  sendStudentMessage,
  sendFacultyMessage,
  intimateFaculty,
  getMentorMessages,
  getMentorLeaves,
  updateLeaveStatus,
  getStudentFullDetails,
  createAnnouncement,
  getMentorAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
  createInvite,
  getSectionInvites,
  revokeInvite,
  getAttendanceReport,
  downloadAttendanceReport,
  getSectionProgress,
  getSectionResults,
  getMyFaculty,
  messageFaculty,
  getMentorAIDashboard,
  getSectionRiskMatrix,
  getMentorAnalytics,
  getSectionUsers,
  resetUserPassword,
  forceUserPasswordChange,
  disableUserAccount,
  enableUserAccount,
  unlockUserAccount,
  overrideAttendance,
  getAssignmentAnalytics,
  getSectionAcademicHealth,
  getMentorProfile,
  updateMentorProfile,
  getMentorStudents,
  createMentorStudent,
  broadcastFacultyMessage,
  broadcastStudentMessage,
  sendParentSMS,
  getParentSMSHistory
} = require('../controllers/mentor.controller');

const {
  createExam,
  getSectionExams,
  downloadResultsCSV
} = require('../controllers/exam_result.controller');

const { protect, authorize } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');
const {
  createManualTimetable,
  getSectionTimetable,
  deleteTimetable
} = require('../controllers/timetable.controller');

router.use(protect, authorize('mentor'));

// Profile
router.get('/profile', getMentorProfile);
router.put('/profile', updateMentorProfile);

// Sections
router.post('/sections', createSection);
router.get('/sections', getSections);
router.get('/sections/users', getSectionUsers);
router.get('/sections/:id', getSectionById);
router.put('/sections/:id', updateSection);
router.delete('/sections/:id', deleteSection);

// Students
router.get('/students', getMentorStudents);
router.post('/students', createMentorStudent);
router.post('/sections/:id/students', addStudentToSection);
router.delete('/students/:studentId', deleteStudent);
router.put('/students/:studentId', updateStudent);

router.get('/students/:studentId/full-details', getStudentFullDetails);

// Student Progress & Messaging
router.get('/students/:studentId/progress', getStudentProgress);
router.post('/students/:studentId/message', sendStudentMessage);
router.post('/students/:studentId/intimate-faculty', intimateFaculty);

// Messages & Broadcasts
router.get('/messages', getMentorMessages);
router.post('/messages/broadcast/faculty', broadcastFacultyMessage);
router.post('/messages/broadcast/student', broadcastStudentMessage);

// Parent SMS
router.post('/messages/sms', sendParentSMS);
router.get('/messages/sms/history', getParentSMSHistory);

// Faculty
router.get('/my-faculty', getMyFaculty);
router.post('/sections/:id/faculty', addFacultyToSection);
router.delete('/faculty/:facultyId', deleteFaculty);
router.put('/faculty/:facultyId', updateFaculty);
router.post('/faculty/:facultyId/message', messageFaculty);

// Leaves
router.get('/leaves', getMentorLeaves);
router.put('/leaves/:leaveId/status', updateLeaveStatus);

// Announcements
router.post('/announcements', upload.single('attachment'), createAnnouncement);
router.get('/announcements', getMentorAnnouncements);
router.put('/announcements/:announcementId', upload.single('attachment'), updateAnnouncement);
router.delete('/announcements/:announcementId', deleteAnnouncement);
// Timetable
router.post('/timetable/manual', createManualTimetable);
router.get('/timetable/:sectionId', getSectionTimetable);
router.delete('/timetable/:id', deleteTimetable);

// Attendance Reports
router.get('/attendance-report/:sectionId', getAttendanceReport);
router.get('/attendance-report/:sectionId/download', downloadAttendanceReport);
router.get('/attendance/analytics', require('../controllers/attendance.controller').getAttendanceAnalytics);

// Exams
router.post('/exams', createExam);
router.get('/exams/:sectionId', getSectionExams);

// Results & Analytics
router.get('/sections/:sectionId/progress', getSectionProgress);
router.get('/sections/:sectionId/results', getSectionResults);
router.get('/results/:sectionId', getSectionResults);
router.get('/results/:sectionId/download', downloadResultsCSV);
router.get('/sections/:sectionId/risk-matrix', getSectionRiskMatrix);
router.get('/sections/:sectionId/academic-health', getSectionAcademicHealth);

// AI Insights
router.get('/ai-dashboard', getMentorAIDashboard);
router.get('/analytics', getMentorAnalytics);

// User Account Management
router.post('/users/:id/reset-password', resetUserPassword);
router.post('/users/:id/force-password-change', forceUserPasswordChange);
router.post('/users/:id/disable', disableUserAccount);
router.post('/users/:id/enable', enableUserAccount);
router.post('/users/:id/unlock', unlockUserAccount);

// Attendance Override
router.post('/attendance/override', overrideAttendance);

// Assignment Analytics
router.get('/assignments/analytics', getAssignmentAnalytics);

// Invites
router.post('/sections/:sectionId/invite', createInvite);
router.get('/sections/:sectionId/invites', getSectionInvites);
router.delete('/invites/:inviteId', revokeInvite);

module.exports = router;
