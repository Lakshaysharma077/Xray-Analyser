const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from backend/.env
dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/xrayai';

// Define Schema locally to avoid imports mismatch
const xrayReportSchema = new mongoose.Schema({
  reportId: String,
  originalImage: String,
  status: String,
  prediction: {
    disease: String,
    confidence: Number,
    allScores: { type: Map, of: Number }
  },
  createdAt: Date
});

const XrayReport = mongoose.model('XrayReport', xrayReportSchema);

async function main() {
  try {
    console.log(`Connecting to MongoDB...`);
    await mongoose.connect(MONGO_URI);
    console.log(`Connected successfully.`);

    const reports = await XrayReport.find().sort({ createdAt: -1 }).limit(30);
    console.log(`\nLast 5 Reports:`);
    reports.forEach((r, idx) => {
      console.log(`-----------------------------------------------`);
      console.log(`Index: ${idx + 1}`);
      console.log(`Report ID: ${r.reportId}`);
      console.log(`Image: ${r.originalImage}`);
      console.log(`Status: ${r.status}`);
      console.log(`Prediction: ${r.prediction?.disease} (${r.prediction?.confidence}%)`);
      if (r.prediction?.allScores) {
        console.log(`All Scores:`, Object.fromEntries(r.prediction.allScores));
      }
      console.log(`Created At: ${r.createdAt}`);
    });

  } catch (err) {
    console.error(`Error:`, err);
  } finally {
    await mongoose.connection.close();
  }
}

main();
