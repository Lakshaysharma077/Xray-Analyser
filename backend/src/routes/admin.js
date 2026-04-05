const express = require('express');
const router = express.Router();
const { getStats, getUsers, toggleUserStatus, getAllReports } = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));
router.get('/stats', getStats);
router.get('/users', getUsers);
router.patch('/users/:id/toggle', toggleUserStatus);
router.get('/reports', getAllReports);

module.exports = router;
