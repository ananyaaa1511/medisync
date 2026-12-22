const mongoose = require('mongoose');
const { SPECIALTIES } = require('../config/specialties');
const doctorSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  specialization: {
    type: String,
    required: [true, 'Specialization is required'],
     enum: {
      values: SPECIALTIES,
      message: 'Specialization must be one of the listed specialties'
    },
    trim: true
  },
  qualification: {
    type: String,
    required: [true, 'Qualification is required']
  },
  experienceYears: {
    type: Number,
    required: true,
    min: 0
  },
  consultationFee: {
    type: Number,
    required: true,
    min: 0
  },
  bio: {
    type: String,
    trim: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Doctor', doctorSchema);