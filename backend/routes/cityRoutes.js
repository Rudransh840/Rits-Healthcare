const express = require('express');
const db = require('../config/db');
// const City = require('../models/City'); // Backup
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Helper to map MySQL city rows to frontend-compatible objects
const mapCity = (row) => ({
  _id: row.id,
  id: row.id,
  cityName: row.city_name,
  stateName: row.state_name,
  cityCode: row.city_name.substring(0, 3).toUpperCase(),
  status: 'ACTIVE'
});

/**
 * @route   GET /api/cities
 * @desc    Get all cities (open to authenticated roles for dropdown usage)
 * @access  Private
 */
router.get('/', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      'SELECT * FROM cities ORDER BY state_name ASC, city_name ASC'
    );
    res.json(rows.map(mapCity));
  } catch (error) {
    console.error('Fetch Cities Error:', error.message);
    res.status(500).json({ message: 'Server error retrieving cities list' });
  }
});

/**
 * @route   POST /api/cities
 * @desc    Add a new city
 * @access  Private (ADMIN)
 */
router.post('/', verifyToken, authorizeRoles('ADMIN'), async (req, res) => {
  const { cityName, stateName, cityCode, status } = req.body;

  if (!cityName || !stateName) {
    return res.status(400).json({ message: 'City Name and State Name are required' });
  }

  const cleanCityName = cityName.trim();
  const cleanStateName = stateName.trim();

  if (!cleanCityName || !cleanStateName) {
    return res.status(400).json({ message: 'Fields cannot be empty or whitespaces only' });
  }

  try {
    // Duplicate city name + state combination prevention
    const [existing] = await db.promise().query(
      'SELECT * FROM cities WHERE LOWER(city_name) = ? AND LOWER(state_name) = ?',
      [cleanCityName.toLowerCase(), cleanStateName.toLowerCase()]
    );

    if (existing && existing.length > 0) {
      return res.status(400).json({ message: `City "${cleanCityName}" already exists in State "${cleanStateName}"` });
    }

    const [result] = await db.promise().query(
      'INSERT INTO cities (city_name, state_name) VALUES (?, ?)',
      [cleanCityName, cleanStateName]
    );

    const savedCity = {
      id: result.insertId,
      city_name: cleanCityName,
      state_name: cleanStateName
    };

    res.status(201).json({
      message: 'City added successfully',
      city: mapCity(savedCity)
    });
  } catch (error) {
    console.error('Create City Error:', error.message);
    res.status(500).json({ message: 'Server error creating city record' });
  }
});

/**
 * @route   PUT /api/cities/:id
 * @desc    Update a city's details
 * @access  Private (ADMIN)
 */
router.put('/:id', verifyToken, authorizeRoles('ADMIN'), async (req, res) => {
  const { id } = req.params;
  const { cityName, stateName, cityCode, status } = req.body;

  if (!cityName || !stateName) {
    return res.status(400).json({ message: 'City Name and State Name are required' });
  }

  const cleanCityName = cityName.trim();
  const cleanStateName = stateName.trim();

  if (!cleanCityName || !cleanStateName) {
    return res.status(400).json({ message: 'Fields cannot be empty or whitespaces only' });
  }

  try {
    const [cities] = await db.promise().query('SELECT * FROM cities WHERE id = ?', [id]);
    if (!cities || cities.length === 0) {
      return res.status(404).json({ message: 'City record not found' });
    }

    // Duplicate name + state combination prevention excluding self
    const [existing] = await db.promise().query(
      'SELECT * FROM cities WHERE LOWER(city_name) = ? AND LOWER(state_name) = ? AND id != ?',
      [cleanCityName.toLowerCase(), cleanStateName.toLowerCase(), id]
    );

    if (existing && existing.length > 0) {
      return res.status(400).json({ message: `City "${cleanCityName}" already exists in State "${cleanStateName}"` });
    }

    await db.promise().query(
      'UPDATE cities SET city_name = ?, state_name = ? WHERE id = ?',
      [cleanCityName, cleanStateName, id]
    );

    const updatedCity = {
      id: parseInt(id),
      city_name: cleanCityName,
      state_name: cleanStateName
    };

    res.json({
      message: 'City updated successfully',
      city: mapCity(updatedCity)
    });
  } catch (error) {
    console.error('Update City Error:', error.message);
    res.status(500).json({ message: 'Server error updating city record' });
  }
});

/**
 * @route   DELETE /api/cities/:id
 * @desc    Delete a city by ID
 * @access  Private (ADMIN)
 */
router.delete('/:id', verifyToken, authorizeRoles('ADMIN'), async (req, res) => {
  const { id } = req.params;

  try {
    const [cities] = await db.promise().query('SELECT * FROM cities WHERE id = ?', [id]);
    if (!cities || cities.length === 0) {
      return res.status(404).json({ message: 'City record not found' });
    }

    await db.promise().query('DELETE FROM cities WHERE id = ?', [id]);
    res.json({ message: 'City deleted successfully' });
  } catch (error) {
    console.error('Delete City Error:', error.message);
    res.status(500).json({ message: 'Server error deleting city record' });
  }
});

module.exports = router;
