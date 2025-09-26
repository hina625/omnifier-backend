const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

// Import routes
const adminRoutes = require("./routes/adminRoutes");
const contactRoutes = require("./routes/contactRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

// Import models
const Admin = require("./models/Admin");

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per window
  message: "Too many requests from this IP, please try again later.",
});
app.use(limiter);

// CORS configuration
app.use(
  cors({
    origin: [
      "http://localhost:3000", 
      "http://127.0.0.1:3000",
      "https://ominfier-protofolio.vercel.app",
      "https://ominfier-protofolio.vercel.app/",
      "https://www.ominfier-protofolio.vercel.app"
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Debug middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  console.log('Headers:', req.headers);
  console.log('Body:', req.body);
  next();
});

// MongoDB connection (with auto-reconnect built in)
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/omnifier", {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log("✅ Connected to MongoDB");
  } catch (err) {
    console.error("❌ MongoDB connection error:", err.message);
    console.log("🔄 Retrying connection in 5 seconds...");
    setTimeout(connectDB, 5000);
  }
};

connectDB();

// Initialize default admin
const initializeAdmin = async () => {
  try {
    const adminExists = await Admin.findOne({ username: "admin" });
    if (!adminExists) {
      const defaultAdmin = new Admin({
        username: "admin",
        password: "mananrajpout@123",
        email: "admin@omnifier.com",
        role: "superadmin",
      });
      await defaultAdmin.save();
      console.log("✅ Default admin created: admin / mananrajpout@123");
    } else {
      // Update existing admin password
      adminExists.password = "mananrajpout@123";
      await adminExists.save();
      console.log("✅ Admin password updated to: mananrajpout@123");
    }
  } catch (error) {
    console.error("Error creating/updating admin:", error);
  }
};

// Routes
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.use("/api/admin", adminRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: "Something went wrong!",
    success: false,
  });
});

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({
    error: "Route not found",
    success: false,
  });
});

// Start server
app.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔐 Admin login: POST http://localhost:${PORT}/api/admin/login`);

  // Initialize admin
  await initializeAdmin();

  console.log("\n📋 Available Endpoints:");
  console.log("  POST /api/admin/login - Admin login");
  console.log("  GET  /api/admin/profile - Admin profile (requires auth)");
  console.log("  POST /api/contacts - Submit contact form");
  console.log("  GET  /api/contacts - Get all contacts (requires auth)");
  console.log("  GET  /api/contacts/:id - Get contact by ID with replies (requires auth)");
  console.log("  PATCH /api/contacts/:id/read - Mark contact as read (requires auth)");
  console.log("  DELETE /api/contacts/:id - Delete contact (requires auth)");
  console.log("  POST /api/contacts/:contactId/reply - Send reply to contact (requires auth)");
  console.log("  GET  /api/contacts/:contactId/replies - Get replies for contact (requires auth)");
  console.log("  GET  /api/contacts/replies/all - Get all replies (requires auth)");
  console.log("  GET  /api/contacts/replies/stats - Get reply statistics (requires auth)");
  console.log("  GET  /api/contacts/replies/:id - Get reply by ID (requires auth)");
  console.log("  POST /api/contacts/replies/:id/resend - Resend failed reply (requires auth)");
  console.log("  DELETE /api/contacts/replies/:id - Delete reply (requires auth)");
  console.log("  GET  /api/dashboard/stats - Dashboard stats (requires auth)");
  console.log("\n🎯 Default Admin Credentials:");
  console.log("  Username: admin");
  console.log("  Password: mananrajpout@123");
});

module.exports = app;
