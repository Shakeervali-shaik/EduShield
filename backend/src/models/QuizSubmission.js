const mongoose = require('mongoose');

const quizSubmissionSchema = new mongoose.Schema(
  {
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    studentProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile' },
    section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', required: true },
    answers: [{ questionIndex: Number, answer: String, isCorrect: Boolean }],
    marks: { type: Number, default: 0 },
    source: { type: String, enum: ['manual', 'google_form'], default: 'manual' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('QuizSubmission', quizSubmissionSchema);