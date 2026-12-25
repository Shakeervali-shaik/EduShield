const Attendance = require("../models/Attendance");
const Timetable = require("../models/Timetable");
const Section = require("../models/Section");
const FacultyProfile = require("../models/FacultyProfile");

const getFacultyProfile = async (userId) => {
  return FacultyProfile.findOne({ user: userId });
};

const getTodayClasses = async (req, res) => {
  try {
    const faculty = await getFacultyProfile(req.user.id || req.user._id);

    if (!faculty) {
      return res.status(404).json({ message: "Faculty profile not found" });
    }


    const today = new Date().toLocaleDateString("en-US", { weekday: "long" });

    const classes = await Timetable.find({
      faculty: faculty._id,
      day: today,
    })
      .populate("section")
      .sort({ startTime: 1 });

    res.json(classes);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch today's classes", error: error.message });
  }
};

const getStudentsForAttendance = async (req, res) => {
  try {
    const faculty = await getFacultyProfile(req.user._id);

    if (!faculty) {
      return res.status(404).json({ message: "Faculty profile not found" });
    }

    const section = await Section.findById(req.params.sectionId).populate({
      path: "students",
      populate: { path: "user", select: "name username" },
    });

    if (!section) {
      return res.status(404).json({ message: "Section not found" });
    }

    const isAssigned = section.faculty.some(
      (f) => f.toString() === faculty._id.toString()
    );

    if (!isAssigned) {
      return res.status(403).json({ message: "You are not assigned to this section" });
    }

    res.json(section.students || []);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch students", error: error.message });
  }
};

const markAttendance = async (req, res) => {
  try {
    const faculty = await getFacultyProfile(req.user._id || req.user.id);

    if (!faculty) {
      return res.status(404).json({ message: "Faculty profile not found" });
    }

    const { section, subject, timetable, date, records } = req.body;

    if (!section || !subject || !date || !records || !Array.isArray(records)) {
      return res.status(400).json({ message: "Invalid attendance data" });
    }

    // --- TIMETABLE ENFORCEMENT ---
    if (timetable) {
      const slot = await Timetable.findById(timetable);
      if (!slot) {
        return res.status(404).json({ message: "Timetable slot not found" });
      }

      const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
      if (slot.day !== today) {
        return res.status(403).json({ 
          message: `Cannot mark attendance today. This class is scheduled for ${slot.day}.` 
        });
      }

      // Time check (Optional leeway of 30 mins)
      const now = new Date();
      const currentTime = now.getHours() * 60 + now.getMinutes();
      
      const [startHour, startMin] = slot.startTime.split(':').map(Number);
      const [endHour, endMin] = slot.endTime.split(':').map(Number);
      
      const classStartTime = startHour * 60 + startMin;
      const classEndTime = endHour * 60 + endMin;
      
      // Allow marking from 5 mins before till 60 mins after class ends for faculty convenience
      if (currentTime < classStartTime - 5 || currentTime > classEndTime + 60) {
        return res.status(403).json({ 
          message: `Attendance window closed. This class was from ${slot.startTime} to ${slot.endTime}.` 
        });
      }
    }

    const attendanceDocs = [];

    for (const record of records) {
      if (!record.student || !record.status) continue;

      attendanceDocs.push({
        student: record.student,
        section,
        subject,
        faculty: faculty._id,
        timetable,
        date,
        hour: record.hour || 1,
        status: record.status,
      });
    }

    await Attendance.insertMany(attendanceDocs);

    res.status(201).json({
      message: "Attendance saved successfully",
      count: attendanceDocs.length,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to mark attendance", error: error.message });
  }
};


const getAttendanceReport = async (req, res) => {
  try {
    const { sectionId } = req.params;

    const section = await Section.findById(sectionId).populate({
      path: "students",
      populate: { path: "user", select: "name username" },
    });

    if (!section) {
      return res.status(404).json({ message: "Section not found" });
    }

    const report = [];

    for (const student of section.students) {
      const records = await Attendance.find({
        section: sectionId,
        student: student._id,
      });

      const totalClasses = records.length;
      const presentCount = records.filter((r) => r.status === "Present").length;
      const absentCount = records.filter((r) => r.status === "Absent").length;
      const percentage =
        totalClasses === 0 ? 0 : Math.round((presentCount / totalClasses) * 100);

      report.push({
        studentId: student._id,
        name: student.user?.name || student.name || "Student",
        rollNumber: student.rollNumber,
        totalClasses,
        presentCount,
        absentCount,
        percentage,
      });
    }

    res.json(report);
  } catch (error) {
    res.status(500).json({ message: "Failed to generate report", error: error.message });
  }
};

const getAttendanceAnalytics = async (req, res) => {
  try {
    const role = req.user.role;
    let query = {};

    if (role === 'student') {
      const studentProfile = await StudentProfile.findOne({ user: req.user.id || req.user._id });
      if (!studentProfile) return res.status(404).json({ message: "Student profile not found" });
      query.student = studentProfile._id;
    } else if (role === 'faculty') {
      const facultyProfile = await FacultyProfile.findOne({ user: req.user.id || req.user._id });
      if (!facultyProfile) return res.status(404).json({ message: "Faculty profile not found" });
      query.faculty = facultyProfile._id;
      if (req.query.sectionId) {
        query.section = req.query.sectionId;
      }
    } else if (role === 'mentor') {
      if (req.query.sectionId) {
        query.section = req.query.sectionId;
      } else {
        const sections = await Section.find({ mentor: req.user.id || req.user._id });
        const sectionIds = sections.map(s => s._id);
        query.section = { $in: sectionIds };
      }
      if (req.query.studentId) {
        query.student = req.query.studentId;
      }
    }

    const records = await Attendance.find(query)
      .populate({ path: "student", populate: { path: "user", select: "name" } })
      .populate("section", "className sectionName");

    const analytics = {};

    records.forEach(r => {
      const sub = r.subject || "General";
      const key = role === 'student' ? sub : `${r.student?._id}_${sub}`;

      if (!analytics[key]) {
        analytics[key] = {
          subject: sub,
          studentName: r.student?.user?.name || "Student",
          rollNo: r.student?.rollNo || "N/A",
          sectionName: r.section ? `${r.section.className} - ${r.section.sectionName}` : "N/A",
          total: 0,
          attended: 0,
          missed: 0
        };
      }

      analytics[key].total += 1;
      if (r.status === 'Present') {
        analytics[key].attended += 1;
      } else {
        analytics[key].missed += 1;
      }
    });

    const list = Object.values(analytics).map(item => ({
      ...item,
      percentage: item.total === 0 ? 0 : Math.round((item.attended / item.total) * 100)
    }));

    res.json(list);
  } catch (error) {
    res.status(500).json({ message: "Failed to generate attendance analytics", error: error.message });
  }
};

module.exports = {
  getTodayClasses,
  getStudentsForAttendance,
  markAttendance,
  getAttendanceReport,
  getAttendanceAnalytics,
};