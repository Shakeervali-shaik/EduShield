const mongoose = require('mongoose');

const mentorProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  department: { type: String },
  mobileNumber: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('MentorProfile', mentorProfileSchema);
