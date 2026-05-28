const mongoose = require('mongoose');

const CitySchema = new mongoose.Schema({
  cityName: {
    type: String,
    required: true,
    trim: true,
  },
  stateName: {
    type: String,
    required: true,
    trim: true,
  },
  cityCode: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true,
  },
  status: {
    type: String,
    default: 'ACTIVE',
    enum: ['ACTIVE', 'INACTIVE'],
    uppercase: true,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('City', CitySchema);
