
// adminMiddleware.js
const adminMiddleware = (req, res, next) => {
  // your access control logic
  if (req.user && req.user.role === 'admin') {
    return next();
  } else {
    return res.status(403).json({ message: 'Access denied' });
  }
};

export default adminMiddleware;
