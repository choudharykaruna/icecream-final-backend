const roleMiddleware = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      console.warn('Access denied: Missing user or role in request');
      return res.status(401).json({ message: 'Unauthorized: No user data found' });
    }

    const userRole = req.user.role.trim().toLowerCase();
    const normalizedRoles = allowedRoles.map(r => r.toLowerCase());

    if (!normalizedRoles.includes(userRole)) {
      console.warn(`Access denied: role '${userRole}' not in [${normalizedRoles.join(', ')}]`);
      return res.status(403).json({ message: `Access denied: '${req.user.role}' role is not allowed` });
    }

    next();
  };
};

export default roleMiddleware;
