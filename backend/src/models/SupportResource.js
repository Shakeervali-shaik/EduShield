const mongoose = require('mongoose');

const supportResourceSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  type: { 
    type: String, 
    required: true,
    enum: ['Study Plan', 'Practice Sheet', 'Coding Exercise', 'Project Task', 'Lab Activity', 'Challenge', 'Strategy']
  },
  subject: { type: String, required: true },
  section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', required: true },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  creatorRole: { type: String, enum: ['faculty', 'mentor'], required: true },
  fileUrl: { type: String },
  link: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('SupportResource', supportResourceSchema);
