const AcademicEvent = require('../models/AcademicEvent');
const { logAction } = require('./audit.controller');
const Section = require('../models/Section');
const StudentProfile = require('../models/StudentProfile');
const FacultyProfile = require('../models/FacultyProfile');

const createEvent = async (req, res) => {
  try {
    const { title, description, startDate, endDate, eventType, sectionId } = req.body;

    if (!title || !startDate || !endDate || !eventType) {
      return res.status(400).json({ message: 'Title, start date, end date, and event type are required' });
    }

    const event = await AcademicEvent.create({
      title,
      description: description || '',
      startDate,
      endDate,
      eventType,
      creator: req.user.id,
      section: sectionId || null
    });

    // Log action
    await logAction({
      userId: req.user.id,
      role: req.user.role,
      action: 'Create Calendar Event',
      entityType: 'AcademicEvent',
      entityId: event._id,
      metadata: { title, eventType }
    });

    res.status(201).json(event);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getEvents = async (req, res) => {
  try {
    if (req.user.role === 'student') {
      const studentProfile = await StudentProfile.findOne({ user: req.user.id });
      const sectionId = studentProfile ? studentProfile.section : null;

      const events = await AcademicEvent.find({
        $or: [
          { section: null },
          ...(sectionId ? [{ section: sectionId }] : [])
        ]
      }).sort({ startDate: 1 });

      return res.json(events);
    }

    if (req.user.role === 'faculty') {
      const facultyProfile = await FacultyProfile.findOne({ user: req.user.id });
      const sections = facultyProfile ? await Section.find({ faculty: facultyProfile._id }) : [];
      const sectionIds = sections.map(s => s._id);

      const events = await AcademicEvent.find({
        $or: [
          { section: null },
          { section: { $in: sectionIds } }
        ]
      }).sort({ startDate: 1 });

      return res.json(events);
    }

    // Mentor sees all events
    const events = await AcademicEvent.find({
      $or: [
        { creator: req.user.id },
        { section: null }
      ]
    }).sort({ startDate: 1 });

    res.json(events);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteEvent = async (req, res) => {
  try {
    const event = await AcademicEvent.findOne({ _id: req.params.id, creator: req.user.id });
    if (!event) {
      return res.status(404).json({ message: 'Event not found or unauthorized' });
    }

    await AcademicEvent.findByIdAndDelete(req.params.id);

    // Log action
    await logAction({
      userId: req.user.id,
      role: req.user.role,
      action: 'Delete Calendar Event',
      entityType: 'AcademicEvent',
      entityId: event._id,
      metadata: { title: event.title, eventType: event.eventType }
    });

    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createEvent,
  getEvents,
  deleteEvent
};
