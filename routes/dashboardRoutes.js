const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');
const { authenticateAdmin } = require('../middleware/auth');

// Protected routes (Admin only)
router.get('/stats', authenticateAdmin, contactController.getDashboardStats);

module.exports = router;
