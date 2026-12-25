const mongoose = require('mongoose');

const riskReportSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  burnoutRisk: { type: Number, min: 0, max: 100, default: 0 },
  dropoutRisk: { type: Number, min: 0, max: 100, default: 0 },
  lastUpdated: { type: Date, default: Date.now },
  factors: [String]
}, { timestamps: true });

module.exports = mongoose.model('RiskReport', riskReportSchema);
