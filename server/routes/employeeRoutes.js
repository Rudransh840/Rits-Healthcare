const express = require('express');
const Employee = require('../models/Employee');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/employees
 * @desc    Get all employees with filtering & search
 * @access  Private (HR, FINANCE, ADMIN)
 */
router.get('/', verifyToken, authorizeRoles('HR', 'FINANCE', 'ADMIN'), async (req, res) => {
  const { sbu, designation, search } = req.query;
  let query = {};

  if (sbu) query.sbu = sbu;
  if (designation) query.designation = designation;
  if (search) {
    query.$or = [
      { empNo: { $regex: search, $options: 'i' } },
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  try {
    const employees = await Employee.find(query).sort({ empNo: 1 });
    res.json(employees);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching employees' });
  }
});

/**
 * @route   GET /api/employees/stats
 * @desc    Get dashboard statistics for HR/Finance/Admin
 * @access  Private (HR, FINANCE, ADMIN)
 */
router.get('/stats', verifyToken, authorizeRoles('HR', 'FINANCE', 'ADMIN'), async (req, res) => {
  try {
    const totalEmployees = await Employee.countDocuments();
    
    // Group by SBU
    const sbuDistribution = await Employee.aggregate([
      { $group: { _id: '$sbu', count: { $sum: 1 } } }
    ]);

    // Blood group aggregation
    const bloodGroupDistribution = await Employee.aggregate([
      { $group: { _id: '$bloodGroup', count: { $sum: 1 } } }
    ]);

    // Gender aggregation
    const genderDistribution = await Employee.aggregate([
      { $group: { _id: '$maleFemale', count: { $sum: 1 } } }
    ]);

    // Disability count
    const disabledCount = await Employee.countDocuments({ disable: 'Yes' });

    res.json({
      totalEmployees,
      sbuDistribution,
      bloodGroupDistribution,
      genderDistribution,
      disabledCount,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error compiling stats' });
  }
});

/**
 * @route   GET /api/employees/profile/:empNo
 * @desc    Get specific employee profile by ID
 * @access  Private (Owner, HR, FINANCE, ADMIN)
 */
router.get('/profile/:empNo', verifyToken, async (req, res) => {
  const { empNo } = req.params;
  const user = req.user;

  // Check permissions: Owner employee or higher role
  if (user.role === 'EMPLOYEE' && user.username.toUpperCase() !== empNo.toUpperCase()) {
    return res.status(403).json({ message: 'Access Denied: You can only view your own profile' });
  }

  try {
    const employee = await Employee.findOne({ empNo: { $regex: new RegExp('^' + empNo + '$', 'i') } });
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }
    res.json(employee);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching profile' });
  }
});

/**
 * @route   PUT /api/employees/profile/:empNo
 * @desc    Update employee profile details
 * @access  Private (Owner, HR, ADMIN)
 */
router.put('/profile/:empNo', verifyToken, async (req, res) => {
  const { empNo } = req.params;
  const user = req.user;
  const updateData = req.body;

  // Check permissions: Owner employee, HR, or Admin
  if (user.role === 'EMPLOYEE' && user.username.toUpperCase() !== empNo.toUpperCase()) {
    return res.status(403).json({ message: 'Access Denied: You can only edit your own profile' });
  }

  try {
    const employee = await Employee.findOne({ empNo: { $regex: new RegExp('^' + empNo + '$', 'i') } });
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    // If roles is 'EMPLOYEE', restrict sensitive fields
    if (user.role === 'EMPLOYEE') {
      const allowedKeys = [
        'phoneNo', 'email', 'spouseName', 'permanentAddress', 'correspondenceAddress',
        'emergencyContact', 'dependantDetails', 'medicalHistory'
      ];
      
      // Filter the keys to update
      Object.keys(updateData).forEach(key => {
        if (allowedKeys.includes(key)) {
          employee[key] = updateData[key];
        }
      });
      
      // Increment profile completion metric as details get filled
      let score = 50;
      if (employee.phoneNo) score += 5;
      if (employee.email) score += 5;
      if (employee.spouseName) score += 5;
      if (employee.emergencyContact && employee.emergencyContact.length > 0) score += 15;
      if (employee.dependantDetails && employee.dependantDetails.length > 0) score += 10;
      if (employee.medicalHistory && employee.medicalHistory.length > 0) score += 10;
      employee.profileCompleted = Math.min(score, 100);

    } else {
      // HR / ADMIN can update everything
      Object.keys(updateData).forEach(key => {
        employee[key] = updateData[key];
      });
    }

    const updatedEmployee = await employee.save();
    res.json({ message: 'Profile updated successfully', employee: updatedEmployee });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error updating profile' });
  }
});

module.exports = router;
