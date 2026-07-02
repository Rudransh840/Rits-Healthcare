const express = require('express');
const db = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const { assignNextHR } = require('../services/assignmentService');

const router = express.Router();

// Helper to resolve employee identifier dynamically with priority:
// 1. req.user.employee_id
// 2. req.user.emp_no
// 3. req.user.id (lookup in employees table)
async function resolveEmployeeId(user) {
  if (user.employee_id) return user.employee_id;
  if (user.emp_no) return user.emp_no;
  if (user.id) {
    const [[row]] = await db.promise().query(
      'SELECT employee_id FROM employees WHERE id = ?',
      [user.id]
    );
    if (row && row.employee_id) return row.employee_id;
  }
  return null;
}

/**
 * @route   POST /api/ehc/request
 * @desc    Submit a new Executive Health Checkup (EHC) request
 * @access  Private
 */
router.post('/request', verifyToken, async (req, res) => {
  try {
    const resolvedId = await resolveEmployeeId(req.user);
    if (!resolvedId) {
      return res.status(400).json({ success: false, message: 'Could not resolve employee ID' });
    }

    // Step 1: Fetch employee from employees
    const [employees] = await db.promise().query(
      `SELECT employee_id, name, gender, dob, blood_group, phone AS mobile, email, address, department, intercom_number 
       FROM employees WHERE employee_id = ?`,
      [resolvedId]
    );

    if (!employees || employees.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    const employee = employees[0];

    // Step 3: Duplicate Check (Current Year)
    const currentYear = new Date().getFullYear();
    // TEST MODE ONLY
    // Annual duplicate restriction disabled.
    /*
    const [existing] = await db.promise().query(
      'SELECT employee_id FROM ehc_master WHERE employee_id = ? AND ehc_year = ?',
      [resolvedId, currentYear]
    );

    if (existing && existing.length > 0) {
      return res.status(400).json({ success: false, message: 'EHC request already exists for current year' });
    }
    */

    // Step 1 Debug Logs
    console.log('Employee Record:', employee);
    console.log('DOB Value:', employee.dob);
    console.log('DOB Type:', typeof employee.dob);
    console.log('Parsed DOB:', new Date(employee.dob));

    // Step 3: Implement Correct Age Calculation
    function calculateAge(dob) {
      if (!dob) return null;

      const birthDate = new Date(dob);
      const today = new Date();

      let age = today.getFullYear() - birthDate.getFullYear();

      const monthDiff = today.getMonth() - birthDate.getMonth();

      if (
        monthDiff < 0 ||
        (monthDiff === 0 && today.getDate() < birthDate.getDate())
      ) {
        age--;
      }

      return age;
    }

    const calculatedAge = calculateAge(employee.dob);

    const requestScope = req.body.request_scope || 'SELF_AND_SPOUSE';
    const designation = req.body.designation || null;
    const employmentPlacement = req.body.employment_placement || null;
    const category = req.body.category || null;
    const hospitalId = req.body.hospitalId || req.body.hospital_id || null;
    const submittedState = req.body.state || null;
    const submittedCity = req.body.city || null;
    const preferredExaminationDate = req.body.preferredExaminationDate || null;

    if (!preferredExaminationDate) {
      return res.status(400).json({ success: false, message: 'Please select your preferred examination date.' });
    }
    const prefDate = new Date(preferredExaminationDate);
    if (isNaN(prefDate.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid preferred examination date.' });
    }

    // Normalize dates to midnight
    prefDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (prefDate < today) {
      return res.status(400).json({ success: false, message: 'Preferred examination date cannot be in the past.' });
    }

    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 365);
    maxDate.setHours(0, 0, 0, 0);

    if (prefDate > maxDate) {
      return res.status(400).json({ success: false, message: 'Preferred examination date cannot be more than 365 days in the future.' });
    }

    if (!hospitalId || !submittedState || !submittedCity) {
      return res.status(400).json({ success: false, message: 'State, City, and Hospital ID are required' });
    }

    // Backend Validation: Verify hospital exists, belongs to the state/city, and is active (not expired)
    const [[hospital]] = await db.promise().query(
      `SELECT h.id, h.hospital_name, c.city_name, c.state_name, h.valid_till 
       FROM hospitals h
       JOIN cities c ON h.city_id = c.id
       WHERE h.id = ?`,
      [hospitalId]
    );

    if (!hospital) {
      return res.status(400).json({ success: false, message: 'Selected hospital does not exist' });
    }

    if (hospital.state_name.toLowerCase() !== submittedState.toLowerCase()) {
      return res.status(400).json({ success: false, message: 'Hospital state mismatch' });
    }

    if (hospital.city_name.toLowerCase() !== submittedCity.toLowerCase()) {
      return res.status(400).json({ success: false, message: 'Hospital city mismatch' });
    }

    if (hospital.valid_till && new Date(hospital.valid_till) < new Date().setHours(0, 0, 0, 0)) {
      return res.status(400).json({ success: false, message: 'Selected hospital empanelment has expired' });
    }

    const connection = await db.promise().getConnection();
    try {
      await connection.beginTransaction();

      // Fetch employee primary key (id) from employees table to set created_by and exclude reviewer
      const [[empRow]] = await connection.query(
        'SELECT id FROM employees WHERE employee_id = ?',
        [resolvedId]
      );
      const claimantDbId = empRow ? empRow.id : 1;

      // 1. Create a linked claim record in claims (with status = 'PENDING' and historical snapshot details)
      const [claimResult] = await connection.query(
        `INSERT INTO claims (employee_id, claim_type, amount, status, created_by, current_owner, hospital_id, hospital_name, city, state) 
         VALUES (?, 'Health Checkup', 8000.00, 'PENDING', ?, 'HR', ?, ?, ?, ?)`,
        [resolvedId, claimantDbId, hospitalId, hospital.hospital_name, hospital.city_name, hospital.state_name]
      );
      const claimId = claimResult.insertId;

      // 2. Assign next HR dynamically using the active transaction connection
      const assignedHrDbId = await assignNextHR(connection, claimantDbId, claimId);

      // 3. Insert into ehc_master
      try {
        await connection.query(
          `INSERT INTO ehc_master (
            employee_id, ehc_year, employee_name, gender, dob, age, blood_group, mobile, email, 
            address, designation, department, employment_placement, category, eligibility_status, 
            request_status, requested_by, request_scope, hospital_id, assigned_hr_id, claim_id,
            preferred_examination_date, intercom_number
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ELIGIBLE', 'REQUEST_RAISED', ?, ?, ?, ?, ?, ?, ?)`,
          [
            resolvedId,
            currentYear,
            employee.name,
            employee.gender,
            employee.dob,
            calculatedAge,
            employee.blood_group,
            employee.mobile,
            employee.email,
            employee.address,
            designation,
            employee.department,
            employmentPlacement,
            category,
            resolvedId,
            requestScope,
            hospitalId,
            assignedHrDbId, // consistent integer id
            claimId,
            preferredExaminationDate,
            employee.intercom_number
          ]
        );
      } catch (dbErr) {
        // Catch uq_ehc_employee_year unique constraint violation at DB level
        if (dbErr.code === 'ER_DUP_ENTRY') {
          await connection.rollback();
          connection.release();
          return res.status(400).json({ success: false, message: 'EHC request already exists for current year' });
        }
        throw dbErr;
      }

      // 4. Insert Timeline Record into ehc_status_history
      await connection.query(
        `INSERT INTO ehc_status_history (employee_id, ehc_year, status, remarks, action_by, action_role) 
         VALUES (?, ?, 'REQUEST_RAISED', 'Employee raised EHC request', ?, 'EMPLOYEE')`,
        [resolvedId, currentYear, resolvedId]
      );

      await connection.commit();
      connection.release();
      return res.status(200).json({ success: true, message: 'EHC request submitted successfully' });

    } catch (error) {
      await connection.rollback();
      connection.release();
      console.error('Raise EHC Request Error:', error);
      return res.status(500).json({ success: false, message: error.message || 'Server error raising EHC request' });
    }
  } catch (outerErr) {
    console.error('Outer Raise EHC Request Error:', outerErr);
    return res.status(500).json({ success: false, message: outerErr.message || 'Server error raising EHC request' });
  }
});

/**
 * @route   GET /api/ehc/current
 * @desc    Get the current EHC request, employee, scope, status, and hospital details
 * @access  Private
 */
router.get('/current', verifyToken, async (req, res) => {
  try {
    const resolvedId = await resolveEmployeeId(req.user);
    if (!resolvedId) {
      return res.status(400).json({ success: false, message: 'Could not resolve employee ID' });
    }

    const currentYear = new Date().getFullYear();

    // 1. Fetch current EHC request
    const [requests] = await db.promise().query(
      'SELECT * FROM ehc_master WHERE employee_id = ? AND ehc_year = ?',
      [resolvedId, currentYear]
    );
    const ehcRequest = requests && requests.length > 0 ? requests[0] : null;

    // 2. Fetch employee details
    const [employees] = await db.promise().query(
      `SELECT employee_id, name, gender, dob, blood_group, phone AS mobile, email, address, department, intercom_number 
       FROM employees WHERE employee_id = ?`,
      [resolvedId]
    );
    const employeeDetails = employees && employees.length > 0 ? employees[0] : null;

    // 3. Fetch hospital details if hospital_id is assigned
    let hospitalDetails = null;
    if (ehcRequest && ehcRequest.hospital_id) {
      const [hospitals] = await db.promise().query(
        `SELECT h.*, c.city_name, c.state_name 
         FROM hospitals h 
         LEFT JOIN cities c ON h.city_id = c.id 
         WHERE h.id = ?`,
        [ehcRequest.hospital_id]
      );
      hospitalDetails = hospitals && hospitals.length > 0 ? hospitals[0] : null;
    }

    const employeeRecord = employeeDetails ? {
      designation: employeeDetails.designation || null,
      email: employeeDetails.email || null,
      date_of_joining: employeeDetails.date_of_joining || null,
      intercom_number: employeeDetails.intercom_number || null,
      location: employeeDetails.location || null,
      division: employeeDetails.employment_placement || null,
      category: employeeDetails.category || null,
      grade: employeeDetails.grade || null
    } : null;

    const hospitalRecord = hospitalDetails ? {
      hospital_name: hospitalDetails.hospital_name || null,
      hospital_address: hospitalDetails.address || null,
      hospital_city: hospitalDetails.city_name || null,
      hospital_state: hospitalDetails.state_name || null,
      hospital_category: null,
      hospital_phone: hospitalDetails.phone || null,
      hospital_valid_till: hospitalDetails.valid_till || null,
      hospital_code: hospitalDetails.hospital_code || null
    } : null;

    const apiResponse = {
      success: true,
      employee: employeeDetails,
      ehcRequest: ehcRequest,
      currentStatus: ehcRequest ? ehcRequest.request_status : null,
      hospital: hospitalDetails,
      requestScope: ehcRequest ? ehcRequest.request_scope : null
    };

    console.log("employeeRecord:", employeeRecord);
    console.log("hospitalRecord:", hospitalRecord);
    console.log("apiResponse:", apiResponse);

    return res.json(apiResponse);

  } catch (error) {
    console.error('Fetch Current EHC Request Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error fetching current EHC request' });
  }
});

/**
 * @route   GET /api/ehc/dependants
 * @desc    Get employee dependants from EMP_DEPENDANT or dependants table
 * @access  Private
 */
router.get('/dependants', verifyToken, async (req, res) => {
  try {
    const resolvedId = await resolveEmployeeId(req.user);
    if (!resolvedId) {
      return res.status(400).json({ success: false, message: 'Could not resolve employee ID' });
    }

    let dependantsList = [];

    // Attempt to query from EMP_DEPENDANT, fallback to dependants
    try {
      const [rows] = await db.promise().query(
        'SELECT * FROM EMP_DEPENDANT WHERE EMP_NO = ? AND active = 1',
        [resolvedId]
      );
      dependantsList = rows.map(r => ({
        id: r.id,
        employee_id: r.EMP_NO || r.employee_id,
        name: r.name || r.DEPENDANT_NAME || '',
        relationship: r.relationship || r.RELATIONSHIP || '',
        dob: r.dob || r.DOB || null,
        gender: r.gender || r.GENDER || '',
        blood_group: r.blood_group || r.BLOOD_GROUP || '',
        mobile: r.mobile || r.MOBILE || '',
        active: r.active || 1
      }));
    } catch (err) {
      // Fallback to dependants table
      const [rows] = await db.promise().query(
        `SELECT id, employee_id, name, relationship, DATE_FORMAT(dob, "%Y-%m-%d") AS dob, 
                gender, blood_group, mobile, active 
         FROM dependents WHERE employee_id = ? AND active = 1`,
        [resolvedId]
      );
      dependantsList = rows;
    }

    return res.json({
      success: true,
      dependants: dependantsList
    });

  } catch (error) {
    console.error('Fetch Dependants Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error fetching dependants' });
  }
});

/**
 * @route   GET /api/ehc/timeline/:employeeId/:year
 * @desc    Get timeline status history for a given employee and year
 * @access  Private
 */
router.get('/timeline/:employeeId/:year', verifyToken, async (req, res) => {
  try {
    const { employeeId, year } = req.params;

    const [rows] = await db.promise().query(
      `SELECT id, employee_id, ehc_year, status, remarks, action_by, action_role, created_at 
       FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ? 
       ORDER BY created_at ASC`,
      [employeeId, parseInt(year, 10)]
    );

    return res.json({
      success: true,
      timeline: rows
    });

  } catch (error) {
    console.error('Fetch EHC Timeline Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error fetching EHC timeline' });
  }
});

module.exports = router;
