const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateAdmin, requireSuperAdmin } = require('../middleware/auth');

// Public routes
router.post('/login', adminController.loginAdmin);

// Protected routes
router.get('/profile', authenticateAdmin, adminController.getAdminProfile);
router.post('/logout', authenticateAdmin, adminController.logoutAdmin);

// Super admin only routes
router.post('/create', authenticateAdmin, requireSuperAdmin, adminController.createAdmin);
router.get('/all', authenticateAdmin, requireSuperAdmin, adminController.getAllAdmins);

module.exports = router;
