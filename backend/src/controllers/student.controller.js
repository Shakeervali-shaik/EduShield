const LeaveRequest = require('../models/LeaveRequest');
const Material = require('../models/Material');
const StudentProfile = require('../models/StudentProfile');
const Attendance = require('../models/Attendance');
const Announcement = require('../models/Announcement');
const Message = require('../models/Message');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const QuizSubmission = require('../models/QuizSubmission');
const Result = require('../models/Result');

const applyLeave = async (req, res) => {
  try {
    const { reason, fromDate, toDate } = req.body;

    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile || !profile.section) {
      return res.status(400).json({ message: 'No section assigned' });
    }

    let proofDocument = '';

    if (req.file) {
      proofDocument = `/uploads/${req.file.filename}`;
    }

    const leave = await LeaveRequest.create({
      student: req.user.id,
      section: profile.section,
      reason,
      fromDate,
      toDate,
      proofDocument
    });

    res.status(201).json(leave);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMyLeaves = async (req, res) => {
  try {
    const leaves = await LeaveRequest.find({ student: req.user.id });
    res.json(leaves);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMaterials = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile || !profile.section) {
      return res.status(400).json({ message: 'No section assigned' });
    }

    const materials = await Material.find({ section: profile.section }).populate('faculty', 'name');
    res.json(materials);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAnnouncements = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id }).populate('section');
    if (!profile) return res.status(404).json({ message: 'Profile not found' });

    const sectionId = profile.section?._id;
    const mentorId = profile.section?.mentor;

    const announcements = await Announcement.find({
      $or: [
        { creator: mentorId, targetType: 'all_sections' },
        { section: sectionId, targetType: 'single_section' },
        { section: sectionId, targetType: 'section' },
        { section: sectionId, targetType: 'subject' },
        { section: sectionId, targetType: 'assignment' },
        { targetType: 'institution' }
      ]
    })
      .populate('creator', 'name role')
      .populate('section', 'className sectionName')
      .sort({ createdAt: -1 });

    res.json(announcements);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMyMessages = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id });

    if (!profile) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const messages = await Message.find({
      $or: [
        { receiver: req.user.id, receiverRole: 'student' },
        { section: profile.section, receiverRole: 'section' }
      ]
    })
      .populate('sender', 'name username role')
      .populate('section', 'className year sectionName')
      .sort({ createdAt: -1 });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getStudentDashboard = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id }).populate('section');
    if (!profile) return res.status(404).json({ message: 'Profile not found' });

    const attendanceRes = await require('../models/Attendance').find({ student: req.user.id });
    const totalHours = attendanceRes.length;
    const presentHours = attendanceRes.filter(a => a.status === 'present').length;
    const attendancePercent = totalHours > 0 ? ((presentHours / totalHours) * 100).toFixed(2) : 0;

    const messages = await Message.find({
      $or: [
        { receiver: req.user.id },
        { section: profile.section?._id, receiverRole: 'section' }
      ]
    }).limit(5).sort({ createdAt: -1 });

    const assignments = await require('../models/Assignment').find({ section: profile.section?._id });
    const submissions = await require('../models/AssignmentSubmission').find({ student: req.user.id });
    const pendingAssignments = assignments.length - submissions.length;

    const quizzes = await require('../models/Quiz').find({ section: profile.section?._id });
    const quizSubmissions = await require('../models/QuizSubmission').find({ student: req.user.id });
    const pendingQuizzes = quizzes.length - quizSubmissions.length;

    const leaveStatus = await LeaveRequest.findOne({ student: req.user.id }).sort({ createdAt: -1 });

    const materialsCount = await require('../models/Material').countDocuments({ section: profile.section?._id });

    res.json({
      section: profile.section,
      attendancePercent,
      pendingAssignments,
      pendingQuizzes,
      materialsCount,
      latestMessages: messages,
      latestLeave: leaveStatus
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const studentAIChat = async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ message: 'Prompt is required' });

    const { askGemini } = require('../utils/gemini.util');
    const responseText = await askGemini(prompt);


    const chat = await require('../models/AIChatHistory').create({
      user: req.user.id,
      role: 'student',
      prompt,
      response: responseText
    });

    res.status(201).json(chat);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getStudentAIHistory = async (req, res) => {
  try {
    const history = await require('../models/AIChatHistory').find({ user: req.user.id, role: 'student' }).sort({ createdAt: -1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const sendMessageToFaculty = async (req, res) => {
  try {
    const { facultyId, message, sectionId, subjectName } = req.body;

    if (!message || !facultyId || !sectionId) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const savedMessage = await Message.create({
      sender: req.user.id,
      senderRole: 'student',
      receiver: facultyId,
      receiverRole: 'faculty',
      section: sectionId,
      subjectName: subjectName || 'General',
      message,
      type: 'student_to_faculty',
      status: 'sent'

    });

    res.status(201).json({
      message: 'Message sent to faculty',
      data: savedMessage
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getSectionFaculty = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id }).populate({
      path: 'section',
      populate: {
        path: 'faculty',
        populate: { path: 'user', select: 'name username' }
      }
    });

    if (!profile || !profile.section) {
      return res.status(404).json({ message: 'Section not found for student' });
    }

    res.json(profile.section.faculty);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const sendMessageToMentor = async (req, res) => {
  try {
    const { message, subjectName } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ message: 'Message is required' });
    }

    const profile = await StudentProfile.findOne({ user: req.user.id }).populate('section');
    if (!profile || !profile.section) {
      return res.status(404).json({ message: 'Section not found for student' });
    }

    const mentorId = profile.section.mentor;
    if (!mentorId) {
      return res.status(404).json({ message: 'No mentor assigned to this section' });
    }

    const savedMessage = await Message.create({
      sender: req.user.id,
      senderRole: 'student',
      receiver: mentorId,
      receiverRole: 'mentor',
      section: profile.section._id,
      subjectName: subjectName || 'General',
      message,
      type: 'student_to_mentor',
      status: 'sent'
    });

    res.status(201).json({
      message: 'Message sent to mentor',
      data: savedMessage
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getSectionMentor = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id }).populate({
      path: 'section',
      populate: {
        path: 'mentor',
        select: 'name username email'
      }
    });

    if (!profile || !profile.section) {
      return res.status(404).json({ message: 'Section not found for student' });
    }

    if (!profile.section.mentor) {
      return res.status(404).json({ message: 'No mentor assigned to this section' });
    }

    res.json(profile.section.mentor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getProfile = async (req, res) => {
  try {
    const profileData = await StudentProfile.findOne({ user: req.user.id })
      .populate('user', 'name username email profilePhoto role')
      .populate('section', 'className year sectionName');
    
    if (!profileData) return res.status(404).json({ message: 'Profile not found' });
    
    res.json({
      user: profileData.user,
      profile: {
        rollNo: profileData.rollNo,
        bloodGroup: profileData.bloodGroup,
        mobileNumber: profileData.mobileNumber,
        email: profileData.email,
        address: profileData.address,
        dob: profileData.dob,
        gender: profileData.gender,
        branch: profileData.branch,
        year: profileData.year,
        collegeEmail: profileData.collegeEmail,
        personalEmail: profileData.personalEmail,
        fatherName: profileData.fatherName,
        fatherMobile: profileData.fatherMobile,
        fatherEmail: profileData.fatherEmail,
        motherName: profileData.motherName,
        motherMobile: profileData.motherMobile,
        motherEmail: profileData.motherEmail,
        parentEmail: profileData.parentEmail,
        guardianName: profileData.guardianName,
        guardianRelationship: profileData.guardianRelationship,
        guardianMobile: profileData.guardianMobile,
        guardianEmail: profileData.guardianEmail,
        emergencyContact: profileData.emergencyContact,
        section: profileData.section,
        profileCompletion: profileData.profileCompletion || 0
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { 
      name, bloodGroup, mobileNumber, email, address, dob, gender,
      branch, year, collegeEmail, personalEmail,
      fatherName, fatherMobile, fatherEmail, motherName, motherMobile, motherEmail, parentEmail,
      guardianName, guardianRelationship, guardianMobile, guardianEmail, emergencyContact 
    } = req.body;
    
    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Profile not found' });

    // Update User model (only name and profilePhoto if uploaded)
    const User = require('../models/User');
    const user = await User.findById(req.user.id);
    if (name) user.name = name;
    
    if (req.file) {
      user.profilePhoto = `/uploads/${req.file.filename}`;
    }
    
    await user.save();

    // Update Profile model
    if (bloodGroup !== undefined) profile.bloodGroup = bloodGroup;
    if (mobileNumber !== undefined) profile.mobileNumber = mobileNumber;
    if (email !== undefined) profile.email = email;
    if (address !== undefined) profile.address = address;
    if (dob !== undefined) profile.dob = dob;
    if (gender !== undefined) profile.gender = gender;
    if (branch !== undefined) profile.branch = branch;
    if (year !== undefined) profile.year = year;
    if (collegeEmail !== undefined) profile.collegeEmail = collegeEmail;
    if (personalEmail !== undefined) profile.personalEmail = personalEmail;
    
    if (fatherName !== undefined) profile.fatherName = fatherName;
    if (fatherMobile !== undefined) profile.fatherMobile = fatherMobile;
    if (fatherEmail !== undefined) profile.fatherEmail = fatherEmail;
    if (motherName !== undefined) profile.motherName = motherName;
    if (motherMobile !== undefined) profile.motherMobile = motherMobile;
    if (motherEmail !== undefined) profile.motherEmail = motherEmail;
    if (parentEmail !== undefined) profile.parentEmail = parentEmail;
    if (guardianName !== undefined) profile.guardianName = guardianName;
    if (guardianRelationship !== undefined) profile.guardianRelationship = guardianRelationship;
    if (guardianMobile !== undefined) profile.guardianMobile = guardianMobile;
    if (guardianEmail !== undefined) profile.guardianEmail = guardianEmail;
    if (emergencyContact !== undefined) profile.emergencyContact = emergencyContact;

    // Recalculate profile completion
    const completionFields = [
      user.name,
      user.username,
      profile.rollNo,
      profile.gender,
      profile.branch,
      profile.year,
      profile.dob,
      profile.bloodGroup,
      profile.collegeEmail,
      profile.personalEmail,
      profile.mobileNumber,
      profile.address,
      profile.fatherName,
      profile.fatherMobile,
      profile.fatherEmail,
      profile.motherName,
      profile.motherMobile,
      profile.motherEmail
    ];
    const filled = completionFields.filter(f => f !== undefined && f !== null && String(f).trim() !== '').length;
    profile.profileCompletion = Math.round((filled / completionFields.length) * 100);

    await profile.save();
    res.json({ message: 'Profile updated successfully', profile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAttendanceOverview = async (req, res) => {
  try {
    const attendance = await Attendance.find({ student: req.user.id });
    const total = attendance.length;
    const present = attendance.filter(a =>
      a.status === 'Present' ||
      a.status === 'Permission Granted' ||
      a.status === 'Official Duty' ||
      a.status === 'Medical Leave'
    ).length;
    const absent = total - present;
    const percentage = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

    res.json({
      total,
      present,
      absent,
      percentage
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getSubjectWiseAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.aggregate([
      { $match: { student: new require('mongoose').Types.ObjectId(req.user.id) } },
      {
        $group: {
          _id: "$subject",
          total: { $sum: 1 },
          present: {
            $sum: {
              $cond: [
                { $in: ["$status", ["Present", "Permission Granted", "Official Duty", "Medical Leave"]] },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $project: {
          subject: "$_id",
          total: 1,
          present: 1,
          absent: { $subtract: ["$total", "$present"] },
          percentage: { $multiply: [{ $divide: ["$present", "$total"] }, 100] }
        }
      }
    ]);

    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAttendanceHistory = async (req, res) => {
  try {
    const history = await Attendance.find({ student: req.user.id })
      .populate({ path: 'faculty', populate: { path: 'user', select: 'name' } })
      .populate('markedBy', 'name')
      .sort({ date: -1, hour: -1 });

    const formattedHistory = history.map(a => {
      const obj = a.toObject();
      if (obj.markedByRole === 'mentor') {
        obj.facultyName = "Marked by Mentor - Official Permission";
      } else {
        obj.facultyName = obj.faculty?.user?.name || "Faculty";
      }
      return obj;
    });

    res.json(formattedHistory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== STUDENT AI INSIGHTS ====================

const getStudentAIInsights = async (req, res) => {
  try {
    const studentId = req.user.id;
    const profile = await StudentProfile.findOne({ user: studentId });
    if (!profile) return res.status(404).json({ message: 'Profile not found' });

    const attendanceRisk = profile.attendancePercentage < 75 ? 'High' : (profile.attendancePercentage < 85 ? 'Medium' : 'Low');
    const performanceRisk = profile.numericalProgress < 60 ? 'High' : (profile.numericalProgress < 75 ? 'Medium' : 'Low');
    
    // Simplified Burnout/Dropout logic
    let burnoutRisk = 'Low';
    if (attendanceRisk === 'High' && performanceRisk === 'High') burnoutRisk = 'High';
    else if (attendanceRisk === 'High' || performanceRisk === 'High') burnoutRisk = 'Medium';

    let dropoutRisk = 'Low';
    if (profile.attendancePercentage < 60 || profile.numericalProgress < 50) dropoutRisk = 'High';
    else if (profile.attendancePercentage < 75 || profile.numericalProgress < 65) dropoutRisk = 'Medium';

    const suggestions = [];
    if (attendanceRisk !== 'Low') suggestions.push('Improve your attendance to stay on track.');
    if (performanceRisk !== 'Low') suggestions.push('Focus on weak subjects and review your results.');
    if (burnoutRisk !== 'Low') suggestions.push('Talk to your mentor about managing your workload.');
    if (dropoutRisk === 'High') suggestions.push('Urgent: Schedule a meeting with your mentor immediately.');

    res.json({
      attendanceRisk,
      performanceRisk,
      burnoutRisk,
      dropoutRisk,
      suggestions: suggestions.length > 0 ? suggestions : ['Keep up the good work! You are on the right track.']
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


const getStudentRiskRecommendations = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id }).populate('section');
    if (!profile) return res.status(404).json({ message: 'Profile not found' });

    const studentId = profile._id.toString();

    const assignments = await AssignmentSubmission.find({ studentProfile: studentId });
    const quizzes = await QuizSubmission.find({ studentProfile: studentId });
    const results = await Result.find({ studentProfile: studentId });
    const attendances = await Attendance.find({ student: req.user.id });

    const attendancePct = attendances.length > 0 
      ? Math.round((attendances.filter(a => a.status === 'Present').length / attendances.length) * 100)
      : profile.attendancePercentage || 0;

    const assignmentPct = Math.min(100, Math.round((assignments.length / 5) * 100));
    const quizPct = Math.min(100, Math.round((quizzes.length / 5) * 100));

    const resultPct = results.length > 0
      ? Math.round(results.reduce((sum, r) => sum + (r.percentage || 0), 0) / results.length)
      : 0;

    const finalProgress = Math.round((attendancePct + assignmentPct + quizPct + resultPct) / 4);

    let burnoutRisk = 'Low';
    if (attendancePct < 75 && resultPct < 50) burnoutRisk = 'High';
    else if (attendancePct < 85 || resultPct < 65) burnoutRisk = 'Medium';

    let dropoutRisk = 'Low';
    if (attendancePct < 60 || finalProgress < 40) dropoutRisk = 'High';
    else if (attendancePct < 75 || finalProgress < 60) dropoutRisk = 'Medium';

    let riskCategory = 'Safe';
    if (dropoutRisk === 'High' || burnoutRisk === 'High' || finalProgress < 40) riskCategory = 'Critical';
    else if (finalProgress < 60 || attendancePct < 60) riskCategory = 'At Risk';
    else if (finalProgress < 75) riskCategory = 'Moderate';

    const recommendations = [];
    if (attendancePct < 75) recommendations.push("Attend upcoming classes regularly and meet faculty for attendance recovery plan.");
    if (assignmentPct < 60) recommendations.push("Complete pending assignments and request feedback.");
    if (quizPct < 60) recommendations.push("Revise weak topics and attempt practice quizzes.");
    if (resultPct < 50) recommendations.push("Attend remedial sessions and focus on weak subjects.");
    if (burnoutRisk === 'High') recommendations.push("Meet mentor for counseling and workload planning.");
    if (dropoutRisk === 'High') recommendations.push("Immediate mentor intervention required.");

    res.json({
      metrics: {
        attendance: attendancePct,
        assignments: assignmentPct,
        quizzes: quizPct,
        results: resultPct,
        finalProgress
      },
      risks: {
        burnout: burnoutRisk,
        dropout: dropoutRisk,
        category: riskCategory
      },
      recommendations
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


const getStudentAnalytics = async (req, res) => {
  try {
    const Assignment = require('../models/Assignment');
    const Quiz = require('../models/Quiz');

    const profile = await StudentProfile.findOne({ user: req.user.id }).populate('section');
    if (!profile) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const studentId = profile._id.toString();

    // 1. My Attendance Chart (Subject-wise)
    const attendances = await Attendance.find({ student: studentId });
    const attendanceBySubject = {};
    attendances.forEach(att => {
      const subj = att.subject || 'General';
      if (!attendanceBySubject[subj]) {
        attendanceBySubject[subj] = { subject: subj, present: 0, total: 0 };
      }
      attendanceBySubject[subj].total += 1;
      if (att.status === 'Present') {
        attendanceBySubject[subj].present += 1;
      }
    });
    const myAttendanceChart = Object.values(attendanceBySubject).map(item => ({
      subject: item.subject,
      rate: Math.round((item.present / item.total) * 100),
      present: item.present,
      total: item.total
    }));

    // 2. My Quiz Performance
    const sectionQuizzes = await Quiz.find({ section: profile.section });
    const quizSubmissions = await QuizSubmission.find({ studentProfile: studentId });
    const myQuizPerformance = sectionQuizzes.map(quiz => {
      const submission = quizSubmissions.find(sub => sub.quiz.toString() === quiz._id.toString());
      return {
        title: quiz.title,
        score: submission ? (submission.marks || 0) : 0,
        maxMarks: quiz.maxMarks || 100,
        status: submission ? 'Submitted' : 'Pending'
      };
    });

    // 3. My Assignment Marks
    const sectionAssignments = await Assignment.find({ section: profile.section });
    const assignmentSubmissions = await AssignmentSubmission.find({ studentProfile: studentId });
    const myAssignmentMarks = sectionAssignments.map(assign => {
      const submission = assignmentSubmissions.find(sub => sub.assignment.toString() === assign._id.toString());
      return {
        title: assign.title,
        score: submission ? (submission.marks || 0) : 0,
        maxMarks: assign.maxMarks || 100,
        status: submission ? 'Submitted' : 'Pending'
      };
    });

    // 4. My Results Trend
    const results = await Result.find({ studentProfile: studentId }).sort({ createdAt: 1 });
    const myResultsTrend = results.map(r => ({
      subjectExam: `${r.subject} (${r.examType})`,
      percentage: r.percentage || Math.round((r.marksObtained / r.totalMarks) * 100) || 0
    }));

    // 5. My Risk / Recommendations
    const { calculateRiskForStudent } = require('./risk.controller');
    const riskData = await calculateRiskForStudent(req.user.id);

    const attendancePct = attendances.length > 0
      ? Math.round((attendances.filter(a => a.status === 'Present').length / attendances.length) * 100)
      : profile.attendancePercentage || 0;

    const assignmentPct = sectionAssignments.length > 0
      ? Math.min(100, Math.round((assignmentSubmissions.length / sectionAssignments.length) * 100))
      : 100;

    const quizPct = sectionQuizzes.length > 0
      ? Math.min(100, Math.round((quizSubmissions.length / sectionQuizzes.length) * 100))
      : 100;

    const resultPct = results.length > 0
      ? Math.round(results.reduce((sum, r) => sum + (r.percentage || 0), 0) / results.length)
      : 0;

    const finalProgress = Math.round((attendancePct + assignmentPct + quizPct + resultPct) / 4);

    let burnoutRisk = riskData?.burnout?.level || 'Low';
    let dropoutRisk = riskData?.dropout?.risk || 'Low';

    let riskCategory = 'Safe';
    if (dropoutRisk === 'High' || burnoutRisk === 'High' || finalProgress < 40) riskCategory = 'Critical';
    else if (finalProgress < 60 || attendancePct < 60) riskCategory = 'At Risk';
    else if (finalProgress < 75) riskCategory = 'Moderate';

    const recommendations = [];
    if (attendancePct < 75) recommendations.push("Attend upcoming classes regularly and meet faculty for attendance recovery plan.");
    if (assignmentPct < 60) recommendations.push("Complete pending assignments and request feedback.");
    if (quizPct < 60) recommendations.push("Revise weak topics and attempt practice quizzes.");
    if (resultPct < 50) recommendations.push("Attend remedial sessions and focus on weak subjects.");
    if (burnoutRisk === 'High') recommendations.push("Meet mentor for counseling and workload planning.");
    if (dropoutRisk === 'High') recommendations.push("Immediate mentor intervention required.");

    res.json({
      myAttendanceChart,
      myQuizPerformance,
      myAssignmentMarks,
      myResultsTrend,
      riskInfo: {
        attendance: attendancePct,
        progress: finalProgress,
        burnoutRisk,
        dropoutRisk,
        riskCategory,
        recommendations: recommendations.length > 0 ? recommendations : ["Keep up the good work! You are on the right track."]
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  applyLeave,
  getMyLeaves,
  getMaterials,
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
  getStudentAnalytics
};

const getStudentSubjects = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile || !profile.section) {
      return res.status(400).json({ message: 'No section assigned' });
    }

    const Section = require('../models/Section');
    const section = await Section.findById(profile.section).populate({
      path: 'faculty',
      populate: {
        path: 'user',
        select: 'name username profilePhoto'
      }
    });

    if (!section) {
      return res.status(404).json({ message: 'Section not found' });
    }

    const subjects = (section.faculty || [])
      .filter(fac => fac && fac.subject)
      .map(fac => ({
        facultyId: fac._id,
        facultyUserId: fac.user?._id,
        facultyName: fac.user?.name || 'Assigned Faculty',
        facultyPhoto: fac.user?.profilePhoto || '',
        subject: fac.subject,
        department: fac.department || 'N/A'
      }));

    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  applyLeave,
  getMyLeaves,
  getMaterials,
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
};