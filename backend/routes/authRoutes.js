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
  console.log("LOGIN API HIT");
  console.log("REQUEST BODY:", req.body);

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

    console.log("[DEBUG] User found in database:", rows && rows.length > 0);

    if (!rows || rows.length === 0) {
      console.log("[DEBUG] Login failed: User not found in database (401)");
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
      console.log("[DEBUG] Bcrypt comparison executed. Match result:", isMatch);
    } else {
      isMatch = (password === employee.password);
      console.log("[DEBUG] Plaintext comparison executed. Match result:", isMatch);
    }

    console.log("[DEBUG] User role:", employee.role);

    if (!isMatch) {
      console.log("[DEBUG] Login failed: Password mismatch for employee_id " + employee.employee_id + " (401)");
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Sign JWT
    const token = jwt.sign(
      { id: employee.id, role: employee.role, username: employee.employee_id },
      process.env.JWT_SECRET || 'rites_enterprise_secret_key_2026',
      { expiresIn: '8h' }
    );

    console.log("[DEBUG] JWT token generated successfully:", !!token);

    res.json({
      token,
      role: employee.role,
      name: employee.name,
      sbu: employee.department || 'N/A',
      username: employee.employee_id,
      empNo: employee.employee_id,
      firstLogin: employee.first_login === 1,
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

    // Fetch latest profile details from database
    const [rows] = await db.promise().query(
      'SELECT * FROM employees WHERE id = ?',
      [user.id]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const employee = rows[0];

    // Construct emergencyContact array if fields are populated
    const emergencyContact = [];
    if (employee.emergency_contact_name) {
      emergencyContact.push({
        name: employee.emergency_contact_name,
        relation: employee.emergency_contact_relation || 'Contact',
        phoneNo: employee.emergency_contact_phone || ''
      });
    }

    // Fetch dependants list from database (only active dependants)
    const [depRows] = await db.promise().query(
      'SELECT id, name, relationship AS relation, DATE_FORMAT(dob, "%Y-%m-%d") AS dob, gender, blood_group, mobile FROM dependents WHERE employee_id = ? AND active = TRUE',
      [employee.employee_id]
    );

    const formatDate = (dateVal) => {
      if (!dateVal) return null;
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return null;
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    };

    // Construct schema-compatible employeeDetails object
    const employeeDetails = {
      empNo: employee.employee_id,
      name: employee.name,
      email: employee.email || 'N/A',
      phoneNo: employee.phone || 'N/A',
      dob: employee.dob ? (employee.dob instanceof Date ? employee.dob.toISOString().split('T')[0] : new Date(employee.dob).toISOString().split('T')[0]) : 'N/A',
      gender: employee.gender || 'N/A',
      maleFemale: employee.gender || 'N/A',
      bloodGroup: employee.blood_group || 'N/A',
      address: employee.address || 'N/A',
      correspondenceAddress: employee.address || 'N/A',
      permanentAddress: employee.address || 'N/A',
      sbu: employee.department || 'N/A',
      department: employee.department || 'N/A',
      designation: employee.designation,
      placeOfPosting: employee.location,
      doj: formatDate(employee.date_of_joining),
      empType: employee.employment_placement,
      category: employee.category,
      grade: employee.grade,
      intercomNumber: employee.intercom_number,
      profileCompleted: employee.profile_completed === 1 ? 100 : 15,
      dependantDetails: depRows || [],
      emergencyContact: emergencyContact,
      medicalHistory: []
    };

    res.json({
      id: user.id,
      username: user.username,
      role: user.role,
      active: true,
      firstLogin: employee.first_login === 1,
      employeeDetails: employeeDetails,
    });
  } catch (error) {
    console.error('Me Profile Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   POST /api/auth/complete-first-login
 * @desc    Complete first login wizard (password reset + profile completion + dependants list)
 * @access  Private
 */
router.post('/complete-first-login', verifyToken, async (req, res) => {
  const { newPassword, email, phone, emergencyContact, dependants, address, dob, gender, bloodGroup } = req.body;
  const username = req.user.username;

  try {
    // 1. Hash the new password using bcrypt
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // 2. Extract emergency contact details
    let eName = '';
    let ePhone = '';
    let eRelation = '';
    if (emergencyContact && emergencyContact.length > 0) {
      eName = emergencyContact[0].name || '';
      ePhone = emergencyContact[0].phoneNo || '';
      eRelation = emergencyContact[0].relation || '';
    }

    // 3. Update employees table in MySQL
    await db.promise().query(
      `UPDATE employees SET 
        password = ?, 
        email = ?, 
        phone = ?, 
        dob = ?,
        gender = ?,
        blood_group = ?,
        first_login = 0, 
        profile_completed = 1,
        address = ?,
        emergency_contact_name = ?,
        emergency_contact_phone = ?,
        emergency_contact_relation = ?
       WHERE id = ?`,
      [
        hashedPassword,
        email,
        phone,
        dob ? new Date(dob) : null,
        gender || '',
        bloodGroup || '',
        address || '',
        eName,
        ePhone,
        eRelation,
        req.user.id
      ]
    );

    // 4. Save dependants to MySQL dependants table
    if (dependants && Array.isArray(dependants)) {
      for (const dep of dependants) {
        if (!dep.name) continue;
        await db.promise().query(
          `INSERT INTO dependents (employee_id, name, relationship, dob, gender)
           VALUES (?, ?, ?, ?, ?)`,
          [
            username,
            dep.name,
            dep.relation || dep.relationship || 'Spouse',
            dep.dob ? new Date(dep.dob) : null,
            dep.gender || 'Family'
          ]
        );
      }
    }

    res.json({ message: 'First login workflow successfully finalized' });
  } catch (error) {
    console.error('Complete First Login Error:', error);
    res.status(500).json({ message: 'Server error completing first login' });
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
