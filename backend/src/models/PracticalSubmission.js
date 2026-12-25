const mongoose = require('mongoose');

const practicalSubmissionSchema = new mongoose.Schema({
  task: { type: mongoose.Schema.Types.ObjectId, ref: 'PracticalTask', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  studentProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
  submissionText: { type: String, default: '' },
  fileUrl: { type: String }, // uploaded solution file url
  originalFileName: { type: String },
  status: { type: String, enum: ['Submitted', 'Reviewed'], default: 'Submitted' },
  score: { type: Number },
  feedback: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('PracticalSubmission', practicalSubmissionSchema);
