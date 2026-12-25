const Invite = require('../models/Invite');
const Section = require('../models/Section');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const FacultyProfile = require('../models/FacultyProfile');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

// === MENTOR APIs ===

const generateInvite = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const { role, expiresInDays } = req.body;

    if (!['student', 'faculty'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const section = await Section.findOne({ _id: sectionId, mentor: req.user.id });
    if (!section) {
      return res.status(404).json({ message: 'Section not found' });
    }

    const inviteCode = crypto.randomBytes(16).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + (expiresInDays || 7));

    const invite = await Invite.create({
      section: sectionId,
      mentor: req.user.id,
      roleAllowed: role,
      inviteCode,
      expiresAt,
      active: true
    });

    const origin = req.get('origin') || 'http://localhost:3000';
    const inviteLink = `${origin}/join-section/${inviteCode}`;
    
    res.status(201).json({
      message: 'Invite link generated successfully',
      inviteLink,
      invite
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getInvites = async (req, res) => {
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
    const { sectionId, inviteCode } = req.params;
    const invite = await Invite.findOne({ section: sectionId, inviteCode, mentor: req.user.id });
    
    if (!invite) {
      return res.status(404).json({ message: 'Invite not found' });
    }

    invite.active = false;
    await invite.save();

    res.json({ message: 'Invite revoked successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const revokeInviteById = async (req, res) => {
  try {
    const invite = await Invite.findOne({ _id: req.params.inviteId, mentor: req.user.id });
    if (!invite) {
      return res.status(404).json({ message: 'Invite not found' });
    }
    invite.active = false;
    await invite.save();
    res.json({ message: 'Invite revoked successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// === PUBLIC APIs ===

const getInviteDetails = async (req, res) => {
  try {
    const { inviteCode } = req.params;
    const invite = await Invite.findOne({ inviteCode, active: true })
      .populate('section', 'className year sectionName');

    if (!invite) {
      return res.status(404).json({ message: 'Invalid or inactive invite link' });
    }

    if (new Date() > invite.expiresAt) {
      invite.active = false;
      await invite.save();
      return res.status(400).json({ message: 'Invite link has expired' });
    }

    res.json({
      className: invite.section.className,
      year: invite.section.year,
      sectionName: invite.section.sectionName,
      roleAllowed: invite.roleAllowed
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const joinSection = async (req, res) => {
  try {
    const { inviteCode } = req.params;
    const {
      name,
      username,
      password,
      role,
      
      // Student details
      rollNo,
      gender,
      branch,
      year,
      dob,
      bloodGroup,
      collegeEmail,
      personalEmail,
      mobileNumber,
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
      guardianEmail,

      // Faculty details
      facultyId,
      department,
      specialization,
      contactNumber,
      qualification,
      experience,
      addressFaculty
    } = req.body;

    const invite = await Invite.findOne({ inviteCode, active: true });
    if (!invite) {
      return res.status(404).json({ message: 'Invalid or inactive invite link' });
    }

    if (new Date() > invite.expiresAt) {
      invite.active = false;
      await invite.save();
      return res.status(400).json({ message: 'Invite link has expired' });
    }

    if (role !== invite.roleAllowed) {
      return res.status(400).json({ message: `This link is only for ${invite.roleAllowed} role` });
    }

    // Check if username exists
    const userExists = await User.findOne({ username });
    if (userExists) {
      return res.status(400).json({ message: 'Username already taken' });
    }

    // Check duplicate college email
    const emailToCheck = collegeEmail || personalEmail;
    if (emailToCheck) {
      const userEmailExists = await User.findOne({ email: emailToCheck });
      const studentEmailExists = await StudentProfile.findOne({ collegeEmail: emailToCheck });
      const facultyEmailExists = await FacultyProfile.findOne({ collegeEmail: emailToCheck });
      if (userEmailExists || studentEmailExists || facultyEmailExists) {
        return res.status(400).json({ message: 'Email address already registered' });
      }
    }

    // Roll number uniqueness
    if (role === 'student' && rollNo) {
      const rollNoExists = await StudentProfile.findOne({ rollNo });
      if (rollNoExists) {
        return res.status(400).json({ message: 'Roll Number already registered' });
      }
    }

    // Faculty employee ID uniqueness
    if (role === 'faculty' && facultyId) {
      const facultyIdExists = await FacultyProfile.findOne({ facultyId });
      if (facultyIdExists) {
        return res.status(400).json({ message: 'Faculty Employee ID already registered' });
      }
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create User
    const user = await User.create({
      name,
      username,
      password: hashedPassword,
      role,
      email: collegeEmail || personalEmail
    });

    const section = await Section.findById(invite.section);

    if (role === 'student') {
      const studentProfile = await StudentProfile.create({
        user: user._id,
        section: invite.section,
        rollNo,
        gender,
        branch,
        year,
        dob,
        bloodGroup,
        collegeEmail,
        personalEmail,
        mobileNumber,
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
      });

      // Calculate profile completion
      const completionFields = [
        name,
        username,
        rollNo,
        gender,
        branch,
        year,
        dob,
        bloodGroup,
        collegeEmail,
        personalEmail,
        mobileNumber,
        address,
        fatherName,
        fatherMobile,
        fatherEmail,
        motherName,
        motherMobile,
        motherEmail
      ];
      const filled = completionFields.filter(f => f !== undefined && f !== null && String(f).trim() !== '').length;
      studentProfile.profileCompletion = Math.round((filled / completionFields.length) * 100);
      await studentProfile.save();

      section.students.push(studentProfile._id);
    } else if (role === 'faculty') {
      const facultyProfile = await FacultyProfile.create({
        user: user._id,
        facultyId,
        department,
        specialization,
        contactNumber,
        qualification,
        experience,
        address: addressFaculty,
        collegeEmail,
        personalEmail,
        assignedSections: [invite.section]
      });
      section.faculty.push(facultyProfile._id);
    }

    invite.registeredCount = (invite.registeredCount || 0) + 1;
    await invite.save();

    await section.save();

    res.status(201).json({
      message: 'Account created and joined section successfully. You can now login.'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const regenerateInvite = async (req, res) => {
  try {
    const invite = await Invite.findOne({ _id: req.params.inviteId, mentor: req.user.id });
    if (!invite) {
      return res.status(404).json({ message: 'Invite not found' });
    }

    const inviteCode = crypto.randomBytes(16).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    invite.inviteCode = inviteCode;
    invite.expiresAt = expiresAt;
    invite.active = true;
    await invite.save();

    const origin = req.get('origin') || 'http://localhost:3000';
    const inviteLink = `${origin}/join-section/${inviteCode}`;

    res.json({
      message: 'Invite link regenerated successfully',
      inviteLink,
      invite
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  generateInvite,
  getInvites,
  revokeInvite,
  revokeInviteById,
  getInviteDetails,
  joinSection,
  regenerateInvite
};
