const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Invalid email'] },
  password: { type: String, required: true, minlength: 8, select: false },
  role: {
    type: String,
    enum: ['user', 'developer', 'admin'],
    default: 'user'
  },
  // RBAC permissions (auto-set by role, can be overridden by admin)
  permissions: {
    canSelect:   { type: Boolean, default: true },
    canInsert:   { type: Boolean, default: false },
    canUpdate:   { type: Boolean, default: false },
    canDelete:   { type: Boolean, default: false },
    canCreate:   { type: Boolean, default: false },
    canDrop:     { type: Boolean, default: false },
    canAlter:    { type: Boolean, default: false },
    canTruncate: { type: Boolean, default: false },
  },
  avatar: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  queryCount: { type: Number, default: 0 },
  lastLogin: Date,
  passwordChangedAt: Date
}, { timestamps: true });

// Auto-set permissions based on role
userSchema.pre('save', async function(next) {
  if (this.isModified('role')) {
    const rolePerms = {
      user:      { canSelect: true,  canInsert: false, canUpdate: false, canDelete: false, canCreate: false, canDrop: false, canAlter: false, canTruncate: false },
      developer: { canSelect: true,  canInsert: true,  canUpdate: true,  canDelete: false, canCreate: true,  canDrop: false, canAlter: false, canTruncate: false },
      admin:     { canSelect: true,  canInsert: true,  canUpdate: true,  canDelete: true,  canCreate: true,  canDrop: true,  canAlter: true,  canTruncate: true  }
    };
    this.permissions = rolePerms[this.role] || rolePerms.user;
  }
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  next();
});

userSchema.methods.comparePassword = async function(p) { return bcrypt.compare(p, this.password); };
userSchema.methods.changedPasswordAfter = function(iat) {
  if (this.passwordChangedAt) return iat < parseInt(this.passwordChangedAt.getTime() / 1000, 10);
  return false;
};

module.exports = mongoose.model('User', userSchema);
