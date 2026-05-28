const express = require('express');
const City = require('../models/City');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/cities
 * @desc    Get all cities (open to authenticated roles for dropdown usage)
 * @access  Private
 */
router.get('/', verifyToken, async (req, res) => {
  try {
    const cities = await City.find().sort({ stateName: 1, cityName: 1 });
    res.json(cities);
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

  // Task 7: Empty field protection & required fields validation
  if (!cityName || !stateName || !cityCode) {
    return res.status(400).json({ message: 'City Name, State Name, and City Code are required' });
  }

  const cleanCityName = cityName.trim();
  const cleanStateName = stateName.trim();
  const cleanCityCode = cityCode.trim().toUpperCase();

  if (!cleanCityName || !cleanStateName || !cleanCityCode) {
    return res.status(400).json({ message: 'Fields cannot be empty or whitespaces only' });
  }

  try {
    // Task 7: Duplicate city code prevention
    const existingCode = await City.findOne({ cityCode: cleanCityCode });
    if (existingCode) {
      return res.status(400).json({ message: `City Code "${cleanCityCode}" already exists` });
    }

    // Task 7: Duplicate city name + state combination prevention
    const existingNameCombo = await City.findOne({
      cityName: { $regex: new RegExp('^' + cleanCityName + '$', 'i') },
      stateName: { $regex: new RegExp('^' + cleanStateName + '$', 'i') }
    });
    if (existingNameCombo) {
      return res.status(400).json({ message: `City "${cleanCityName}" already exists in State "${cleanStateName}"` });
    }

    const newCity = new City({
      cityName: cleanCityName,
      stateName: cleanStateName,
      cityCode: cleanCityCode,
      status: status ? status.toUpperCase() : 'ACTIVE'
    });

    const savedCity = await newCity.save();
    res.status(201).json({
      message: 'City added successfully',
      city: savedCity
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

  if (!cityName || !stateName || !cityCode) {
    return res.status(400).json({ message: 'City Name, State Name, and City Code are required' });
  }

  const cleanCityName = cityName.trim();
  const cleanStateName = stateName.trim();
  const cleanCityCode = cityCode.trim().toUpperCase();

  if (!cleanCityName || !cleanStateName || !cleanCityCode) {
    return res.status(400).json({ message: 'Fields cannot be empty or whitespaces only' });
  }

  try {
    const cityToUpdate = await City.findById(id);
    if (!cityToUpdate) {
      return res.status(404).json({ message: 'City record not found' });
    }

    // Duplicate code prevention excluding self
    const existingCode = await City.findOne({ cityCode: cleanCityCode, _id: { $ne: id } });
    if (existingCode) {
      return res.status(400).json({ message: `City Code "${cleanCityCode}" already exists on another record` });
    }

    // Duplicate name + state combination prevention excluding self
    const existingNameCombo = await City.findOne({
      cityName: { $regex: new RegExp('^' + cleanCityName + '$', 'i') },
      stateName: { $regex: new RegExp('^' + cleanStateName + '$', 'i') },
      _id: { $ne: id }
    });
    if (existingNameCombo) {
      return res.status(400).json({ message: `City "${cleanCityName}" already exists in State "${cleanStateName}"` });
    }

    cityToUpdate.cityName = cleanCityName;
    cityToUpdate.stateName = cleanStateName;
    cityToUpdate.cityCode = cleanCityCode;
    cityToUpdate.status = status ? status.toUpperCase() : cityToUpdate.status;

    const updatedCity = await cityToUpdate.save();
    res.json({
      message: 'City updated successfully',
      city: updatedCity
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
    const cityToDelete = await City.findByIdAndDelete(id);
    if (!cityToDelete) {
      return res.status(404).json({ message: 'City record not found' });
    }
    res.json({ message: 'City deleted successfully' });
  } catch (error) {
    console.error('Delete City Error:', error.message);
    res.status(500).json({ message: 'Server error deleting city record' });
  }
});

module.exports = router;
