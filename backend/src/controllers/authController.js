const User = require('../models/User');
const Notification = require('../models/Notification');

const sendToken = (user, statusCode, res, message) => {
  const token = user.getSignedJwtToken();
  res.status(statusCode).json({
    success: true, message, token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar }
  });
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ success: false, message: 'Email already registered.' });

    const user = await User.create({ name, email, password, phone, role: role === 'doctor' ? 'doctor' : 'user' });

    // Welcome notification
    await Notification.create({
      user: user._id, title: 'Welcome to XrayAI!',
      message: 'Your account has been created. Upload your first X-ray for AI analysis.',
      type: 'system'
    });

    sendToken(user, 201, res, 'Registration successful! Welcome to XrayAI.');
  } catch (err) { next(err); }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required.' });

    const user = await User.findOne({ email }).select('+password');
    if (!user || !user.isActive) return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    const match = await user.matchPassword(password);
    if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    sendToken(user, 200, res, 'Login successful!');
  } catch (err) { next(err); }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({ success: true, user });
  } catch (err) { next(err); }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const user = await User.findByIdAndUpdate(req.user.id, { name, phone }, { new: true, runValidators: true });
    res.status(200).json({ success: true, message: 'Profile updated.', user });
  } catch (err) { next(err); }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id).select('+password');
    if (!(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ success: false, message: 'Current password incorrect.' });
    }
    user.password = newPassword;
    await user.save();
    sendToken(user, 200, res, 'Password changed successfully.');
  } catch (err) { next(err); }
};

exports.logout = (req, res) => res.status(200).json({ success: true, message: 'Logged out.' });
