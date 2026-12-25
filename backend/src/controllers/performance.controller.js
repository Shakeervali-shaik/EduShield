const Result = require('../models/Result');
const StudentProfile = require('../models/StudentProfile');
const FacultyProfile = require('../models/FacultyProfile');
const Section = require('../models/Section');
const QuizSubmission = require('../models/QuizSubmission');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const Attendance = require('../models/Attendance');
const SupportResource = require('../models/SupportResource');
const HelpRequest = require('../models/HelpRequest');
const User = require('../models/User');

// ==========================================
// PART 1 - FACULTY: BULK MARKS ENTRY
// ==========================================

const saveBulkMarks = async (req, res) => {
  try {
    const { sectionId, subject, examType, totalMarks, marksData, status } = req.body;
    // marksData: [{ studentId, marksObtained, remarks }]
    if (!sectionId || !subject || !examType || !totalMarks || !marksData) {
      return res.status(400).json({ message: 'Missing required parameters.' });
    }

    const savedResults = [];

    for (const record of marksData) {
      const { studentId, marksObtained, remarks } = record;
      
      const profile = await StudentProfile.findOne({ user: studentId });
      
      // Update or create result
      const filter = {
        student: studentId,
        section: sectionId,
        subject,
        examType
      };
      
      const percentage = (Number(marksObtained) / Number(totalMarks)) * 100;
      const update = {
        studentProfile: profile ? profile._id : null,
        marksObtained,
        totalMarks,
        percentage,
        remarks: remarks || '',
        faculty: req.user.id,
        status: status || 'Published'
      };

      const result = await Result.findOneAndUpdate(filter, update, {
        new: true,
        upsert: true,
        runValidators: true
      });
      savedResults.push(result);
    }

    res.status(200).json({ message: 'Marks saved successfully', results: savedResults });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getBulkMarks = async (req, res) => {
  try {
    const { sectionId, subject, examType } = req.query;
    if (!sectionId || !subject || !examType) {
      return res.status(400).json({ message: 'Missing filter parameters.' });
    }
    const results = await Result.find({ section: sectionId, subject, examType });
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// PART 2 - STUDENT: RESULTS & PERFORMANCE SUMMARY
// ==========================================

const getStudentResults = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Student profile not found.' });

    // Fetch published results
    const results = await Result.find({ student: req.user.id, status: 'Published' });
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// PART 3 - SUCCESS HUB: DETAILED INSIGHTS ENGINE
// ==========================================

const getSuccessHubInsights = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id }).populate('section');
    if (!profile) return res.status(404).json({ message: 'Student profile not found' });

    const results = await Result.find({ student: req.user.id, status: 'Published' });
    const attendance = await Attendance.find({ student: req.user.id });

    // Group marks by subject
    const subjectMarksMap = {};
    results.forEach(r => {
      if (!subjectMarksMap[r.subject]) subjectMarksMap[r.subject] = [];
      subjectMarksMap[r.subject].push(r.percentage);
    });

    const strongSubjects = [];
    const weakSubjects = [];
    const subjectAverages = [];
    let totalSum = 0;
    let totalCount = 0;

    Object.keys(subjectMarksMap).forEach(subj => {
      const percentages = subjectMarksMap[subj];
      const avg = percentages.reduce((sum, val) => sum + val, 0) / percentages.length;
      subjectAverages.push({ subject: subj, average: Math.round(avg) });
      totalSum += percentages.reduce((sum, val) => sum + val, 0);
      totalCount += percentages.length;

      if (avg >= 75) strongSubjects.push(subj);
      else if (avg < 60) weakSubjects.push(subj);
    });

    const overallAverage = totalCount > 0 ? Math.round(totalSum / totalCount) : 0;

    // Consistency score (Standard deviation fallback)
    const allPercentages = results.map(r => r.percentage);
    let consistencyScore = 100;
    if (allPercentages.length > 1) {
      const mean = allPercentages.reduce((s, v) => s + v, 0) / allPercentages.length;
      const variance = allPercentages.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / allPercentages.length;
      const stdDev = Math.sqrt(variance);
      consistencyScore = Math.max(0, Math.round(100 - (stdDev * 2)));
    }

    // Attendance calculation
    const totalDays = attendance.length;
    const presentDays = attendance.filter(a => a.status === 'Present').length;
    const attendanceRate = totalDays > 0 ? (presentDays / totalDays) * 100 : profile.attendancePercentage || 0;

    // Burnout and Risk Analysis
    let academicRisk = 'Low';
    let burnoutRisk = 'Low';
    let learningDifficulty = 'Low';

    if (overallAverage < 55 || attendanceRate < 75) academicRisk = 'High';
    else if (overallAverage < 65 || attendanceRate < 80) academicRisk = 'Medium';

    if (overallAverage >= 80 && attendanceRate < 70) burnoutRisk = 'High';
    else if (overallAverage >= 75 && attendanceRate < 78) burnoutRisk = 'Medium';

    // Learning difficulty: High attendance but low grades
    if (attendanceRate >= 85 && overallAverage < 60) learningDifficulty = 'High';
    else if (attendanceRate >= 80 && overallAverage < 70) learningDifficulty = 'Medium';

    // Recommendations Engine
    const recommendations = [];
    weakSubjects.forEach(s => {
      recommendations.push({
        title: `Improve in ${s}`,
        description: `Your average is below 60%. Study the recommended sheets and coordinate a faculty tutoring session.`,
        type: 'Academic'
      });
    });

    if (attendanceRate < 75) {
      recommendations.push({
        title: 'Low Attendance Alert',
        description: 'Your attendance is currently below the required 75%. Attend remedial classes immediately.',
        type: 'Attendance'
      });
    }

    res.json({
      overallAverage,
      strongSubjects,
      weakSubjects,
      consistencyScore,
      attendancePercentage: Math.round(attendanceRate),
      academicRisk,
      burnoutRisk,
      learningDifficulty,
      recommendations,
      subjectAverages
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// PART 4 - MENTOR: STUDENT PROGRESS DASHBOARD
// ==========================================

const getSectionAnalytics = async (req, res) => {
  try {
    const { sectionId } = req.query;
    if (!sectionId) return res.status(400).json({ message: 'Section ID is required' });

    const students = await StudentProfile.find({ section: sectionId }).populate('user', 'name username');
    const studentUserIds = students.map(s => s.user?._id).filter(Boolean);

    // Section averages
    const results = await Result.find({ student: { $in: studentUserIds }, status: 'Published' });
    const attendance = await Attendance.find({ student: { $in: studentUserIds } });

    // Quiz & Assignment Stats
    const quizSubmissions = await QuizSubmission.find({ studentProfile: { $in: students.map(s => s._id) } });
    const assignmentSubmissions = await AssignmentSubmission.find({ studentProfile: { $in: students.map(s => s._id) } });

    let totalMarksPct = 0;
    results.forEach(r => { totalMarksPct += r.percentage; });
    const averageMarks = results.length > 0 ? Math.round(totalMarksPct / results.length) : 0;

    let presentCount = 0;
    attendance.forEach(a => { if (a.status === 'Present') presentCount++; });
    const averageAttendance = attendance.length > 0 ? Math.round((presentCount / attendance.length) * 100) : 0;

    // Student specific card views
    const detailedStudents = students.map(s => {
      const stdResults = results.filter(r => r.student.toString() === s.user?._id?.toString());
      const stdAttendance = attendance.filter(a => a.student.toString() === s.user?._id?.toString());

      const stdPresent = stdAttendance.filter(a => a.status === 'Present').length;
      const attPct = stdAttendance.length > 0 ? (stdPresent / stdAttendance.length) * 100 : s.attendancePercentage || 0;

      const totalStdMarks = stdResults.reduce((sum, r) => sum + r.percentage, 0);
      const avgMarks = stdResults.length > 0 ? totalStdMarks / stdResults.length : 0;

      // Risk score calculator
      let riskScore = 0;
      if (avgMarks < 60) riskScore += 50;
      if (attPct < 75) riskScore += 50;

      return {
        _id: s._id,
        userId: s.user?._id,
        name: s.user?.name,
        rollNo: s.rollNo,
        attendance: Math.round(attPct),
        marksAverage: Math.round(avgMarks),
        riskScore
      };
    });

    const riskStudents = detailedStudents.filter(s => s.riskScore >= 50);
    const topPerforming = [...detailedStudents].sort((a, b) => b.marksAverage - a.marksAverage).slice(0, 5);

    res.json({
      averageAttendance,
      averageMarks,
      studentsCount: students.length,
      riskStudents,
      topPerforming,
      studentsList: detailedStudents
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getStudentDetailedProgress = async (req, res) => {
  try {
    const { studentProfileId } = req.params;
    const student = await StudentProfile.findById(studentProfileId).populate('user', 'name username');
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    const results = await Result.find({ student: student.user?._id, status: 'Published' });
    const quizSubmissions = await QuizSubmission.find({ studentProfile: studentProfileId }).populate('quiz');
    const assignmentSubmissions = await AssignmentSubmission.find({ studentProfile: studentProfileId }).populate('assignment');
    const attendance = await Attendance.find({ student: student.user?._id });

    // Resolve subject specific aggregates
    const subjectWise = {};
    results.forEach(r => {
      if (!subjectWise[r.subject]) subjectWise[r.subject] = { marks: [], attendanceCount: 0, presentCount: 0 };
      subjectWise[r.subject].marks.push(r);
    });

    attendance.forEach(a => {
      if (!subjectWise[a.subject]) subjectWise[a.subject] = { marks: [], attendanceCount: 0, presentCount: 0 };
      subjectWise[a.subject].attendanceCount++;
      if (a.status === 'Present') subjectWise[a.subject].presentCount++;
    });

    const subjectAnalysis = Object.keys(subjectWise).map(subj => {
      const data = subjectWise[subj];
      const avgMarks = data.marks.length > 0 
        ? Math.round(data.marks.reduce((sum, m) => sum + m.percentage, 0) / data.marks.length)
        : 0;
      const attRate = data.attendanceCount > 0 
        ? Math.round((data.presentCount / data.attendanceCount) * 100)
        : 100;

      return {
        subject: subj,
        marksAverage: avgMarks,
        attendanceRate: attRate,
        records: data.marks
      };
    });

    res.json({
      student,
      subjectAnalysis,
      quizzes: quizSubmissions,
      assignments: assignmentSubmissions
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// PART 5 - REALISTIC LEARNING SUPPORT
// ==========================================

const uploadSupportResource = async (req, res) => {
  try {
    const { title, description, type, subject, sectionId, link } = req.body;
    if (!title || !type || !subject || !sectionId) {
      return res.status(400).json({ message: 'Missing support resource parameters.' });
    }

    let fileUrl = '';
    if (req.file) {
      fileUrl = `/uploads/${req.file.filename}`;
    }

    const resource = await SupportResource.create({
      title,
      description: description || '',
      type,
      subject,
      section: sectionId,
      creator: req.user.id,
      creatorRole: req.user.role,
      fileUrl,
      link: link || ''
    });

    res.status(201).json(resource);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getSupportResources = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Student profile not found.' });

    const resources = await SupportResource.find({ section: profile.section })
      .populate('creator', 'name')
      .sort({ createdAt: -1 });

    res.json(resources);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getFacultySupportResources = async (req, res) => {
  try {
    const resources = await SupportResource.find({ creator: req.user.id })
      .populate('section', 'className sectionName')
      .sort({ createdAt: -1 });
    res.json(resources);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Help Request
const createHelpRequest = async (req, res) => {
  try {
    const { subject, message } = req.body;
    if (!subject || !message) {
      return res.status(400).json({ message: 'Subject and Message are required' });
    }

    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Student profile not found.' });

    const request = await HelpRequest.create({
      student: req.user.id,
      studentProfile: profile._id,
      subject,
      message
    });

    res.status(201).json(request);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getHelpRequests = async (req, res) => {
  try {
    const requests = await HelpRequest.find({ student: req.user.id })
      .populate({
        path: 'responses.sender',
        select: 'name role'
      })
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getFacultyHelpRequests = async (req, res) => {
  try {
    // Resolve all sections assigned to this faculty
    const facProfile = await FacultyProfile.findOne({ user: req.user.id });
    if (!facProfile) return res.status(404).json({ message: 'Faculty profile not found.' });

    const sections = await Section.find({ faculty: facProfile._id });
    const students = await StudentProfile.find({ section: { $in: sections.map(s => s._id) } });

    const requests = await HelpRequest.find({ studentProfile: { $in: students.map(s => s._id) } })
      .populate('student', 'name')
      .populate('studentProfile', 'rollNo')
      .populate({
        path: 'responses.sender',
        select: 'name role'
      })
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMentorHelpRequests = async (req, res) => {
  try {
    const sections = await Section.find({ mentor: req.user.id });
    const students = await StudentProfile.find({ section: { $in: sections.map(s => s._id) } });

    const requests = await HelpRequest.find({ studentProfile: { $in: students.map(s => s._id) } })
      .populate('student', 'name')
      .populate('studentProfile', 'rollNo')
      .populate({
        path: 'responses.sender',
        select: 'name role'
      })
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const replyHelpRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { message } = req.body;
    if (!message) return res.status(400).json({ message: 'Message content is required.' });

    const request = await HelpRequest.findById(requestId);
    if (!request) return res.status(404).json({ message: 'Help request not found.' });

    request.responses.push({
      sender: req.user.id,
      senderRole: req.user.role,
      message
    });
    
    // Resolve request when instructor replies (optional trigger)
    await request.save();

    const populated = await HelpRequest.findById(requestId)
      .populate('student', 'name')
      .populate({
        path: 'responses.sender',
        select: 'name role'
      });

    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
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
};
