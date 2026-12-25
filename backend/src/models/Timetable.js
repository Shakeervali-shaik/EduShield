const mongoose = require('mongoose');

const timetableSchema = new mongoose.Schema({
  section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', required: true },
  subject: { type: String, required: true },
  faculty: [{ type: mongoose.Schema.Types.ObjectId, ref: 'FacultyProfile' }],
  customFaculty: { type: String, default: '' },
  day: { type: String, required: true }, // e.g., Monday
  startTime: { type: String, required: true }, // HH:mm
  endTime: { type: String, required: true },   // HH:mm
  hours: { type: Number, required: true }, // 1, 2 or 3
  semester: { type: String, required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Timetable', timetableSchema);