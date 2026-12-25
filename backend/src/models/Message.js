const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    senderRole: {
      type: String,
      enum: ['mentor', 'faculty', 'student'],
      required: true
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    receiverRole: {
      type: String,
      enum: ['student', 'faculty', 'parent', 'section', 'mentor'],
      required: true
    },
    section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section'
    },
    subjectName: {
      type: String,
      default: ''
    },
    message: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: [
        'faculty_to_student',
        'faculty_to_section',
        'mentor_to_student',
        'mentor_to_student_broadcast',
        'mentor_to_parent',
        'mentor_to_parent_broadcast',
        'mentor_to_faculty',
        'mentor_to_faculty_broadcast',
        'student_to_faculty',
        'student_to_mentor',
        'faculty_to_faculty',
        'faculty_to_mentor',
        'faculty_reply_student',
        'mentor_reply_student',
        'section_announcement'
      ],
      required: true
    },
    status: {
      type: String,
      enum: ['sent', 'read'],
      default: 'sent'
    },
    smsRecipientName: {
      type: String,
      default: ''
    },
    smsRecipientPhone: {
      type: String,
      default: ''
    },
    smsDeliveryStatus: {
      type: String,
      enum: ['sent', 'delivered', 'failed'],
      default: 'sent'
    },
    deletedForEveryone: {
      type: Boolean,
      default: false
    },
    deletedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Message', messageSchema);