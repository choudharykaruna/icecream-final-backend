import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// ---------------------- Auth Middleware ----------------------
export const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Unauthorized: No token provided' });
    }

    const token = authHeader.split(' ')[1];

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      console.error('❌ Invalid token:', err.message);
      return res.status(401).json({ message: 'Unauthorized: Invalid or expired token' });
    }

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'Unauthorized: User not found' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is deactivated. Contact support.' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('❌ authMiddleware error:', error);
    return res.status(500).json({ message: 'Internal server error in authentication middleware' });
  }
};

// ---------------------- Role Middleware ----------------------
export const roleMiddleware = (allowedRoles = []) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({ message: 'Unauthorized: No user role found' });
    }

    const userRole = req.user.role.trim().toLowerCase();
    const normalizedRoles = allowedRoles.map(role => role.toLowerCase());

    if (!normalizedRoles.includes(userRole)) {
      return res.status(403).json({ message: `Access denied: '${req.user.role}' role is not permitted` });
    }

    next();
  };
};
