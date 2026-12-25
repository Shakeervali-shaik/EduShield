const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./src/models/User');
const StudentProfile = require('./src/models/StudentProfile');
const FacultyProfile = require('./src/models/FacultyProfile');
const Attendance = require('./src/models/Attendance');
const Assignment = require('./src/models/Assignment');
const AssignmentSubmission = require('./src/models/AssignmentSubmission');
const Quiz = require('./src/models/Quiz');
const QuizSubmission = require('./src/models/QuizSubmission');
const Result = require('./src/models/Result');
const Message = require('./src/models/Message');
const LeaveRequest = require('./src/models/LeaveRequest');
const AIChatHistory = require('./src/models/AIChatHistory');
const Section = require('./src/models/Section');
const Timetable = require('./src/models/Timetable');

const runCleanup = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI not found in environment variables");
    }

    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB successfully.');

    // 1. Delete all Student accounts and Faculty accounts
    console.log('Deleting student and faculty accounts...');
    const usersRes = await User.deleteMany({ role: { $in: ['student', 'faculty'] } });
    console.log(`Deleted ${usersRes.deletedCount} student/faculty accounts from User collection.`);

    // 2. Delete all StudentProfiles
    console.log('Deleting student profiles...');
    const studentProfilesRes = await StudentProfile.deleteMany({});
    console.log(`Deleted ${studentProfilesRes.deletedCount} student profiles.`);

    // 3. Delete all FacultyProfiles
    console.log('Deleting faculty profiles...');
    const facultyProfilesRes = await FacultyProfile.deleteMany({});
    console.log(`Deleted ${facultyProfilesRes.deletedCount} faculty profiles.`);

    // 4. Delete all Student attendance records
    console.log('Deleting attendance records...');
    const attendanceRes = await Attendance.deleteMany({});
    console.log(`Deleted ${attendanceRes.deletedCount} attendance records.`);

    // 5. Delete all Assignments and AssignmentSubmissions
    console.log('Deleting assignment submissions and assignments...');
    const assSubRes = await AssignmentSubmission.deleteMany({});
    const assRes = await Assignment.deleteMany({});
    console.log(`Deleted ${assSubRes.deletedCount} assignment submissions and ${assRes.deletedCount} assignments.`);

    // 6. Delete all Quizzes and QuizSubmissions
    console.log('Deleting quiz submissions and quizzes...');
    const quizSubRes = await QuizSubmission.deleteMany({});
    const quizRes = await Quiz.deleteMany({});
    console.log(`Deleted ${quizSubRes.deletedCount} quiz submissions and ${quizRes.deletedCount} quizzes.`);

    // 7. Delete all Results
    console.log('Deleting results records...');
    const resultsRes = await Result.deleteMany({});
    console.log(`Deleted ${resultsRes.deletedCount} results.`);

    // 8. Delete all Messages
    console.log('Deleting messages...');
    const messagesRes = await Message.deleteMany({});
    console.log(`Deleted ${messagesRes.deletedCount} messages.`);

    // 9. Delete all LeaveRequests
    console.log('Deleting leave requests...');
    const leavesRes = await LeaveRequest.deleteMany({});
    console.log(`Deleted ${leavesRes.deletedCount} leave requests.`);

    // 10. Delete all AIChatHistory
    console.log('Deleting AI chat history...');
    const chatsRes = await AIChatHistory.deleteMany({});
    console.log(`Deleted ${chatsRes.deletedCount} AI chat histories.`);

    // 11. Reset Section records (empty students and faculty arrays)
    console.log('Resetting sections (clearing students and faculty arrays)...');
    const sectionsRes = await Section.updateMany({}, { $set: { students: [], faculty: [] } });
    console.log(`Updated ${sectionsRes.modifiedCount} sections.`);

    // 12. Delete Timetable records as they reference deleted faculty
    console.log('Deleting timetables...');
    const timetablesRes = await Timetable.deleteMany({});
    console.log(`Deleted ${timetablesRes.deletedCount} timetables.`);

    console.log('Database cleanup completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Database cleanup failed:', error);
    process.exit(1);
  }
};

runCleanup();
