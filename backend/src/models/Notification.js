const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { 
        type: String, 
        enum: ['student', 'faculty', 'mentor'], 
        required: true 
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { 
        type: String, 
        enum: ['attendance', 'assignment', 'quiz', 'result', 'progress', 'system'],
        required: true 
    },
    section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section' },
    read: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
