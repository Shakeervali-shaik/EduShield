const express = require('express');
const router = express.Router();
const { 
  chatWithBuddy, 
  getChatHistory, 
  getLabels, 
  createLabel, 
  deleteLabel 
} = require('../controllers/ai.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

// Protect all AI Buddy routes for students, faculty, and mentors
router.use(protect, authorize('student', 'faculty', 'mentor'));

router.post('/chat', chatWithBuddy);
router.get('/history', getChatHistory);

router.get('/labels', getLabels);
router.post('/labels', createLabel);
router.delete('/labels/:labelId', deleteLabel);

module.exports = router;
