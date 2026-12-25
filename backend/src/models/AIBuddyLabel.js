const mongoose = require('mongoose');

const aiBuddyLabelSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    portal: {
      type: String,
      enum: ['student', 'faculty', 'mentor'],
      required: true
    },
    name: {
      type: String,
      required: true
    },
    parentLabel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AIBuddyLabel',
      default: null
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('AIBuddyLabel', aiBuddyLabelSchema);
