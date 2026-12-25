const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', required: true },
    subject: { type: String, required: true },
    materialType: { 
      type: String, 
      required: true,
      enum: ['Class Notes', 'PPT', 'PDF', 'Lab Manual', 'Reference Book', 'Important Questions', 'Other']
    },
    unit: { type: String },
    tags: [String],
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fileUrl: { type: String, required: true },
    fileType: { type: String },
    originalFileName: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Material', materialSchema);