const Timetable = require("../models/Timetable");
const Section = require("../models/Section");
const FacultyProfile = require("../models/FacultyProfile");

const createManualTimetable = async (req, res) => {
  try {
    const { section, subject, faculty, customFaculty, day, startTime, endTime, hours } = req.body;

    if (!section || !subject || !day || !startTime || !endTime) {
      return res.status(400).json({ message: "Section, Subject, Day, and Time are required" });
    }

    const foundSection = await Section.findById(section);
    if (!foundSection) {
      return res.status(404).json({ message: "Section not found" });
    }

    const facultyArray = Array.isArray(faculty) ? faculty : faculty ? [faculty] : [];

    const timetable = await Timetable.create({
      section,
      subject,
      faculty: facultyArray,
      customFaculty: customFaculty || "",
      day,
      startTime,
      endTime,
      hours: Number(hours) || 1,
      semester: "Current Semester",
      isActive: true,
      createdBy: req.user.id || req.user._id,
    });

    res.status(201).json({
      message: "Semester timetable slot created successfully",
      timetable,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to create timetable",
      error: error.message,
    });
  }
};

const getSectionTimetable = async (req, res) => {
  try {
    const timetable = await Timetable.find({
      section: req.params.sectionId,
      isActive: true,
    })
      .populate("section", "className year sectionName")
      .populate({
        path: "faculty",
        populate: { path: "user", select: "name username" },
      })
      .sort({ day: 1, startTime: 1 });

    res.json(timetable);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch timetable",
      error: error.message,
    });
  }
};

const getFacultyTimetable = async (req, res) => {
  try {
    const facultyProfile = await FacultyProfile.findOne({
      user: req.user.id || req.user._id,
    });

    if (!facultyProfile) {
      return res.status(404).json({ message: "Faculty profile not found" });
    }

    const timetable = await Timetable.find({
      faculty: facultyProfile._id,
      isActive: true,
    })
      .populate("section", "className year sectionName")
      .populate({
        path: "faculty",
        populate: { path: "user", select: "name username" },
      })
      .sort({ day: 1, startTime: 1 });

    res.json(timetable);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch faculty timetable",
      error: error.message,
    });
  }
};

const getStudentTimetable = async (req, res) => {
  try {
    const StudentProfile = require("../models/StudentProfile");
    const studentProfile = await StudentProfile.findOne({
      user: req.user.id || req.user._id,
    });

    if (!studentProfile || !studentProfile.section) {
      return res.status(404).json({ message: "Student section not found" });
    }

    const timetable = await Timetable.find({
      section: studentProfile.section,
      isActive: true,
    })
      .populate("section", "className year sectionName")
      .populate({
        path: "faculty",
        populate: { path: "user", select: "name username" },
      })
      .sort({ day: 1, startTime: 1 });

    res.json(timetable);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch student timetable",
      error: error.message,
    });
  }
};

const deleteTimetable = async (req, res) => {
  try {
    const timetable = await Timetable.findById(req.params.id);

    if (!timetable) {
      return res.status(404).json({ message: "Timetable not found" });
    }

    timetable.isActive = false;
    await timetable.save();

    res.json({ message: "Timetable removed successfully" });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete timetable",
      error: error.message,
    });
  }
};

module.exports = {
  createManualTimetable,
  getSectionTimetable,
  getFacultyTimetable,
  getStudentTimetable,
  deleteTimetable,
};