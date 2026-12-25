const path = require('path');
const fs = require('fs');
const Section = require('../models/Section');
const Material = require('../models/Material');
const Assignment = require('../models/Assignment');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const Quiz = require('../models/Quiz');
const QuizSubmission = require('../models/QuizSubmission');
const StudentProfile = require('../models/StudentProfile');
const FacultyProfile = require('../models/FacultyProfile');
const { createNotification } = require('./notification.controller');

const joinSection = async (req, res) => {
    try {
        const { inviteCode } = req.body;
        const section = await Section.findOne({ inviteCode });
        
        if (!section) {
            return res.status(404).json({ message: 'Invalid invite code' });
        }

        if (req.user.role === 'student') {
            const profile = await StudentProfile.findOne({ user: req.user.id });
            if (!profile) return res.status(404).json({ message: 'Student profile not found' });

            // Check if already in section
            if (section.students.includes(profile._id)) {
                return res.status(400).json({ message: 'You are already in this section' });
            }

            section.students.push(profile._id);
            await section.save();

            profile.section = section._id;
            await profile.save();

            return res.json({ message: 'Successfully joined section', section });
        } else if (req.user.role === 'faculty') {
            const profile = await FacultyProfile.findOne({ user: req.user.id });
            if (!profile) return res.status(404).json({ message: 'Faculty profile not found' });

            // Check if already in section
            if (section.faculty.includes(profile._id)) {
                return res.status(400).json({ message: 'You are already in this section' });
            }

            section.faculty.push(profile._id);
            await section.save();

            return res.json({ message: 'Successfully joined section as faculty', section });
        } else {
            return res.status(403).json({ message: 'Mentors cannot join sections via code' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


const getFacultyProfile = async (userId) => {
    return FacultyProfile.findOne({ user: userId });
};

const ensureFacultyOwnsSection = async (userId, sectionId) => {
    const facultyProfile = await getFacultyProfile(userId);
    if (!facultyProfile) return null;

    const section = await Section.findById(sectionId);
    if (!section) return null;

    const allowed = section.faculty.some(
        (f) => f.toString() === facultyProfile._id.toString()
    );

    return allowed ? { facultyProfile, section } : null;
};

/* ================= MATERIALS ================= */

const facultyUploadMaterial = async (req, res) => {
    try {
        const { title, description, sectionId, subject, materialType, unit, tags } = req.body;

        if (!req.file) {
            return res.status(400).json({ message: 'Material file is required' });
        }

        const access = await ensureFacultyOwnsSection(req.user.id, sectionId);
        if (!access) {
            return res.status(403).json({ message: 'Not allowed for this section' });
        }

        const material = await Material.create({
            title,
            description: description || '',
            section: sectionId,
            subject,
            materialType,
            unit: unit || '',
            tags: typeof tags === 'string' ? tags.split(',').map(t => t.trim()) : tags || [],
            faculty: req.user.id,
            fileUrl: `/uploads/${req.file.filename}`,
            fileType: req.file.mimetype,
            originalFileName: req.file.originalname,
        });

        res.status(201).json(material);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const facultyGetMaterials = async (req, res) => {
    try {
        const materials = await Material.find({ faculty: req.user.id })
            .populate('section', 'className year sectionName')
            .sort({ createdAt: -1 });

        res.json(materials);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const facultyDeleteMaterial = async (req, res) => {
    try {
        const { materialId } = req.params;
        const material = await Material.findById(materialId);

        if (!material) {
            return res.status(404).json({ message: 'Material not found' });
        }

        if (material.faculty.toString() !== req.user.id.toString()) {
            return res.status(403).json({ message: 'Not allowed to delete this material' });
        }

        // Physical file deletion
        if (material.fileUrl) {
            const filePath = path.join(__dirname, '..', material.fileUrl);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }

        await Material.findByIdAndDelete(materialId);
        res.json({ message: 'Material deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const studentGetMaterials = async (req, res) => {
    try {
        const profile = await StudentProfile.findOne({ user: req.user.id });

        if (!profile || !profile.section) {
            return res.status(400).json({ message: 'No section assigned' });
        }

        const materials = await Material.find({ section: profile.section })
            .populate('faculty', 'name username')
            .populate('section', 'className year sectionName')
            .sort({ createdAt: -1 });

        res.json(materials);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

/* ================= ASSIGNMENTS ================= */

const facultyCreateAssignment = async (req, res) => {
    try {
        const { title, description, sectionId, subject, deadline, maxMarks } = req.body;

        const access = await ensureFacultyOwnsSection(req.user.id, sectionId);
        if (!access) {
            return res.status(403).json({ message: 'Not allowed for this section' });
        }

        const assignment = await Assignment.create({
            title,
            description,
            section: sectionId,
            faculty: req.user.id,
            subject,
            deadline,
            maxMarks: Number(maxMarks) || 100,
            questionFile: req.file ? `/uploads/${req.file.filename}` : '',
        });

        res.status(201).json(assignment);

        // Notify students
        try {
            const students = await StudentProfile.find({ section: sectionId }).select('user');
            for (const s of students) {
                await createNotification(
                    s.user,
                    'student',
                    'New Assignment',
                    `A new assignment "${title}" has been created for ${subject}. Deadline: ${new Date(deadline).toLocaleDateString()}`,
                    'assignment',
                    sectionId
                );
            }
        } catch (notifyErr) {
            console.error('Failed to notify students about assignment:', notifyErr);
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const facultyGetAssignments = async (req, res) => {
    try {
        const facultyProfile = await getFacultyProfile(req.user.id);
        if (!facultyProfile) {
            return res.status(404).json({ message: 'Faculty profile not found' });
        }

        const sections = await Section.find({ faculty: facultyProfile._id }).select('_id');
        const sectionIds = sections.map((s) => s._id);

        const assignments = await Assignment.find({
            faculty: req.user.id,
            section: { $in: sectionIds },
        })
            .populate('section', 'className year sectionName')
            .sort({ createdAt: -1 });

        res.json(assignments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const studentGetAssignments = async (req, res) => {
    try {
        const profile = await StudentProfile.findOne({ user: req.user.id });

        if (!profile || !profile.section) {
            return res.status(400).json({ message: 'No section assigned' });
        }

        const assignments = await Assignment.find({ section: profile.section })
            .populate('section', 'className year sectionName')
            .sort({ createdAt: -1 });

        const submissions = await AssignmentSubmission.find({ student: req.user.id });

        const subMap = submissions.reduce((acc, submission) => {
            acc[submission.assignment.toString()] = submission;
            return acc;
        }, {});

        const result = assignments.map((assignment) => ({
            ...assignment.toObject(),
            submission: subMap[assignment._id.toString()] || null,
        }));

        res.json(result);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const studentSubmitAssignment = async (req, res) => {
    try {
        const { assignmentId } = req.params;

        if (!req.file) {
            return res.status(400).json({ message: 'PDF answer file is required' });
        }

        if (req.file.mimetype !== 'application/pdf') {
            return res.status(400).json({ message: 'Only PDF submissions are allowed' });
        }

        const profile = await StudentProfile.findOne({ user: req.user.id });
        if (!profile || !profile.section) {
            return res.status(400).json({ message: 'No section assigned' });
        }

        const assignment = await Assignment.findById(assignmentId);
        if (!assignment) {
            return res.status(404).json({ message: 'Assignment not found' });
        }

        if (assignment.deadline) {
            const now = new Date();
            const deadlineDate = new Date(assignment.deadline);
            if (now > deadlineDate) {
                return res.status(400).json({ message: 'Assignment submission deadline has passed' });
            }
        }

        if (assignment.section.toString() !== profile.section.toString()) {
            return res.status(403).json({ message: 'Not your section assignment' });
        }

        const submission = await AssignmentSubmission.findOneAndUpdate(
            { assignment: assignmentId, student: req.user.id },
            {
                assignment: assignmentId,
                student: req.user.id,
                studentProfile: profile._id,
                section: profile.section,
                answerFile: `/uploads/${req.file.filename}`,
                submittedAt: new Date(),
            },
            { upsert: true, new: true }
        );

        res.status(201).json(submission);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const facultyGetAssignmentSubmissions = async (req, res) => {
    try {
        const { assignmentId } = req.params;

        const assignment = await Assignment.findById(assignmentId);
        if (!assignment) {
            return res.status(404).json({ message: 'Assignment not found' });
        }

        const access = await ensureFacultyOwnsSection(req.user.id, assignment.section);
        if (!access) {
            return res.status(403).json({ message: 'Not allowed' });
        }

        const section = await Section.findById(assignment.section).populate({
            path: 'students',
            populate: { path: 'user', select: 'name username' },
        });

        const submissions = await AssignmentSubmission.find({ assignment: assignment._id })
            .populate('student', 'name username')
            .populate('studentProfile');

        const subMap = submissions.reduce((acc, sub) => {
            acc[sub.student._id.toString()] = sub;
            return acc;
        }, {});

        const list = section.students.map((studentProfile, index) => {
            const userId = studentProfile.user._id.toString();
            const sub = subMap[userId];

            return {
                sNo: index + 1,
                studentProfileId: studentProfile._id,
                studentUserId: studentProfile.user._id,
                name: studentProfile.user.name,
                rollNo: studentProfile.rollNo || studentProfile.rollNumber || '-',
                submitted: !!sub,
                submissionId: sub?._id || null,
                answerFile: sub?.answerFile || '',
                marks: sub?.marks ?? '',
                feedback: sub?.feedback || '',
            };
        });

        res.json({
            assignment,
            totalStudents: section.students.length,
            submittedCount: submissions.length,
            notSubmittedCount: section.students.length - submissions.length,
            list,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const facultyMarkAssignment = async (req, res) => {
    try {
        const { submissionId } = req.params;
        const { marks, feedback } = req.body;

        const submission = await AssignmentSubmission.findById(submissionId).populate('assignment');

        if (!submission) {
            return res.status(404).json({ message: 'Submission not found' });
        }

        const access = await ensureFacultyOwnsSection(req.user.id, submission.assignment.section);
        if (!access) {
            return res.status(403).json({ message: 'Not allowed' });
        }

        submission.marks = Number(marks);
        submission.feedback = feedback || '';
        await submission.save();

        res.json({ message: 'Marks saved', submission });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

/* ================= QUIZZES ================= */

const facultyCreateQuiz = async (req, res) => {
    try {
        const {
            title,
            description,
            sectionId,
            subject,
            quizType,
            googleFormLink,
            questions,
            maxMarks,
            deadline,
        } = req.body;

        if (!sectionId) {
            return res.status(400).json({ message: 'Section ID is required' });
        }

        const access = await ensureFacultyOwnsSection(req.user.id, sectionId);
        if (!access) {
            return res.status(403).json({ message: 'You are not assigned to this section' });
        }

        let parsedQuestions = [];

        if (quizType === 'manual') {
            parsedQuestions =
                typeof questions === 'string'
                    ? JSON.parse(questions || '[]')
                    : questions || [];
            
            if (parsedQuestions.length === 0) {
                return res.status(400).json({ message: 'At least one question is required for manual quiz' });
            }
        } else if (quizType === 'google_form') {
            if (!googleFormLink) {
                return res.status(400).json({ message: 'Google Form Link is required' });
            }
        }

        const quiz = await Quiz.create({
            title,
            description: description || '',
            section: sectionId,
            faculty: req.user.id,
            subject: subject || '',
            quizType,
            googleFormLink: googleFormLink || '',
            questions: parsedQuestions,
            maxMarks: Number(maxMarks) || 100,
            deadline: deadline || '',
        });

        res.status(201).json(quiz);

        // Notify students
        try {
            const students = await StudentProfile.find({ section: sectionId }).select('user');
            for (const s of students) {
                await createNotification(
                    s.user,
                    'student',
                    'New Quiz',
                    `A new quiz "${title}" has been created for ${subject}. Deadline: ${deadline ? new Date(deadline).toLocaleDateString() : 'N/A'}`,
                    'quiz',
                    sectionId
                );
            }
        } catch (notifyErr) {
            console.error('Failed to notify students about quiz:', notifyErr);
        }
    } catch (error) {
        console.error('Create Quiz Error:', error);
        res.status(500).json({ message: error.message });
    }
};

const facultyGetQuizzes = async (req, res) => {
    try {
        const facultyProfile = await getFacultyProfile(req.user.id);
        if (!facultyProfile) {
            return res.status(404).json({ message: 'Faculty profile not found' });
        }

        // Find sections assigned to this faculty
        const assignedSections = await Section.find({ faculty: facultyProfile._id }).select('_id');
        const sectionIds = assignedSections.map(s => s._id);

        const quizzes = await Quiz.find({
            $and: [
                { section: { $in: sectionIds } },
                { faculty: req.user.id }
            ]
        })
        .populate('section', 'className year sectionName')
        .sort({ createdAt: -1 });

        res.json(quizzes || []);
    } catch (error) {
        console.error('Get Quizzes Error:', error);
        res.status(500).json({ message: error.message });
    }
};

const studentGetQuizzes = async (req, res) => {
    try {
        const profile = await StudentProfile.findOne({ user: req.user.id });

        if (!profile || !profile.section) {
            return res.status(400).json({ message: 'No section assigned' });
        }

        const quizzes = await Quiz.find({ section: profile.section })
            .populate('section', 'className year sectionName')
            .sort({ createdAt: -1 });

        const submissions = await QuizSubmission.find({ student: req.user.id });

        const subMap = submissions.reduce((acc, submission) => {
            acc[submission.quiz.toString()] = submission;
            return acc;
        }, {});

        const result = quizzes.map((quiz) => ({
            ...quiz.toObject(),
            submission: subMap[quiz._id.toString()] || null,
        }));

        res.json(result);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const studentSubmitQuiz = async (req, res) => {
    try {
        const { quizId } = req.params;
        const { answers } = req.body;

        const quiz = await Quiz.findById(quizId);
        if (!quiz) {
            return res.status(404).json({ message: 'Quiz not found' });
        }

        const profile = await StudentProfile.findOne({ user: req.user.id });
        if (!profile || !profile.section) {
            return res.status(400).json({ message: 'No section assigned' });
        }

        if (quiz.section.toString() !== profile.section.toString()) {
            return res.status(403).json({ message: 'Not your section quiz' });
        }

        let correctCount = 0;
        const checkedAnswers = [];

        if (quiz.quizType === 'manual') {
            quiz.questions.forEach((question, index) => {
                const answer = answers?.[index] || '';
                const isCorrect = answer === question.correctAnswer;

                if (isCorrect) correctCount++;

                checkedAnswers.push({
                    questionIndex: index,
                    answer,
                    isCorrect,
                });
            });
        }

        const marks =
            quiz.questions.length > 0
                ? Math.round((correctCount / quiz.questions.length) * quiz.maxMarks)
                : 0;

        const submission = await QuizSubmission.findOneAndUpdate(
            { quiz: quizId, student: req.user.id },
            {
                quiz: quizId,
                student: req.user.id,
                studentProfile: profile._id,
                section: profile.section,
                answers: checkedAnswers,
                marks,
                source: quiz.quizType,
            },
            { upsert: true, new: true }
        );

        res.status(201).json(submission);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const facultyGetQuizResults = async (req, res) => {
    try {
        const { quizId } = req.params;

        const quiz = await Quiz.findById(quizId);
        if (!quiz) {
            return res.status(404).json({ message: 'Quiz not found' });
        }

        const access = await ensureFacultyOwnsSection(req.user.id, quiz.section);
        if (!access) {
            return res.status(403).json({ message: 'Not allowed' });
        }

        const section = await Section.findById(quiz.section).populate({
            path: 'students',
            populate: { path: 'user', select: 'name username' },
        });

        const submissions = await QuizSubmission.find({ quiz: quiz._id }).populate(
            'student',
            'name username'
        );

        const subMap = submissions.reduce((acc, submission) => {
            acc[submission.student._id.toString()] = submission;
            return acc;
        }, {});

        const list = section.students.map((studentProfile, index) => {
            const userId = studentProfile.user._id.toString();
            const sub = subMap[userId];

            return {
                sNo: index + 1,
                name: studentProfile.user.name,
                rollNo: studentProfile.rollNo || studentProfile.rollNumber || '-',
                submitted: !!sub,
                marks: sub?.marks ?? '',
                studentUserId: userId,
            };

        });

        res.json({
            quiz,
            totalStudents: section.students.length,
            submittedCount: submissions.length,
            notSubmittedCount: section.students.length - submissions.length,
            list,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const facultyManualGoogleQuizMark = async (req, res) => {
    try {
        const { quizId } = req.params;
        const { studentUserId, marks } = req.body;

        const quiz = await Quiz.findById(quizId);
        if (!quiz) {
            return res.status(404).json({ message: 'Quiz not found' });
        }

        const profile = await StudentProfile.findOne({ user: studentUserId });

        const submission = await QuizSubmission.findOneAndUpdate(
            { quiz: quizId, student: studentUserId },
            {
                quiz: quizId,
                student: studentUserId,
                studentProfile: profile?._id,
                section: quiz.section,
                marks: Number(marks),
                source: 'google_form',
            },
            { upsert: true, new: true }
        );

        res.json({ message: 'Google Form marks saved', submission });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getFacultyPerformance = async (req, res) => {
    try {
        const { sectionId } = req.params;
        const access = await ensureFacultyOwnsSection(req.user.id, sectionId);
        if (!access) return res.status(403).json({ message: 'Not allowed' });

        const section = await Section.findById(sectionId).populate({
            path: 'students',
            populate: { path: 'user', select: 'name username' },
        });

        const studentsPerformance = await Promise.all(
            section.students.map(async (studentProfile) => {
                const userId = studentProfile.user._id;

                // 1. Attendance for this faculty's subject (simplified: total attendance in section)
                const attendance = studentProfile.attendancePercentage || 0;

                // 2. Quiz Marks
                const quizzes = await QuizSubmission.find({
                    student: userId,
                    section: sectionId,
                });
                const totalQuizMarks = quizzes.reduce((sum, q) => sum + (q.marks || 0), 0);
                const avgQuizMarks = quizzes.length > 0 ? totalQuizMarks / quizzes.length : 0;

                // 3. Assignment Marks
                const assignments = await AssignmentSubmission.find({
                    student: userId,
                    section: sectionId,
                });
                const totalAssignMarks = assignments.reduce(
                    (sum, a) => sum + (a.marks || 0),
                    0
                );
                const avgAssignMarks =
                    assignments.length > 0 ? totalAssignMarks / assignments.length : 0;

                const { calculateRiskForStudent } = require('./risk.controller');
                const risk = await calculateRiskForStudent(userId);

                // 4. Calculate Progress Percentage
                // Weighted average: 40% Attendance, 30% Quizzes, 30% Assignments
                const progress = Math.round(
                    attendance * 0.4 + avgQuizMarks * 0.3 + avgAssignMarks * 0.3
                );


                let status = 'Risk';
                if (progress >= 75) status = 'Good';
                else if (progress >= 60) status = 'Average';

                return {
                    studentUserId: userId,
                    studentProfileId: studentProfile._id,
                    name: studentProfile.user.name,
                    rollNo: studentProfile.rollNo || studentProfile.rollNumber || '-',
                    attendance,
                    avgQuizMarks: Math.round(avgQuizMarks),
                    avgAssignMarks: Math.round(avgAssignMarks),
                    progress,
                    status,
                    riskAnalysis: risk
                };

            })
        );

        res.json(studentsPerformance);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    joinSection,


    facultyUploadMaterial,
    facultyGetMaterials,
    facultyDeleteMaterial,
    studentGetMaterials,

    facultyCreateAssignment,
    facultyGetAssignments,
    studentGetAssignments,
    studentSubmitAssignment,
    facultyGetAssignmentSubmissions,
    facultyMarkAssignment,

    facultyCreateQuiz,
    facultyGetQuizzes,
    studentGetQuizzes,
    studentSubmitQuiz,
    facultyGetQuizResults,
    facultyManualGoogleQuizMark,
    getFacultyPerformance,
};