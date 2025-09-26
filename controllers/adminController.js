const Admin = require('../models/Admin');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Admin Login
const loginAdmin = async (req, res) => {
  try {
    console.log('Login request received:', {
      body: req.body,
      headers: req.headers,
      method: req.method,
      url: req.url
    });
    
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        error: 'Username and password are required',
        success: false
      });
    }

    const admin = await Admin.findOne({ username });
    if (!admin) {
      return res.status(401).json({
        error: 'Invalid credentials',
        success: false
      });
    }

    const isPasswordValid = await admin.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Invalid credentials',
        success: false
      });
    }

    // Update last login
    admin.lastLogin = new Date();
    await admin.save();

    const token = jwt.sign(
      { id: admin._id, username: admin.username, role: admin.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        admin: {
          id: admin._id,
          username: admin.username,
          email: admin.email,
          role: admin.role,
          lastLogin: admin.lastLogin
        }
      }
    });

  } catch (error) {
    console.error('Admin login error:', error);
    console.error('Error stack:', error.stack);
    console.error('Error details:', {
      message: error.message,
      name: error.name,
      code: error.code
    });
    res.status(500).json({
      error: 'Internal server error',
      success: false,
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get Admin Profile
const getAdminProfile = (req, res) => {
  res.json({
    success: true,
    data: {
      id: req.admin._id,
      username: req.admin.username,
      email: req.admin.email,
      role: req.admin.role,
      lastLogin: req.admin.lastLogin
    }
  });
};

// Admin Logout
const logoutAdmin = (req, res) => {
  res.json({
    success: true,
    message: 'Logout successful'
  });
};

// Create New Admin (Super Admin only)
const createAdmin = async (req, res) => {
  try {
    const { username, password, email, role = 'admin' } = req.body;

    if (req.admin.role !== 'superadmin') {
      return res.status(403).json({
        error: 'Access denied. Super admin required.',
        success: false
      });
    }

    if (!username || !password || !email) {
      return res.status(400).json({
        error: 'Username, password, and email are required',
        success: false
      });
    }

    const existingAdmin = await Admin.findOne({
      $or: [{ username }, { email }]
    });

    if (existingAdmin) {
      return res.status(400).json({
        error: 'Admin with this username or email already exists',
        success: false
      });
    }

    const newAdmin = new Admin({
      username,
      password,
      email,
      role
    });

    await newAdmin.save();

    res.status(201).json({
      success: true,
      message: 'Admin created successfully',
      data: {
        id: newAdmin._id,
        username: newAdmin.username,
        email: newAdmin.email,
        role: newAdmin.role
      }
    });

  } catch (error) {
    console.error('Create admin error:', error);
    res.status(500).json({
      error: 'Internal server error',
      success: false
    });
  }
};

// Get All Admins (Super Admin only)
const getAllAdmins = async (req, res) => {
  try {
    if (req.admin.role !== 'superadmin') {
      return res.status(403).json({
        error: 'Access denied. Super admin required.',
        success: false
      });
    }

    const admins = await Admin.find({}, '-password').sort({ createdAt: -1 });

    res.json({
      success: true,
      data: admins
    });

  } catch (error) {
    console.error('Get admins error:', error);
    res.status(500).json({
      error: 'Internal server error',
      success: false
    });
  }
};

module.exports = {
  loginAdmin,
  getAdminProfile,
  logoutAdmin,
  createAdmin,
  getAllAdmins
};
