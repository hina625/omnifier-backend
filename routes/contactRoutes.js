const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');
const replyController = require('../controllers/replyController');
const { authenticateAdmin } = require('../middleware/auth');

// Public routes
router.post('/', contactController.submitContact);

// Protected routes (Admin only)
router.get('/', authenticateAdmin, contactController.getAllContacts);
router.get('/:id', authenticateAdmin, contactController.getContactById);
router.patch('/:id/read', authenticateAdmin, contactController.markContactAsRead);
router.delete('/:id', authenticateAdmin, contactController.deleteContact);

// Reply routes (Admin only)
router.post('/:contactId/reply', authenticateAdmin, replyController.sendReply);
router.get('/:contactId/replies', authenticateAdmin, replyController.getRepliesForContact);
router.get('/replies/all', authenticateAdmin, replyController.getAllReplies);
router.get('/replies/stats', authenticateAdmin, replyController.getReplyStats);
router.get('/replies/:id', authenticateAdmin, replyController.getReplyById);
router.post('/replies/:id/resend', authenticateAdmin, replyController.resendReply);
router.delete('/replies/:id', authenticateAdmin, replyController.deleteReply);

module.exports = router;
