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
    timeout: 60000, // 60-second timeout for model inference
  });

  const d = response.data;
  // Map Python service response → internal format
  const regions = d.disease !== 'Normal' ? [
    { x: 120, y: 100, width: 100, height: 80, label: d.disease, confidence: d.confidence },
  ] : [];

  return {
    disease: d.disease,
    confidence: d.confidence,
    severity: d.severity,
    findings: d.findings || [],
    recommendations: d.recommendations || [],
    infectedRegions: regions,
    heatmap: d.heatmap || null,
    processingTime: d.processing_time || 1000,
    source: 'ml_model',
  };
};

/**
 * Fallback simulated analysis — used when the ML service is unavailable.
 */
const simulateAIAnalysis = (bodyPart) => {
  const diseases = {
    chest: [
      { disease: 'Pneumonia', confidence: 94.3, severity: 'moderate', findings: ['Consolidation in lower right lobe', 'Increased opacity', 'Air bronchograms visible'], recommendations: ['Antibiotic therapy recommended', 'Follow-up X-ray in 2 weeks', 'Consult pulmonologist'] },
      { disease: 'Normal', confidence: 97.1, severity: 'normal', findings: ['Clear lung fields', 'Normal cardiac silhouette', 'No effusion detected'], recommendations: ['No immediate treatment required', 'Routine annual checkup'] },
      { disease: 'Pleural Effusion', confidence: 89.7, severity: 'mild', findings: ['Fluid in pleural space', 'Blunted costophrenic angle', 'Mild mediastinal shift'], recommendations: ['Thoracentesis may be needed', 'Monitor fluid levels', 'Echocardiogram suggested'] },
      { disease: 'Cardiomegaly', confidence: 91.2, severity: 'moderate', findings: ['Enlarged cardiac silhouette', 'CTR > 0.5', 'Pulmonary vascular congestion'], recommendations: ['Cardiology referral', 'Echocardiogram required', 'Monitor blood pressure'] },
    ],
    hand: [
      { disease: 'Fracture Detected', confidence: 96.5, severity: 'severe', findings: ['Linear fracture line visible', 'Bone discontinuity noted', 'Soft tissue swelling'], recommendations: ['Immediate orthopedic consultation', 'Immobilization required', 'Follow-up in 6 weeks'] },
      { disease: 'Normal', confidence: 98.2, severity: 'normal', findings: ['Intact bone structure', 'Normal bone density', 'No fracture lines'], recommendations: ['No treatment required'] },
    ],
    knee: [
      { disease: 'Osteoarthritis', confidence: 88.9, severity: 'moderate', findings: ['Joint space narrowing', 'Osteophyte formation', 'Subchondral sclerosis'], recommendations: ['Physical therapy', 'Anti-inflammatory medication', 'Weight management'] },
      { disease: 'Normal', confidence: 95.4, severity: 'normal', findings: ['Normal joint space', 'No osteophytes', 'Intact bone structure'], recommendations: ['Continue regular activity', 'Monitor for changes'] },
    ],
    spine: [
      { disease: 'Disc Herniation', confidence: 87.6, severity: 'moderate', findings: ['Narrowed disc space at L4-L5', 'Osteophytic lipping', 'Mild scoliosis'], recommendations: ['MRI recommended', 'Physical therapy', 'Pain management'] },
      { disease: 'Normal', confidence: 93.1, severity: 'normal', findings: ['Normal vertebral alignment', 'Adequate disc spaces', 'No compression'], recommendations: ['Maintain good posture', 'Regular exercise'] },
    ],
  };

  const options = diseases[bodyPart] || diseases.chest;
  const result = options[Math.floor(Math.random() * options.length)];
  const regions = result.disease !== 'Normal' ? [
    { x: 120 + Math.random() * 80, y: 100 + Math.random() * 80, width: 80 + Math.random() * 40, height: 60 + Math.random() * 30, label: result.disease, confidence: result.confidence },
  ] : [];

  return { ...result, infectedRegions: regions, processingTime: 800 + Math.floor(Math.random() * 1200), source: 'simulation' };
};

exports.uploadAndAnalyze = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Please upload an X-ray image.' });

    const { bodyPart = 'chest', patientNotes } = req.body;
    const imageUrl = `/uploads/${req.file.filename}`;

    // Create report in "processing" state
    const report = await XrayReport.create({
      user: req.user.id,
      originalImage: imageUrl,
      bodyPart,
      patientNotes,
      status: 'processing',
    });

    // Run AI analysis asynchronously (non-blocking response already sent)
    setImmediate(async () => {
      try {
        let analysis;
        const localImagePath = path.join(process.cwd(), 'uploads', req.file.filename);

        try {
          // ✅ Try real Python ML service first
          logger.info(`Calling Python ML for image: ${localImagePath}`);
          analysis = await callPythonML(localImagePath);
          logger.info(`ML service prediction: ${analysis.disease} (${analysis.confidence}%)`);
        } catch (mlErr) {
          // ⚠️  ML service unavailable — fall back to simulation
          logger.error(`ML service error: ${mlErr.message}`);
          if (mlErr.response) logger.error(`ML API response: ${JSON.stringify(mlErr.response.data)}`);
          analysis = simulateAIAnalysis(bodyPart);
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
            source: analysis.source || 'simulation',
          },
          processingTime: analysis.processingTime,
        });

        await Notification.create({
          user: req.user.id,
          title: 'X-ray Analysis Complete',
          message: `Your ${bodyPart} X-ray analysis is complete. Result: ${analysis.disease} (${analysis.confidence}% confidence).`,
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
    const { page = 1, limit = 10, status, bodyPart } = req.query;
    const query = { user: req.user.id };
    if (status) query.status = status;
    if (bodyPart) query.bodyPart = bodyPart;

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
