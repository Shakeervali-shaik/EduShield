const mongoose = require('mongoose');

const practicalTaskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  type: { 
    type: String, 
    required: true,
    enum: ['Mini Project', 'Practice Lab', 'Coding Exercise', 'Case Study', 'Challenge'] 
  },
  section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', required: true },
  subject: { type: String, required: true },
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  dueDate: { type: Date },
  attachment: { type: String } // optional file attachment url
}, { timestamps: true });

module.exports = mongoose.model('PracticalTask', practicalTaskSchema);
