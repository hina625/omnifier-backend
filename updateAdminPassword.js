const mongoose = require('mongoose');
const Admin = require('./models/Admin');

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/omnifier', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

// Update admin password
const updateAdminPassword = async () => {
  try {
    await connectDB();
    
    // Find the admin user
    const admin = await Admin.findOne({ username: 'admin' });
    
    if (!admin) {
      console.log('Admin user not found. Creating new admin...');
      const newAdmin = new Admin({
        username: 'admin',
        password: 'mananrajpout@123',
        email: 'admin@omnifier.com',
        role: 'admin'
      });
      await newAdmin.save();
      console.log('New admin created with password: mananrajpout@123');
    } else {
      // Update existing admin password
      admin.password = 'mananrajpout@123';
      await admin.save();
      console.log('Admin password updated to: mananrajpout@123');
    }
    
    console.log('Password update completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error updating admin password:', error);
    process.exit(1);
  }
};

updateAdminPassword();
