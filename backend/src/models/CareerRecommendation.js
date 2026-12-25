const mongoose = require('mongoose');

const careerRecommendationSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  interest: { type: String, required: true },
  skills: { type: String, default: '' },
  roadmap: { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('CareerRecommendation', careerRecommendationSchema);
