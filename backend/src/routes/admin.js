const express = require('express');
const router = express.Router();
const { getStats, getUsers, toggleUserStatus, updateUserRole, updateUserPermissions } = require('../controllers/adminController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect, restrictTo('admin'));
router.get('/stats', getStats);
router.get('/users', getUsers);
router.put('/users/:id/toggle', toggleUserStatus);
router.put('/users/:id/role', updateUserRole);
router.put('/users/:id/permissions', updateUserPermissions);

module.exports = router;
