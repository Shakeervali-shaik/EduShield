const mongoose = require('mongoose');

const sectionSchema = new mongoose.Schema({
  className: { type: String, required: true }, // e.g., 'BTech CSE'
  year: { type: String, required: true }, // e.g., '2nd Year'
  sectionName: { type: String, required: true }, // e.g., 'A'
  description: { type: String },
  mentor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  faculty: [{ type: mongoose.Schema.Types.ObjectId, ref: 'FacultyProfile' }],
  students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile' }]

}, { timestamps: true });


module.exports = mongoose.model('Section', sectionSchema);
