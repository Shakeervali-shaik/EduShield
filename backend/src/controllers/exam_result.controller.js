const Exam = require('../models/Exam');
const Result = require('../models/Result');
const Section = require('../models/Section');
const StudentProfile = require('../models/StudentProfile');
const FacultyProfile = require('../models/FacultyProfile');
const { createNotification } = require('./notification.controller');

/* ================= EXAM SCHEDULE ================= */

const createExam = async (req, res) => {
    try {
        const { sectionId, subject, examType, date, startTime, endTime, roomNumber, instructions } = req.body;

        const exam = await Exam.create({
            section: sectionId,
            subject,
            examType,
            date,
            startTime,
            endTime,
            roomNumber,
            instructions,
            createdBy: req.user.id
        });

        res.status(201).json(exam);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getSectionExams = async (req, res) => {
    try {
        const { sectionId } = req.params;
        const exams = await Exam.find({ section: sectionId }).sort({ date: 1 });
        res.json(exams);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getStudentExams = async (req, res) => {
    try {
        const profile = await StudentProfile.findOne({ user: req.user.id });
        if (!profile || !profile.section) {
            return res.status(400).json({ message: 'No section assigned' });
        }

        const exams = await Exam.find({ section: profile.section }).sort({ date: 1 });
        res.json(exams);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

/* ================= RESULTS ================= */

const enterResult = async (req, res) => {
    try {
        const { studentId, sectionId, subject, examType, marksObtained, totalMarks, remarks } = req.body;

        const studentProfile = await StudentProfile.findOne({ user: studentId });

        const result = await Result.findOneAndUpdate(
            { student: studentId, section: sectionId, subject, examType },
            {
                student: studentId,
                studentProfile: studentProfile?._id,
                section: sectionId,
                subject,
                examType,
                marksObtained: Number(marksObtained),
                totalMarks: Number(totalMarks),
                remarks,
                faculty: req.user.id
            },
            { upsert: true, new: true }
        );

        res.json(result);

        // Notify student if score is low
        try {
            const percentage = (Number(marksObtained) / Number(totalMarks)) * 100;
            if (percentage < 40) {
                await createNotification(
                    studentId,
                    'student',
                    'Low Score Alert',
                    `You scored ${marksObtained}/${totalMarks} (${percentage.toFixed(1)}%) in ${subject} (${examType}). Please improve your performance.`,
                    'result',
                    sectionId
                );
            } else {
                // Also notify about result published in general
                await createNotification(
                    studentId,
                    'student',
                    'Result Published',
                    `Your result for ${subject} (${examType}) has been published. Score: ${marksObtained}/${totalMarks}`,
                    'result',
                    sectionId
                );
            }
        } catch (notifyErr) {
            console.error('Result Notification Error:', notifyErr);
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getSectionResults = async (req, res) => {
    try {
        const { sectionId } = req.params;
        const results = await Result.find({ section: sectionId })
            .populate('student', 'name username')
            .populate('studentProfile', 'rollNo')
            .sort({ createdAt: -1 });
        res.json(results);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getStudentResults = async (req, res) => {
    try {
        const results = await Result.find({ student: req.user.id })
            .sort({ createdAt: -1 });

        const overall = results.length > 0 
            ? (results.reduce((acc, r) => acc + (r.percentage || 0), 0) / results.length).toFixed(2)
            : 0;

        res.json({ results, overallPerformance: overall });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const downloadResultsCSV = async (req, res) => {
    try {
        const { sectionId } = req.params;
        const results = await Result.find({ section: sectionId })
            .populate('student', 'name username')
            .populate('studentProfile', 'rollNo');

        let csv = 'Roll No,Name,Subject,Exam Type,Marks,Total,Percentage%\n';
        results.forEach(r => {
            csv += `${r.studentProfile?.rollNo || '-'},${r.student?.name},${r.subject},${r.examType},${r.marksObtained},${r.totalMarks},${r.percentage?.toFixed(2)}%\n`;
        });

        res.header('Content-Type', 'text/csv');
        res.attachment(`results_${sectionId}.csv`);
        res.send(csv);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const studentEnterResult = async (req, res) => {
    try {
        const { subject, examType, marksObtained, totalMarks, remarks, date } = req.body;
        if (!subject || !examType || !marksObtained || !totalMarks) {
            return res.status(400).json({ message: 'Subject, Exam Type, Marks, and Total Marks are required' });
        }

        const studentProfile = await StudentProfile.findOne({ user: req.user.id });
        if (!studentProfile) {
            return res.status(404).json({ message: 'Student profile not found' });
        }

        const result = await Result.create({
            student: req.user.id,
            studentProfile: studentProfile._id,
            section: studentProfile.section,
            subject,
            examType,
            marksObtained: Number(marksObtained),
            totalMarks: Number(totalMarks),
            remarks: remarks || '',
            createdAt: date ? new Date(date) : new Date()
        });

        res.status(201).json(result);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getSectionDetailedStudentPerformance = async (req, res) => {
    try {
        const { sectionId } = req.query;
        if (!sectionId) return res.status(400).json({ message: 'Section ID is required' });

        const section = await Section.findById(sectionId).populate({
            path: 'students',
            populate: { path: 'user', select: 'name username' }
        });

        if (!section) return res.status(404).json({ message: 'Section not found' });

        const AssignmentSubmission = require('../models/AssignmentSubmission');
        const QuizSubmission = require('../models/QuizSubmission');

        const performanceData = await Promise.all(
            section.students.map(async (studentProfile) => {
                const userId = studentProfile.user._id;

                // Load all manual results, quizzes, and assignments
                const results = await Result.find({ student: userId, section: sectionId });
                const quizzes = await QuizSubmission.find({ student: userId, section: sectionId }).populate('quiz');
                const assignments = await AssignmentSubmission.find({ student: userId, section: sectionId }).populate('assignment');

                // Group by subject
                const subjectsGroup = {};

                // Initialize subjects from section faculty assignments
                const sectionWithFaculty = await Section.findById(sectionId).populate('faculty');
                (sectionWithFaculty.faculty || []).forEach(fac => {
                    if (fac.subject) {
                        subjectsGroup[fac.subject] = {
                            subject: fac.subject,
                            quizzes: [],
                            assignments: [],
                            exams: []
                        };
                    }
                });

                // Add Quizzes to group
                quizzes.forEach(q => {
                    const subj = q.quiz?.subject || 'General';
                    if (!subjectsGroup[subj]) {
                        subjectsGroup[subj] = { subject: subj, quizzes: [], assignments: [], exams: [] };
                    }
                    subjectsGroup[subj].quizzes.push({
                        title: q.quiz?.title || 'Quiz',
                        marks: q.marks,
                        maxMarks: q.quiz?.maxMarks || 100,
                        submittedAt: q.createdAt
                    });
                });

                // Add Assignments to group
                assignments.forEach(a => {
                    const subj = a.assignment?.subject || 'General';
                    if (!subjectsGroup[subj]) {
                        subjectsGroup[subj] = { subject: subj, quizzes: [], assignments: [], exams: [] };
                    }
                    subjectsGroup[subj].assignments.push({
                        title: a.assignment?.title || 'Assignment',
                        marks: a.marks || 0,
                        maxMarks: a.assignment?.maxMarks || 100,
                        submittedAt: a.submittedAt
                    });
                });

                // Add Exams to group
                results.forEach(r => {
                    const subj = r.subject || 'General';
                    if (!subjectsGroup[subj]) {
                        subjectsGroup[subj] = { subject: subj, quizzes: [], assignments: [], exams: [] };
                    }
                    subjectsGroup[subj].exams.push({
                        examType: r.examType,
                        marksObtained: r.marksObtained,
                        totalMarks: r.totalMarks,
                        percentage: r.percentage,
                        date: r.createdAt
                    });
                });

                return {
                    studentId: userId,
                    studentProfileId: studentProfile._id,
                    name: studentProfile.user.name,
                    rollNo: studentProfile.rollNo || '-',
                    subjects: Object.values(subjectsGroup)
                };
            })
        );

        res.json(performanceData);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createExam,
    getSectionExams,
    getStudentExams,
    enterResult,
    getSectionResults,
    getStudentResults,
    downloadResultsCSV,
    studentEnterResult,
    getSectionDetailedStudentPerformance
};
