const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['analysis', 'report', 'system', 'reminder'], default: 'system' },
  isRead: { type: Boolean, default: false },
  link: String,
  reportId: { type: mongoose.Schema.Types.ObjectId, ref: 'XrayReport' },
}, { timestamps: true });

notificationSchema.index({ user: 1, isRead: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
