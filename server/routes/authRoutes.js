const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Employee = require('../models/Employee');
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
    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.active) {
      return res.status(403).json({ message: 'User account is inactive. Please contact support.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Sign JWT
    const token = jwt.sign(
      { id: user._id, role: user.role, username: user.username },
      process.env.JWT_SECRET || 'rites_enterprise_secret_key_2026',
      { expiresIn: '8h' }
    );

    // Save token transiently on user object (mirroring Java class transient field if needed)
    user.token = token;
    await user.save();

    // Fetch linked employee if present (match user's username to employee's empNo or email)
    const employee = await Employee.findOne({
      $or: [
        { empNo: { $regex: new RegExp('^' + username + '$', 'i') } },
        { email: { $regex: new RegExp('^' + username + '$', 'i') } }
      ]
    });

    res.json({
      token,
      role: user.role,
      name: employee ? employee.name : user.username.toUpperCase(),
      sbu: employee ? employee.sbu : 'N/A',
      username: user.username,
      empNo: employee ? employee.empNo : null,
    });
  } catch (error) {
    console.error(error);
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
    
    // Find linked employee
    const employee = await Employee.findOne({
      $or: [
        { empNo: { $regex: new RegExp('^' + user.username + '$', 'i') } },
        { email: { $regex: new RegExp('^' + user.username + '$', 'i') } }
      ]
    });

    res.json({
      id: user._id,
      username: user.username,
      role: user.role,
      active: user.active,
      employeeDetails: employee || null,
    });
  } catch (error) {
    console.error(error);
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
    const user = await User.findById(req.user._id);

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid current password' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
