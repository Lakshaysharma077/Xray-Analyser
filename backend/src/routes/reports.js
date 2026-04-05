// reports.js - alias for xray reports
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const XrayReport = require('../models/XrayReport');

router.use(protect);
router.get('/', async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [reports, total] = await Promise.all([
    XrayReport.find({ user: req.user.id }).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
    XrayReport.countDocuments({ user: req.user.id }),
  ]);
  res.json({ success: true, data: reports, pagination: { current: parseInt(page), total: Math.ceil(total / limit), totalRecords: total } });
});

router.get('/:id', async (req, res) => {
  const report = await XrayReport.findOne({ _id: req.params.id, user: req.user.id });
  if (!report) return res.status(404).json({ success: false, message: 'Report not found.' });
  res.json({ success: true, data: report });
});

module.exports = router;
