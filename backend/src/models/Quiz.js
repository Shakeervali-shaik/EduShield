const mongoose = require('mongoose');

const quizQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    options: [{ type: String }],
    correctAnswer: { type: String, required: true },
  },
  { _id: false }
);

const quizSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', required: true },
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subject: { type: String, default: '' },
    quizType: { type: String, enum: ['manual', 'google_form'], required: true },
    googleFormLink: { type: String, default: '' },
    questions: [quizQuestionSchema],
    maxMarks: { type: Number, default: 100 },
    deadline: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Quiz', quizSchema);