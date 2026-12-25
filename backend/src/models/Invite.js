const mongoose = require('mongoose');

const inviteSchema = new mongoose.Schema({
  section: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Section',
    required: true
  },
  mentor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  roleAllowed: {
    type: String,
    enum: ['student', 'faculty'],
    required: true
  },
  inviteCode: {
    type: String,
    unique: true,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true
  },
  active: {
    type: Boolean,
    default: true
  },
  registeredCount: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

module.exports = mongoose.model('Invite', inviteSchema);
