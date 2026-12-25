const Section = require('../models/Section');
const Attendance = require('../models/Attendance');
const Material = require('../models/Material');
const Quiz = require('../models/Quiz');
const Announcement = require('../models/Announcement');
const FacultyProfile = require('../models/FacultyProfile');
const StudentProfile = require('../models/StudentProfile');
const Timetable = require('../models/Timetable');
const Message = require('../models/Message');
const { askGemini } = require('../utils/gemini.util');
const AIChatHistory = require('../models/AIChatHistory');
const { createNotification } = require('./notification.controller');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const QuizSubmission = require('../models/QuizSubmission');
const Result = require('../models/Result');


const getFacultyProfile = async (userId) => {
  return await FacultyProfile.findOne({ user: userId });
};

const getFacultyDashboard = async (req, res) => {
  try {
    const profile = await getFacultyProfile(req.user.id);

    if (!profile) {
      return res.status(404).json({ message: 'Faculty profile not found' });
    }

    const sections = await Section.find({ faculty: profile._id }).populate('students');

    const totalStudents = sections.reduce((sum, sec) => {
      return sum + (sec.students?.length || 0);
    }, 0);

    const materialsCount = await Material.countDocuments({ faculty: req.user.id });
    const quizCount = await Quiz.countDocuments({ faculty: req.user.id });

    const studentIds = sections.flatMap(sec => sec.students.map(s => s._id));
    const lowAttendanceCount = await Attendance.aggregate([
        { $match: { student: { $in: studentIds } } },
        { $group: { _id: "$student", total: { $sum: 1 }, present: { $sum: { $cond: [{ $eq: ["$status", "Present"] }, 1, 0] } } } },
        { $project: { percentage: { $multiply: [{ $divide: ["$present", "$total"] }, 100] } } },
        { $match: { percentage: { $lt: 75 } } },
        { $count: "count" }
    ]);

    res.json({
      assignedSectionsCount: sections.length,
      totalStudents,
      materialsCount,
      quizCount,
      studentsAtRisk: lowAttendanceCount[0]?.count || 0
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAssignedSections = async (req, res) => {
  try {
    const profile = await getFacultyProfile(req.user.id);

    if (!profile) {
      return res.status(404).json({ message: 'Faculty profile not found' });
    }

    const sections = await Section.find({ faculty: profile._id })
      .populate({
        path: 'students',
        populate: { path: 'user', select: 'name username' }
      })
      .populate({
        path: 'faculty',
        populate: { path: 'user', select: 'name username' }
      });

    res.json(sections);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getClassesToday = async (req, res) => {
  try {
    const profile = await getFacultyProfile(req.user.id);
    if (!profile) return res.status(404).json({ message: 'Profile not found' });

    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const today = days[new Date().getDay()];

    const classes = await Timetable.find({
      faculty: profile._id,
      day: today,
      isActive: true
    }).populate('section', 'className sectionName year');

    res.json(classes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getStudentsForSection = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const section = await Section.findById(sectionId).populate({
      path: 'students',
      populate: { path: 'user', select: 'name username' }
    });

    if (!section) return res.status(404).json({ message: 'Section not found' });
    res.json(section.students);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const markAttendance = async (req, res) => {
  try {
    const { sectionId, subject, date, hour, attendanceData, timetableId } = req.body;

    const facultyProfile = await getFacultyProfile(req.user.id);
    if (!facultyProfile) return res.status(404).json({ message: 'Faculty profile not found' });

    const operations = attendanceData.map(data => ({
      updateOne: {
        filter: {
          student: data.studentId,
          section: sectionId,
          subject: subject,
          date: date,
          hour: hour,
          timetable: timetableId || null
        },
        update: {
          $set: {
            faculty: facultyProfile._id,
            status: data.status
          }
        },
        upsert: true
      }
    }));

    await Attendance.bulkWrite(operations);
    res.json({ message: 'Attendance marked/updated successfully' });

    // Background: Check for low attendance and notify
    setTimeout(async () => {
      try {
        for (const data of attendanceData) {
          const studentId = data.studentId;
          
          // Calculate overall attendance for this student in this section
          const allAttendance = await Attendance.find({ student: studentId, section: sectionId });
          const totalCount = allAttendance.length;
          const presentCount = allAttendance.filter(a => a.status === 'Present').length;
          const percentage = totalCount > 0 ? (presentCount / totalCount) * 100 : 0;

          // Update Student Profile
          await StudentProfile.findOneAndUpdate(
            { user: studentId },
            { attendancePercentage: Math.round(percentage) }
          );

          // Notify if below 75%
          if (percentage < 75) {
            const studentProfile = await StudentProfile.findOne({ user: studentId });
            if (studentProfile) {
              await createNotification(
                studentId,
                'student',
                'Low Attendance Alert',
                `Your overall attendance has dropped to ${percentage.toFixed(1)}%. Minimum 75% is required.`,
                'attendance',
                sectionId
              );
            }
          }
        }
      } catch (err) {
        console.error('Attendance Notification Error:', err);
      }
    }, 0);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getSectionAttendance = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const facultyProfile = await getFacultyProfile(req.user.id);

    const history = await Attendance.find({
      section: sectionId,
      faculty: facultyProfile._id
    })
    .populate({
      path: 'student',
      populate: { path: 'user', select: 'name' }
    })
    .sort({ date: -1, hour: -1 });

    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const uploadMaterial = async (req, res) => {
  try {
    const { title, sectionId } = req.body;
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const material = await Material.create({
      title,
      faculty: req.user.id,
      section: sectionId,
      fileUrl: `/uploads/${req.file.filename}`,
      fileType: req.file.mimetype
    });

    res.status(201).json(material);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.create({ ...req.body, faculty: req.user.id });
    res.status(201).json(quiz);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const sendStudentMessage = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { message, sectionId } = req.body;

    if (!message) {
      return res.status(400).json({ message: 'Message is required' });
    }

    const facultyProfile = await getFacultyProfile(req.user.id);
    if (!facultyProfile) {
      return res.status(404).json({ message: 'Faculty profile not found' });
    }

    const studentProfile = await StudentProfile.findById(studentId);
    if (!studentProfile) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const section = await Section.findById(sectionId || studentProfile.section);
    if (!section) {
      return res.status(404).json({ message: 'Section not found' });
    }

    const isAssigned = section.faculty.some(
      f => f.toString() === facultyProfile._id.toString()
    );

    if (!isAssigned) {
      return res.status(403).json({ message: 'You are not assigned to this section' });
    }

    const savedMessage = await Message.create({
      sender: req.user.id,
      senderRole: 'faculty',
      receiver: studentProfile.user,
      receiverRole: 'student',
      section: section._id,
      subjectName: facultyProfile.subject || '',
      message,
      type: 'faculty_to_student',
      status: 'sent'
    });

    res.status(201).json({
      message: 'Message sent to student',
      data: savedMessage
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const sendSectionMessage = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ message: 'Message is required' });
    }

    const facultyProfile = await getFacultyProfile(req.user.id);
    if (!facultyProfile) {
      return res.status(404).json({ message: 'Faculty profile not found' });
    }

    const section = await Section.findById(sectionId);
    if (!section) {
      return res.status(404).json({ message: 'Section not found' });
    }

    const isAssigned = section.faculty.some(
      f => f.toString() === facultyProfile._id.toString()
    );

    if (!isAssigned) {
      return res.status(403).json({ message: 'You are not assigned to this section' });
    }

    const savedMessage = await Message.create({
      sender: req.user.id,
      senderRole: 'faculty',
      receiverRole: 'section',
      section: section._id,
      subjectName: facultyProfile.subject || '',
      message,
      type: 'faculty_to_section',
      status: 'sent'
    });

    res.status(201).json({
      message: 'Community message sent to section',
      data: savedMessage
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAnnouncements = async (req, res) => {
  try {
    const profile = await getFacultyProfile(req.user.id);
    if (!profile) return res.status(404).json({ message: 'Profile not found' });

    const sections = await Section.find({ faculty: profile._id });
    const sectionIds = sections.map(s => s._id);
    const mentorIds = [...new Set(sections.map(s => s.mentor?.toString()).filter(Boolean))];

    const announcements = await Announcement.find({
      $or: [
        { creator: req.user.id },
        { targetType: 'faculty_only', creator: { $in: mentorIds } },
        { targetType: 'all_sections', creator: { $in: mentorIds } },
        { targetType: 'single_section', section: { $in: sectionIds } },
        { targetType: 'section', section: { $in: sectionIds } },
        { targetType: 'institution' }
      ]
    })
      .populate('creator', 'name role')
      .populate('section', 'className year sectionName')
      .sort({ createdAt: -1 });

    res.json(announcements);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const facultyCreateAnnouncement = async (req, res) => {
  try {
    const { title, message, priority, targetType, sectionId, subject } = req.body;

    if (!title || !message || !targetType || !sectionId) {
      return res.status(400).json({ message: 'Title, message, targetType, and section are required' });
    }

    const facultyProfile = await getFacultyProfile(req.user.id);
    if (!facultyProfile) return res.status(404).json({ message: 'Faculty profile not found' });

    const announcementData = {
      title,
      message,
      priority: priority || 'Normal',
      targetType,
      section: sectionId,
      subject: subject || facultyProfile.subject || '',
      creator: req.user.id,
      creatorRole: 'faculty'
    };

    const announcement = await Announcement.create(announcementData);

    // Asynchronously send notifications
    setTimeout(async () => {
      try {
        const students = await StudentProfile.find({ section: sectionId }).select('user');
        for (const s of students) {
          await createNotification(
            s.user,
            'student',
            `Faculty Announcement: ${title}`,
            message,
            'announcement',
            sectionId
          );
        }
      } catch (notifyErr) {
        console.error('Failed to send faculty announcement notifications:', notifyErr);
      }
    }, 0);

    // Log action to AuditLog
    try {
      const { logAction } = require('./audit.controller');
      await logAction({
        userId: req.user.id,
        role: req.user.role,
        action: 'Create Faculty Announcement',
        entityType: 'Announcement',
        entityId: announcement._id,
        metadata: { title, targetType }
      });
    } catch (auditErr) {
      console.error('Audit logging failed:', auditErr);
    }

    res.status(201).json(announcement);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const facultyAIChat = async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ message: "Prompt is required" });
    }

    const { askGemini } = require("../utils/gemini.util");
    const responseText = await askGemini(prompt);


    const chat = await AIChatHistory.create({
      user: req.user.id,
      role: "faculty",
      prompt,
      response: responseText,
    });

    res.status(201).json(chat);
  } catch (error) {
    console.error("Faculty AI Chat Error:", error);
    res.status(500).json({ message: error.message });
  }
};

const getFacultyAIHistory = async (req, res) => {
  try {
    const history = await AIChatHistory.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const shareFacultyAIChat = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { sectionId } = req.body;

    const chat = await AIChatHistory.findById(chatId);
    if (!chat) return res.status(404).json({ message: 'Chat not found' });

    const facultyProfile = await getFacultyProfile(req.user.id);
    if (!facultyProfile) return res.status(404).json({ message: 'Faculty profile not found' });

    const section = await Section.findById(sectionId);
    if (!section) return res.status(404).json({ message: 'Section not found' });

    const sharedMessage = `[AI CONVERSATION SHARED BY FACULTY]\n\nQ: ${chat.prompt}\n\nA: ${chat.response}`;

    const message = await Message.create({
      sender: req.user.id,
      senderRole: 'faculty',
      receiverRole: 'section',
      section: sectionId,
      subjectName: 'AI Assistant',
      message: sharedMessage,
      type: 'faculty_to_section',
    });

    res.status(201).json({
      message: 'AI response shared with section',
      data: message,
    });
  } catch (error) {
    console.error('AI Share Error:', error);
    res.status(500).json({ message: error.message });
  }
};


const getFacultyMessages = async (req, res) => {
  try {
    const messages = await Message.find({
      $or: [
        { receiver: req.user.id, receiverRole: 'faculty' },
        { sender: req.user.id, senderRole: 'faculty' }
      ]
    })
      .populate('sender', 'name username role')
      .populate('receiver', 'name username role')
      .populate('section', 'className year sectionName')
      .sort({ createdAt: -1 });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const replyToStudent = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { reply } = req.body;

    if (!reply) {
      return res.status(400).json({ message: 'Reply is required' });
    }

    const originalMessage = await Message.findById(messageId);
    if (!originalMessage) {
      return res.status(404).json({ message: 'Original message not found' });
    }

    const savedMessage = await Message.create({
      sender: req.user.id,
      senderRole: 'faculty',
      receiver: originalMessage.sender,
      receiverRole: 'student',
      section: originalMessage.section,
      subjectName: originalMessage.subjectName,
      message: reply,
      type: 'faculty_reply_student',
      status: 'sent'

    });

    res.status(201).json({
      message: 'Reply sent to student',
      data: savedMessage
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getProfile = async (req, res) => {
  try {
    const profileData = await FacultyProfile.findOne({ user: req.user.id })
      .populate('user', 'name username email profilePhoto role')
      .populate('assignedSections', 'className year sectionName');
    
    if (!profileData) return res.status(404).json({ message: 'Profile not found' });
    
    res.json({
      user: profileData.user,
      profile: {
        department: profileData.department,
        facultyId: profileData.facultyId,
        subject: profileData.subject,
        experience: profileData.experience,
        contactNumber: profileData.contactNumber,
        qualification: profileData.qualification,
        address: profileData.address,
        assignedSections: profileData.assignedSections
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name, department, facultyId, subject, experience, contactNumber, qualification, address } = req.body;

    const profile = await FacultyProfile.findOne({ user: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Profile not found' });

    // Update User model
    const User = require('../models/User');
    const user = await User.findById(req.user.id);
    if (name) user.name = name;
    await user.save();

    // Update Profile model
    if (department !== undefined) profile.department = department;
    if (facultyId !== undefined) profile.facultyId = facultyId;
    if (subject !== undefined) profile.subject = subject;
    if (experience !== undefined) profile.experience = experience;
    if (contactNumber !== undefined) profile.contactNumber = contactNumber;
    if (qualification !== undefined) profile.qualification = qualification;
    if (address !== undefined) profile.address = address;

    await profile.save();
    res.json({ message: 'Profile updated successfully', profile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


const replyToMentor = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { reply } = req.body;

    if (!reply) {
      return res.status(400).json({ message: 'Reply is required' });
    }

    const originalMessage = await Message.findById(messageId);
    if (!originalMessage) {
      return res.status(404).json({ message: 'Original message not found' });
    }

    const savedMessage = await Message.create({
      sender: req.user.id,
      senderRole: 'faculty',
      receiver: originalMessage.sender,
      receiverRole: 'mentor',
      section: originalMessage.section,
      subjectName: originalMessage.subjectName,
      message: reply,
      type: 'faculty_reply_mentor',
      status: 'sent'
    });

    res.status(201).json({
      message: 'Reply sent to mentor',
      data: savedMessage
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getSectionRiskMatrix = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const profile = await FacultyProfile.findOne({ user: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Faculty profile not found' });

    const section = await Section.findOne({ _id: sectionId, faculty: profile._id }).populate({
      path: 'students',
      populate: { path: 'user', select: 'name' }
    });
    if (!section) return res.status(403).json({ message: 'Unauthorized or section not found' });

    const assignments = await AssignmentSubmission.find({ section: sectionId });
    const quizzes = await QuizSubmission.find({ section: sectionId });
    const results = await Result.find({ section: sectionId });
    const attendances = await Attendance.find({ section: sectionId });

    const studentsRisk = section.students.map(student => {
      const studentId = student._id.toString();
      const name = student.user?.name || '';
      const rollNo = student.rollNo || '';

      const studentAttendance = attendances.filter(a => a.student.toString() === studentId);
      const attendancePct = studentAttendance.length > 0 
        ? Math.round((studentAttendance.filter(a => a.status === 'Present').length / studentAttendance.length) * 100)
        : student.attendancePercentage || 0;

      const studentAssignments = assignments.filter(a => a.studentProfile?.toString() === studentId);
      const assignmentPct = Math.min(100, Math.round((studentAssignments.length / 5) * 100));

      const studentQuizzes = quizzes.filter(q => q.studentProfile?.toString() === studentId);
      const quizPct = Math.min(100, Math.round((studentQuizzes.length / 5) * 100));

      const studentResults = results.filter(r => r.studentProfile?.toString() === studentId);
      const resultPct = studentResults.length > 0
        ? Math.round(studentResults.reduce((sum, r) => sum + (r.percentage || 0), 0) / studentResults.length)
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

      return {
        studentId,
        name,
        rollNo,
        attendance: attendancePct,
        assignments: assignmentPct,
        quizzes: quizPct,
        results: resultPct,
        finalProgress,
        burnoutRisk,
        dropoutRisk,
        riskCategory,
        recommendations
      };
    });

    const summary = {
      totalStudents: studentsRisk.length,
      critical: studentsRisk.filter(s => s.riskCategory === 'Critical').length,
      atRisk: studentsRisk.filter(s => s.riskCategory === 'At Risk').length,
      moderate: studentsRisk.filter(s => s.riskCategory === 'Moderate').length,
      safe: studentsRisk.filter(s => s.riskCategory === 'Safe').length
    };

    res.json({
      section: {
        _id: section._id,
        className: section.className,
        year: section.year,
        sectionName: section.sectionName
      },
      summary,
      students: studentsRisk
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


const getFacultyAnalytics = async (req, res) => {
  try {
    const Assignment = require('../models/Assignment');

    const profile = await FacultyProfile.findOne({ user: req.user.id });
    if (!profile) {
      return res.status(404).json({ message: 'Faculty profile not found' });
    }

    const sections = await Section.find({ faculty: profile._id }).populate({
      path: 'students',
      populate: { path: 'user', select: 'name' }
    });

    if (!sections || sections.length === 0) {
      return res.json({
        assignedSectionPerformance: [],
        subjectAttendance: [],
        assignmentSubmissions: [],
        quizSubmissions: [],
        studentRiskList: []
      });
    }

    const sectionIds = sections.map(s => s._id);
    const students = sections.flatMap(s => s.students || []);

    const attendances = await Attendance.find({ section: { $in: sectionIds } });
    const assignments = await Assignment.find({ faculty: req.user.id });
    const assignmentSubmissions = await AssignmentSubmission.find({ section: { $in: sectionIds } });
    const quizzes = await Quiz.find({ faculty: req.user.id });
    const quizSubmissions = await QuizSubmission.find({ section: { $in: sectionIds } });

    const assignedSectionPerformance = [];
    const subjectAttendance = [];
    const studentRiskList = [];

    const subjectName = profile.subject || '';

    for (const section of sections) {
      const sectionStudents = section.students || [];
      if (sectionStudents.length === 0) {
        assignedSectionPerformance.push({ sectionName: `${section.className} - ${section.sectionName}`, averageProgress: 0 });
        subjectAttendance.push({ sectionName: `${section.className} - ${section.sectionName}`, attendanceRate: 0 });
        continue;
      }

      let progressSum = 0;
      let subjectAttCount = 0;
      let subjectPresentCount = 0;

      for (const student of sectionStudents) {
        const studentId = student._id.toString();

        const studentAttendance = attendances.filter(a => a.student.toString() === studentId);
        const totalAtt = studentAttendance.length;
        const presentAtt = studentAttendance.filter(a => a.status === 'Present').length;
        const attendancePercent = totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : (student.attendancePercentage || 0);

        const studentSubjAttendance = studentAttendance.filter(a => a.subject === subjectName);
        const totalSubjAtt = studentSubjAttendance.length;
        const presentSubjAtt = studentSubjAttendance.filter(a => a.status === 'Present').length;
        const subjectAttendancePercent = totalSubjAtt > 0 ? Math.round((presentSubjAtt / totalSubjAtt) * 100) : 0;

        if (totalSubjAtt > 0) {
          subjectAttCount += totalSubjAtt;
          subjectPresentCount += presentSubjAtt;
        }

        const studentQuizzes = quizSubmissions.filter(q => q.studentProfile?.toString() === studentId);
        const quizPct = Math.min(100, Math.round((studentQuizzes.length / 5) * 100));
        const totalQuizMarks = studentQuizzes.reduce((sum, q) => sum + (q.marks || 0), 0);
        const avgQuiz = studentQuizzes.length > 0 ? (totalQuizMarks / studentQuizzes.length) : 0;

        const studentSubmissions = assignmentSubmissions.filter(a => a.studentProfile?.toString() === studentId);
        const assignmentPct = Math.min(100, Math.round((studentSubmissions.length / 5) * 100));

        const progress = Math.round(attendancePercent * 0.4 + avgQuiz * 0.3 + assignmentPct * 0.3);
        progressSum += progress;

        if ((totalSubjAtt > 0 && subjectAttendancePercent < 75) || progress < 60) {
          studentRiskList.push({
            name: student.user?.name || '',
            rollNo: student.rollNo || '-',
            sectionName: `${section.className} - ${section.sectionName}`,
            attendance: totalSubjAtt > 0 ? subjectAttendancePercent : attendancePercent,
            progress,
            riskReason: subjectAttendancePercent < 75 && totalSubjAtt > 0 ? 'Low subject attendance' : 'Low overall progress'
          });
        }
      }

      assignedSectionPerformance.push({
        sectionName: `${section.className} - ${section.sectionName}`,
        averageProgress: Math.round(progressSum / sectionStudents.length)
      });

      subjectAttendance.push({
        sectionName: `${section.className} - ${section.sectionName}`,
        attendanceRate: subjectAttCount > 0 ? Math.round((subjectPresentCount / subjectAttCount) * 100) : 0
      });
    }

    const assignmentSubmissionsData = [];
    for (const assignment of assignments) {
      const sec = sections.find(s => s._id.toString() === assignment.section.toString());
      if (!sec) continue;

      const totalStudents = sec.students?.length || 0;
      const submissionsCount = assignmentSubmissions.filter(sub => sub.assignment.toString() === assignment._id.toString()).length;
      const pendingCount = Math.max(0, totalStudents - submissionsCount);

      assignmentSubmissionsData.push({
        title: assignment.title,
        submitted: submissionsCount,
        pending: pendingCount
      });
    }

    const quizSubmissionsData = [];
    for (const quiz of quizzes) {
      const sec = sections.find(s => s._id.toString() === quiz.section.toString());
      if (!sec) continue;

      const totalStudents = sec.students?.length || 0;
      const completionsCount = quizSubmissions.filter(sub => sub.quiz.toString() === quiz._id.toString()).length;
      const pendingCount = Math.max(0, totalStudents - completionsCount);

      quizSubmissionsData.push({
        title: quiz.title,
        completed: completionsCount,
        pending: pendingCount
      });
    }

    res.json({
      assignedSectionPerformance,
      subjectAttendance,
      assignmentSubmissions: assignmentSubmissionsData,
      quizSubmissions: quizSubmissionsData,
      studentRiskList: studentRiskList.slice(0, 15)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getFacultyDashboard,
  getAssignedSections,
  markAttendance,
  uploadMaterial,
  createQuiz,
  sendStudentMessage,
  sendSectionMessage,
  getAnnouncements,
  facultyCreateAnnouncement,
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
  getFacultyAnalytics
};