const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StudentProfile",
      required: true,
    },
    section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Section",
      required: true,
    },
    subject: {
      type: String,
      required: true,
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FacultyProfile",
      required: false,
    },
    timetable: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Timetable",
    },
    date: {
      type: String,
      required: true,
    },
    hour: {
      type: Number,
      enum: [1, 2],
      default: 1,
    },
    status: {
      type: String,
      enum: ["Present", "Absent", "Permission Granted", "Official Duty", "Medical Leave"],
      required: true,
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    markedByRole: {
      type: String,
      enum: ["faculty", "mentor"],
    },
    overrideType: {
      type: String,
      enum: ["None", "Permission Granted", "Official Duty", "Medical Leave", "Present", "Absent"],
      default: "None",
    },
    reason: {
      type: String,
      default: "",
    },
    remarks: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Attendance", attendanceSchema);