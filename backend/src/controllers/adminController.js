const User = require('../models/User');
const QueryHistory = require('../models/QueryHistory');

exports.getStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalQueries = await QueryHistory.countDocuments();
    const activeToday = await QueryHistory.countDocuments({ createdAt: { $gte: new Date(new Date().setHours(0,0,0,0)) } });
    const dangerousQueries = await QueryHistory.countDocuments({ isDangerous: true });
    const rbacBlocked = await QueryHistory.countDocuments({ rbacBlocked: true });
    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5).select('-password');
    const queryByType = await QueryHistory.aggregate([{ $group: { _id: '$queryType', count: { $sum: 1 } } }]);
    const usersByRole = await User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]);
    res.json({ success: true, data: { totalUsers, totalQueries, activeToday, dangerousQueries, rbacBlocked, recentUsers, queryByType, usersByRole } });
  } catch { res.status(500).json({ error: 'Failed to fetch admin stats.' }); }
};

exports.getUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const users = await User.find().sort({ createdAt: -1 }).skip((page-1)*limit).limit(parseInt(limit));
    const total = await User.countDocuments();
    res.json({ success: true, data: users, pagination: { total, page: parseInt(page) } });
  } catch { res.status(500).json({ error: 'Failed to fetch users.' }); }
};

exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });
    res.json({ success: true, isActive: user.isActive });
  } catch { res.status(500).json({ error: 'Failed to update user status.' }); }
};

exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!['user','developer','admin'].includes(role)) return res.status(400).json({ error: 'Invalid role.' });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    user.role = role;
    await user.save(); // pre-save hook sets permissions
    res.json({ success: true, data: user });
  } catch { res.status(500).json({ error: 'Failed to update role.' }); }
};

exports.updateUserPermissions = async (req, res) => {
  try {
    const { permissions } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { permissions }, { new: true });
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ success: true, data: user });
  } catch { res.status(500).json({ error: 'Failed to update permissions.' }); }
};
