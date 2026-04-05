const User = require('../models/User');
const XrayReport = require('../models/XrayReport');
const Contact = require('../models/Contact');

exports.getStats = async (req, res, next) => {
  try {
    const [totalUsers, totalReports, completedReports, contacts] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      XrayReport.countDocuments(),
      XrayReport.countDocuments({ status: 'completed' }),
      Contact.countDocuments({ status: 'new' }),
    ]);
    const recentReports = await XrayReport.find().sort({ createdAt: -1 }).limit(10).populate('user', 'name email');
    res.status(200).json({ success: true, data: { totalUsers, totalReports, completedReports, pendingContacts: contacts, recentReports } });
  } catch (err) { next(err); }
};

exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search, role } = req.query;
    const query = {};
    if (search) query.$or = [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];
    if (role) query.role = role;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [users, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      User.countDocuments(query),
    ]);
    res.status(200).json({ success: true, data: users, pagination: { current: parseInt(page), total: Math.ceil(total / parseInt(limit)), totalRecords: total } });
  } catch (err) { next(err); }
};

exports.toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });
    res.status(200).json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}.`, data: user });
  } catch (err) { next(err); }
};

exports.getAllReports = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [reports, total] = await Promise.all([
      XrayReport.find().sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).populate('user', 'name email'),
      XrayReport.countDocuments(),
    ]);
    res.status(200).json({ success: true, data: reports, pagination: { current: parseInt(page), total: Math.ceil(total / parseInt(limit)), totalRecords: total } });
  } catch (err) { next(err); }
};
