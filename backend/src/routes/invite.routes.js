const express = require('express');
const router = express.Router();
const {
  generateInvite,
  getInvites,
  revokeInvite,
  getInviteDetails,
  joinSection,
  regenerateInvite
} = require('../controllers/invite.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

// Public join routes
router.get('/join/:inviteCode', getInviteDetails);
router.post('/join/:inviteCode', joinSection);

// Mentor-only invite management routes
router.post('/mentor/sections/:sectionId/invite', protect, authorize('mentor'), generateInvite);
router.get('/mentor/sections/:sectionId/invite', protect, authorize('mentor'), getInvites);
router.get('/mentor/sections/:sectionId/invites', protect, authorize('mentor'), getInvites);
router.delete('/mentor/sections/:sectionId/invite/:inviteCode', protect, authorize('mentor'), revokeInvite);
router.delete('/mentor/invites/:inviteId', protect, authorize('mentor'), require('../controllers/invite.controller').revokeInviteById);
router.post('/mentor/invites/:inviteId/regenerate', protect, authorize('mentor'), regenerateInvite);

module.exports = router;
