const User = require('../models/User');
const MentorProfile = require('../models/MentorProfile');
const FacultyProfile = require('../models/FacultyProfile');
const StudentProfile = require('../models/StudentProfile');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const registerUser = async (req, res) => {
  try {
    const { username, password, role, name, email } = req.body;

    const userExists = await User.findOne({ username });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      username,
      password: hashedPassword,
      role,
      name,
      email
    });

    if (role === 'mentor') {
      await MentorProfile.create({ user: user._id });
    } else if (role === 'faculty') {
      await FacultyProfile.create({ user: user._id });
    } else if (role === 'student') {
      await StudentProfile.create({ user: user._id });
    }

    res.status(201).json({
      _id: user._id,
      username: user.username,
      role: user.role,
      name: user.name,
      token: generateToken(user._id, user.role)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const loginUser = async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check if disabled
    if (user.isDisabled) {
      return res.status(403).json({ message: 'This account has been disabled. Contact administrator.' });
    }

    // Check if locked
    if (user.isLocked) {
      return res.status(403).json({ message: 'This account is locked due to too many failed login attempts.' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (passwordMatch) {
      // Reset failed attempts, update lastLogin
      user.failedLoginAttempts = 0;
      user.lastLogin = new Date();
      await user.save();

      res.json({
        _id: user._id,
        username: user.username,
        role: user.role,
        name: user.name,
        forcePasswordChange: user.forcePasswordChange || false,
        token: generateToken(user._id, user.role)
      });
    } else {
      // Increment failed attempts
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if (user.failedLoginAttempts >= 5) {
        user.isLocked = true;
        
        try {
          const { logAction } = require('./audit.controller');
          await logAction({
            userId: user._id,
            role: user.role,
            action: 'Account Lockout',
            targetUserId: user._id,
            entityType: 'User',
            entityId: user._id,
            metadata: { reason: '5 failed login attempts' }
          });
        } catch (auditErr) {
          console.error('Audit logging failed during lockout:', auditErr);
        }
      }
      await user.save();

      if (user.isLocked) {
        return res.status(403).json({ message: 'This account has been locked due to too many failed login attempts.' });
      }

      res.status(401).json({ message: 'Invalid credentials' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword) {
      return res.status(400).json({ message: 'New password is required' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.forcePasswordChange = false;
    await user.save();

    try {
      const { logAction } = require('./audit.controller');
      await logAction({
        userId: user._id,
        role: user.role,
        action: 'Change Password',
        targetUserId: user._id,
        entityType: 'User',
        entityId: user._id
      });
    } catch (auditErr) {
      console.error('Audit logging failed during change password:', auditErr);
    }

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { registerUser, loginUser, changePassword };
