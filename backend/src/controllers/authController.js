const User = require('../models/User');
const { createSendToken } = require('../utils/jwt');

exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ error: 'Email already registered.' });

    // Allow user/developer at signup; admin only set by existing admin
    const safeRole = ['user', 'developer'].includes(role) ? role : 'user';
    const user = await User.create({ name, email, password, role: safeRole });
    createSendToken(user, 201, res);
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ error: 'Invalid email or password.' });
    if (!user.isActive)
      return res.status(401).json({ error: 'Account deactivated. Contact admin.' });
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });
    createSendToken(user, 200, res);
  } catch (err) {
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ success: true, user });
  } catch { res.status(500).json({ error: 'Failed to fetch user.' }); }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, avatar } = req.body;
    const user = await User.findByIdAndUpdate(req.user._id, { name, avatar }, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch { res.status(500).json({ error: 'Profile update failed.' }); }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(currentPassword)))
      return res.status(401).json({ error: 'Current password incorrect.' });
    user.password = newPassword;
    user.passwordChangedAt = new Date();
    await user.save();
    createSendToken(user, 200, res);
  } catch { res.status(500).json({ error: 'Password change failed.' }); }
};
