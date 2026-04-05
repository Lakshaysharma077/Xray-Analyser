const express = require('express');
const router = express.Router();
const { getNotifications, markRead, markOneRead } = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getNotifications);
router.patch('/read-all', markRead);
router.patch('/:id/read', markOneRead);

module.exports = router;
