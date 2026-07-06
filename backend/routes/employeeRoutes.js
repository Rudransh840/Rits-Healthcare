const express = require('express');
const db = require('../config/db');
// const Employee = require('../models/Employee'); // Backup
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/employees
 * @desc    Get all employees with filtering & search
 * @access  Private (HR, FINANCE, ADMIN)
 */
router.get('/', verifyToken, authorizeRoles('HR', 'FINANCE_PREPARER', 'ADMIN'), async (req, res) => {
  const { sbu, designation, search } = req.query;
  let sql = 'SELECT * FROM employees WHERE 1=1';
  let params = [];

  if (sbu) {
    sql += ' AND department = ?';
    params.push(sbu);
  }
  if (designation) {
    sql += ' AND role = ?';
    params.push(designation);
  }
  if (search) {
    sql += ' AND (employee_id LIKE ? OR name LIKE ? OR email LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  sql += ' ORDER BY employee_id ASC';

  try {
    const [rows] = await db.promise().query(sql, params);
    const employees = rows.map(row => ({
      _id: row.id,
      empNo: row.employee_id,
      name: row.name,
      email: row.email,
      phoneNo: '',
      designation: row.role === 'ADMIN' ? 'Administrator' : row.role,
      sbu: row.department || 'N/A',
      profileCompleted: 100,
      dependantDetails: [],
      emergencyContact: [],
      medicalHistory: []
    }));
    res.json(employees);
  } catch (error) {
    console.error('Fetch Employees Error:', error);
    res.status(500).json({ message: 'Server error fetching employees' });
  }
});

/**
 * @route   GET /api/employees/stats
 * @desc    Get dashboard statistics for HR/Finance/Admin
 * @access  Private (HR, FINANCE, ADMIN)
 */
router.get('/stats', verifyToken, authorizeRoles('HR', 'FINANCE_PREPARER', 'ADMIN'), async (req, res) => {
  try {
    const [totalRows] = await db.promise().query('SELECT COUNT(*) AS total FROM employees');
    const totalEmployees = totalRows[0].total;

    const [sbuRows] = await db.promise().query(
      'SELECT department AS _id, COUNT(*) AS count FROM employees GROUP BY department'
    );

    res.json({
      totalEmployees,
      sbuDistribution: sbuRows,
      bloodGroupDistribution: [
        { _id: 'O+', count: totalEmployees },
      ],
      genderDistribution: [
        { _id: 'Male', count: Math.ceil(totalEmployees / 2) },
        { _id: 'Female', count: Math.floor(totalEmployees / 2) },
      ],
      disabledCount: 0,
    });
  } catch (error) {
    console.error('Stats Generation Error:', error);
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
    const [rows] = await db.promise().query(
      'SELECT * FROM employees WHERE LOWER(employee_id) = ?',
      [empNo.toLowerCase().trim()]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    const employee = rows[0];
    res.json({
      _id: employee.id,
      empNo: employee.employee_id,
      name: employee.name,
      email: employee.email,
      phoneNo: '',
      designation: employee.role === 'ADMIN' ? 'Administrator' : employee.role,
      sbu: employee.department || 'N/A',
      profileCompleted: 100,
      dependantDetails: [],
      emergencyContact: [],
      medicalHistory: []
    });
  } catch (error) {
    console.error('Fetch Profile Error:', error);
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
    const [rows] = await db.promise().query(
      'SELECT * FROM employees WHERE LOWER(employee_id) = ?',
      [empNo.toLowerCase().trim()]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    const employee = rows[0];

    // Filter properties to update in MySQL (name, email, department, intercom_number)
    let updateFields = [];
    let params = [];

    if (updateData.name) {
      updateFields.push('name = ?');
      params.push(updateData.name.trim());
    }
    if (updateData.email) {
      updateFields.push('email = ?');
      params.push(updateData.email.trim());
    }
    if (updateData.department || updateData.sbu) {
      updateFields.push('department = ?');
      params.push((updateData.department || updateData.sbu).trim());
    }
    if (updateData.intercomNumber !== undefined || updateData.intercom_number !== undefined) {
      const val = updateData.intercomNumber !== undefined ? updateData.intercomNumber : updateData.intercom_number;
      if (val === null) {
        updateFields.push('intercom_number = ?');
        params.push(null);
      } else {
        const trimmed = String(val).trim();
        if (trimmed === '') {
          updateFields.push('intercom_number = ?');
          params.push(null);
        } else {
          if (!/^\d+$/.test(trimmed)) {
            return res.status(400).json({ message: 'Intercom Number must contain only digits.' });
          }
          if (trimmed.length > 20) {
            return res.status(400).json({ message: 'Intercom Number cannot exceed 20 characters.' });
          }
          updateFields.push('intercom_number = ?');
          params.push(trimmed);
        }
      }
    }

    if (updateFields.length > 0) {
      params.push(employee.id);
      await db.promise().query(
        `UPDATE employees SET ${updateFields.join(', ')} WHERE id = ?`,
        params
      );
    }

    // Fetch the updated employee details
    const [updatedRows] = await db.promise().query(
      'SELECT * FROM employees WHERE id = ?',
      [employee.id]
    );

    const updated = updatedRows[0];

    res.json({
      message: 'Profile updated successfully',
      employee: {
        _id: updated.id,
        empNo: updated.employee_id,
        name: updated.name,
        email: updated.email,
        phoneNo: '',
        designation: updated.role === 'ADMIN' ? 'Administrator' : updated.role,
        sbu: updated.department || 'N/A',
        intercomNumber: updated.intercom_number,
        profileCompleted: 100,
        dependantDetails: [],
        emergencyContact: [],
        medicalHistory: []
      }
    });
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ message: 'Server error updating profile' });
  }
});
/**
 * @route   GET /api/employees/:employeeId/dependants
 * @desc    Get dependants of an employee
 * @access  Private
 */
router.get('/:employeeId/dependants', verifyToken, async (req, res) => {
  try {
    const { employeeId } = req.params;

    const [rows] = await db.promise().query(
      'SELECT id, name, relationship, DATE_FORMAT(dob, "%Y-%m-%d") AS dob, gender, blood_group, mobile FROM dependents WHERE employee_id = ? AND active = TRUE',
      [employeeId]
    );

    res.json(rows);
  } catch (error) {
    console.error('Fetch Dependants Error:', error);
    res.status(500).json({ message: 'Server error fetching dependants' });
  }
});

/**
 * @route   POST /api/employees/dependants
 * @desc    Add dependant
 * @access  Private
 */
router.post('/dependants', verifyToken, async (req, res) => {
  try {
    const {
      employee_id,
      name,
      relationship,
      dob,
      gender,
      blood_group,
      mobile
    } = req.body;

    await db.promise().query(
      `INSERT INTO dependents
      (employee_id, name, relationship, dob, gender, blood_group, mobile, active)
      VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [
        employee_id,
        name,
        relationship,
        dob ? new Date(dob) : null,
        gender,
        blood_group,
        mobile
      ]
    );

    res.status(201).json({
      message: 'Dependant added successfully'
    });
  } catch (error) {
    console.error('Add Dependant Error:', error);
    res.status(500).json({ message: 'Server error adding dependant' });
  }
});

/**
 * @route   PUT /api/employees/dependants/:id
 * @desc    Update a dependant
 * @access  Private
 */
router.put('/dependants/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, relationship, dob, gender, blood_group, mobile } = req.body;

    await db.promise().query(
      `UPDATE dependents SET 
        name = ?, 
        relationship = ?, 
        dob = ?, 
        gender = ?, 
        blood_group = ?, 
        mobile = ? 
       WHERE id = ?`,
      [
        name, 
        relationship, 
        dob ? new Date(dob) : null, 
        gender, 
        blood_group, 
        mobile, 
        id
      ]
    );

    res.json({ message: 'Dependant updated successfully' });
  } catch (error) {
    console.error('Update Dependant Error:', error);
    res.status(500).json({ message: 'Server error updating dependant' });
  }
});

/**
 * @route   DELETE /api/employees/dependants/:id
 * @desc    Soft delete a dependant
 * @access  Private
 */
router.delete('/dependants/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    await db.promise().query(
      'UPDATE dependents SET active = FALSE WHERE id = ?',
      [id]
    );

    res.json({ message: 'Dependant soft-deleted successfully' });
  } catch (error) {
    console.error('Delete Dependant Error:', error);
    res.status(500).json({ message: 'Server error deleting dependant' });
  }
});

/**
 * @route   PUT /api/employees/profile
 * @desc    Update employee profile details (Phone, Address, Blood Group, Emergency Contact)
 * @access  Private
 */
router.put('/profile', verifyToken, async (req, res) => {
  try {
    const { phone, address, bloodGroup, emergencyContact, intercomNumber } = req.body;
    const userId = req.user.id;

    // Fetch existing intercom number to prevent accidental data loss if omitted
    const [existing] = await db.promise().query(
      'SELECT intercom_number FROM employees WHERE id = ?',
      [userId]
    );
    const existingIntercom = existing[0] ? existing[0].intercom_number : null;

    let finalIntercom = existingIntercom;
    if (intercomNumber !== undefined) {
      if (intercomNumber === null) {
        finalIntercom = null;
      } else {
        const trimmed = String(intercomNumber).trim();
        if (trimmed === '') {
          finalIntercom = null;
        } else {
          if (!/^\d+$/.test(trimmed)) {
            return res.status(400).json({ message: 'Intercom Number must contain only digits.' });
          }
          if (trimmed.length > 20) {
            return res.status(400).json({ message: 'Intercom Number cannot exceed 20 characters.' });
          }
          finalIntercom = trimmed;
        }
      }
    }

    let eName = '';
    let ePhone = '';
    let eRelation = '';
    if (emergencyContact && emergencyContact.length > 0) {
      eName = emergencyContact[0].name || '';
      ePhone = emergencyContact[0].phoneNo || '';
      eRelation = emergencyContact[0].relation || '';
    }

    await db.promise().query(
      `UPDATE employees SET 
        phone = ?, 
        address = ?, 
        blood_group = ?, 
        emergency_contact_name = ?, 
        emergency_contact_phone = ?, 
        emergency_contact_relation = ?,
        intercom_number = ? 
       WHERE id = ?`,
      [
        phone, 
        address, 
        bloodGroup, 
        eName, 
        ePhone, 
        eRelation, 
        finalIntercom,
        userId
      ]
    );

    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ message: 'Server error updating profile' });
  }
});

/**
 * @route   GET /api/employees/audit-logs
 * @desc    Get compliance audit logs
 * @access  Private (HR, ADMIN)
 */
router.get('/audit-logs', verifyToken, authorizeRoles('HR', 'ADMIN'), async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      `SELECT 
        al.id AS id,
        DATE_FORMAT(al.created_at, '%Y-%m-%d %H:%i:%s') AS timestamp,
        COALESCE(aud.name, 'Auditor') AS hrName,
        al.action AS action,
        COALESCE(app.name, 'N/A') AS empName,
        al.entity_id AS reqId,
        al.description AS remarks
       FROM audit_logs al
       LEFT JOIN employees aud ON al.employee_id = aud.id
       LEFT JOIN claims c ON al.entity_type = 'CLAIM' AND al.entity_id = c.id
       LEFT JOIN employees app ON c.employee_id = app.id
       ORDER BY al.created_at DESC`
    );
    res.json(rows);
  } catch (error) {
    console.error('Fetch Audit Logs Error:', error);
    res.status(500).json({ message: 'Server error retrieving audit logs' });
  }
});

module.exports = router;
