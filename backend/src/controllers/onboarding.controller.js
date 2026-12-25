const Invite = require('../models/Invite');
const Section = require('../models/Section');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const FacultyProfile = require('../models/FacultyProfile');
const bcrypt = require('bcryptjs');

const getInviteDetails = async (req, res) => {
  try {
    const { inviteCode } = req.params;
    const invite = await Invite.findOne({ inviteCode, active: true, expiresAt: { $gt: new Date() } })
      .populate('section', 'className year sectionName');

    if (!invite) {
      return res.status(404).json({ message: 'Invalid or expired invite' });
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

const joinByInvite = async (req, res) => {
  try {
    const { inviteCode } = req.params;
    const { name, username, password, role, ...profileData } = req.body;

    const invite = await Invite.findOne({ inviteCode, active: true, expiresAt: { $gt: new Date() } });
    if (!invite) return res.status(404).json({ message: 'Invalid or expired invite' });

    if (role !== invite.roleAllowed) {
      return res.status(400).json({ message: `This invite is only for ${invite.roleAllowed}s` });
    }

    const userExists = await User.findOne({ username });
    if (userExists) return res.status(400).json({ message: 'Username already exists' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      username,
      password: hashedPassword,
      name,
      role
    });

    if (role === 'student') {
      const studentProfile = await StudentProfile.create({
        user: user._id,
        section: invite.section,
        rollNo: profileData.rollNo,
        bloodGroup: profileData.bloodGroup,
        // Default performance data
        subjectPerformance: [
            { subjectName: 'General', marks: 0, attendance: 0 }
        ]
      });

      await Section.findByIdAndUpdate(invite.section, { $push: { students: studentProfile._id } });
    } else if (role === 'faculty') {
      const facultyProfile = await FacultyProfile.create({
        user: user._id,
        facultyId: profileData.facultyId,
        subject: profileData.subject,
        experience: profileData.experience,
        contactNumber: profileData.contactNumber,
        assignedSections: [invite.section]
      });

      await Section.findByIdAndUpdate(invite.section, { $push: { faculty: facultyProfile._id } });
    }

    res.status(201).json({ message: `Successfully joined as ${role}` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getInviteDetails,
  joinByInvite
};
