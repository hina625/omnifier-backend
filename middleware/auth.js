const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

const authenticateAdmin = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ 
        error: 'Access denied. No token provided.',
        success: false 
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const admin = await Admin.findById(decoded.id).select('-password');
    
    if (!admin) {
      return res.status(401).json({ 
        error: 'Invalid token.',
        success: false 
      });
    }

    req.admin = admin;
    next();
  } catch (error) {
    res.status(401).json({ 
      error: 'Invalid token.',
      success: false 
    });
  }
};

const requireSuperAdmin = (req, res, next) => {
  if (req.admin.role !== 'superadmin') {
    return res.status(403).json({
      error: 'Access denied. Super admin required.',
      success: false
    });
  }
  next();
};

module.exports = {
  authenticateAdmin,
  requireSuperAdmin
};
