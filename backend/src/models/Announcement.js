const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  priority: { type: String, enum: ['Normal', 'Important', 'Urgent'], default: 'Normal' },
  attachment: { type: String }, // Optional file path
  targetType: {
    type: String,
    enum: ['all_sections', 'single_section', 'section', 'faculty_only', 'institution', 'subject', 'assignment'],
    required: true
  },
  mentor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  creatorRole: { type: String, enum: ['mentor', 'faculty'], required: true },
  subject: { type: String, default: '' },
  section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section' },
  visibleToStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // Optional precise targeting
  visibleToFaculty: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // Optional precise targeting
  expiryDate: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Announcement', announcementSchema);
