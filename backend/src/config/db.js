const mongoose = require('mongoose');
const dns = require('dns');
const logger = require('../utils/logger');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    logger.info(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    // Check if the error is related to DNS / querySrv resolution
    if (
      error.message.includes('querySrv') ||
      error.message.includes('ENOTFOUND') ||
      error.message.includes('ECONNREFUSED')
    ) {
      logger.warn(`⚠️ MongoDB connection failed due to DNS/querySrv issue. Retrying with public DNS servers (8.8.8.8, 1.1.1.1)...`);
      try {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        const conn = await mongoose.connect(process.env.MONGO_URI);
        logger.info(`✅ MongoDB Connected (via Public DNS): ${conn.connection.host}`);
        return;
      } catch (retryError) {
        logger.error(`MongoDB Connection Failed after DNS retry: ${retryError.message}`);
      }
    } else {
      logger.error(`MongoDB Connection Failed: ${error.message}`);
    }
    process.exit(1);
  }
};

module.exports = { connectDB };
