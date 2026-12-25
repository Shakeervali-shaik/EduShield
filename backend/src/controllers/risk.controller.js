const StudentProfile = require('../models/StudentProfile');
const Attendance = require('../models/Attendance');
const Assignment = require('../models/Assignment');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const Quiz = require('../models/Quiz');
const QuizSubmission = require('../models/QuizSubmission');
const LeaveRequest = require('../models/LeaveRequest');

const calculateRiskForStudent = async (studentUserId) => {
    try {
        const studentProfile = await StudentProfile.findOne({ user: studentUserId });
        if (!studentProfile) return null;

        const sectionId = studentProfile.section;

        // 1. Attendance Data
        const totalAttendance = await Attendance.countDocuments({ student: studentProfile._id });
        const presentAttendance = await Attendance.countDocuments({ student: studentProfile._id, status: 'Present' });
        const attendancePercent = totalAttendance > 0 ? (presentAttendance / totalAttendance) * 100 : 100;

        // 2. Assignment Data
        const totalAssignments = await Assignment.countDocuments({ section: sectionId });
        const submissions = await AssignmentSubmission.countDocuments({ student: studentUserId });
        const pendingAssignments = totalAssignments - submissions;

        // 3. Quiz Data
        const quizSubmissions = await QuizSubmission.find({ student: studentUserId });
        let quizAvg = 100;
        if (quizSubmissions.length > 0) {
            const totalMarksEarned = quizSubmissions.reduce((sum, s) => sum + (s.marks || 0), 0);
            const totalMaxMarks = quizSubmissions.length * 100; // Assuming 100 max per quiz if not specified
            quizAvg = (totalMarksEarned / totalMaxMarks) * 100;
        }

        // 4. Leave Requests
        const leaves = await LeaveRequest.countDocuments({ student: studentUserId });

        // --- BURNOUT CALCULATION ---
        // 30% Low Attendance, 25% Pending Assignments, 20% Low Quiz Marks, 15% Leave Requests, 10% Progress Drop (demo 5%)
        let burnoutScore = 0;
        const reasons = [];

        // Low Attendance (30%)
        if (attendancePercent < 75) {
            burnoutScore += 30;
            reasons.push("Low attendance detected");
        } else if (attendancePercent < 85) {
            burnoutScore += 15;
        }

        // Pending Assignments (25%)
        if (pendingAssignments > 2) {
            burnoutScore += 25;
            reasons.push(`${pendingAssignments} assignments are pending`);
        } else if (pendingAssignments > 0) {
            burnoutScore += 10;
        }

        // Low Quiz Marks (20%)
        if (quizAvg < 60) {
            burnoutScore += 20;
            reasons.push("Academic performance in quizzes is low");
        } else if (quizAvg < 75) {
            burnoutScore += 10;
        }

        // Leave Requests (15%)
        if (leaves > 5) {
            burnoutScore += 15;
            reasons.push("Frequent leave requests");
        } else if (leaves > 2) {
            burnoutScore += 7;
        }

        // Progress Drop (10%) - Demo fixed 5%
        burnoutScore += 5;

        let level = "Low";
        if (burnoutScore >= 70) level = "High";
        else if (burnoutScore >= 40) level = "Medium";

        // --- DROPOUT CALCULATION ---
        let dropoutProb = 0;
        if (attendancePercent < 50) dropoutProb += 30;
        if (quizAvg < 40) dropoutProb += 30;
        if (submissions === 0 && totalAssignments > 0) dropoutProb += 20;
        if (leaves > 10) dropoutProb += 20;

        // Add progress check if burnout score is very high
        if (burnoutScore > 80) dropoutProb += 10;

        let dropoutRisk = "Low";
        if (dropoutProb >= 70) dropoutRisk = "High";
        else if (dropoutProb >= 40) dropoutRisk = "Medium";

        return {
            burnout: {
                score: Math.min(burnoutScore, 100),
                level,
                reasons: reasons.length > 0 ? reasons : ["Everything looks stable"]
            },
            dropout: {
                risk: dropoutRisk,
                probability: dropoutProb,
                action: dropoutProb >= 70 ? "Immediate mentor attention required" : 
                        dropoutProb >= 40 ? "Monitor performance closely" : "No immediate action needed"
            }
        };
    } catch (error) {
        console.error("Risk calculation error:", error);
        return null;
    }
};

const getStudentRisk = async (req, res) => {
    try {
        const { studentId } = req.params;
        const riskData = await calculateRiskForStudent(studentId);
        if (!riskData) return res.status(404).json({ message: "Student data not found" });
        res.json(riskData);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getMyRisk = async (req, res) => {
    try {
        const riskData = await calculateRiskForStudent(req.user.id);
        if (!riskData) return res.status(404).json({ message: "Student data not found" });
        res.json(riskData);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getSectionRisk = async (req, res) => {
    try {
        const { sectionId } = req.params;
        const students = await StudentProfile.find({ section: sectionId }).populate('user', 'name');
        
        const risks = await Promise.all(students.map(async (s) => {
            const risk = await calculateRiskForStudent(s.user._id);
            return {
                studentId: s._id,
                name: s.user.name,
                risk
            };
        }));

        const summary = {
            highBurnout: risks.filter(r => r.risk?.burnout?.level === 'High').length,
            highDropout: risks.filter(r => r.risk?.dropout?.risk === 'High').length,
            mediumRisk: risks.filter(r => r.risk?.burnout?.level === 'Medium' || r.risk?.dropout?.risk === 'Medium').length,
            safe: risks.filter(r => r.risk?.burnout?.level === 'Low' && r.risk?.dropout?.risk === 'Low').length
        };

        res.json({ risks, summary });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    calculateRiskForStudent,
    getStudentRisk,
    getMyRisk,
    getSectionRisk
};

