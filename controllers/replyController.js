const Reply = require('../models/Reply');
const Contact = require('../models/Contact');
const Admin = require('../models/Admin');
const nodemailer = require('nodemailer');

// Create email transporter
const createTransporter = () => {
  // Check if email credentials are configured
  const emailUser = process.env.EMAIL_USER || 'your-email@gmail.com';
  const emailPass = process.env.EMAIL_PASS || 'your-app-password';
  
  console.log('Email configuration:', {
    user: emailUser,
    hasPassword: !!emailPass && emailPass !== 'your-app-password'
  });

  // If email is not configured, use test account
  if (emailUser === 'your-email@gmail.com' || emailPass === 'your-app-password') {
    console.log('Using test email configuration');
    return nodemailer.createTransporter({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: {
        user: 'ethereal.user@ethereal.email',
        pass: 'ethereal.pass'
      }
    });
  }

  return nodemailer.createTransporter({
    service: 'gmail',
    auth: {
      user: emailUser,
      pass: emailPass
    }
  });
};

// Send Reply to Contact
const sendReply = async (req, res) => {
  try {
    console.log('Reply request received:', {
      body: req.body,
      params: req.params,
      adminId: req.admin?.id
    });

    const { contactId, subject, message } = req.body;
    const adminId = req.admin.id;

    // Validation
    if (!contactId || !subject || !message) {
      console.log('Validation failed:', { contactId, subject, message });
      return res.status(400).json({
        error: 'Contact ID, subject, and message are required',
        success: false
      });
    }

    // Check if contact exists
    const contact = await Contact.findById(contactId);
    if (!contact) {
      return res.status(404).json({
        error: 'Contact not found',
        success: false
      });
    }

    // Create reply record
    const reply = new Reply({
      contactId,
      adminId,
      subject: subject.trim(),
      message: message.trim(),
      status: 'pending'
    });

    await reply.save();

    // Send email
    try {
      const transporter = createTransporter();
      const emailUser = process.env.EMAIL_USER || 'your-email@gmail.com';
      
      const mailOptions = {
        from: emailUser,
        to: contact.email,
        subject: `Re: ${contact.subject}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Reply from Omnifier Team</h2>
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3>Original Message:</h3>
              <p><strong>Subject:</strong> ${contact.subject}</p>
              <p><strong>Message:</strong></p>
              <p style="background: white; padding: 15px; border-radius: 4px;">${contact.message}</p>
            </div>
            <div style="background: #e8f4fd; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3>Our Reply:</h3>
              <p><strong>Subject:</strong> ${subject}</p>
              <p><strong>Message:</strong></p>
              <p style="background: white; padding: 15px; border-radius: 4px;">${message}</p>
            </div>
            <hr style="margin: 30px 0;">
            <p style="color: #666; font-size: 14px;">
              This is an automated reply from Omnifier. Please do not reply to this email directly.
              If you need further assistance, please contact us through our website.
            </p>
          </div>
        `
      };

      console.log('Sending email to:', contact.email);
      console.log('Email options:', {
        from: mailOptions.from,
        to: mailOptions.to,
        subject: mailOptions.subject
      });

      const emailResult = await transporter.sendMail(mailOptions);
      console.log('Email sent successfully:', emailResult.messageId);
      
      // Update reply status
      reply.status = 'sent';
      reply.sentAt = new Date();
      await reply.save();

      // Mark contact as read
      contact.isRead = true;
      await contact.save();

      res.json({
        success: true,
        message: 'Reply sent successfully',
        data: {
          replyId: reply._id,
          contactId: contact._id,
          sentAt: reply.sentAt
        }
      });

    } catch (emailError) {
      console.error('Email sending failed:', emailError);
      
      // Update reply status to failed
      reply.status = 'failed';
      reply.errorMessage = emailError.message;
      await reply.save();

      // Still return success but with warning
      res.json({
        success: true,
        message: 'Reply saved but email sending failed',
        warning: 'Email could not be sent. Please check email configuration.',
        data: {
          replyId: reply._id,
          contactId: contact._id,
          emailError: emailError.message
        }
      });
    }

  } catch (error) {
    console.error('Error sending reply:', error);
    res.status(500).json({
      error: 'Internal server error',
      success: false
    });
  }
};

// Get All Replies for a Contact
const getRepliesForContact = async (req, res) => {
  try {
    const { contactId } = req.params;
    const adminId = req.admin.id;

    const replies = await Reply.find({ contactId })
      .populate('adminId', 'username email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: replies
    });

  } catch (error) {
    console.error('Error fetching replies:', error);
    res.status(500).json({
      error: 'Internal server error',
      success: false
    });
  }
};

// Get All Replies (Admin Dashboard)
const getAllReplies = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = 'all' } = req.query;
    const adminId = req.admin.id;

    // Build filter
    let filter = {};
    if (status !== 'all') {
      filter.status = status;
    }

    const skip = (page - 1) * limit;

    const replies = await Reply.find(filter)
      .populate('contactId', 'name email subject')
      .populate('adminId', 'username email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Reply.countDocuments(filter);

    res.json({
      success: true,
      data: replies,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total: total
      }
    });

  } catch (error) {
    console.error('Error fetching replies:', error);
    res.status(500).json({
      error: 'Internal server error',
      success: false
    });
  }
};

// Get Reply by ID
const getReplyById = async (req, res) => {
  try {
    const reply = await Reply.findById(req.params.id)
      .populate('contactId', 'name email subject message')
      .populate('adminId', 'username email');

    if (!reply) {
      return res.status(404).json({
        error: 'Reply not found',
        success: false
      });
    }

    res.json({
      success: true,
      data: reply
    });

  } catch (error) {
    console.error('Error fetching reply:', error);
    res.status(500).json({
      error: 'Internal server error',
      success: false
    });
  }
};

// Resend Failed Reply
const resendReply = async (req, res) => {
  try {
    const replyId = req.params.id;
    const adminId = req.admin.id;

    const reply = await Reply.findById(replyId)
      .populate('contactId', 'name email subject message');

    if (!reply) {
      return res.status(404).json({
        error: 'Reply not found',
        success: false
      });
    }

    if (reply.status === 'sent') {
      return res.status(400).json({
        error: 'Reply has already been sent',
        success: false
      });
    }

    // Try to send email again
    try {
      const transporter = createTransporter();
      
      const mailOptions = {
        from: process.env.EMAIL_USER || 'your-email@gmail.com',
        to: reply.contactId.email,
        subject: `Re: ${reply.contactId.subject}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Reply from Omnifier Team</h2>
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3>Original Message:</h3>
              <p><strong>Subject:</strong> ${reply.contactId.subject}</p>
              <p><strong>Message:</strong></p>
              <p style="background: white; padding: 15px; border-radius: 4px;">${reply.contactId.message}</p>
            </div>
            <div style="background: #e8f4fd; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3>Our Reply:</h3>
              <p><strong>Subject:</strong> ${reply.subject}</p>
              <p><strong>Message:</strong></p>
              <p style="background: white; padding: 15px; border-radius: 4px;">${reply.message}</p>
            </div>
            <hr style="margin: 30px 0;">
            <p style="color: #666; font-size: 14px;">
              This is an automated reply from Omnifier. Please do not reply to this email directly.
              If you need further assistance, please contact us through our website.
            </p>
          </div>
        `
      };

      await transporter.sendMail(mailOptions);
      
      // Update reply status
      reply.status = 'sent';
      reply.sentAt = new Date();
      reply.errorMessage = null;
      await reply.save();

      res.json({
        success: true,
        message: 'Reply resent successfully',
        data: {
          replyId: reply._id,
          sentAt: reply.sentAt
        }
      });

    } catch (emailError) {
      console.error('Email resending failed:', emailError);
      
      reply.status = 'failed';
      reply.errorMessage = emailError.message;
      await reply.save();

      res.status(500).json({
        error: 'Failed to resend email reply',
        success: false,
        details: emailError.message
      });
    }

  } catch (error) {
    console.error('Error resending reply:', error);
    res.status(500).json({
      error: 'Internal server error',
      success: false
    });
  }
};

// Delete Reply
const deleteReply = async (req, res) => {
  try {
    const reply = await Reply.findByIdAndDelete(req.params.id);

    if (!reply) {
      return res.status(404).json({
        error: 'Reply not found',
        success: false
      });
    }

    res.json({
      success: true,
      message: 'Reply deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting reply:', error);
    res.status(500).json({
      error: 'Internal server error',
      success: false
    });
  }
};

// Get Reply Statistics
const getReplyStats = async (req, res) => {
  try {
    const totalReplies = await Reply.countDocuments();
    const sentReplies = await Reply.countDocuments({ status: 'sent' });
    const failedReplies = await Reply.countDocuments({ status: 'failed' });
    const pendingReplies = await Reply.countDocuments({ status: 'pending' });

    // Today's replies
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayReplies = await Reply.countDocuments({
      createdAt: { $gte: today }
    });

    // This week's replies
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const lastWeekReplies = await Reply.countDocuments({
      createdAt: { $gte: weekAgo }
    });

    res.json({
      success: true,
      data: {
        totalReplies,
        sentReplies,
        failedReplies,
        pendingReplies,
        todayReplies,
        lastWeekReplies,
        successRate: totalReplies > 0 ? ((sentReplies / totalReplies) * 100).toFixed(1) : 0
      }
    });

  } catch (error) {
    console.error('Error fetching reply stats:', error);
    res.status(500).json({
      error: 'Internal server error',
      success: false
    });
  }
};

module.exports = {
  sendReply,
  getRepliesForContact,
  getAllReplies,
  getReplyById,
  resendReply,
  deleteReply,
  getReplyStats
};
