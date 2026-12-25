const mongoose = require('mongoose');

const examSchema = new mongoose.Schema({
    section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', required: true },
    subject: { type: String, required: true },
    examType: { 
        type: String, 
        enum: ['Mid', 'Internal', 'External', 'Lab', 'Assignment Evaluation'],
        required: true 
    },
    date: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    roomNumber: { type: String, required: true },
    instructions: { type: String },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('Exam', examSchema);
