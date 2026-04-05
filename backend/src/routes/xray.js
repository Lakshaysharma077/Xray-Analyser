const express = require('express');
const router = express.Router();
const { uploadAndAnalyze, getReports, getReport, deleteReport, getDashboardStats } = require('../controllers/xrayController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);
router.get('/stats', getDashboardStats);
router.get('/reports', getReports);
router.get('/reports/:id', getReport);
router.delete('/reports/:id', deleteReport);
router.post('/upload', upload.single('xray'), uploadAndAnalyze);

module.exports = router;
