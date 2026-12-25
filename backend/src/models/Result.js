const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    studentProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile' },
    section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', required: true },
    subject: { type: String, required: true },
    examType: { 
        type: String, 
        required: true 
    },
    marksObtained: { type: Number, required: true },
    totalMarks: { type: Number, required: true },
    percentage: { type: Number },
    remarks: { type: String },
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['Draft', 'Published'], default: 'Published' }
}, { timestamps: true });

// Calculate percentage before saving
resultSchema.pre('save', function(next) {
    if (this.marksObtained && this.totalMarks) {
        this.percentage = (this.marksObtained / this.totalMarks) * 100;
    }
    next();
});

module.exports = mongoose.model('Result', resultSchema);
