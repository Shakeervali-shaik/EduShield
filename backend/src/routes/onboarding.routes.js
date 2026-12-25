const express = require('express');
const router = express.Router();
const { getInviteDetails, joinByInvite } = require('../controllers/onboarding.controller');

router.get('/:inviteCode', getInviteDetails);
router.post('/:inviteCode', joinByInvite);

module.exports = router;
