const express = require('express');
const db = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Apply admin protection globally to all hospital routes
router.use(verifyToken);

/**
 * @route   GET /api/hospitals
 * @desc    Fetch all hospitals with mapped city names
 * @access  Private (ALL ROLES)
 */
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.promise().query(`
      SELECT h.*, c.city_name, c.state_name 
      FROM hospitals h 
      LEFT JOIN cities c ON h.city_id = c.id
      ORDER BY h.hospital_name ASC
    `);

    const mapped = rows.map(r => ({
      id: r.id,
      hospital_code: r.hospital_code,
      hospital_name: r.hospital_name,
      city_id: r.city_id,
      cityName: r.city_name || '',
      stateName: r.state_name || '',
      address: r.address || '',
      contact_person: r.contact_person || '',
      email: r.email || '',
      phone: r.phone || '',
      valid_till: r.valid_till ? r.valid_till.toISOString().split('T')[0] : null
    }));

    res.json(mapped);
  } catch (error) {
    console.error('Fetch Hospitals Error:', error.message);
    res.status(500).json({ message: 'Server error retrieving hospitals list' });
  }
});

/**
 * @route   GET /api/hospitals/states
 * @desc    Fetch distinct active states from hospitals table
 * @access  Private (ALL ROLES)
 */
router.get('/states', async (req, res) => {
  try {
    const [rows] = await db.promise().query(`
      SELECT DISTINCT c.state_name AS state
      FROM hospitals h
      JOIN cities c ON h.city_id = c.id
      WHERE h.valid_till IS NULL OR h.valid_till >= CURDATE()
      ORDER BY c.state_name ASC
    `);
    const states = rows.map(r => r.state);
    res.json(states);
  } catch (error) {
    console.error('Fetch states error:', error.message);
    res.status(500).json({ message: 'Server error retrieving states' });
  }
});

/**
 * @route   GET /api/hospitals/cities
 * @desc    Fetch distinct active cities for a selected state
 * @access  Private (ALL ROLES)
 */
router.get('/cities', async (req, res) => {
  try {
    const { state } = req.query;
    if (!state) {
      return res.status(400).json({ message: 'State parameter is required' });
    }

    const [rows] = await db.promise().query(`
      SELECT DISTINCT c.city_name AS city
      FROM hospitals h
      JOIN cities c ON h.city_id = c.id
      WHERE c.state_name = ? AND (h.valid_till IS NULL OR h.valid_till >= CURDATE())
      ORDER BY c.city_name ASC
    `, [state]);
    const cities = rows.map(r => r.city);
    res.json(cities);
  } catch (error) {
    console.error('Fetch cities error:', error.message);
    res.status(500).json({ message: 'Server error retrieving cities' });
  }
});

/**
 * @route   GET /api/hospitals/list
 * @desc    Fetch active hospitals for a selected state and city
 * @access  Private (ALL ROLES)
 */
router.get('/list', async (req, res) => {
  try {
    const { state, city } = req.query;
    if (!state || !city) {
      return res.status(400).json({ message: 'State and City parameters are required' });
    }

    const [rows] = await db.promise().query(`
      SELECT 
        h.id AS hospitalId,
        h.hospital_name AS hospitalName,
        h.address,
        h.contact_person AS contactPerson,
        h.email,
        h.phone,
        h.valid_till AS validTill,
        c.city_name AS city,
        c.state_name AS state
      FROM hospitals h
      JOIN cities c ON h.city_id = c.id
      WHERE c.state_name = ? AND c.city_name = ? AND (h.valid_till IS NULL OR h.valid_till >= CURDATE())
      ORDER BY h.hospital_name ASC
    `, [state, city]);

    const mapped = rows.map(r => ({
      hospitalId: r.hospitalId,
      hospitalName: r.hospitalName,
      address: r.address || '',
      contactPerson: r.contactPerson || '',
      email: r.email || '',
      phone: r.phone || '',
      validTill: r.validTill ? r.validTill.toISOString().split('T')[0] : null,
      city: r.city,
      state: r.state
    }));

    res.json(mapped);
  } catch (error) {
    console.error('Fetch hospitals list error:', error.message);
    res.status(500).json({ message: 'Server error retrieving hospitals list' });
  }
});

// Protect all remaining routes with ADMIN role check
router.use(authorizeRoles('ADMIN'));

/**
 * @route   POST /api/hospitals
 * @desc    Create a new hospital record and auto-create rates record
 * @access  Private (ADMIN)
 */
router.post('/', async (req, res) => {
  const {
    hospital_code,
    hospital_name,
    city_name,
    address,
    contact_person,
    email,
    phone,
    valid_till
  } = req.body;

  if (!hospital_code || !hospital_name) {
    return res.status(400).json({ message: 'Hospital Code and Name are required' });
  }

  try {
    // 1. Prevent duplicate hospital_code and hospital_name
    const [existing] = await db.promise().query(
      'SELECT id FROM hospitals WHERE LOWER(hospital_code) = ? OR LOWER(hospital_name) = ?',
      [hospital_code.trim().toLowerCase(), hospital_name.trim().toLowerCase()]
    );

    if (existing && existing.length > 0) {
      return res.status(400).json({ message: 'Hospital Code or Hospital Name already exists' });
    }

    // 2. Fetch city ID by name
    let cityId = null;
    if (city_name) {
      const [cityRows] = await db.promise().query(
        'SELECT id FROM cities WHERE LOWER(city_name) = ? LIMIT 1',
        [city_name.trim().toLowerCase()]
      );
      if (cityRows && cityRows.length > 0) {
        cityId = cityRows[0].id;
      }
    }

    // 3. Insert hospital record
    const [result] = await db.promise().query(`
      INSERT INTO hospitals (hospital_code, hospital_name, city_id, address, contact_person, email, phone, valid_till)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      hospital_code.trim(),
      hospital_name.trim(),
      cityId,
      address ? address.trim() : null,
      contact_person ? contact_person.trim() : null,
      email ? email.trim() : null,
      phone ? phone.trim() : null,
      valid_till || null
    ]);

    const newHospitalId = result.insertId;

    // 4. Automatically create matching hospital_rates record
    await db.promise().query(`
      INSERT INTO hospital_rates (hospital_id, consultation_charges, examination_charges, package_rates, other_configured_services)
      VALUES (?, 500.00, 1500.00, 5000.00, 1000.00)
    `, [newHospitalId]);

    res.status(201).json({
      message: 'Hospital created successfully',
      hospital: {
        id: newHospitalId,
        hospital_code: hospital_code.trim(),
        hospital_name: hospital_name.trim()
      }
    });
  } catch (error) {
    console.error('Create Hospital Error:', error.message);
    res.status(500).json({ message: 'Server error creating hospital record' });
  }
});

/**
 * @route   PUT /api/hospitals/:id
 * @desc    Update hospital master details
 * @access  Private (ADMIN)
 */
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const {
    hospital_code,
    hospital_name,
    city_name,
    address,
    contact_person,
    email,
    phone,
    valid_till
  } = req.body;

  if (!hospital_code || !hospital_name) {
    return res.status(400).json({ message: 'Hospital Code and Name are required' });
  }

  try {
    // 1. Check if hospital exists
    const [hospRows] = await db.promise().query('SELECT id FROM hospitals WHERE id = ?', [id]);
    if (!hospRows || hospRows.length === 0) {
      return res.status(404).json({ message: 'Hospital record not found' });
    }

    // 2. Prevent duplicate hospital_code and hospital_name on other records
    const [existing] = await db.promise().query(
      'SELECT id FROM hospitals WHERE (LOWER(hospital_code) = ? OR LOWER(hospital_name) = ?) AND id != ?',
      [hospital_code.trim().toLowerCase(), hospital_name.trim().toLowerCase(), id]
    );

    if (existing && existing.length > 0) {
      return res.status(400).json({ message: 'Hospital Code or Hospital Name already exists on another record' });
    }

    // 3. Fetch city ID by name
    let cityId = null;
    if (city_name) {
      const [cityRows] = await db.promise().query(
        'SELECT id FROM cities WHERE LOWER(city_name) = ? LIMIT 1',
        [city_name.trim().toLowerCase()]
      );
      if (cityRows && cityRows.length > 0) {
        cityId = cityRows[0].id;
      }
    }

    // 4. Update hospital record
    await db.promise().query(`
      UPDATE hospitals 
      SET hospital_code = ?, hospital_name = ?, city_id = ?, address = ?, contact_person = ?, email = ?, phone = ?, valid_till = ?
      WHERE id = ?
    `, [
      hospital_code.trim(),
      hospital_name.trim(),
      cityId,
      address ? address.trim() : null,
      contact_person ? contact_person.trim() : null,
      email ? email.trim() : null,
      phone ? phone.trim() : null,
      valid_till || null,
      id
    ]);

    res.json({ message: 'Hospital updated successfully' });
  } catch (error) {
    console.error('Update Hospital Error:', error.message);
    res.status(500).json({ message: 'Server error updating hospital record' });
  }
});

/**
 * @route   GET /api/hospitals/:id/rates
 * @desc    Fetch rates for a single hospital
 * @access  Private (ADMIN)
 */
router.get('/:id/rates', async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.promise().query(
      'SELECT * FROM hospital_rates WHERE hospital_id = ?',
      [id]
    );

    if (!rows || rows.length === 0) {
      // Return default rates if not found
      return res.json({
        hospital_id: parseInt(id),
        consultation_charges: 500.00,
        examination_charges: 1500.00,
        package_rates: 5000.00,
        other_configured_services: 1000.00
      });
    }

    const row = rows[0];
    res.json({
      id: row.id,
      hospital_id: row.hospital_id,
      consultation_charges: parseFloat(row.consultation_charges || 0),
      examination_charges: parseFloat(row.examination_charges || 0),
      package_rates: parseFloat(row.package_rates || 0),
      other_configured_services: parseFloat(row.other_configured_services || 0)
    });
  } catch (error) {
    console.error('Fetch Hospital Rates Error:', error.message);
    res.status(500).json({ message: 'Server error retrieving hospital rates' });
  }
});

/**
 * @route   PUT /api/hospitals/:id/rates
 * @desc    Update rates for a hospital
 * @access  Private (ADMIN)
 */
router.put('/:id/rates', async (req, res) => {
  const { id } = req.params;
  const {
    consultation_charges,
    examination_charges,
    package_rates,
    other_configured_services
  } = req.body;

  try {
    await db.promise().query(`
      INSERT INTO hospital_rates (hospital_id, consultation_charges, examination_charges, package_rates, other_configured_services)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE 
        consultation_charges = VALUES(consultation_charges),
        examination_charges = VALUES(examination_charges),
        package_rates = VALUES(package_rates),
        other_configured_services = VALUES(other_configured_services)
    `, [
      id,
      consultation_charges || 0.00,
      examination_charges || 0.00,
      package_rates || 0.00,
      other_configured_services || 0.00
    ]);

    res.json({ message: 'Hospital rates updated successfully' });
  } catch (error) {
    console.error('Update Hospital Rates Error:', error.message);
    res.status(500).json({ message: 'Server error updating hospital rates' });
  }
});

module.exports = router;
