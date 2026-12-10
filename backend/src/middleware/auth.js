const { verifyToken } = require('../utils/jwt');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization?.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) return res.status(401).json({ error: 'Access denied. Please log in.' });

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id).select('-password');

    if (!user)           return res.status(401).json({ error: 'User no longer exists.' });
    if (!user.isActive)  return res.status(401).json({ error: 'Account deactivated. Contact admin.' });
    if (user.changedPasswordAfter(decoded.iat))
                         return res.status(401).json({ error: 'Password changed. Please log in again.' });

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError')  return res.status(401).json({ error: 'Invalid token.' });
    if (err.name === 'TokenExpiredError')  return res.status(401).json({ error: 'Token expired. Please log in again.' });
    return res.status(500).json({ error: 'Authentication error.' });
  }
};

const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: `Access restricted to: ${roles.join(', ')}.` });
  }
  next();
};

module.exports = { protect, restrictTo };
