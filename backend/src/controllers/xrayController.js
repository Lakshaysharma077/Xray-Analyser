const XrayReport = require('../models/XrayReport');
const Notification = require('../models/Notification');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');
const logger = require('../utils/logger');

// URL for the Python ML microservice
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:5001';

/**
 * Call the Python Flask ML service with the uploaded image.
 * Returns the prediction object or throws on failure.
 */
const callPythonML = async (imagePath) => {
  const absPath = path.resolve(imagePath);
  const form = new FormData();
  form.append('image', fs.createReadStream(absPath), path.basename(absPath));

  const response = await axios.post(`${ML_SERVICE_URL}/predict`, form, {
    headers: form.getHeaders(),
    timeout: 60000,
  });

  const d = response.data;

  return {
    disease: d.disease,
    confidence: d.confidence,
    severity: d.severity,
    findings: d.findings || [],
    recommendations: d.recommendations || [],
    infectedRegions: [],            // Grad-CAM replaces bounding boxes
    heatmap: d.heatmap || null,
    allScores: d.all_scores || {},   // per-class confidence breakdown
    processingTime: d.processing_time || 1000,
    source: 'ml_model',
  };
};

exports.uploadAndAnalyze = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Please upload an X-ray image.' });

    const { patientNotes } = req.body;
    const imageUrl = `/uploads/${req.file.filename}`;

    // Create report in "processing" state
    const report = await XrayReport.create({
      user: req.user.id,
      originalImage: imageUrl,
      bodyPart: 'chest',        // This is a chest-only classifier
      patientNotes,
      status: 'processing',
    });

    // Run AI analysis asynchronously
    setImmediate(async () => {
      try {
        let analysis;
        const localImagePath = path.join(process.cwd(), 'uploads', req.file.filename);

        try {
          logger.info(`Calling Python ML for image: ${localImagePath}`);
          analysis = await callPythonML(localImagePath);
          logger.info(`ML service prediction: ${analysis.disease} (${analysis.confidence}%)`);
        } catch (mlErr) {
          let reason = 'AI processing failed.';
          if (mlErr.response && mlErr.response.data && mlErr.response.data.error) {
            reason = mlErr.response.data.error;
            logger.error(`ML API error: ${reason}`);
          } else {
            logger.error(`ML service error: ${mlErr.message}`);
          }
          
          await XrayReport.findByIdAndUpdate(report._id, { 
            status: 'failed',
            failureReason: reason 
          });
          return;
        }

        await XrayReport.findByIdAndUpdate(report._id, {
          status: 'completed',
          processedImage: imageUrl,
          prediction: {
            disease: analysis.disease,
            confidence: analysis.confidence,
            severity: analysis.severity,
            findings: analysis.findings,
            recommendations: analysis.recommendations,
            infectedRegions: analysis.infectedRegions,
            heatmap: analysis.heatmap || null,
            allScores: analysis.allScores || {},
            source: 'ml_model',
          },
          processingTime: analysis.processingTime,
        });

        await Notification.create({
          user: req.user.id,
          title: 'X-ray Analysis Complete',
          message: `Your chest X-ray analysis is complete. Result: ${analysis.disease} (${analysis.confidence}% confidence).`,
          type: 'analysis',
          reportId: report._id,
          link: `/reports/${report._id}`,
        });
      } catch (err) {
        logger.error(`Analysis pipeline failed: ${err.message}`);
        await XrayReport.findByIdAndUpdate(report._id, { status: 'failed' });
      }
    });

    res.status(201).json({
      success: true,
      message: 'X-ray uploaded. Analysis in progress...',
      data: { reportId: report._id, reportCode: report.reportId, status: 'processing' },
    });
  } catch (err) { next(err); }
};

exports.getReports = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = { user: req.user.id };
    if (status) query.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [reports, total] = await Promise.all([
      XrayReport.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      XrayReport.countDocuments(query),
    ]);

    res.status(200).json({
      success: true, data: reports,
      pagination: { current: parseInt(page), total: Math.ceil(total / parseInt(limit)), totalRecords: total }
    });
  } catch (err) { next(err); }
};

exports.getReport = async (req, res, next) => {
  try {
    const report = await XrayReport.findOne({ _id: req.params.id, user: req.user.id })
      .populate('doctorReview.doctorId', 'name email');
    if (!report) return res.status(404).json({ success: false, message: 'Report not found.' });
    res.status(200).json({ success: true, data: report });
  } catch (err) { next(err); }
};

exports.deleteReport = async (req, res, next) => {
  try {
    const report = await XrayReport.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!report) return res.status(404).json({ success: false, message: 'Report not found.' });
    res.status(200).json({ success: true, message: 'Report deleted.' });
  } catch (err) { next(err); }
};

exports.getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const [total, completed, processing, failed] = await Promise.all([
      XrayReport.countDocuments({ user: userId }),
      XrayReport.countDocuments({ user: userId, status: 'completed' }),
      XrayReport.countDocuments({ user: userId, status: 'processing' }),
      XrayReport.countDocuments({ user: userId, status: 'failed' }),
    ]);

    const recentReports = await XrayReport.find({ user: userId }).sort({ createdAt: -1 }).limit(5);
    res.status(200).json({ success: true, data: { total, completed, processing, failed, recentReports } });
  } catch (err) { next(err); }
};
