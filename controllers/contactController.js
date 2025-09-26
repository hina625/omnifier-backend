const Contact = require('../models/Contact');
const Reply = require('../models/Reply');

// Submit Contact Form
const submitContact = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    // Validation
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ 
        error: 'All fields are required',
        success: false 
      });
    }

    // Create new contact
    const contact = new Contact({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent') || 'Unknown'
    });

    await contact.save();

    res.status(201).json({
      success: true,
      message: 'Contact form submitted successfully',
      data: {
        id: contact._id,
        name: contact.name,
        email: contact.email,
        subject: contact.subject,
        timestamp: contact.createdAt
      }
    });

  } catch (error) {
    console.error('Error submitting contact:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      success: false 
    });
  }
};

// Get All Contacts (Admin only)
const getAllContacts = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = 'all', search = '' } = req.query;
    
    // Build filter
    let filter = {};
    
    if (status === 'read') {
      filter.isRead = true;
    } else if (status === 'unread') {
      filter.isRead = false;
    }
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;
    
    const contacts = await Contact.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .select('-ipAddress -userAgent');

    const total = await Contact.countDocuments(filter);

    res.json({
      success: true,
      data: contacts,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total: total
      }
    });

  } catch (error) {
    console.error('Error fetching contacts:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      success: false 
    });
  }
};

// Get Contact by ID with Replies
const getContactById = async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id)
      .select('-ipAddress -userAgent');
    
    if (!contact) {
      return res.status(404).json({ 
        error: 'Contact not found',
        success: false 
      });
    }

    // Get replies for this contact
    const replies = await Reply.find({ contactId: contact._id })
      .populate('adminId', 'username email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: {
        contact,
        replies
      }
    });

  } catch (error) {
    console.error('Error fetching contact:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      success: false 
    });
  }
};

// Mark Contact as Read
const markContactAsRead = async (req, res) => {
  try {
    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    ).select('-ipAddress -userAgent');

    if (!contact) {
      return res.status(404).json({ 
        error: 'Contact not found',
        success: false 
      });
    }

    res.json({
      success: true,
      message: 'Contact marked as read',
      data: contact
    });

  } catch (error) {
    console.error('Error updating contact:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      success: false 
    });
  }
};

// Delete Contact
const deleteContact = async (req, res) => {
  try {
    const contact = await Contact.findByIdAndDelete(req.params.id);

    if (!contact) {
      return res.status(404).json({ 
        error: 'Contact not found',
        success: false 
      });
    }

    res.json({
      success: true,
      message: 'Contact deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting contact:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      success: false 
    });
  }
};

// Get Dashboard Stats
const getDashboardStats = async (req, res) => {
  try {
    const totalContacts = await Contact.countDocuments();
    const unreadContacts = await Contact.countDocuments({ isRead: false });
    const readContacts = totalContacts - unreadContacts;
    
    // Today's contacts
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayContacts = await Contact.countDocuments({
      createdAt: { $gte: today }
    });

    // This week's contacts
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const lastWeekContacts = await Contact.countDocuments({
      createdAt: { $gte: weekAgo }
    });

    // Reply statistics
    const totalReplies = await Reply.countDocuments();
    const sentReplies = await Reply.countDocuments({ status: 'sent' });
    const failedReplies = await Reply.countDocuments({ status: 'failed' });
    const pendingReplies = await Reply.countDocuments({ status: 'pending' });

    // Contacts with replies
    const contactsWithReplies = await Contact.countDocuments({
      _id: { $in: await Reply.distinct('contactId') }
    });

    const weeklyGrowth = lastWeekContacts > 0 
      ? ((todayContacts - lastWeekContacts) / lastWeekContacts * 100).toFixed(1)
      : 0;

    const replySuccessRate = totalReplies > 0 
      ? ((sentReplies / totalReplies) * 100).toFixed(1)
      : 0;

    res.json({
      success: true,
      data: {
        totalContacts,
        unreadContacts,
        readContacts,
        todayContacts,
        weeklyGrowth: parseFloat(weeklyGrowth),
        responseTime: "2.5 hours",
        satisfactionRate: 94.5,
        // Reply statistics
        totalReplies,
        sentReplies,
        failedReplies,
        pendingReplies,
        contactsWithReplies,
        replySuccessRate: parseFloat(replySuccessRate)
      }
    });

  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      success: false 
    });
  }
};

module.exports = {
  submitContact,
  getAllContacts,
  getContactById,
  markContactAsRead,
  deleteContact,
  getDashboardStats
};
