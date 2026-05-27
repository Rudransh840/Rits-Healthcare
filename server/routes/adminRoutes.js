const express = require('express');
const User = require('../models/User');
const Employee = require('../models/Employee');
const File = require('../models/File');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const bcrypt = require('bcryptjs');

const router = express.Router();

// Apply global protection
router.use(verifyToken);
router.use(authorizeRoles('ADMIN'));

/**
 * @route   GET /api/admin/users
 * @desc    Get all users list (with linked employee profiles)
 * @access  Private (Admin)
 */
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    
    // Stitch with employee profile info
    const usersWithProfiles = await Promise.all(users.map(async (user) => {
      const employee = await Employee.findOne({
        $or: [
          { empNo: { $regex: new RegExp('^' + user.username + '$', 'i') } },
          { email: { $regex: new RegExp('^' + user.username + '$', 'i') } }
        ]
      });

      return {
        _id: user._id,
        username: user.username,
        role: user.role,
        active: user.active,
        createdAt: user.createdAt,
        employeeName: employee ? employee.name : 'N/A',
        sbu: employee ? employee.sbu : 'N/A',
        designation: employee ? employee.designation : 'N/A',
      };
    }));

    res.json(usersWithProfiles);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error retrieving users' });
  }
});

/**
 * @route   PUT /api/admin/users/:id/role
 * @desc    Update a user's role
 * @access  Private (Admin)
 */
router.put('/users/:id/role', async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  if (!role || !['EMPLOYEE', 'HR', 'FINANCE', 'ADMIN', 'SBU', 'HOSPITAL'].includes(role.toUpperCase())) {
    return res.status(400).json({ message: 'Invalid role' });
  }

  try {
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent changing own role
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot change your own role' });
    }

    user.role = role.toUpperCase();
    await user.save();
    res.json({ message: 'User role updated successfully', role: user.role });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error updating user role' });
  }
});

/**
 * @route   PUT /api/admin/users/:id/active
 * @desc    Toggle a user's active status
 * @access  Private (Admin)
 */
router.put('/users/:id/active', async (req, res) => {
  const { id } = req.params;
  const { active } = req.body;

  if (active === undefined) {
    return res.status(400).json({ message: 'Active status is required' });
  }

  try {
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent deactivating oneself
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot deactivate your own account' });
    }

    user.active = active;
    await user.save();
    res.json({ message: `User account is now ${active ? 'active' : 'inactive'}`, active: user.active });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error toggling active status' });
  }
});

/**
 * @route   GET /api/admin/stats
 * @desc    Get administrative system analytics
 * @access  Private (Admin)
 */
router.get('/stats', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ active: true });
    const totalEmployees = await Employee.countDocuments();
    const totalClaims = await File.countDocuments();
    const pendingClaims = await File.countDocuments({ status: 'PENDING' });
    const approvedClaims = await File.countDocuments({ status: 'APPROVED' });
    const rejectedClaims = await File.countDocuments({ status: 'REJECTED' });

    // Sum total reimbursement claim amount
    const reimbursementSums = await File.aggregate([
      { $group: { _id: '$status', total: { $sum: '$claimAmount' } } }
    ]);

    const claimsSumStats = { PENDING: 0, APPROVED: 0, REJECTED: 0 };
    reimbursementSums.forEach(item => {
      if (item._id) claimsSumStats[item._id] = item.total;
    });

    res.json({
      totalUsers,
      activeUsers,
      totalEmployees,
      totalClaims,
      pendingClaims,
      approvedClaims,
      rejectedClaims,
      claimsSumStats,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching admin stats' });
  }
});

/**
 * @route   POST /api/admin/employees/onboard
 * @desc    Onboard a new employee (creates User and Employee profile)
 * @access  Private (Admin)
 */
router.post('/employees/onboard', async (req, res) => {
  const {
    empNo, name, email, password, phoneNo, department, sbu, designation,
    maleFemale, dob, doj, bloodGroup, placeOfPosting, reportingManager,
    empType, role
  } = req.body;

  if (!empNo || !name || !email || !role) {
    return res.status(400).json({ message: 'Employee ID, Full Name, Email, and Role are required' });
  }

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ username: empNo.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: `Account with Employee ID ${empNo} already exists` });
    }

    // Check if email already registered
    const existingEmail = await Employee.findOne({ email: email.trim() });
    if (existingEmail) {
      return res.status(400).json({ message: `Profile with Email ${email} already exists` });
    }

    // Use custom password if provided, otherwise auto-generate temporary password
    const tempPassword = (password && password.trim())
      ? password.trim()
      : `RTS2026@Emp${Math.floor(100 + Math.random() * 900)}`;

    // Hash temporary password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(tempPassword, salt);

    // Create User record
    const newUser = new User({
      username: empNo.toLowerCase(),
      password: hashedPassword,
      role: role.toUpperCase(),
      active: true,
      firstLogin: true,
    });
    await newUser.save();

    // Create Employee record
    const newEmployee = new Employee({
      empNo: empNo.trim(),
      name: name.trim(),
      email: email.trim(),
      phoneNo: phoneNo || '',
      designation: designation || '',
      sbu: sbu || '',
      dob: dob || '',
      doj: doj || '',
      bloodGroup: bloodGroup || '',
      placeOfPosting: placeOfPosting || '',
      empType: empType || '',
      maleFemale: maleFemale || '',
      category: 'General',
      dependantDetails: [],
      emergencyContact: [],
      medicalHistory: [],
      profileCompleted: 15,
    });
    await newEmployee.save();

    res.status(201).json({
      message: 'Employee onboarded successfully',
      empNo,
      tempPassword,
      role,
      loginUrl: '/login',
    });
  } catch (error) {
    console.error('Error on boarding:', error);
    res.status(500).json({ message: 'Server error during employee onboarding' });
  }
});

/**
 * @route   POST /api/admin/employees/bulk-import
 * @desc    Bulk onboarding of employees via CSV arrays
 * @access  Private (Admin)
 */
router.post('/employees/bulk-import', async (req, res) => {
  const { employees } = req.body;

  if (!employees || !Array.isArray(employees)) {
    return res.status(400).json({ message: 'Valid list of employees is required' });
  }

  const successList = [];
  const failedList = [];

  for (const emp of employees) {
    const { empNo, name, email, department, designation, sbu, phoneNo } = emp;

    if (!empNo || !name || !email) {
      failedList.push({ empNo: empNo || 'N/A', name: name || 'N/A', reason: 'Missing ID, Name, or Email' });
      continue;
    }

    try {
      const existingUser = await User.findOne({ username: empNo.toLowerCase() });
      if (existingUser) {
        failedList.push({ empNo, name, reason: 'Employee ID already exists' });
        continue;
      }

      const tempPassword = `RTS2026@Emp${Math.floor(100 + Math.random() * 900)}`;
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(tempPassword, salt);

      const newUser = new User({
        username: empNo.toLowerCase(),
        password: hashedPassword,
        role: 'EMPLOYEE',
        active: true,
        firstLogin: true,
      });
      await newUser.save();

      const newEmployee = new Employee({
        empNo: empNo.trim(),
        name: name.trim(),
        email: email.trim(),
        phoneNo: phoneNo || '',
        designation: designation || '',
        sbu: sbu || '',
        profileCompleted: 15,
      });
      await newEmployee.save();

      successList.push({ empNo, name, email, tempPassword });
    } catch (err) {
      console.error(err);
      failedList.push({ empNo, name, reason: 'Database save failure' });
    }
  }

  res.json({
    message: 'Bulk onboarding completed',
    totalProcessed: employees.length,
    successCount: successList.length,
    failedCount: failedList.length,
    successes: successList,
    failures: failedList,
  });
});

/**
 * @route   PUT /api/admin/users/:id/reset-password
 * @desc    Reset password of a user to a temporary generated password
 * @access  Private (Admin)
 */
router.put('/users/:id/reset-password', async (req, res) => {
  const { id } = req.params;

  try {
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User account not found' });
    }

    const tempPassword = `RTS2026@Emp${Math.floor(100 + Math.random() * 900)}`;
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(tempPassword, salt);

    user.password = hashedPassword;
    user.firstLogin = true;
    await user.save();

    res.json({
      message: 'Password reset successful',
      username: user.username,
      tempPassword,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error resetting user password' });
  }
});

module.exports = router;
