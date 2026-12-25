const mongoose = require('mongoose');

const facultyProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  department: { type: String },
  facultyId: { type: String, unique: true, sparse: true },
  subject: { type: String },
  experience: { type: Number },
  contactNumber: { type: String },
  qualification: { type: String },
  specialization: { type: String },
  collegeEmail: { type: String },
  personalEmail: { type: String },
  address: { type: String },
  assignedSections: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Section' }]
}, { timestamps: true });

module.exports = mongoose.model('FacultyProfile', facultyProfileSchema);
