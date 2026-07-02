const db = require('./config/db');
const express = require('express');
const cors = require('cors');
//const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const fileRoutes = require('./routes/fileRoutes');
const adminRoutes = require('./routes/adminRoutes');
//const seedRoutes = require('./routes/seedRoutes');
const cityRoutes = require('./routes/cityRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const financeRoutes = require('./routes/financeRoutes');
const hospitalRoutes = require('./routes/hospitalRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const voucherRoutes = require('./routes/voucherRoutes');
const sapRoutes = require('./routes/sapRoutes');
const ehcRoutes = require('./routes/ehcRoutes');
//const testEmailRoute = require('./routes/testEmailRoute'); //for testing email

const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 8090;

db.query('SELECT 1', (err, result) => {
  if (err) {
    console.log('MySQL Error:', err);
  } else {
    console.log('MySQL Connected Successfully');
    console.log('Connected Database:', process.env.DB_NAME);
  }
});

// Middleware
app.use(cors({
  origin: '*', // For development, allow all origins
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve Static Uploads folder
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/admin', adminRoutes);
//app.use('/api/seed', seedRoutes);
app.use('/api/cities', cityRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/vouchers', voucherRoutes);
app.use('/api/sap', sapRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/ehc', ehcRoutes);
//app.use('/api', testEmailRoute); // for testing email

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'UP',
    timestamp: new Date(),
    dbState: 'MYSQL_CONNECTED'
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err.message);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error'
  });
});

// Connect to MongoDB & Start Server
// const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/rites_healthcare';
// console.log('Connecting to MongoDB at:', MONGO_URI);

// mongoose.connect(MONGO_URI)
//   .then(() => {
//     console.log('MongoDB connection established successfully.');
//     app.listen(PORT, () => {
//       console.log(`RITES Healthcare server is running on port ${PORT}`);
//     });
//   })
//   .catch((err) => {
//     console.error('MongoDB connection error:', err.message);
//     process.exit(1);
//   });
const runCleanup = require('./jobs/notificationCleanup');

app.listen(PORT, () => {
  console.log(`RITES Healthcare server is running on port ${PORT}`);
  runCleanup().catch(err => console.error('Initial cleanup job failed:', err));
});