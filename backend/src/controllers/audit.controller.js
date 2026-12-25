const AuditLog = require('../models/AuditLog');
const Section = require('../models/Section');
const StudentProfile = require('../models/StudentProfile');
const FacultyProfile = require('../models/FacultyProfile');

const logAction = async ({ userId, role, action, targetUserId, entityType, entityId, metadata }) => {
  try {
    await AuditLog.create({
      user: userId,
      role,
      action,
      targetUser: targetUserId || null,
      entityType: entityType || '',
      entityId: entityId || null,
      metadata: metadata || {}
    });
    return true;
  } catch (error) {
    console.error('Failed to create audit log:', error);
    return false;
  }
};

const getAuditLogs = async (req, res) => {
  try {
    // Mentor can only see logs for actions initiated by or targeting users in their sections
    const sections = await Section.find({ mentor: req.user.id });
    const sectionIds = sections.map(s => s._id);

    const students = await StudentProfile.find({ section: { $in: sectionIds } }).select('user');
    const studentUserIds = students.map(s => s.user.toString());

    // Faculty assigned to these sections
    const facultyProfiles = sections.flatMap(s => s.faculty || []);
    const faculty = await FacultyProfile.find({ _id: { $in: facultyProfiles } }).select('user');
    const facultyUserIds = faculty.map(f => f.user.toString());

    const allowedUserIds = [...studentUserIds, ...facultyUserIds, req.user.id.toString()];

    const logs = await AuditLog.find({
      $or: [
        { user: { $in: allowedUserIds } },
        { targetUser: { $in: allowedUserIds } }
      ]
    })
      .populate('user', 'name username role')
      .populate('targetUser', 'name username role')
      .sort({ timestamp: -1 })
      .limit(200);

    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  logAction,
  getAuditLogs
};
