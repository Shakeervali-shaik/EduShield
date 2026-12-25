const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['mentor', 'faculty', 'student'], required: true },
  name: { type: String, required: true },
  email: { type: String },
  profilePhoto: { type: String },
  isDisabled: { type: Boolean, default: false },
  forcePasswordChange: { type: Boolean, default: false },
  lastLogin: { type: Date },
  failedLoginAttempts: { type: Number, default: 0 },
  isLocked: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
