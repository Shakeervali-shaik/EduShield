const mongoose = require('mongoose');

const subjectPerformanceSchema = new mongoose.Schema({
  subjectName: String,
  facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  facultyName: String,
  marks: { type: Number, default: 0 },
  attendance: { type: Number, default: 0 },
  status: String
});

const studentProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section' },
  rollNo: { type: String, unique: true, sparse: true },
  lastSemesterCgpa: { type: Number, default: 0 },
  attendancePercentage: { type: Number, default: 0 },
  bloodGroup: { type: String },
  mobileNumber: { type: String },
  email: { type: String },
  address: { type: String },
  dob: { type: Date },
  gender: { type: String },
  branch: { type: String },
  year: { type: String },
  collegeEmail: { type: String },
  personalEmail: { type: String },
  
  fatherName: { type: String },
  fatherMobile: { type: String },
  fatherEmail: { type: String },
  motherName: { type: String },
  motherMobile: { type: String },
  motherEmail: { type: String },
  parentEmail: { type: String },
  guardianName: { type: String },
  guardianRelationship: { type: String },
  guardianMobile: { type: String },
  guardianEmail: { type: String },
  emergencyContact: { type: String },

  subjectPerformance: [subjectPerformanceSchema],
  overallProgressStatus: { type: String },
  riskLevel: { type: String },
  profileCompletion: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
