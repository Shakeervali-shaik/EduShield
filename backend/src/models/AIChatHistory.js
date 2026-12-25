const mongoose = require('mongoose');

const aiChatHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['faculty', 'mentor', 'student'],
      default: 'faculty',
    },
    label: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AIBuddyLabel',
      default: null
    },
    subLabel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AIBuddyLabel',
      default: null
    },
    prompt: {
      type: String,
      required: true,
    },
    response: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AIChatHistory', aiChatHistorySchema);