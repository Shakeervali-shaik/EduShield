const StudentProfile = require('../models/StudentProfile');
const Attendance = require('../models/Attendance');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const QuizSubmission = require('../models/QuizSubmission');

const calculateProgress = async (studentUserId) => {
    try {
        const studentProfile = await StudentProfile.findOne({ user: studentUserId });
        if (!studentProfile) return null;

        // 1. Attendance (30%)
        const totalAttendance = await Attendance.countDocuments({ student: studentProfile._id });
        const presentAttendance = await Attendance.countDocuments({ student: studentProfile._id, status: 'Present' });
        const attendanceScore = totalAttendance > 0 ? (presentAttendance / totalAttendance) * 100 : 100;

        // 2. Assignments (25%)
        const assignments = await AssignmentSubmission.find({ student: studentUserId });
        let assignScore = 0;
        if (assignments.length > 0) {
            const totalMarks = assignments.reduce((sum, a) => sum + (a.marks || 0), 0);
            const totalMax = assignments.length * 100; // Assume 100 per assignment
            assignScore = (totalMarks / totalMax) * 100;
        }

        // 3. Quizzes (25%)
        const quizzes = await QuizSubmission.find({ student: studentUserId });
        let quizScore = 0;
        if (quizzes.length > 0) {
            const totalMarks = quizzes.reduce((sum, q) => sum + (q.marks || 0), 0);
            const totalMax = quizzes.length * 100; // Assume 100 per quiz
            quizScore = (totalMarks / totalMax) * 100;
        }

        // 4. Mid Marks (20%) - Mock for now
        const midScore = 75;

        const finalProgress = (attendanceScore * 0.3) + (assignScore * 0.25) + (quizScore * 0.25) + (midScore * 0.2);

        return {
            attendance: Math.round(attendanceScore),
            assignments: Math.round(assignScore),
            quizzes: Math.round(quizScore),
            midMarks: midScore,
            finalProgress: Math.round(finalProgress)
        };
    } catch (error) {
        console.error("Progress calculation error:", error);
        return null;
    }
};

exports.getStudentProgress = async (req, res) => {
    try {
        const { studentId } = req.params;
        const progress = await calculateProgress(studentId);
        if (!progress) return res.status(404).json({ message: "Student not found" });
        res.json(progress);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getMyProgress = async (req, res) => {
    try {
        const progress = await calculateProgress(req.user.id);
        if (!progress) return res.status(404).json({ message: "Student not found" });
        res.json(progress);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
