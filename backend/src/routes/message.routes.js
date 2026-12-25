const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const {
  getConversations,
  getChatHistory,
  sendMessage,
  sendSectionBroadcast,
  deleteMessage,
  getChatContacts
} = require('../controllers/message.controller');

router.use(protect);

router.get('/', getConversations);
router.get('/contacts', getChatContacts);
router.get('/history', getChatHistory);
router.post('/', sendMessage);
router.post('/broadcast', sendSectionBroadcast);
router.delete('/:messageId', deleteMessage);

module.exports = router;
