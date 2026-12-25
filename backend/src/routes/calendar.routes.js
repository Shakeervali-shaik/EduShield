const express = require('express');
const router = express.Router();
const { createEvent, getEvents, deleteEvent } = require('../controllers/calendar.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.post('/', protect, authorize('mentor'), createEvent);
router.get('/', protect, getEvents);
router.delete('/:id', protect, authorize('mentor'), deleteEvent);

module.exports = router;
