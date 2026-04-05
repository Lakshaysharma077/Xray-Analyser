const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
require('dotenv').config();

const { connectDB } = require('./src/config/db');
const { swaggerSpec } = require('./src/utils/swagger');
const errorHandler = require('./src/middleware/errorHandler');
const logger = require('./src/utils/logger');

// Routes
const authRoutes = require('./src/routes/auth');
const xrayRoutes = require('./src/routes/xray');
const reportRoutes = require('./src/routes/reports');
const contactRoutes = require('./src/routes/contact');
const adminRoutes = require('./src/routes/admin');
const notificationRoutes = require('./src/routes/notifications');

const app = express();
connectDB();

// Security
app.use(helmet({ contentSecurityPolicy: false }));
app.use(mongoSanitize());

// Rate Limiting
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20,
  message: { success: false, message: 'Too many attempts, try again later.' }
});
app.use('/api/', limiter);
app.use('/api/auth/', authLimiter);

// Middleware
app.use(compression());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined', { stream: { write: msg => logger.info(msg.trim()) } }));

// Static uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Swagger Docs
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { background-color: #030712; }',
  customSiteTitle: 'XrayAI API Docs',
}));

// Health Check
app.get('/api/health', (req, res) => res.json({
  success: true, message: 'XrayAI API running', version: '1.0.0',
  db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  timestamp: new Date().toISOString()
}));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/xray', xrayRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

// 404
app.use('*', (req, res) => res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` }));

// Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  logger.info(`🚀 XrayAI Server running on port ${PORT} [${process.env.NODE_ENV}]`);
  logger.info(`📚 Docs: http://localhost:${PORT}/api/docs`);
});

process.on('unhandledRejection', err => {
  logger.error(`Unhandled Rejection: ${err.message}`);
  server.close(() => process.exit(1));
});

module.exports = app;
