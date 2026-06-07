const mongoose = require('mongoose');

const xrayReportSchema = new mongoose.Schema({
  reportId: { type: String, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  originalImage: { type: String, required: true },
  processedImage: { type: String },
  status: { type: String, enum: ['processing', 'completed', 'failed'], default: 'processing' },
  failureReason: { type: String },
  bodyPart: { type: String, enum: ['chest'], default: 'chest' },
  prediction: {
    disease: { type: String },
    confidence: { type: Number, min: 0, max: 100 },
    severity: { type: String, enum: ['normal', 'mild', 'moderate', 'severe'] },
    findings: [String],
    recommendations: [String],
    infectedRegions: [{
      x: Number, y: Number, width: Number, height: Number, label: String, confidence: Number
    }],
    heatmap: { type: String },            // base64 Grad-CAM overlay from Python ML service
    allScores: { type: Map, of: Number }, // per-class confidence: { "COVID-19": 82.3, "Normal": 10.1, ... }
    source: { type: String, default: 'ml_model' },
  },
  aiModel: { type: String, default: 'XrayAI-v2.1' },
  processingTime: Number,
  isDownloaded: { type: Boolean, default: false },
  doctorReview: {
    reviewed: { type: Boolean, default: false },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: String,
    reviewedAt: Date
  },
  patientNotes: String,
}, { timestamps: true });

xrayReportSchema.pre('save', async function(next) {
  if (!this.reportId) {
    const count = await mongoose.model('XrayReport').countDocuments();
    this.reportId = `RPT${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

xrayReportSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('XrayReport', xrayReportSchema);
