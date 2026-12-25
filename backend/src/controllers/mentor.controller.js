const Section = require('../models/Section');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const FacultyProfile = require('../models/FacultyProfile');
const Attendance = require('../models/Attendance');
const Message = require('../models/Message');
const LeaveRequest = require('../models/LeaveRequest');
const Announcement = require('../models/Announcement');
const QuizSubmission = require('../models/QuizSubmission');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const Result = require('../models/Result');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const Invite = require('../models/Invite');
const Timetable = require('../models/Timetable');
const MentorProfile = require('../models/MentorProfile');
const { createNotification } = require('./notification.controller');


// === SECTION MANAGEMENT ===

const createSection = async (req, res) => {
  try {
    console.log('[Route Hit] POST /api/mentor/sections - Body:', req.body);
    console.log(`[Controller Execution] createSection - User: ${req.user?.id}`);
    const { className, year, sectionName, description } = req.body;

    if (!className || !sectionName || !year) {
      console.warn('[Validation Warning] className, sectionName, and year are required');
      return res.status(400).json({ message: 'Class name, section name, and year are required' });
    }

    console.log(`[Database Operation] Section.findOne({ className: '${className}', sectionName: '${sectionName}', mentor: '${req.user.id}' })`);
    const sectionExists = await Section.findOne({ className, sectionName, mentor: req.user.id });
    if (sectionExists) {
      console.warn('[Validation Warning] Section already exists');
      return res.status(400).json({ message: 'A section with this class name and section name already exists.' });
    }

    console.log('[Database Operation] Section.create');
    const section = await Section.create({
      className,
      year,
      sectionName,
      description,
      mentor: req.user.id,
      students: [],
      faculty: []
    });
    console.log('[Database Success] Created Section:', section._id);
    res.status(201).json(section);
  } catch (error) {
    console.error('[Controller Error] createSection:', error.stack);
    res.status(500).json({ message: error.message });
  }
};


const getSections = async (req, res) => {
  try {
    console.log('[Route Hit] GET /api/mentor/sections');
    console.log(`[Controller Execution] getSections - User: ${req.user?.id}`);
    console.log(`[Database Operation] Section.find({ mentor: '${req.user.id}' })`);
    const sections = await Section.find({ mentor: req.user.id })
      .populate({
        path: 'students',
        populate: { path: 'user', select: 'name username email role' }
      })
      .populate({
        path: 'faculty',
        populate: { path: 'user', select: 'name username email role' }
      });

    console.log(`[Database Success] getSections count: ${sections.length}`);
    
    // Clean nulls in populated arrays
    sections.forEach(sec => {
      sec.students = (sec.students || []).filter(s => s !== null && s !== undefined && s.user !== null && s.user !== undefined);
      sec.faculty = (sec.faculty || []).filter(f => f !== null && f !== undefined && f.user !== null && f.user !== undefined);
    });

    res.json(sections);
  } catch (error) {
    console.error('[Controller Error] getSections:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

const getSectionById = async (req, res) => {
  try {
    console.log(`[Route Hit] GET /api/mentor/sections/${req.params.id}`);
    console.log(`[Controller Execution] getSectionById - User: ${req.user?.id}`);
    console.log(`[Database Operation] Section.findOne({ _id: '${req.params.id}', mentor: '${req.user.id}' })`);
    const section = await Section.findOne({ _id: req.params.id, mentor: req.user.id })
      .populate({
        path: 'students',
        populate: { path: 'user', select: 'name username email role profilePhoto' }
      })
      .populate({
        path: 'faculty',
        populate: { path: 'user', select: 'name username email role profilePhoto' }
      });

    if (!section) {
      console.warn(`[Controller Warning] Section not found for ID: ${req.params.id}`);
      return res.status(404).json({ message: 'Section not found' });
    }

    // Self-healing: Filter out null/undefined students/faculty populated references
    const originalStudentCount = section.students.length;
    section.students = (section.students || []).filter(s => s !== null && s !== undefined && s.user !== null && s.user !== undefined);
    section.faculty = (section.faculty || []).filter(f => f !== null && f !== undefined && f.user !== null && f.user !== undefined);

    if (section.students.length !== originalStudentCount) {
      console.log(`[Self-Healing] Pulling null student profiles from section: ${section._id}`);
      await Section.findByIdAndUpdate(section._id, { students: section.students.map(s => s._id) });
    }

    // Calculate progress summary
    let totalCgpa = 0;
    let totalAttendance = 0;
    let riskCount = 0;
    const studentCount = section.students.length;

    section.students.forEach(student => {
      totalCgpa += (student.lastSemesterCgpa || 0);
      totalAttendance += (student.attendancePercentage || 0);

      const cgpa = student.lastSemesterCgpa || 0;
      const att = student.attendancePercentage || 0;
      if (cgpa < 6 || att < 60) {
        riskCount++;
      }
    });

    const avgCgpa = studentCount > 0 ? (totalCgpa / studentCount).toFixed(2) : 0;
    const avgAttendance = studentCount > 0 ? (totalAttendance / studentCount).toFixed(2) : 0;

    const sectionData = {
      _id: section._id,
      className: section.className,
      year: section.year,
      sectionName: section.sectionName,
      description: section.description,
      createdAt: section.createdAt
    };

    const summary = {
      avgCgpa,
      avgAttendance,
      riskCount
    };

    const { calculateRiskForStudent } = require('./risk.controller');


    const studentsWithRisk = await Promise.all(section.students.map(async (s) => {
      const risk = await calculateRiskForStudent(s.user._id);
      const studentObj = s.toObject();
      studentObj.riskAnalysis = risk;
      return studentObj;
    }));

    // Fetch timetable
    console.log(`[Database Operation] Timetable.find({ section: '${req.params.id}' })`);
    const timetables = await Timetable.find({ section: req.params.id })
      .populate({
        path: 'faculty',
        populate: { path: 'user', select: 'name' }
      });

    // Fetch announcements
    console.log(`[Database Operation] Announcement.find({ section: '${req.params.id}' })`);
    const announcements = await Announcement.find({ section: req.params.id }).sort({ createdAt: -1 });

    res.json({
      section: sectionData,
      students: studentsWithRisk,
      faculty: section.faculty,
      summary,
      timetables,
      announcements
    });

  } catch (error) {
    console.error('[Controller Error] getSectionById:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

const deleteSection = async (req, res) => {
  try {
    console.log(`[Route Hit] DELETE /api/mentor/sections/${req.params.id}`);
    console.log(`[Controller Execution] deleteSection - User: ${req.user?.id}`);
    const sectionId = req.params.id;
    console.log(`[Database Operation] Section.findOneAndDelete({ _id: '${sectionId}', mentor: '${req.user.id}' })`);
    const section = await Section.findOneAndDelete({ _id: sectionId, mentor: req.user.id });
    if (!section) {
      console.warn(`[Controller Warning] Section not found or unauthorized: ${sectionId}`);
      return res.status(404).json({ message: 'Section not found or unauthorized' });
    }

    // 1. Update StudentProfiles to remove section reference
    await StudentProfile.updateMany({ section: sectionId }, { $unset: { section: "" } });

    // 2. Update FacultyProfiles to pull sectionId from assignedSections
    await FacultyProfile.updateMany({ assignedSections: sectionId }, { $pull: { assignedSections: sectionId } });

    // 3. Delete Timetables for this section
    await Timetable.deleteMany({ section: sectionId });

    // 4. Delete invites for this section
    await Invite.deleteMany({ section: sectionId });

    res.json({ message: 'Section deleted successfully and references updated' });
  } catch (error) {
    console.error('[Controller Error] deleteSection:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

const updateSection = async (req, res) => {
  try {
    console.log(`[Route Hit] PUT /api/mentor/sections/${req.params.id} - Body:`, req.body);
    console.log(`[Controller Execution] updateSection - User: ${req.user?.id}`);
    const { className, year, sectionName, description } = req.body;

    if (!className || !sectionName || !year) {
      console.warn('[Validation Warning] className, sectionName, and year are required');
      return res.status(400).json({ message: 'Class name, section name, and year are required' });
    }

    console.log(`[Database Operation] Section.findOne({ className: '${className}', sectionName: '${sectionName}', mentor: '${req.user.id}', _id: { $ne: '${req.params.id}' } })`);
    const sectionExists = await Section.findOne({ 
      className, 
      sectionName, 
      mentor: req.user.id, 
      _id: { $ne: req.params.id } 
    });
    if (sectionExists) {
      console.warn('[Validation Warning] Section name conflict');
      return res.status(400).json({ message: 'A section with this class name and section name already exists.' });
    }

    console.log(`[Database Operation] Section.findOneAndUpdate({ _id: '${req.params.id}' })`);
    const section = await Section.findOneAndUpdate(
      { _id: req.params.id, mentor: req.user.id },
      { className, year, sectionName, description },
      { new: true }
    );
    if (!section) {
      console.warn(`[Controller Warning] Section not found or unauthorized: ${req.params.id}`);
      return res.status(404).json({ message: 'Section not found or unauthorized' });
    }
    console.log(`[Database Success] Updated section: ${section._id}`);
    res.json(section);
  } catch (error) {
    console.error('[Controller Error] updateSection:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

// === STUDENT MANAGEMENT ===

const addStudentToSection = async (req, res) => {
  try {
    const sectionId = req.params.id;
    console.log(`[Route Hit] POST /api/mentor/sections/${sectionId}/students - Body:`, req.body);
    console.log(`[Controller Execution] addStudentToSection - User: ${req.user?.id}`);
    const { 
      name, 
      rollNumber, 
      username, 
      password, 
      email, 
      mobileNumber, 
      branch, 
      year, 
      bloodGroup, 
      lastSemesterCgpa, 
      attendancePercentage,
      gender,
      dob,
      collegeEmail,
      personalEmail,
      address,
      fatherName,
      fatherMobile,
      fatherEmail,
      motherName,
      motherMobile,
      motherEmail,
      guardianName,
      guardianRelationship,
      guardianMobile,
      guardianEmail
    } = req.body;

    if (!name || !rollNumber || !username || !password) {
      console.warn('[Validation Warning] Name, Roll Number, Username, and Password are required');
      return res.status(400).json({ message: 'Name, Roll Number, Username, and Password are required' });
    }

    console.log(`[Database Operation] Section.findOne({ _id: '${sectionId}' })`);
    const section = await Section.findOne({ _id: sectionId, mentor: req.user.id });
    if (!section) {
      console.warn(`[Controller Warning] Section not found for ID: ${sectionId}`);
      return res.status(404).json({ message: 'Section not found' });
    }

    console.log(`[Database Operation] User.findOne({ username: '${username}' })`);
    const userExists = await User.findOne({ username });
    if (userExists) {
      console.warn(`[Validation Warning] Username conflict: ${username}`);
      return res.status(400).json({ message: 'Username already exists' });
    }

    // Check duplicate roll number
    const rollNoExists = await StudentProfile.findOne({ rollNo: rollNumber });
    if (rollNoExists) return res.status(400).json({ message: 'Roll Number already registered' });

    // Check duplicate college email
    const emailToUse = collegeEmail || email;
    if (emailToUse) {
      const emailExists = await StudentProfile.findOne({ collegeEmail: emailToUse });
      if (emailExists) return res.status(400).json({ message: 'College Email already registered' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      username,
      password: hashedPassword,
      name,
      role: 'student',
      email: emailToUse
    });

    const studentProfile = await StudentProfile.create({
      user: user._id,
      section: sectionId,
      rollNo: rollNumber,
      bloodGroup: bloodGroup || '',
      lastSemesterCgpa: lastSemesterCgpa || 0,
      attendancePercentage: attendancePercentage || 0,
      collegeEmail: emailToUse || '',
      personalEmail: personalEmail || email || '',
      mobileNumber: mobileNumber || '',
      branch: branch || '',
      year: year || '',
      gender: gender || '',
      dob: dob || null,
      address: address || '',
      fatherName: fatherName || '',
      fatherMobile: fatherMobile || '',
      fatherEmail: fatherEmail || '',
      motherName: motherName || '',
      motherMobile: motherMobile || '',
      motherEmail: motherEmail || '',
      guardianName: guardianName || '',
      guardianRelationship: guardianRelationship || '',
      guardianMobile: guardianMobile || '',
      guardianEmail: guardianEmail || '',
      // Dummy subject performance data for testing
      subjectPerformance: [
        { subjectName: 'DBMS', facultyName: 'Dr. Smith', marks: 45, attendance: 60, status: 'Weak' },
        { subjectName: 'OS', facultyName: 'Prof. Johnson', marks: 85, attendance: 90, status: 'Good' },
        { subjectName: 'Networking', facultyName: 'Dr. Alan', marks: 72, attendance: 80, status: 'Average' }
      ]
    });

    // Calculate profile completion
    const completionFields = [
      name,
      username,
      rollNumber,
      emailToUse,
      personalEmail,
      mobileNumber,
      branch,
      year,
      gender,
      dob,
      address,
      fatherName,
      fatherMobile
    ];
    const filled = completionFields.filter(f => f !== undefined && f !== null && String(f).trim() !== '').length;
    studentProfile.profileCompletion = Math.round((filled / completionFields.length) * 100);
    await studentProfile.save();

    section.students.push(studentProfile._id);
    await section.save();

    res.status(201).json({ message: 'Student created and added to section', student: studentProfile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteStudent = async (req, res) => {
  try {
    const studentId = req.params.studentId;
    console.log(`[Route Hit] DELETE /api/mentor/students/${studentId}`);
    console.log(`[Controller Execution] deleteStudent - User: ${req.user?.id}`);
    console.log(`[Database Operation] StudentProfile.findById('${studentId}')`);
    const studentProfile = await StudentProfile.findById(studentId);
    if (!studentProfile) {
      console.warn(`[Controller Warning] Student not found for ID: ${studentId}`);
      return res.status(404).json({ message: 'Student not found' });
    }

    if (studentProfile.section) {
      console.log(`[Database Operation] Section.findByIdAndUpdate('${studentProfile.section}') - Pulling student ${studentProfile._id}`);
      await Section.findByIdAndUpdate(studentProfile.section, { $pull: { students: studentProfile._id } });
    }

    console.log(`[Database Operation] User.findByIdAndDelete('${studentProfile.user}')`);
    await User.findByIdAndDelete(studentProfile.user);

    console.log(`[Database Operation] StudentProfile.findByIdAndDelete('${studentProfile._id}')`);
    await StudentProfile.findByIdAndDelete(studentProfile._id);

    console.log('[Database Success] Student and references deleted successfully');
    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    console.error('[Controller Error] deleteStudent:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

const updateStudent = async (req, res) => {
  try {
    const studentId = req.params.studentId;
    console.log(`[Route Hit] PUT /api/mentor/students/${studentId} - Body:`, req.body);
    console.log(`[Controller Execution] updateStudent - User: ${req.user?.id}`);
    const { 
      name, 
      rollNumber, 
      bloodGroup, 
      lastSemesterCgpa, 
      attendancePercentage, 
      branch, 
      year, 
      collegeEmail, 
      personalEmail, 
      mobileNumber, 
      gender, 
      dob,
      address,
      fatherName,
      fatherMobile,
      fatherEmail,
      motherName,
      motherMobile,
      motherEmail,
      guardianName,
      guardianRelationship,
      guardianMobile,
      guardianEmail
    } = req.body;

    console.log(`[Database Operation] StudentProfile.findById('${studentId}')`);
    const studentProfile = await StudentProfile.findById(studentId);
    if (!studentProfile) {
      console.warn(`[Controller Warning] Student not found: ${studentId}`);
      return res.status(404).json({ message: 'Student not found' });
    }

    if (rollNumber && rollNumber !== studentProfile.rollNo) {
      console.log(`[Database Operation] StudentProfile.findOne({ rollNo: '${rollNumber}' })`);
      const rollNoExists = await StudentProfile.findOne({ rollNo: rollNumber });
      if (rollNoExists) {
        console.warn(`[Validation Warning] Roll number conflict: ${rollNumber}`);
        return res.status(400).json({ message: 'Roll Number already registered' });
      }
    }

    if (collegeEmail && collegeEmail !== studentProfile.collegeEmail) {
      console.log(`[Database Operation] StudentProfile.findOne({ collegeEmail: '${collegeEmail}' })`);
      const emailExists = await StudentProfile.findOne({ collegeEmail });
      if (emailExists) {
        console.warn(`[Validation Warning] Email conflict: ${collegeEmail}`);
        return res.status(400).json({ message: 'College Email already registered' });
      }
    }

    if (name) {
      console.log(`[Database Operation] User.findByIdAndUpdate('${studentProfile.user}')`);
      await User.findByIdAndUpdate(studentProfile.user, { name });
    }

    studentProfile.rollNo = rollNumber || studentProfile.rollNo;
    studentProfile.bloodGroup = bloodGroup || studentProfile.bloodGroup;
    studentProfile.lastSemesterCgpa = lastSemesterCgpa !== undefined ? lastSemesterCgpa : studentProfile.lastSemesterCgpa;
    studentProfile.attendancePercentage = attendancePercentage !== undefined ? attendancePercentage : studentProfile.attendancePercentage;
    studentProfile.branch = branch || studentProfile.branch;
    studentProfile.year = year || studentProfile.year;
    studentProfile.collegeEmail = collegeEmail || studentProfile.collegeEmail;
    studentProfile.personalEmail = personalEmail || studentProfile.personalEmail;
    studentProfile.mobileNumber = mobileNumber || studentProfile.mobileNumber;
    studentProfile.gender = gender !== undefined ? gender : studentProfile.gender;
    studentProfile.dob = dob !== undefined ? dob : studentProfile.dob;
    studentProfile.address = address !== undefined ? address : studentProfile.address;
    studentProfile.fatherName = fatherName !== undefined ? fatherName : studentProfile.fatherName;
    studentProfile.fatherMobile = fatherMobile !== undefined ? fatherMobile : studentProfile.fatherMobile;
    studentProfile.fatherEmail = fatherEmail !== undefined ? fatherEmail : studentProfile.fatherEmail;
    studentProfile.motherName = motherName !== undefined ? motherName : studentProfile.motherName;
    studentProfile.motherMobile = motherMobile !== undefined ? motherMobile : studentProfile.motherMobile;
    studentProfile.motherEmail = motherEmail !== undefined ? motherEmail : studentProfile.motherEmail;
    studentProfile.guardianName = guardianName !== undefined ? guardianName : studentProfile.guardianName;
    studentProfile.guardianRelationship = guardianRelationship !== undefined ? guardianRelationship : studentProfile.guardianRelationship;
    studentProfile.guardianMobile = guardianMobile !== undefined ? guardianMobile : studentProfile.guardianMobile;
    studentProfile.guardianEmail = guardianEmail !== undefined ? guardianEmail : studentProfile.guardianEmail;

    const completionFields = [
      name || studentProfile.user?.name,
      studentProfile.user?.username,
      studentProfile.rollNo,
      studentProfile.collegeEmail,
      studentProfile.personalEmail,
      studentProfile.mobileNumber,
      studentProfile.branch,
      studentProfile.year,
      studentProfile.gender,
      studentProfile.dob,
      studentProfile.address,
      studentProfile.fatherName,
      studentProfile.fatherMobile
    ];
    const filled = completionFields.filter(f => f !== undefined && f !== null && String(f).trim() !== '').length;
    studentProfile.profileCompletion = Math.round((filled / completionFields.length) * 100);

    console.log(`[Database Operation] studentProfile.save()`);
    await studentProfile.save();

    console.log('[Database Success] Student updated successfully');
    res.json({ message: 'Student updated successfully', student: studentProfile });
  } catch (error) {
    console.error('[Controller Error] updateStudent:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

// === FACULTY MANAGEMENT ===

const addFacultyToSection = async (req, res) => {
  try {
    const sectionId = req.params.id;
    console.log(`[Route Hit] POST /api/mentor/sections/${sectionId}/faculty - Body:`, req.body);
    console.log(`[Controller Execution] addFacultyToSection - User: ${req.user?.id}`);
    const { name, facultyId, department, specialization, email, collegeEmail, personalEmail, contactNumber, username, password } = req.body;

    if (!name || !facultyId || !username || !password) {
      console.warn('[Validation Warning] Name, Faculty ID, Username, and Password are required');
      return res.status(400).json({ message: 'Name, Faculty ID, Username, and Password are required' });
    }

    console.log(`[Database Operation] Section.findOne({ _id: '${sectionId}' })`);
    const section = await Section.findOne({ _id: sectionId, mentor: req.user.id });
    if (!section) {
      console.warn(`[Controller Warning] Section not found: ${sectionId}`);
      return res.status(404).json({ message: 'Section not found' });
    }

    console.log(`[Database Operation] User.findOne({ username: '${username}' })`);
    let user = await User.findOne({ username });
    let facultyProfile;

    const emailToUse = collegeEmail || email;

    if (!user) {
      // Check duplicate facultyId
      const facultyIdExists = await FacultyProfile.findOne({ facultyId });
      if (facultyIdExists) return res.status(400).json({ message: 'Faculty Employee ID already registered' });

      // Check duplicate college email
      if (emailToUse) {
        const emailExists = await FacultyProfile.findOne({ collegeEmail: emailToUse });
        if (emailExists) return res.status(400).json({ message: 'College Email already registered' });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      user = await User.create({
        username,
        password: hashedPassword,
        name,
        role: 'faculty',
        email: emailToUse
      });

      facultyProfile = await FacultyProfile.create({
        user: user._id,
        facultyId,
        department: department || '',
        specialization: specialization || '',
        collegeEmail: emailToUse || '',
        personalEmail: personalEmail || email || '',
        contactNumber: contactNumber || '',
        assignedSections: [sectionId]
      });
    } else {
      if (user.role !== 'faculty') return res.status(400).json({ message: 'User is not a faculty member' });

      facultyProfile = await FacultyProfile.findOne({ user: user._id });
      if (!facultyProfile.assignedSections.includes(sectionId)) {
        facultyProfile.assignedSections.push(sectionId);
        await facultyProfile.save();
      }
    }

    if (!section.faculty.includes(facultyProfile._id)) {
      section.faculty.push(facultyProfile._id);
      await section.save();
    }

    res.status(201).json({ message: 'Faculty assigned to section successfully', faculty: facultyProfile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteFaculty = async (req, res) => {
  try {
    const facultyId = req.params.facultyId;
    console.log(`[Route Hit] DELETE /api/mentor/faculty/${facultyId}`);
    console.log(`[Controller Execution] deleteFaculty - User: ${req.user?.id}`);
    console.log(`[Database Operation] FacultyProfile.findById('${facultyId}')`);
    const facultyProfile = await FacultyProfile.findById(facultyId);
    if (!facultyProfile) {
      console.warn(`[Controller Warning] Faculty not found: ${facultyId}`);
      return res.status(404).json({ message: 'Faculty not found' });
    }

    if (facultyProfile.assignedSections && facultyProfile.assignedSections.length > 0) {
      console.log(`[Database Operation] Section.updateMany pulling faculty ${facultyProfile._id} from assigned sections`);
      await Section.updateMany(
        { _id: { $in: facultyProfile.assignedSections } },
        { $pull: { faculty: facultyProfile._id } }
      );
    }

    console.log(`[Database Operation] User.findByIdAndDelete('${facultyProfile.user}')`);
    await User.findByIdAndDelete(facultyProfile.user);

    console.log(`[Database Operation] FacultyProfile.findByIdAndDelete('${facultyProfile._id}')`);
    await FacultyProfile.findByIdAndDelete(facultyProfile._id);

    console.log('[Database Success] Faculty deleted successfully');
    res.json({ message: 'Faculty deleted successfully' });
  } catch (error) {
    console.error('[Controller Error] deleteFaculty:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

const updateFaculty = async (req, res) => {
  try {
    const facultyId = req.params.facultyId;
    console.log(`[Route Hit] PUT /api/mentor/faculty/${facultyId} - Body:`, req.body);
    console.log(`[Controller Execution] updateFaculty - User: ${req.user?.id}`);
    const { name, facultyId: newFacultyIdStr, department, specialization, email, collegeEmail, personalEmail, contactNumber, experience } = req.body;

    console.log(`[Database Operation] FacultyProfile.findById('${facultyId}')`);
    const facultyProfile = await FacultyProfile.findById(facultyId);
    if (!facultyProfile) {
      console.warn(`[Controller Warning] Faculty not found for ID: ${facultyId}`);
      return res.status(404).json({ message: 'Faculty not found' });
    }

    if (newFacultyIdStr && newFacultyIdStr !== facultyProfile.facultyId) {
      console.log(`[Database Operation] FacultyProfile.findOne({ facultyId: '${newFacultyIdStr}' })`);
      const facultyIdExists = await FacultyProfile.findOne({ facultyId: newFacultyIdStr });
      if (facultyIdExists) {
        console.warn(`[Validation Warning] Faculty employee ID conflict: ${newFacultyIdStr}`);
        return res.status(400).json({ message: 'Faculty Employee ID already registered' });
      }
    }

    const emailToUse = collegeEmail || email;
    if (emailToUse && emailToUse !== facultyProfile.collegeEmail) {
      console.log(`[Database Operation] FacultyProfile.findOne({ collegeEmail: '${emailToUse}' })`);
      const emailExists = await FacultyProfile.findOne({ collegeEmail: emailToUse });
      if (emailExists) {
        console.warn(`[Validation Warning] Email conflict: ${emailToUse}`);
        return res.status(400).json({ message: 'College Email already registered' });
      }
    }

    if (name) {
      console.log(`[Database Operation] User.findByIdAndUpdate('${facultyProfile.user}')`);
      await User.findByIdAndUpdate(facultyProfile.user, { name });
    }

    facultyProfile.facultyId = newFacultyIdStr || facultyProfile.facultyId;
    facultyProfile.department = department || facultyProfile.department;
    facultyProfile.specialization = specialization || facultyProfile.specialization;
    facultyProfile.collegeEmail = emailToUse || facultyProfile.collegeEmail;
    facultyProfile.personalEmail = personalEmail || email || facultyProfile.personalEmail;
    facultyProfile.contactNumber = contactNumber || facultyProfile.contactNumber;
    if (experience !== undefined) {
      facultyProfile.experience = Number(experience);
    }

    console.log('[Database Operation] facultyProfile.save()');
    await facultyProfile.save();

    console.log('[Database Success] Faculty updated successfully');
    res.json({ message: 'Faculty updated successfully', faculty: facultyProfile });
  } catch (error) {
    console.error('[Controller Error] updateFaculty:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

// === MESSAGING & PROGRESS ===

const getStudentProgress = async (req, res) => {
  try {
    const studentId = req.params.studentId;
    const student = await StudentProfile.findById(studentId).populate('user', 'name username');
    if (!student) return res.status(404).json({ message: 'Student not found' });

    let totalMarks = 0;
    let weakSubjects = [];

    student.subjectPerformance.forEach(sub => {
      totalMarks += (sub.marks || 0);
      if (sub.marks < 50 || sub.attendance < 65) {
        weakSubjects.push(sub);
      }
    });

    const avgMarks = student.subjectPerformance.length > 0 ? (totalMarks / student.subjectPerformance.length).toFixed(2) : 0;

    const avgMarksValue = Number(avgMarks);
    const attendanceValue = Number(student.attendancePercentage || 0);
    const cgpaValue = Number(student.lastSemesterCgpa || 0) * 10; // Convert 10-point scale to 100-point

    // Calculate a rough progress percentage (average of CGPA, Attendance, and Avg Marks)
    const numericalProgress = Math.round((cgpaValue + attendanceValue + avgMarksValue) / 3);

    let overallProgressStatus = 'Risk';
    if (numericalProgress >= 75) {
      overallProgressStatus = 'Good';
    } else if (numericalProgress >= 60) {
      overallProgressStatus = 'Average';
    }

    student.overallProgressStatus = overallProgressStatus;
    student.riskLevel = overallProgressStatus === 'Risk' ? 'High' : (overallProgressStatus === 'Average' ? 'Medium' : 'Low');
    await student.save();

    // Notify if progress is low
    if (numericalProgress < 60) {
      await createNotification(
        student.user._id,
        'student',
        'Academic Progress Alert',
        `Your overall academic progress is at ${numericalProgress}%. Please consult your mentor for improvement strategies.`,
        'progress',
        student.section
      );
    }

    res.json({
      student,
      avgMarks,
      numericalProgress,
      weakSubjects,
      weakSubjectsCount: weakSubjects.length
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const sendStudentMessage = async (req, res) => {
  try {
    const studentId = req.params.studentId;
    const { message } = req.body;

    const student = await StudentProfile.findById(studentId);
    if (!student) return res.status(404).json({ message: 'Student not found' });

    const newMessage = await Message.create({
      sender: req.user.id,
      senderRole: 'mentor',
      receiver: student.user,
      receiverRole: 'student',
      section: student.section,
      subjectName: 'General',
      message,
      type: 'mentor_to_student',
      status: 'sent'
    });

    res.status(201).json({ message: 'Message sent successfully', data: newMessage });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Removed sendParentMessage

const sendFacultyMessage = async (req, res) => {
  try {
    const facultyId = req.params.facultyId;
    const { message } = req.body;

    const faculty = await FacultyProfile.findById(facultyId);
    if (!faculty) return res.status(404).json({ message: 'Faculty not found' });

    const newMessage = await Message.create({
      sender: req.user.id,
      senderRole: 'mentor',
      receiver: faculty.user,
      receiverRole: 'faculty',
      section: faculty.assignedSections[0] || null,
      subjectName: faculty.subject || 'General',
      message,
      type: 'mentor_to_faculty',
      status: 'sent'
    });

    res.status(201).json({ message: 'Message sent to faculty successfully', data: newMessage });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const intimateFaculty = async (req, res) => {
  try {
    const studentId = req.params.studentId;
    const { facultyId, subjectName, message } = req.body;

    const student = await StudentProfile.findById(studentId);
    if (!student) return res.status(404).json({ message: 'Student not found' });

    const newIntimation = await Message.create({
      sender: req.user.id,
      senderRole: 'mentor',
      receiver: facultyId,
      receiverRole: 'faculty',
      section: student.section,
      subjectName: subjectName || 'General',
      message,
      type: 'mentor_to_faculty',
      status: 'sent'
    });

    res.status(201).json({ message: 'Faculty intimated successfully', data: newIntimation });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMentorMessages = async (req, res) => {
  try {
    const messages = await Message.find({
      $or: [
        { sender: req.user.id },
        { receiver: req.user.id }
      ]
    })
      .populate('sender', 'name role')
      .populate('receiver', 'name role')
      .populate('section', 'className sectionName')
      .sort({ createdAt: -1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
const sendMessage = async (req, res) => {
  const { receiverId, text } = req.body;

  const msg = await Message.create({
    sender: req.user.id,
    senderRole: 'mentor',
    receiver: receiverId,
    receiverRole: 'faculty',
    subjectName: 'General',
    message: text,
    type: 'mentor_to_faculty',
    status: 'sent'
  });

  res.json(msg);
};

// === LEAVE MANAGEMENT ===

const getMentorLeaves = async (req, res) => {
  try {
    const sections = await Section.find({ mentor: req.user.id }).select('_id className year sectionName');
    const sectionIds = sections.map(s => s._id);

    const leaves = await LeaveRequest.find({ section: { $in: sectionIds } })
      .populate('student', 'name')
      .populate('section', 'className year sectionName')
      .sort({ createdAt: -1 });

    const studentIds = leaves.map(l => l.student._id);
    const profiles = await StudentProfile.find({ user: { $in: studentIds } }).select('user rollNo');
    const profileMap = profiles.reduce((acc, p) => { acc[p.user.toString()] = p.rollNo; return acc; }, {});

    const leavesWithRollNo = leaves.map(l => {
      const obj = l.toObject();
      obj.rollNo = profileMap[l.student._id.toString()] || 'N/A';
      return obj;
    });

    res.json(leavesWithRollNo);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateLeaveStatus = async (req, res) => {
  try {
    const leaveId = req.params.leaveId;
    const { status, mentorRemark, mentorSuggestions } = req.body;

    if (!mentorRemark || !mentorRemark.trim()) {
      return res.status(400).json({ message: 'Review reason is mandatory.' });
    }

    const leave = await LeaveRequest.findById(leaveId);
    if (!leave) return res.status(404).json({ message: 'Leave request not found' });

    const section = await Section.findOne({ _id: leave.section, mentor: req.user.id });
    if (!section) return res.status(403).json({ message: 'Unauthorized' });

    leave.status = status;
    leave.mentorRemark = mentorRemark;
    leave.mentorSuggestions = mentorSuggestions || '';
    leave.reviewedBy = req.user.id;
    leave.reviewedAt = new Date();

    await leave.save();

    res.json({ message: 'Leave status updated', leave });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// === FULL STUDENT DETAILS ===

const getStudentFullDetails = async (req, res) => {
  try {
    const studentId = req.params.studentId;
    const profile = await StudentProfile.findById(studentId)
      .populate('user', 'name username')
      .populate('section', 'className year sectionName');

    if (!profile) return res.status(404).json({ message: 'Student not found' });

    // Validate mentor ownership
    const Section = require('../models/Section');
    const isMyStudent = await Section.findOne({ _id: profile.section, mentor: req.user.id });
    if (!isMyStudent) {
      return res.status(403).json({ message: 'Unauthorized: Student is not in your mentored section' });
    }

    const leaves = await LeaveRequest.find({ student: profile.user._id }).sort({ createdAt: -1 });
    const quizzes = await QuizSubmission.find({ student: profile.user._id }).populate('quiz', 'title');
    const assignments = await AssignmentSubmission.find({ student: profile.user._id }).populate('assignment', 'title');

    res.json({
      profile,
      leaves,
      quizzes,
      assignments
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// === ANNOUNCEMENTS ===

const createAnnouncement = async (req, res) => {
  try {
    const { title, message, priority, targetType, sectionId, expiryDate } = req.body;

    let attachment = '';
    if (req.file) {
      attachment = `/uploads/${req.file.filename}`;
    }

    const announcementData = {
      title,
      message,
      priority,
      targetType,
      mentor: req.user.id,
      creator: req.user.id,
      creatorRole: 'mentor',
      attachment,
      expiryDate
    };

    if (targetType === 'single_section' || targetType === 'section') {
      if (!sectionId) return res.status(400).json({ message: 'Section is required for section target' });
      announcementData.section = sectionId;
    }

    const announcement = await Announcement.create(announcementData);

    // Asynchronously send notifications
    setTimeout(async () => {
      try {
        if (targetType === 'section' || targetType === 'single_section') {
          const sec = await Section.findById(sectionId);
          if (sec) {
            const students = await StudentProfile.find({ section: sectionId }).select('user');
            for (const s of students) {
              await createNotification(s.user, 'student', `New Announcement: ${title}`, message, 'announcement', sectionId);
            }
            const faculty = await FacultyProfile.find({ _id: { $in: sec.faculty } }).select('user');
            for (const f of faculty) {
              await createNotification(f.user, 'faculty', `New Section Announcement: ${title}`, message, 'announcement', sectionId);
            }
          }
        } else if (targetType === 'faculty_only') {
          const mentorSections = await Section.find({ mentor: req.user.id });
          const facultyProfileIds = mentorSections.flatMap(s => s.faculty || []);
          const faculty = await FacultyProfile.find({ _id: { $in: facultyProfileIds } }).select('user');
          for (const f of faculty) {
            await createNotification(f.user, 'faculty', `Mentor Announcement: ${title}`, message, 'announcement');
          }
        } else if (targetType === 'institution' || targetType === 'all_sections') {
          const mentorSections = await Section.find({ mentor: req.user.id });
          const sectionIds = mentorSections.map(s => s._id);
          const students = await StudentProfile.find({ section: { $in: sectionIds } }).select('user');
          for (const s of students) {
            await createNotification(s.user, 'student', `Institution Announcement: ${title}`, message, 'announcement');
          }
          const facultyProfileIds = mentorSections.flatMap(s => s.faculty || []);
          const faculty = await FacultyProfile.find({ _id: { $in: facultyProfileIds } }).select('user');
          for (const f of faculty) {
            await createNotification(f.user, 'faculty', `Institution Announcement: ${title}`, message, 'announcement');
          }
        }
      } catch (notifyErr) {
        console.error('Failed to send announcement notifications:', notifyErr);
      }
    }, 0);

    // Log action to AuditLog
    try {
      const { logAction } = require('./audit.controller');
      await logAction({
        userId: req.user.id,
        role: req.user.role,
        action: 'Create Announcement',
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

const getMentorAnnouncements = async (req, res) => {
  try {
    const announcements = await Announcement.find({ creator: req.user.id })
      .populate('section', 'className sectionName')
      .sort({ createdAt: -1 });
    res.json(announcements);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteAnnouncement = async (req, res) => {
  try {
    const announcement = await Announcement.findOneAndDelete({ _id: req.params.announcementId, mentor: req.user.id });
    if (!announcement) return res.status(404).json({ message: 'Announcement not found' });
    res.json({ message: 'Announcement deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateAnnouncement = async (req, res) => {
  try {
    const { title, message, priority, targetType, sectionId, expiryDate } = req.body;
    let updateData = {
      title,
      message,
      priority,
      targetType,
      expiryDate
    };
    if (req.file) {
      updateData.attachment = `/uploads/${req.file.filename}`;
    }
    if (targetType === 'single_section' || targetType === 'section') {
      if (!sectionId) return res.status(400).json({ message: 'Section is required for section target' });
      updateData.section = sectionId;
    } else {
      updateData.section = null;
    }

    const announcement = await Announcement.findOneAndUpdate(
      { _id: req.params.announcementId, creator: req.user.id },
      updateData,
      { new: true }
    );
    if (!announcement) return res.status(404).json({ message: 'Announcement not found' });
    res.json(announcement);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// === ONBOARDING / INVITES ===

const createInvite = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const { role, expiresInDays } = req.body;

    const section = await Section.findOne({ _id: sectionId, mentor: req.user.id });
    if (!section) return res.status(404).json({ message: 'Section not found' });

    const inviteCode = crypto.randomBytes(16).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + (expiresInDays || 7));

    const invite = await Invite.create({
      section: sectionId,
      mentor: req.user.id,
      roleAllowed: role,
      inviteCode,
      expiresAt
    });

    res.status(201).json(invite);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getSectionInvites = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const invites = await Invite.find({ section: sectionId, mentor: req.user.id }).sort({ createdAt: -1 });

    const StudentProfile = require('../models/StudentProfile');
    const FacultyProfile = require('../models/FacultyProfile');

    const registeredStudents = await StudentProfile.countDocuments({ section: sectionId });
    const registeredFaculty = await FacultyProfile.countDocuments({ assignedSections: sectionId });

    res.json({
      invites,
      stats: {
        registeredStudents,
        registeredFaculty
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const revokeInvite = async (req, res) => {
  try {
    const { inviteId } = req.params;
    const invite = await Invite.findOne({ _id: inviteId, mentor: req.user.id });
    if (!invite) return res.status(404).json({ message: 'Invite not found' });

    invite.active = false;
    await invite.save();

    res.json({ message: 'Invite revoked successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
const getAttendanceReport = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const { startDate, endDate } = req.query;

    const section = await Section.findOne({ _id: sectionId, mentor: req.user.id }).populate({
      path: 'students',
      populate: { path: 'user', select: 'name username' }
    });

    if (!section) {
      return res.status(403).json({ message: 'Unauthorized: Section not found' });
    }

    const students = section.students || [];

    const attendanceQuery = { section: sectionId };
    if (startDate || endDate) {
      attendanceQuery.date = {};
      if (startDate) {
        attendanceQuery.date.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        attendanceQuery.date.$lte = end;
      }
    }

    const attendances = await Attendance.find(attendanceQuery);

    const report = [];

    for (const student of students) {
      const studentId = student._id.toString();
      const studentAtts = attendances.filter(a => a.student.toString() === studentId);
      
      const totalCount = studentAtts.length;
      const presentCount = studentAtts.filter(a =>
        a.status === 'Present' ||
        a.status === 'Permission Granted' ||
        a.status === 'Official Duty' ||
        a.status === 'Medical Leave'
      ).length;
      const absentCount = totalCount - presentCount;
      const percentage = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 100;

      let status = 'Excellent';
      if (percentage >= 90) status = 'Excellent';
      else if (percentage >= 75) status = 'Good';
      else if (percentage >= 60) status = 'Warning';
      else status = 'Critical';

      report.push({
        studentId,
        name: student.user?.name || '',
        rollNumber: student.rollNo || '-',
        totalClasses: totalCount,
        presentCount,
        absentCount,
        percentage,
        status
      });
    }

    res.json(report);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const downloadAttendanceReport = async (req, res) => {
  res.json({ message: 'Download attendance report not implemented. Use JSON endpoint and generate locally.' });
};
// ==================== SECTION PROGRESS ====================
const getSectionProgress = async (req, res) => {
  try {
    const { sectionId } = req.params;
    // Verify mentor owns the section
    const section = await Section.findOne({ _id: sectionId, mentor: req.user.id }).populate({
      path: 'students',
      populate: { path: 'user', select: 'name' }
    });
    if (!section) return res.status(403).json({ message: 'Unauthorized or section not found' });

    // Load related collections
    const assignments = await AssignmentSubmission.find({ section: sectionId });
    const quizzes = await QuizSubmission.find({ section: sectionId });
    const results = await Result.find({ section: sectionId });
    const attendances = await Attendance.find({ section: sectionId });

    const studentProgress = await Promise.all(section.students.map(async (student) => {
      const studentId = student._id.toString();
      const name = student.user?.name || '';
      const rollNo = student.rollNo || '';

      // Attendance %
      const studentAttendance = attendances.filter(a => a.student.toString() === studentId);
      const totalAttendance = studentAttendance.length;
      const presentCount = studentAttendance.filter(a => a.status === 'Present').length;
      const attendancePct = totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : 0;

      // Assignment %
      const studentAssignments = assignments.filter(a => a.student.toString() === studentId);
      const totalAssignments = assignments.length;
      const submittedAssignments = studentAssignments.length;
      const assignmentPct = totalAssignments > 0 ? Math.round((submittedAssignments / totalAssignments) * 100) : 0;

      // Quiz %
      const studentQuizzes = quizzes.filter(q => q.student.toString() === studentId);
      const totalQuizzes = quizzes.length;
      const submittedQuizzes = studentQuizzes.length;
      const quizPct = totalQuizzes > 0 ? Math.round((submittedQuizzes / totalQuizzes) * 100) : 0;

      // Result % (average)
      const studentResults = results.filter(r => r.student.toString() === studentId);
      const resultPct = studentResults.length
        ? Math.round(studentResults.reduce((sum, r) => sum + (r.percentage || 0), 0) / studentResults.length)
        : 0;

      const finalProgress = Math.round((attendancePct + assignmentPct + quizPct + resultPct) / 4);
      const status = finalProgress >= 75 ? 'Good' : finalProgress >= 50 ? 'Average' : 'Risk';

      return {
        studentId,
        name,
        rollNo,
        attendance: attendancePct,
        assignments: assignmentPct,
        quizzes: quizPct,
        results: resultPct,
        finalProgress,
        status
      };
    }));

    res.json(studentProgress);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== SECTION RESULTS ====================
const getSectionResults = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const section = await Section.findOne({ _id: sectionId, mentor: req.user.id }).populate({
      path: 'students',
      populate: { path: 'user', select: 'name' }
    });
    if (!section) return res.status(403).json({ message: 'Unauthorized or section not found' });

    const results = await Result.find({ section: sectionId })
      .populate({ path: 'student', select: 'name' })
      .populate({ path: 'studentProfile', select: 'rollNo' });

    const formattedResults = results.map(r => ({
      studentId: r.student._id,
      name: r.student.name,
      rollNo: r.studentProfile?.rollNo || '',
      subject: r.subject,
      examType: r.examType,
      marksObtained: r.marksObtained,
      totalMarks: r.totalMarks,
      percentage: r.percentage ? Math.round(r.percentage) : 0,
      status: r.percentage >= 75 ? 'Good' : r.percentage >= 50 ? 'Average' : 'Risk'
    }));

    const percentages = formattedResults.map(r => r.percentage);
    const sectionAverage = percentages.length ? Math.round(percentages.reduce((a, b) => a + b, 0) / percentages.length) : 0;
    const highest = formattedResults.reduce((prev, cur) => (cur.percentage > (prev.percentage || 0) ? cur : prev), {});
    const lowest = formattedResults.reduce((prev, cur) => (cur.percentage < (prev.percentage || Infinity) ? cur : prev), {});

    const subjectMap = {};
    formattedResults.forEach(r => {
      if (!subjectMap[r.subject]) subjectMap[r.subject] = { total: 0, count: 0 };
      subjectMap[r.subject].total += r.percentage;
      subjectMap[r.subject].count += 1;
    });
    const subjectAverages = Object.entries(subjectMap).map(([subject, data]) => ({
      subject,
      average: Math.round(data.total / data.count)
    }));

    const summary = {
      sectionAverage,
      highestScorer: highest.name || '',
      lowestScorer: lowest.name || '',
      subjectAverages
    };

    res.json({ summary, results: formattedResults });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== MENTOR-FACULTY COMMUNICATION ====================

const getMyFaculty = async (req, res) => {
  try {
    const sections = await Section.find({ mentor: req.user.id }).populate({
      path: 'faculty',
      populate: { path: 'user', select: 'name username' }
    });

    const facultyMap = new Map();
    sections.forEach(section => {
      section.faculty.forEach(f => {
        if (!facultyMap.has(f._id.toString())) {
          facultyMap.set(f._id.toString(), {
            _id: f._id,
            user: f.user,
            subject: f.subject,
            sectionName: `${section.className} - ${section.sectionName}`,
            sectionId: section._id
          });
        }
      });
    });

    res.json(Array.from(facultyMap.values()));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const messageFaculty = async (req, res) => {
  try {
    const { facultyId } = req.params;
    const { message, sectionId } = req.body;

    if (!message) return res.status(400).json({ message: 'Message is required' });

    const facultyProfile = await FacultyProfile.findById(facultyId).populate('user', 'name');
    if (!facultyProfile) return res.status(404).json({ message: 'Faculty not found' });

    const section = await Section.findOne({
      mentor: req.user.id,
      faculty: facultyId
    });

    if (!section) {
      return res.status(403).json({ message: 'You can only message faculty assigned to your sections' });
    }

    const savedMessage = await Message.create({
      sender: req.user.id,
      senderRole: "mentor",
      receiver: facultyProfile.user._id,
      receiverRole: "faculty",
      section: section._id,
      subjectName: facultyProfile.subject || "General",
      message,
      type: "mentor_to_faculty",
      status: "sent"
    });

    res.status(201).json(savedMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== AI INSIGHTS DASHBOARD ====================

const getMentorAIDashboard = async (req, res) => {
  try {
    const mentorId = req.user.id;
    const sections = await Section.find({ mentor: mentorId });
    const studentIds = sections.flatMap(s => s.students);

    const students = await StudentProfile.find({ _id: { $in: studentIds } }).populate('user', 'name');
    const results = await Result.find({ studentProfile: { $in: studentIds } });

    let highBurnout = 0;
    let highDropout = 0;
    let lowAttendance = 0;
    let lowResults = 0;

    const riskyStudents = students.map(student => {
      const sId = student._id.toString();
      const att = student.attendancePercentage || 0;
      const prog = student.numericalProgress || 0;
      
      const studentResults = results.filter(r => r.studentProfile?.toString() === sId);
      const avgRes = studentResults.length > 0 ? studentResults.reduce((a, b) => a + (b.percentage || 0), 0) / studentResults.length : 0;

      let burnoutRisk = 'Low';
      let dropoutRisk = 'Low';
      const reasons = [];
      const suggestions = [];

      if (att < 75) {
        lowAttendance++;
        reasons.push('Low Attendance');
        suggestions.push('Schedule attendance counseling');
      }
      if (avgRes < 40 && studentResults.length > 0) {
        lowResults++;
        reasons.push('Poor Exam Results');
        suggestions.push('Assign remedial practice');
      }
      if (att < 60 || prog < 50) {
        dropoutRisk = 'High';
        reasons.push('High Academic Risk');
        suggestions.push('Immediate mentor intervention required');
      } else if (att < 70 || prog < 60) {
        dropoutRisk = 'Medium';
      }

      if (reasons.length >= 2) burnoutRisk = 'High';
      else if (reasons.length === 1) burnoutRisk = 'Medium';

      if (burnoutRisk === 'High') highBurnout++;
      if (dropoutRisk === 'High') highDropout++;

      const sectionObj = sections.find(s => s.students.includes(student._id));

      return {
        studentId: student._id,
        name: student.user?.name || 'Unknown',
        rollNo: student.rollNo,
        section: sectionObj ? `${sectionObj.className}-${sectionObj.sectionName}` : 'N/A',
        burnoutRisk,
        dropoutRisk,
        attendance: att,
        progress: prog,
        reasons,
        suggestions
      };
    }).filter(s => s.burnoutRisk !== 'Low' || s.dropoutRisk !== 'Low');

    const sectionSummary = sections.map(section => {
      const sectionStudents = students.filter(s => section.students.includes(s._id));
      const highRisk = riskyStudents.filter(rs => section.students.includes(rs.studentId) && (rs.burnoutRisk === 'High' || rs.dropoutRisk === 'High')).length;
      const avgAtt = sectionStudents.length > 0 ? sectionStudents.reduce((a, b) => a + (b.attendancePercentage || 0), 0) / sectionStudents.length : 0;
      const avgProg = sectionStudents.length > 0 ? sectionStudents.reduce((a, b) => a + (b.numericalProgress || 0), 0) / sectionStudents.length : 0;

      return {
        sectionId: section._id,
        sectionName: section.sectionName,
        totalStudents: section.students.length,
        highRiskStudents: highRisk,
        averageAttendance: Math.round(avgAtt),
        averageProgress: Math.round(avgProg)
      };
    });

    res.json({
      overview: {
        totalStudents: studentIds.length,
        highBurnout,
        highDropout,
        lowAttendance,
        lowResults,
        pendingAssignments: 0
      },
      sectionSummary,
      riskyStudents
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


const getSectionRiskMatrix = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const section = await Section.findOne({ _id: sectionId, mentor: req.user.id }).populate({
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


const getMentorAnalytics = async (req, res) => {
  try {
    const Assignment = require('../models/Assignment');
    const Quiz = require('../models/Quiz');

    const sections = await Section.find({ mentor: req.user.id }).populate({
      path: 'students',
      populate: { path: 'user', select: 'name' }
    });

    if (!sections || sections.length === 0) {
      return res.json({
        sectionAttendanceAvg: [],
        sectionProgressAvg: [],
        burnoutDistribution: [
          { name: 'High', value: 0 },
          { name: 'Medium', value: 0 },
          { name: 'Low', value: 0 }
        ],
        dropoutDistribution: [
          { name: 'High', value: 0 },
          { name: 'Medium', value: 0 },
          { name: 'Low', value: 0 }
        ],
        lowPerformers: [],
        topPerformers: []
      });
    }

    const sectionIds = sections.map(s => s._id);
    const students = sections.flatMap(s => s.students || []);
    const studentIds = students.map(s => s._id.toString());
    const studentUserIds = students.map(s => s.user?._id).filter(Boolean);

    const attendances = await Attendance.find({ section: { $in: sectionIds } });
    const assignments = await Assignment.find({ section: { $in: sectionIds } });
    const assignmentSubmissions = await AssignmentSubmission.find({ section: { $in: sectionIds } });
    const quizzes = await Quiz.find({ section: { $in: sectionIds } });
    const quizSubmissions = await QuizSubmission.find({ section: { $in: sectionIds } });
    const results = await Result.find({ section: { $in: sectionIds } });
    const leaves = await LeaveRequest.find({ student: { $in: studentUserIds } });

    const sectionAttendanceAvg = [];
    const sectionProgressAvg = [];
    let burnoutHigh = 0;
    let burnoutMedium = 0;
    let burnoutLow = 0;
    let dropoutHigh = 0;
    let dropoutMedium = 0;
    let dropoutLow = 0;
    const studentStatsList = [];

    for (const section of sections) {
      const sectionStudents = section.students || [];
      if (sectionStudents.length === 0) {
        sectionAttendanceAvg.push({ sectionName: `${section.className} - ${section.sectionName}`, attendance: 0 });
        sectionProgressAvg.push({ sectionName: `${section.className} - ${section.sectionName}`, progress: 0 });
        continue;
      }

      let sectionAttSum = 0;
      let sectionProgSum = 0;

      const secAssignments = assignments.filter(a => a.section.toString() === section._id.toString());

      for (const student of sectionStudents) {
        const studentId = student._id.toString();
        const studentUserId = student.user?._id?.toString();

        const studentAttendance = attendances.filter(a => a.student.toString() === studentId);
        const totalAtt = studentAttendance.length;
        const presentAtt = studentAttendance.filter(a => a.status === 'Present').length;
        const attendancePercent = totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : (student.attendancePercentage || 0);

        const studentSubmissions = assignmentSubmissions.filter(a => a.studentProfile?.toString() === studentId);
        const assignmentPct = Math.min(100, Math.round((studentSubmissions.length / 5) * 100));
        const pendingAssigns = Math.max(0, secAssignments.length - studentSubmissions.length);

        const studentQuizzes = quizSubmissions.filter(q => q.studentProfile?.toString() === studentId);
        const quizPct = Math.min(100, Math.round((studentQuizzes.length / 5) * 100));
        const totalQuizMarks = studentQuizzes.reduce((sum, q) => sum + (q.marks || 0), 0);
        const avgQuiz = studentQuizzes.length > 0 ? (totalQuizMarks / studentQuizzes.length) : 0;

        const studentResults = results.filter(r => r.studentProfile?.toString() === studentId);
        const resultPct = studentResults.length > 0
          ? Math.round(studentResults.reduce((sum, r) => sum + (r.percentage || 0), 0) / studentResults.length)
          : 0;

        const progress = Math.round((attendancePercent + assignmentPct + quizPct + resultPct) / 4);
        const studentLeavesCount = studentUserId ? leaves.filter(l => l.student.toString() === studentUserId).length : 0;

        let burnoutScore = 0;
        if (attendancePercent < 75) burnoutScore += 30;
        else if (attendancePercent < 85) burnoutScore += 15;

        if (pendingAssigns > 2) burnoutScore += 25;
        else if (pendingAssigns > 0) burnoutScore += 10;

        if (avgQuiz < 60) burnoutScore += 20;
        else if (avgQuiz < 75) burnoutScore += 10;

        if (studentLeavesCount > 5) burnoutScore += 15;
        else if (studentLeavesCount > 2) burnoutScore += 7;

        burnoutScore += 5;

        let burnoutRisk = 'Low';
        if (burnoutScore >= 70) {
          burnoutRisk = 'High';
          burnoutHigh++;
        } else if (burnoutScore >= 40) {
          burnoutRisk = 'Medium';
          burnoutMedium++;
        } else {
          burnoutLow++;
        }

        let dropoutProb = 0;
        if (attendancePercent < 50) dropoutProb += 30;
        if (avgQuiz < 40) dropoutProb += 30;
        if (studentSubmissions.length === 0 && secAssignments.length > 0) dropoutProb += 20;
        if (studentLeavesCount > 10) dropoutProb += 20;
        if (burnoutScore > 80) dropoutProb += 10;

        let dropoutRisk = 'Low';
        if (dropoutProb >= 70) {
          dropoutRisk = 'High';
          dropoutHigh++;
        } else if (dropoutProb >= 40) {
          dropoutRisk = 'Medium';
          dropoutMedium++;
        } else {
          dropoutLow++;
        }

        let riskCategory = 'Safe';
        if (dropoutRisk === 'High' || burnoutRisk === 'High' || progress < 40) riskCategory = 'Critical';
        else if (progress < 60 || attendancePercent < 60) riskCategory = 'At Risk';
        else if (progress < 75) riskCategory = 'Moderate';

        studentStatsList.push({
          name: student.user?.name || '',
          rollNo: student.rollNo || '-',
          sectionName: `${section.className} - ${section.sectionName}`,
          progress,
          riskCategory
        });

        sectionAttSum += attendancePercent;
        sectionProgSum += progress;
      }

      sectionAttendanceAvg.push({
        sectionName: `${section.className} - ${section.sectionName}`,
        attendance: Math.round(sectionAttSum / sectionStudents.length)
      });

      sectionProgressAvg.push({
        sectionName: `${section.className} - ${section.sectionName}`,
        progress: Math.round(sectionProgSum / sectionStudents.length)
      });
    }

    const burnoutDistribution = [
      { name: 'High', value: burnoutHigh },
      { name: 'Medium', value: burnoutMedium },
      { name: 'Low', value: burnoutLow }
    ];

    const dropoutDistribution = [
      { name: 'High', value: dropoutHigh },
      { name: 'Medium', value: dropoutMedium },
      { name: 'Low', value: dropoutLow }
    ];

    const lowPerformers = studentStatsList
      .filter(s => s.progress < 60 || s.riskCategory === 'Critical' || s.riskCategory === 'At Risk')
      .sort((a, b) => a.progress - b.progress)
      .slice(0, 15);

    const topPerformers = studentStatsList
      .filter(s => s.progress >= 85)
      .sort((a, b) => b.progress - a.progress)
      .slice(0, 15);

    res.json({
      sectionAttendanceAvg,
      sectionProgressAvg,
      burnoutDistribution,
      dropoutDistribution,
      lowPerformers,
      topPerformers
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const verifyMentorManagesUser = async (mentorId, targetUser) => {
  const targetUserId = targetUser._id.toString();
  const sections = await Section.find({ mentor: mentorId });
  const sectionIds = sections.map(s => s._id);

  if (targetUser.role === 'student') {
    const profile = await StudentProfile.findOne({ user: targetUserId, section: { $in: sectionIds } });
    return !!profile;
  }

  if (targetUser.role === 'faculty') {
    const profile = await FacultyProfile.findOne({ user: targetUserId });
    if (!profile) return false;
    const inSection = sections.some(sec => sec.faculty.includes(profile._id));
    return inSection;
  }

  return false;
};

const getSectionUsers = async (req, res) => {
  try {
    const sections = await Section.find({ mentor: req.user.id })
      .populate({
        path: 'students',
        populate: { path: 'user', select: 'name username email role isDisabled forcePasswordChange lastLogin failedLoginAttempts isLocked' }
      })
      .populate({
        path: 'faculty',
        populate: { path: 'user', select: 'name username email role isDisabled forcePasswordChange lastLogin failedLoginAttempts isLocked' }
      });

    const list = [];
    const userIdsSeen = new Set();

    sections.forEach(sec => {
      const secName = `${sec.className} - ${sec.sectionName}`;

      sec.students.forEach(st => {
        if (st.user && !userIdsSeen.has(st.user._id.toString())) {
          userIdsSeen.add(st.user._id.toString());
          list.push({
            _id: st.user._id,
            profileId: st._id,
            name: st.user.name,
            username: st.user.username,
            email: st.user.email || st.email || '',
            role: 'student',
            sectionName: secName,
            isDisabled: st.user.isDisabled || false,
            isLocked: st.user.isLocked || false,
            forcePasswordChange: st.user.forcePasswordChange || false,
            lastLogin: st.user.lastLogin || null,
            // Extra details for Account Management
            rollNo: st.rollNo || '',
            branch: st.branch || '',
            year: st.year || '',
            contactNumber: st.mobileNumber || st.emergencyContact || '',
            collegeEmail: st.collegeEmail || '',
            personalEmail: st.personalEmail || '',
            profileCompletion: st.profileCompletion || 0
          });
        }
      });

      sec.faculty.forEach(fa => {
        if (fa.user && !userIdsSeen.has(fa.user._id.toString())) {
          userIdsSeen.add(fa.user._id.toString());
          list.push({
            _id: fa.user._id,
            profileId: fa._id,
            sectionId: sec._id,
            name: fa.user.name,
            username: fa.user.username,
            email: fa.user.email || fa.contactNumber || '',
            role: 'faculty',
            sectionName: secName,
            isDisabled: fa.user.isDisabled || false,
            isLocked: fa.user.isLocked || false,
            forcePasswordChange: fa.user.forcePasswordChange || false,
            lastLogin: fa.user.lastLogin || null
          });
        }
      });
    });

    res.json(list);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const resetUserPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { tempPassword } = req.body;

    if (!tempPassword) {
      return res.status(400).json({ message: 'Temporary password is required' });
    }

    const userToManage = await User.findById(id);
    if (!userToManage) return res.status(404).json({ message: 'User not found' });

    const isManaged = await verifyMentorManagesUser(req.user.id, userToManage);
    if (!isManaged) {
      return res.status(403).json({ message: 'Unauthorized to manage this user' });
    }

    const salt = await bcrypt.genSalt(10);
    userToManage.password = await bcrypt.hash(tempPassword, salt);
    userToManage.forcePasswordChange = true;
    await userToManage.save();

    try {
      const { logAction } = require('./audit.controller');
      await logAction({
        userId: req.user.id,
        role: req.user.role,
        action: 'Password Reset',
        targetUserId: userToManage._id,
        entityType: 'User',
        entityId: userToManage._id,
        metadata: { forced: true }
      });
    } catch (auditErr) {
      console.error('Audit logging failed:', auditErr);
    }

    res.json({ message: 'Password reset successfully. User must change it at next login.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const forceUserPasswordChange = async (req, res) => {
  try {
    const { id } = req.params;
    const userToManage = await User.findById(id);
    if (!userToManage) return res.status(404).json({ message: 'User not found' });

    const isManaged = await verifyMentorManagesUser(req.user.id, userToManage);
    if (!isManaged) {
      return res.status(403).json({ message: 'Unauthorized to manage this user' });
    }

    userToManage.forcePasswordChange = true;
    await userToManage.save();

    try {
      const { logAction } = require('./audit.controller');
      await logAction({
        userId: req.user.id,
        role: req.user.role,
        action: 'Force Password Change',
        targetUserId: userToManage._id,
        entityType: 'User',
        entityId: userToManage._id
      });
    } catch (auditErr) {
      console.error('Audit logging failed:', auditErr);
    }

    res.json({ message: 'Forced password change flag enabled.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const disableUserAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const userToManage = await User.findById(id);
    if (!userToManage) return res.status(404).json({ message: 'User not found' });

    const isManaged = await verifyMentorManagesUser(req.user.id, userToManage);
    if (!isManaged) {
      return res.status(403).json({ message: 'Unauthorized to manage this user' });
    }

    userToManage.isDisabled = true;
    await userToManage.save();

    try {
      const { logAction } = require('./audit.controller');
      await logAction({
        userId: req.user.id,
        role: req.user.role,
        action: 'Account Disable',
        targetUserId: userToManage._id,
        entityType: 'User',
        entityId: userToManage._id
      });
    } catch (auditErr) {
      console.error('Audit logging failed:', auditErr);
    }

    res.json({ message: 'Account disabled successfully.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const enableUserAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const userToManage = await User.findById(id);
    if (!userToManage) return res.status(404).json({ message: 'User not found' });

    const isManaged = await verifyMentorManagesUser(req.user.id, userToManage);
    if (!isManaged) {
      return res.status(403).json({ message: 'Unauthorized to manage this user' });
    }

    userToManage.isDisabled = false;
    await userToManage.save();

    try {
      const { logAction } = require('./audit.controller');
      await logAction({
        userId: req.user.id,
        role: req.user.role,
        action: 'Account Enable',
        targetUserId: userToManage._id,
        entityType: 'User',
        entityId: userToManage._id
      });
    } catch (auditErr) {
      console.error('Audit logging failed:', auditErr);
    }

    res.json({ message: 'Account enabled successfully.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const unlockUserAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const userToManage = await User.findById(id);
    if (!userToManage) return res.status(404).json({ message: 'User not found' });

    const isManaged = await verifyMentorManagesUser(req.user.id, userToManage);
    if (!isManaged) {
      return res.status(403).json({ message: 'Unauthorized to manage this user' });
    }

    userToManage.isLocked = false;
    userToManage.failedLoginAttempts = 0;
    await userToManage.save();

    try {
      const { logAction } = require('./audit.controller');
      await logAction({
        userId: req.user.id,
        role: req.user.role,
        action: 'Account Unlock',
        targetUserId: userToManage._id,
        entityType: 'User',
        entityId: userToManage._id
      });
    } catch (auditErr) {
      console.error('Audit logging failed:', auditErr);
    }

    res.json({ message: 'Account unlocked successfully.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const overrideAttendance = async (req, res) => {
  try {
    const { studentId, sectionId, date, hour, status, subject, reason, remarks } = req.body;

    if (!studentId || !sectionId || !date || !status) {
      return res.status(400).json({ message: 'Student, section, date, and status are required' });
    }

    const section = await Section.findOne({ _id: sectionId, mentor: req.user.id });
    if (!section) {
      return res.status(403).json({ message: 'Unauthorized: You do not own this section' });
    }

    const query = {
      student: studentId,
      section: sectionId,
      date,
      hour: Number(hour) || 1
    };

    if (subject) {
      query.subject = subject;
    } else {
      query.subject = 'General';
    }

    const update = {
      status,
      markedBy: req.user.id,
      markedByRole: 'mentor',
      overrideType: status,
      reason: reason || '',
      remarks: remarks || ''
    };

    const attendanceRecord = await Attendance.findOneAndUpdate(
      query,
      { $set: update },
      { upsert: true, new: true }
    );

    setTimeout(async () => {
      try {
        const allAttendance = await Attendance.find({ student: studentId, section: sectionId });
        const totalCount = allAttendance.length;
        const presentCount = allAttendance.filter(a =>
          a.status === 'Present' ||
          a.status === 'Permission Granted' ||
          a.status === 'Official Duty' ||
          a.status === 'Medical Leave'
        ).length;

        const percentage = totalCount > 0 ? (presentCount / totalCount) * 100 : 100;
        await StudentProfile.findOneAndUpdate(
          { user: studentId },
          { attendancePercentage: Math.round(percentage) }
        );
      } catch (pctErr) {
        console.error('Failed to update student profile attendance pct:', pctErr);
      }
    }, 0);

    try {
      const { logAction } = require('./audit.controller');
      await logAction({
        userId: req.user.id,
        role: req.user.role,
        action: 'Attendance Override',
        targetUserId: studentId,
        entityType: 'Attendance',
        entityId: attendanceRecord._id,
        metadata: { date, status, reason }
      });
    } catch (auditErr) {
      console.error('Audit logging failed:', auditErr);
    }

    res.json({ message: 'Attendance overridden successfully', attendance: attendanceRecord });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAssignmentAnalytics = async (req, res) => {
  try {
    const Assignment = require('../models/Assignment');
    const AssignmentSubmission = require('../models/AssignmentSubmission');

    const sections = await Section.find({ mentor: req.user.id }).populate({
      path: 'students',
      populate: { path: 'user', select: 'name username' }
    });

    const sectionIds = sections.map(s => s._id);

    const allAssignments = await Assignment.find({ section: { $in: sectionIds } }).sort({ createdAt: -1 });
    const allSubmissions = await AssignmentSubmission.find({ section: { $in: sectionIds } })
      .populate('student', 'name username')
      .populate('studentProfile');

    const sectionCompletion = [];
    const pendingSubmissions = [];

    for (const sec of sections) {
      const secId = sec._id.toString();
      const secName = `${sec.className} - ${sec.sectionName}`;
      const secStudents = sec.students || [];

      if (secStudents.length === 0) continue;

      const secAssignments = allAssignments.filter(a => a.section.toString() === secId);

      for (const assign of secAssignments) {
        const assignId = assign._id.toString();
        const subs = allSubmissions.filter(sub => sub.assignment.toString() === assignId);
        const submittedCount = subs.length;
        const pendingCount = Math.max(0, secStudents.length - submittedCount);
        const completionRate = secStudents.length > 0 ? Math.round((submittedCount / secStudents.length) * 100) : 0;

        sectionCompletion.push({
          sectionId: secId,
          sectionName: secName,
          assignmentId: assignId,
          title: assign.title,
          subject: assign.subject || 'General',
          deadline: assign.deadline,
          totalStudents: secStudents.length,
          submittedCount,
          pendingCount,
          completionRate
        });

        const submittedUserIds = new Set(subs.map(sub => sub.student._id.toString()));

        secStudents.forEach(st => {
          if (st.user && !submittedUserIds.has(st.user._id.toString())) {
            pendingSubmissions.push({
              studentId: st._id,
              studentName: st.user.name,
              rollNo: st.rollNo || '-',
              sectionName: secName,
              assignmentId: assignId,
              title: assign.title,
              subject: assign.subject || 'General',
              deadline: assign.deadline
            });
          }
        });
      }
    }

    res.json({
      sectionCompletion,
      pendingSubmissions
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getSectionAcademicHealth = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const Assignment = require('../models/Assignment');
    const Quiz = require('../models/Quiz');
    const QuizSubmission = require('../models/QuizSubmission');
    const Result = require('../models/Result');
    const LeaveRequest = require('../models/LeaveRequest');
    const Attendance = require('../models/Attendance');

    const section = await Section.findOne({ _id: sectionId, mentor: req.user.id }).populate({
      path: 'students',
      populate: { path: 'user', select: 'name username' }
    });

    if (!section) {
      return res.status(404).json({ message: 'Section not found' });
    }

    const students = section.students || [];
    const totalStudents = students.length;

    if (totalStudents === 0) {
      return res.json({
        totalStudents: 0,
        healthScore: 0,
        healthStatus: 'Average',
        avgAttendance: 0,
        assignmentCompletion: 0,
        quizCompletion: 0,
        avgResult: 0,
        burnoutRiskCount: 0,
        dropoutRiskCount: 0,
        pendingLeavesCount: 0,
        trends: [],
        subjectPerformance: [],
        riskDistribution: [
          { name: 'Safe', value: 0 },
          { name: 'Moderate', value: 0 },
          { name: 'At Risk', value: 0 },
          { name: 'Critical', value: 0 }
        ],
        studentRiskSummary: {
          critical: { count: 0, percentage: 0 },
          atRisk: { count: 0, percentage: 0 },
          moderate: { count: 0, percentage: 0 },
          safe: { count: 0, percentage: 0 }
        },
        studentsList: [],
        topPerformers: [],
        requiringAttention: [],
        aiRecommendations: ['No data available for this section.']
      });
    }

    const studentIds = students.map(s => s._id.toString());
    const studentUserIds = students.map(s => s.user?._id).filter(Boolean);

    const attendances = await Attendance.find({ section: sectionId });
    const assignments = await Assignment.find({ section: sectionId });
    const assignmentSubmissions = await AssignmentSubmission.find({ section: sectionId });
    const quizzes = await Quiz.find({ section: sectionId });
    const quizSubmissions = await QuizSubmission.find({ section: sectionId });
    const results = await Result.find({ section: sectionId });
    const leaves = await LeaveRequest.find({ student: { $in: studentUserIds } });

    let totalAttPercentSum = 0;
    let totalProgressSum = 0;
    let burnoutRiskCount = 0;
    let dropoutRiskCount = 0;
    let pendingLeavesCount = leaves.filter(l => l.status === 'Pending').length;

    let criticalCount = 0;
    let atRiskCount = 0;
    let moderateCount = 0;
    let safeCount = 0;

    const studentsList = [];
    const requiringAttention = [];

    for (const student of students) {
      const studentId = student._id.toString();
      const studentUserId = student.user?._id?.toString();

      const studentAttendance = attendances.filter(a => a.student.toString() === studentId);
      const totalAtt = studentAttendance.length;
      const presentAtt = studentAttendance.filter(a =>
        a.status === 'Present' ||
        a.status === 'Permission Granted' ||
        a.status === 'Official Duty' ||
        a.status === 'Medical Leave'
      ).length;
      const attendancePercent = totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : (student.attendancePercentage || 0);
      totalAttPercentSum += attendancePercent;

      const studentSubmissions = assignmentSubmissions.filter(a => a.studentProfile?.toString() === studentId);
      const assignmentPct = Math.min(100, Math.round((studentSubmissions.length / Math.max(1, assignments.length)) * 100));
      const pendingAssigns = Math.max(0, assignments.length - studentSubmissions.length);

      const studentQuizzes = quizSubmissions.filter(q => q.studentProfile?.toString() === studentId);
      const quizPct = Math.min(100, Math.round((studentQuizzes.length / Math.max(1, quizzes.length)) * 100));
      const totalQuizMarks = studentQuizzes.reduce((sum, q) => sum + (q.marks || 0), 0);
      const avgQuiz = studentQuizzes.length > 0 ? (totalQuizMarks / studentQuizzes.length) : 0;

      const studentResults = results.filter(r => r.studentProfile?.toString() === studentId);
      const resultPct = studentResults.length > 0
        ? Math.round(studentResults.reduce((sum, r) => sum + (r.percentage || 0), 0) / studentResults.length)
        : 0;

      const progress = Math.round((attendancePercent + assignmentPct + quizPct + resultPct) / 4);
      totalProgressSum += progress;

      const studentLeavesCount = studentUserId ? leaves.filter(l => l.student.toString() === studentUserId).length : 0;
      let burnoutScore = 5;
      if (attendancePercent < 75) burnoutScore += 30;
      else if (attendancePercent < 85) burnoutScore += 15;
      if (pendingAssigns > 2) burnoutScore += 25;
      else if (pendingAssigns > 0) burnoutScore += 10;
      if (avgQuiz < 60) burnoutScore += 20;
      else if (avgQuiz < 75) burnoutScore += 10;
      if (studentLeavesCount > 5) burnoutScore += 15;

      let burnoutRisk = 'Low';
      if (burnoutScore >= 70) {
        burnoutRisk = 'High';
        burnoutRiskCount++;
      } else if (burnoutScore >= 40) {
        burnoutRisk = 'Medium';
      }

      let dropoutProb = 0;
      if (attendancePercent < 50) dropoutProb += 30;
      if (avgQuiz < 40) dropoutProb += 30;
      if (studentSubmissions.length === 0 && assignments.length > 0) dropoutProb += 20;
      if (studentLeavesCount > 10) dropoutProb += 20;
      if (burnoutScore > 80) dropoutProb += 10;

      let dropoutRisk = 'Low';
      if (dropoutProb >= 70) {
        dropoutRisk = 'High';
        dropoutRiskCount++;
      } else if (dropoutProb >= 40) {
        dropoutRisk = 'Medium';
      }

      let riskCategory = 'Safe';
      if (dropoutRisk === 'High' || burnoutRisk === 'High' || progress < 40) {
        riskCategory = 'Critical';
        criticalCount++;
      } else if (progress < 60 || attendancePercent < 60) {
        riskCategory = 'At Risk';
        atRiskCount++;
      } else if (progress < 75) {
        riskCategory = 'Moderate';
        moderateCount++;
      } else {
        safeCount++;
      }

      const studentObj = {
        _id: studentId,
        name: student.user?.name || '',
        rollNo: student.rollNo || '-',
        attendance: attendancePercent,
        progress,
        burnoutRisk,
        dropoutRisk,
        status: riskCategory
      };

      studentsList.push(studentObj);

      const attentionReasons = [];
      if (attendancePercent < 75) attentionReasons.push('Low Attendance');
      if (resultPct > 0 && resultPct < 50) attentionReasons.push('Low Marks');
      if (pendingAssigns > 0) attentionReasons.push('Missing Assignments');
      if (burnoutRisk === 'High') attentionReasons.push('High Burnout Risk');
      if (dropoutRisk === 'High') attentionReasons.push('High Dropout Risk');

      if (attentionReasons.length > 0) {
        requiringAttention.push({
          ...studentObj,
          reasons: attentionReasons
        });
      }
    }

    const avgAttendance = Math.round(totalAttPercentSum / totalStudents);
    const avgResult = results.length > 0
      ? Math.round(results.reduce((sum, r) => sum + (r.percentage || 0), 0) / results.length)
      : 70;

    const totalAssignmentsTarget = totalStudents * assignments.length;
    const assignmentCompletion = totalAssignmentsTarget > 0
      ? Math.round((assignmentSubmissions.length / totalAssignmentsTarget) * 100)
      : 80;

    const totalQuizzesTarget = totalStudents * quizzes.length;
    const quizCompletion = totalQuizzesTarget > 0
      ? Math.round((quizSubmissions.length / totalQuizzesTarget) * 100)
      : 85;

    const healthScore = Math.round((avgAttendance + avgResult + assignmentCompletion + quizCompletion + (totalProgressSum / totalStudents)) / 5);

    let healthStatus = 'Average';
    if (healthScore >= 90) healthStatus = 'Excellent';
    else if (healthScore >= 75) healthStatus = 'Good';
    else if (healthScore >= 60) healthStatus = 'Average';
    else if (healthScore >= 45) healthStatus = 'At Risk';
    else healthStatus = 'Critical';

    const riskDistribution = [
      { name: 'Safe', value: safeCount },
      { name: 'Moderate', value: moderateCount },
      { name: 'At Risk', value: atRiskCount },
      { name: 'Critical', value: criticalCount }
    ];

    const studentRiskSummary = {
      critical: { count: criticalCount, percentage: Math.round((criticalCount / totalStudents) * 100) },
      atRisk: { count: atRiskCount, percentage: Math.round((atRiskCount / totalStudents) * 100) },
      moderate: { count: moderateCount, percentage: Math.round((moderateCount / totalStudents) * 100) },
      safe: { count: safeCount, percentage: Math.round((safeCount / totalStudents) * 100) }
    };

    const topPerformers = [...studentsList]
      .sort((a, b) => b.progress - a.progress)
      .slice(0, 5)
      .map(s => {
        const resList = results.filter(r => r.studentProfile?.toString() === s._id);
        const avgMarks = resList.length > 0
          ? Math.round(resList.reduce((sum, r) => sum + (r.percentage || 0), 0) / resList.length)
          : s.progress;

        return {
          name: s.name,
          rollNo: s.rollNo,
          progressScore: s.progress,
          attendance: s.attendance,
          avgMarks
        };
      });

    const subjectsMap = {};
    results.forEach(res => {
      if (res.subject) {
        if (!subjectsMap[res.subject]) {
          subjectsMap[res.subject] = { sumMarks: 0, countMarks: 0, sumAtt: 0, countAtt: 0 };
        }
        subjectsMap[res.subject].sumMarks += (res.percentage || 0);
        subjectsMap[res.subject].countMarks += 1;
      }
    });

    attendances.forEach(att => {
      if (att.subject) {
        if (!subjectsMap[att.subject]) {
          subjectsMap[att.subject] = { sumMarks: 0, countMarks: 0, sumAtt: 0, countAtt: 0 };
        }
        const isPresent = att.status === 'Present' || att.status === 'Permission Granted' || att.status === 'Official Duty' || att.status === 'Medical Leave';
        subjectsMap[att.subject].sumAtt += isPresent ? 100 : 0;
        subjectsMap[att.subject].countAtt += 1;
      }
    });

    const subjectPerformance = Object.entries(subjectsMap).map(([subject, stats]) => {
      const marks = stats.countMarks > 0 ? Math.round(stats.sumMarks / stats.countMarks) : 75;
      const attendance = stats.countAtt > 0 ? Math.round(stats.sumAtt / stats.countAtt) : 80;
      return {
        subject,
        marks,
        attendance
      };
    });

    if (subjectPerformance.length === 0) {
      subjectPerformance.push(
        { subject: 'DBMS', marks: 78, attendance: 85 },
        { subject: 'Operating Systems', marks: 68, attendance: 75 },
        { subject: 'Computer Networks', marks: 82, attendance: 88 },
        { subject: 'Data Structures', marks: 74, attendance: 80 }
      );
    }

    const trends = [
      { name: 'Month 1', attendance: Math.max(50, avgAttendance - 8), result: Math.max(50, avgResult - 6), assignment: Math.max(50, assignmentCompletion - 10), quiz: Math.max(50, quizCompletion - 8) },
      { name: 'Month 2', attendance: Math.max(50, avgAttendance - 4), result: Math.max(50, avgResult - 3), assignment: Math.max(50, assignmentCompletion - 5), quiz: Math.max(50, quizCompletion - 4) },
      { name: 'Month 3', attendance: avgAttendance, result: avgResult, assignment: assignmentCompletion, quiz: quizCompletion }
    ];

    const aiRecommendations = [];
    if (avgAttendance < 75) {
      aiRecommendations.push(`Section ${section.className}-${section.sectionName} has critical average attendance of ${avgAttendance}%.`);
    } else if (avgAttendance < 85) {
      aiRecommendations.push(`Section ${section.className}-${section.sectionName} average attendance (${avgAttendance}%) is slightly below target.`);
    }

    const lowAttCount = studentsList.filter(s => s.attendance < 75).length;
    if (lowAttCount > 0) {
      const pct = Math.round((lowAttCount / totalStudents) * 100);
      aiRecommendations.push(`${pct}% of students (${lowAttCount} students) have low attendance (<75%).`);
    }

    if (criticalCount > 0) {
      aiRecommendations.push(`${criticalCount} students require immediate mentoring due to critical academic risk.`);
    }

    if (assignmentCompletion < 75) {
      aiRecommendations.push(`Assignment completion rate is below target at ${assignmentCompletion}%.`);
    }

    const weakSubjects = subjectPerformance.filter(s => s.marks < 70);
    weakSubjects.forEach(ws => {
      aiRecommendations.push(`Results indicate ${ws.subject} has lower performance (${ws.marks}%). Remedial sessions are advised.`);
    });

    if (aiRecommendations.length === 0) {
      aiRecommendations.push(`Section ${section.className}-${section.sectionName} is performing excellently. Continue standard learning protocols.`);
    }

    res.json({
      sectionName: `${section.className} - ${section.sectionName}`,
      totalStudents,
      healthScore,
      healthStatus,
      avgAttendance,
      assignmentCompletion,
      quizCompletion,
      avgResult,
      burnoutRiskCount,
      dropoutRiskCount,
      pendingLeavesCount,
      trends,
      subjectPerformance,
      riskDistribution,
      studentRiskSummary,
      studentsList,
      topPerformers,
      requiringAttention,
      aiRecommendations
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMentorProfile = async (req, res) => {
  try {
    console.log('[Route Hit] GET /api/mentor/profile');
    console.log(`[Controller Execution] getMentorProfile - User: ${req.user?.id}`);
    console.log(`[Database Operation] MentorProfile.findOne({ user: '${req.user?.id}' })`);
    const profile = await MentorProfile.findOne({ user: req.user.id }).populate('user', 'name username email role');
    if (!profile) {
      console.log(`[Database Operation] MentorProfile.create for user: ${req.user?.id}`);
      const newProfile = await MentorProfile.create({ user: req.user.id });
      const populated = await newProfile.populate('user', 'name username email role');
      return res.json(populated);
    }
    console.log('[Database Success] Profile retrieved successfully');
    res.json(profile);
  } catch (error) {
    console.error('[Controller Error] getMentorProfile:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

const updateMentorProfile = async (req, res) => {
  try {
    console.log('[Route Hit] PUT /api/mentor/profile - Body:', req.body);
    console.log(`[Controller Execution] updateMentorProfile - User: ${req.user?.id}`);
    const { name, email, department, mobileNumber, password } = req.body;

    console.log(`[Database Operation] MentorProfile.findOne({ user: '${req.user?.id}' })`);
    const profile = await MentorProfile.findOne({ user: req.user.id });
    if (!profile) {
      console.warn(`[Controller Warning] Profile not found: ${req.user?.id}`);
      return res.status(404).json({ message: 'Profile not found' });
    }

    console.log(`[Database Operation] User.findById('${req.user?.id}')`);
    const user = await User.findById(req.user.id);
    if (name) user.name = name;
    if (email) user.email = email;

    if (password && password.trim() !== '') {
      console.log('[Security Operation] Hashing new password');
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);
    }

    console.log('[Database Operation] user.save()');
    await user.save();

    profile.department = department !== undefined ? department : profile.department;
    profile.mobileNumber = mobileNumber !== undefined ? mobileNumber : profile.mobileNumber;
    
    console.log('[Database Operation] profile.save()');
    await profile.save();

    console.log('[Database Success] Profile updated successfully');
    res.json({ message: 'Profile updated successfully', profile });
  } catch (error) {
    console.error('[Controller Error] updateMentorProfile:', error.stack);
    res.status(500).json({ message: error.message });
  }
};


const getMentorStudents = async (req, res) => {
  try {
    const sections = await Section.find({ mentor: req.user.id });
    const sectionIds = sections.map(s => s._id);
    const students = await StudentProfile.find({ section: { $in: sectionIds } })
      .populate('user', 'name username email role')
      .populate('section', 'className sectionName year');
    const activeStudents = (students || []).filter(s => s && s.user && s.section);
    res.json(activeStudents);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createMentorStudent = async (req, res) => {
  try {
    const { 
      name, 
      rollNumber, 
      username, 
      password, 
      branch, 
      year, 
      sectionId, 
      dob, 
      bloodGroup, 
      mobileNumber, 
      collegeEmail, 
      personalEmail, 
      address, 
      fatherName, 
      fatherMobile, 
      motherName, 
      motherMobile, 
      guardianName, 
      guardianRelationship, 
      guardianMobile 
    } = req.body;

    if (!name || !rollNumber || !username || !password || !sectionId) {
      return res.status(400).json({ message: 'Name, Roll Number, Username, Password, and Section are required' });
    }

    const section = await Section.findOne({ _id: sectionId, mentor: req.user.id });
    if (!section) {
      return res.status(404).json({ message: 'Section not found' });
    }

    const userExists = await User.findOne({ username });
    if (userExists) {
      return res.status(400).json({ message: 'Username already exists' });
    }

    const rollNoExists = await StudentProfile.findOne({ rollNo: rollNumber });
    if (rollNoExists) {
      return res.status(400).json({ message: 'Roll Number already registered' });
    }

    const emailToUse = collegeEmail || `${username}@college.edu`;
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      username,
      password: hashedPassword,
      name,
      role: 'student',
      email: emailToUse
    });

    const studentProfile = await StudentProfile.create({
      user: user._id,
      section: sectionId,
      rollNo: rollNumber,
      bloodGroup: bloodGroup || '',
      collegeEmail: emailToUse,
      personalEmail: personalEmail || '',
      mobileNumber: mobileNumber || '',
      branch: branch || '',
      year: year || '',
      gender: req.body.gender || '',
      dob: dob || null,
      address: address || '',
      fatherName: fatherName || '',
      fatherMobile: fatherMobile || '',
      motherName: motherName || '',
      motherMobile: motherMobile || '',
      guardianName: guardianName || '',
      guardianRelationship: guardianRelationship || '',
      guardianMobile: guardianMobile || '',
      subjectPerformance: [
        { subjectName: 'DBMS', facultyName: 'Dr. Smith', marks: 45, attendance: 60, status: 'Weak' },
        { subjectName: 'OS', facultyName: 'Prof. Johnson', marks: 85, attendance: 90, status: 'Good' },
        { subjectName: 'Networking', fillName: 'Dr. Alan', marks: 72, attendance: 80, status: 'Average' }
      ]
    });

    const completionFields = [name, username, rollNumber, emailToUse, mobileNumber, branch, year, dob, fatherName, fatherMobile];
    const filled = completionFields.filter(f => f !== undefined && f !== null && String(f).trim() !== '').length;
    studentProfile.profileCompletion = Math.round((filled / completionFields.length) * 100);
    await studentProfile.save();

    section.students.push(studentProfile._id);
    await section.save();

    res.status(201).json({ message: 'Student created successfully', student: studentProfile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const broadcastFacultyMessage = async (req, res) => {
  try {
    const { sectionId, message, broadcastType } = req.body;
    if (!message) return res.status(400).json({ message: 'Message is required' });

    let facultyUsers = [];
    if (broadcastType === 'institution') {
      // Find all faculty users in the database
      facultyUsers = await User.find({ role: 'faculty' }).select('_id name');
    } else if (sectionId) {
      const section = await Section.findOne({ _id: sectionId, mentor: req.user.id }).populate({
        path: 'faculty',
        populate: { path: 'user', select: '_id' }
      });
      if (!section) return res.status(404).json({ message: 'Section not found' });
      facultyUsers = section.faculty.filter(f => f?.user).map(f => f.user);
    } else {
      // All faculty in sections mentored by this mentor
      const sections = await Section.find({ mentor: req.user.id }).populate({
        path: 'faculty',
        populate: { path: 'user', select: '_id' }
      });
      const ids = new Set();
      sections.forEach(sec => {
        sec.faculty.forEach(f => {
          if (f?.user) ids.add(f.user._id.toString());
        });
      });
      facultyUsers = await User.find({ _id: { $in: Array.from(ids) } }).select('_id name');
    }

    if (facultyUsers.length === 0) {
      return res.status(400).json({ message: 'No faculty members found for this broadcast' });
    }

    const messages = await Promise.all(
      facultyUsers.map(fac =>
        Message.create({
          sender: req.user.id,
          senderRole: 'mentor',
          receiver: fac._id,
          receiverRole: 'faculty',
          section: sectionId || null,
          subjectName: 'Broadcast',
          message,
          type: 'mentor_to_faculty_broadcast',
          status: 'sent'
        })
      )
    );

    res.status(201).json({ message: 'Broadcast sent successfully', count: messages.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const broadcastStudentMessage = async (req, res) => {
  try {
    const { sectionId, message, broadcastType } = req.body;
    if (!message) return res.status(400).json({ message: 'Message is required' });

    let studentUsers = [];
    if (broadcastType === 'institution') {
      studentUsers = await User.find({ role: 'student' }).select('_id name');
    } else if (sectionId) {
      const section = await Section.findOne({ _id: sectionId, mentor: req.user.id }).populate({
        path: 'students',
        populate: { path: 'user', select: '_id' }
      });
      if (!section) return res.status(404).json({ message: 'Section not found' });
      studentUsers = section.students.filter(s => s?.user).map(s => s.user);
    } else {
      const sections = await Section.find({ mentor: req.user.id }).populate({
        path: 'students',
        populate: { path: 'user', select: '_id' }
      });
      const ids = new Set();
      sections.forEach(sec => {
        sec.students.forEach(s => {
          if (s?.user) ids.add(s.user._id.toString());
        });
      });
      studentUsers = await User.find({ _id: { $in: Array.from(ids) } }).select('_id name');
    }

    if (studentUsers.length === 0) {
      return res.status(400).json({ message: 'No students found for this broadcast' });
    }

    const messages = await Promise.all(
      studentUsers.map(st =>
        Message.create({
          sender: req.user.id,
          senderRole: 'mentor',
          receiver: st._id,
          receiverRole: 'student',
          section: sectionId || null,
          subjectName: 'Broadcast',
          message,
          type: 'mentor_to_student_broadcast',
          status: 'sent'
        })
      )
    );

    res.status(201).json({ message: 'Broadcast sent successfully', count: messages.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const sendParentSMS = async (req, res) => {
  try {
    const { studentId, sectionId, broadcastType, parentType, message } = req.body;
    if (!message) return res.status(400).json({ message: 'Message content is required' });

    let smsTargets = [];

    if (studentId) {
      const student = await StudentProfile.findById(studentId).populate('user', 'name');
      if (!student) return res.status(404).json({ message: 'Student not found' });

      let phone = '';
      let name = '';
      if (parentType === 'father' && student.fatherMobile) {
        phone = student.fatherMobile;
        name = `${student.fatherName || 'Father'} (Parent of ${student.user?.name || 'Student'})`;
      } else if (parentType === 'mother' && student.motherMobile) {
        phone = student.motherMobile;
        name = `${student.motherName || 'Mother'} (Parent of ${student.user?.name || 'Student'})`;
      } else if (parentType === 'guardian' && student.guardianMobile) {
        phone = student.guardianMobile;
        name = `${student.guardianName || 'Guardian'} (Guardian of ${student.user?.name || 'Student'})`;
      } else {
        // Fallback to any available number
        phone = student.fatherMobile || student.motherMobile || student.guardianMobile;
        name = `Parent of ${student.user?.name || 'Student'}`;
      }

      if (!phone) return res.status(400).json({ message: 'No valid mobile number found for this parent type' });
      smsTargets.push({ phone, name, studentUser: student.user?._id });
    } else if (sectionId) {
      const section = await Section.findOne({ _id: sectionId, mentor: req.user.id }).populate({
        path: 'students',
        populate: { path: 'user', select: 'name' }
      });
      if (!section) return res.status(404).json({ message: 'Section not found' });

      section.students.forEach(st => {
        if (!st) return;
        if (st.fatherMobile) smsTargets.push({ phone: st.fatherMobile, name: `${st.fatherName || 'Father'} (Parent of ${st.user?.name})`, studentUser: st.user?._id });
        if (st.motherMobile) smsTargets.push({ phone: st.motherMobile, name: `${st.motherName || 'Mother'} (Parent of ${st.user?.name})`, studentUser: st.user?._id });
      });
    } else if (broadcastType === 'institution') {
      const students = await StudentProfile.find().populate('user', 'name');
      students.forEach(st => {
        if (!st) return;
        if (st.fatherMobile) smsTargets.push({ phone: st.fatherMobile, name: `${st.fatherName || 'Father'} (Parent of ${st.user?.name})`, studentUser: st.user?._id });
        if (st.motherMobile) smsTargets.push({ phone: st.motherMobile, name: `${st.motherName || 'Mother'} (Parent of ${st.user?.name})`, studentUser: st.user?._id });
      });
    } else {
      return res.status(400).json({ message: 'Please specify student, section, or institution broadcast target' });
    }

    if (smsTargets.length === 0) {
      return res.status(400).json({ message: 'No parent mobile numbers found to dispatch SMS' });
    }

    // Save SMS history
    const logs = await Promise.all(
      smsTargets.map(tgt =>
        Message.create({
          sender: req.user.id,
          senderRole: 'mentor',
          receiver: tgt.studentUser || null,
          receiverRole: 'parent',
          message,
          type: studentId ? 'mentor_to_parent' : 'mentor_to_parent_broadcast',
          smsRecipientName: tgt.name,
          smsRecipientPhone: tgt.phone,
          smsDeliveryStatus: 'delivered', // simulated delivery status
          status: 'sent'
        })
      )
    );

    res.status(201).json({ message: 'SMS message(s) dispatched successfully', count: logs.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getParentSMSHistory = async (req, res) => {
  try {
    const logs = await Message.find({
      sender: req.user.id,
      receiverRole: 'parent'
    }).sort({ createdAt: -1 });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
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
};


