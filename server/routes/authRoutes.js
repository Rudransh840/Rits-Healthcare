const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
// const User = require('../models/User'); // Backup
// const Employee = require('../models/Employee'); // Backup
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate User & get token
 * @access  Public
 */
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  try {
    // Validate against MySQL employees table (employee_id is the username)
    const [rows] = await db.promise().query(
      'SELECT * FROM employees WHERE LOWER(employee_id) = ? OR LOWER(email) = ?',
      [username.toLowerCase().trim(), username.toLowerCase().trim()]
    );

    if (!rows || rows.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const employee = rows[0];

    console.log("LOGIN ATTEMPT:", username);
    console.log("PASSWORD RECEIVED:", password);
    console.log("ROWS FOUND:", rows.length);
    console.log("ROWS:", rows);

    // Hybrid plain-text/bcrypt password check
    let isMatch = false;
    if (employee.password.startsWith('$2a$') || employee.password.length === 60) {
      isMatch = await bcrypt.compare(password, employee.password);
    } else {
      isMatch = (password === employee.password);
    }

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Sign JWT
    const token = jwt.sign(
      { id: employee.id, role: employee.role, username: employee.employee_id },
      process.env.JWT_SECRET || 'rites_enterprise_secret_key_2026',
      { expiresIn: '8h' }
    );

    res.json({
      token,
      role: employee.role,
      name: employee.name,
      sbu: employee.department || 'N/A',
      username: employee.employee_id,
      empNo: employee.employee_id,
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   GET /api/auth/me
 * @desc    Get current user details & linked Employee details
 * @access  Private
 */
router.get('/me', verifyToken, async (req, res) => {
  try {
    const user = req.user;
    
    // Construct schema-compatible employeeDetails object
    const employeeDetails = {
      empNo: user.username,
      name: user.name,
      email: user.email,
      sbu: user.department || 'N/A',
      department: user.department || 'N/A',
      designation: user.role === 'ADMIN' ? 'Administrator' : user.role,
      phoneNo: '',
      profileCompleted: 100,
      dependantDetails: [],
      emergencyContact: [],
      medicalHistory: []
    };

    res.json({
      id: user.id,
      username: user.username,
      role: user.role,
      active: true,
      employeeDetails: employeeDetails,
    });
  } catch (error) {
    console.error('Me Profile Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   POST /api/auth/change-password
 * @desc    Change password of current user
 * @access  Private
 */
router.post('/change-password', verifyToken, async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  if (!oldPassword || !newPassword) {
    return res.status(400).json({ message: 'Both current and new passwords are required' });
  }

  try {
    const [rows] = await db.promise().query(
      'SELECT * FROM employees WHERE id = ?',
      [req.user.id]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const employee = rows[0];

    // Hybrid old password validation
    let isMatch = false;
    if (employee.password.startsWith('$2a$') || employee.password.length === 60) {
      isMatch = await bcrypt.compare(oldPassword, employee.password);
    } else {
      isMatch = (oldPassword === employee.password);
    }

    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid current password' });
    }

    // Hash new password using bcrypt
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update MySQL password
    await db.promise().query(
      'UPDATE employees SET password = ? WHERE id = ?',
      [hashedPassword, req.user.id]
    );

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change Password Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
