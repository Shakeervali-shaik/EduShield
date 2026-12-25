const mongoose = require('mongoose');

const academicEventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  eventType: {
    type: String,
    enum: ['Semester Start/End', 'Holiday', 'Internal Exam', 'External Exam', 'Event', 'Placement Activity'],
    required: true
  },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section' } // Null or missing for general/all sections
}, { timestamps: true });

module.exports = mongoose.model('AcademicEvent', academicEventSchema);
