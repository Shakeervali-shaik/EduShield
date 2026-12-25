const CareerRecommendation = require('../models/CareerRecommendation');
const StudentProfile = require('../models/StudentProfile');
const FacultyProfile = require('../models/FacultyProfile');
const Section = require('../models/Section');
const Material = require('../models/Material');
const QuizSubmission = require('../models/QuizSubmission');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const Attendance = require('../models/Attendance');
const PracticalTask = require('../models/PracticalTask');
const PracticalSubmission = require('../models/PracticalSubmission');
const User = require('../models/User');

const { askGemini } = require('../utils/gemini.util');

// ==========================================
// 1. CAREER GUIDANCE
// ==========================================

const getCareerGuidance = async (req, res) => {
  try {
    const recommendation = await CareerRecommendation.findOne({ student: req.user.id })
      .sort({ createdAt: -1 });
    res.json(recommendation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const generateCareerRoadmap = async (req, res) => {
  try {
    const { interest, skills } = req.body;
    if (!interest) return res.status(400).json({ message: 'Interest is required' });

    const profile = await StudentProfile.findOne({ user: req.user.id });
    const cgpa = profile ? profile.lastSemesterCgpa : 'N/A';

    const prompt = `Act as a professional university career counselor. Provide career guidance for a student with CGPA ${cgpa}, interest "${interest}", and current skills "${skills || 'None'}". 
    Recommend:
    1. A detailed step-by-step career roadmap of skills (e.g. key frameworks, methodologies) to acquire.
    2. Placement preparation milestones.
    3. Internship guidance & targeted projects.
    4. Higher education guidance.
    5. Specific skill recommendations.
    Format your response in beautiful, clear Markdown formatting. Avoid generic placeholders.`;

    const roadmapText = await askGemini(prompt);

    // Save or Update recommendation
    let rec = await CareerRecommendation.findOne({ student: req.user.id });
    if (rec) {
      rec.interest = interest;
      rec.skills = skills || '';
      rec.roadmap = roadmapText;
      await rec.save();
    } else {
      rec = await CareerRecommendation.create({
        student: req.user.id,
        interest,
        skills: skills || '',
        roadmap: roadmapText
      });
    }

    res.status(201).json(rec);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// 2. PERSONALIZED TUTORING & STUDENT INSIGHTS
// ==========================================

const getPersonalizedTutoring = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile || !profile.section) {
      return res.status(400).json({ message: 'Active section assignment required.' });
    }

    const section = await Section.findById(profile.section).populate({
      path: 'faculty',
      populate: { path: 'user', select: 'name' }
    });

    if (!section) return res.status(404).json({ message: 'Section not found' });

    // Fetch student's academic metrics
    const quizSubmissions = await QuizSubmission.find({ studentProfile: profile._id }).populate('quiz');
    const assignmentSubmissions = await AssignmentSubmission.find({ studentProfile: profile._id }).populate('assignment');
    const attendanceRecords = await Attendance.find({ student: req.user.id });

    const weakSubjects = [];

    // Analyze each subject assigned to the section
    for (const fac of section.faculty || []) {
      const subject = fac.subject;
      if (!subject) continue;

      // 1. Calculate Quiz Average
      const subjQuizzes = quizSubmissions.filter(qs => qs.quiz && qs.quiz.subject === subject);
      let quizAvg = 100;
      if (subjQuizzes.length > 0) {
        const totalMarks = subjQuizzes.reduce((sum, q) => sum + (q.marks || 0), 0);
        const maxMarks = subjQuizzes.reduce((sum, q) => sum + (q.quiz.totalMarks || 10), 0);
        quizAvg = (totalMarks / maxMarks) * 100;
      }

      // 2. Calculate Assignment Average
      const subjAssignments = assignmentSubmissions.filter(as => as.assignment && as.assignment.subject === subject);
      let assignmentAvg = 100;
      if (subjAssignments.length > 0) {
        const totalMarks = subjAssignments.reduce((sum, a) => sum + (a.marks || 0), 0);
        const maxMarks = subjAssignments.reduce((sum, a) => sum + (a.assignment.totalMarks || 100), 0);
        assignmentAvg = (totalMarks / maxMarks) * 100;
      }

      // 3. Calculate Subject Attendance Rate
      const subjAttendance = attendanceRecords.filter(att => att.subject === subject);
      let attendanceRate = 100;
      if (subjAttendance.length > 0) {
        const presentCount = subjAttendance.filter(att => att.status === 'Present').length;
        attendanceRate = (presentCount / subjAttendance.length) * 100;
      }

      // Subject meets "Weak" conditions
      if (quizAvg < 60 || assignmentAvg < 60 || attendanceRate < 75) {
        // Find matching materials in DB for recommended resources
        const materials = await Material.find({ section: profile.section, subject }).select('title fileUrl materialType');

        const reasons = [];
        if (quizAvg < 60) reasons.push(`Low Quiz Performance (Avg: ${Math.round(quizAvg)}%)`);
        if (assignmentAvg < 60) reasons.push(`Low Assignment Marks (Avg: ${Math.round(assignmentAvg)}%)`);
        if (attendanceRate < 75) reasons.push(`Low Class Attendance (Rate: ${Math.round(attendanceRate)}%)`);

        weakSubjects.push({
          subject,
          facultyName: fac.user?.name || 'Subject Instructor',
          weakAreas: reasons.join(', '),
          learningPlan: `1. Allocate 4 hours weekly to practice core ${subject} concepts.\n2. Schedule a 1-on-1 counseling session with Prof. ${fac.user?.name || 'Instructor'}.\n3. Complete practice challenges and review materials.`,
          recommendedResources: materials.map(m => ({
            title: m.title,
            type: m.materialType,
            link: `http://localhost:5000${m.fileUrl}`
          }))
        });
      }
    }

    res.json({
      weakSubjects,
      attendancePercentage: profile.attendancePercentage || 0,
      lastSemesterCgpa: profile.lastSemesterCgpa || 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// 3. LEARNING SUPPORT
// ==========================================

const getLearningSupport = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile || !profile.section) {
      return res.status(400).json({ message: 'Section assignment required.' });
    }

    const materials = await Material.find({ section: profile.section })
      .populate('faculty', 'name email')
      .sort({ createdAt: -1 });

    res.json(materials);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// 4. PRACTICAL LEARNING (STUDENTS)
// ==========================================

const studentGetPracticalTasks = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile || !profile.section) {
      return res.status(400).json({ message: 'Section assignment required.' });
    }

    const tasks = await PracticalTask.find({ section: profile.section })
      .populate('faculty', 'name')
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const studentSubmitPracticalWork = async (req, res) => {
  try {
    const { taskId, submissionText } = req.body;
    if (!taskId) return res.status(400).json({ message: 'Task ID is required' });

    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Student profile not found.' });

    let fileUrl = '';
    let originalFileName = '';
    if (req.file) {
      fileUrl = `/uploads/${req.file.filename}`;
      originalFileName = req.file.originalname;
    }

    // Check if already submitted
    let submission = await PracticalSubmission.findOne({ task: taskId, student: req.user.id });
    if (submission) {
      submission.submissionText = submissionText || '';
      if (fileUrl) {
        submission.fileUrl = fileUrl;
        submission.originalFileName = originalFileName;
      }
      submission.status = 'Submitted';
      await submission.save();
    } else {
      submission = await PracticalSubmission.create({
        task: taskId,
        student: req.user.id,
        studentProfile: profile._id,
        submissionText: submissionText || '',
        fileUrl,
        originalFileName
      });
    }

    res.status(201).json(submission);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const studentGetPracticalSubmissions = async (req, res) => {
  try {
    const submissions = await PracticalSubmission.find({ student: req.user.id })
      .populate('task', 'title type subject')
      .sort({ updatedAt: -1 });
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// 5. PRACTICAL LEARNING (FACULTY)
// ==========================================

const facultyCreatePracticalTask = async (req, res) => {
  try {
    const { title, description, type, sectionId, subject, dueDate } = req.body;
    if (!title || !description || !type || !sectionId || !subject) {
      return res.status(400).json({ message: 'All task fields are required.' });
    }

    let attachment = '';
    if (req.file) {
      attachment = `/uploads/${req.file.filename}`;
    }

    const task = await PracticalTask.create({
      title,
      description,
      type,
      section: sectionId,
      subject,
      faculty: req.user.id,
      dueDate,
      attachment
    });

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const facultyGetPracticalTasks = async (req, res) => {
  try {
    const tasks = await PracticalTask.find({ faculty: req.user.id })
      .populate('section', 'className sectionName')
      .sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const facultyGetPracticalSubmissions = async (req, res) => {
  try {
    const { taskId } = req.params;
    const submissions = await PracticalSubmission.find({ task: taskId })
      .populate({
        path: 'studentProfile',
        populate: { path: 'user', select: 'name username' }
      })
      .sort({ createdAt: -1 });
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const facultyGradePracticalSubmission = async (req, res) => {
  try {
    const { submissionId } = req.params;
    const { score, feedback } = req.body;

    const sub = await PracticalSubmission.findById(submissionId);
    if (!sub) return res.status(404).json({ message: 'Submission not found.' });

    sub.score = score;
    sub.feedback = feedback;
    sub.status = 'Reviewed';
    await sub.save();

    res.json({ message: 'Submission graded successfully', submission: sub });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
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
};
