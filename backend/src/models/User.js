const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      index: true
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      index: true
    },
    primaryMobile: {
      type: String,
      required: [true, 'Primary mobile number is required'],
      trim: true
    },
    secondaryMobile: {
      type: String,
      trim: true,
      default: ''
    },
    Aadhaar: {
      type: String,
      required: [true, 'Aadhaar number is required'],
      unique: true,
      trim: true,
      index: true
    },
    PAN: {
      type: String,
      required: [true, 'PAN card number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true
    },
    DateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required']
    },
    placeOfBirth: {
      type: String,
      required: [true, 'Place of birth is required'],
      trim: true
    },
    currentAddress: {
      type: String,
      required: [true, 'Current address is required'],
      trim: true
    },
    permanentAddress: {
      type: String,
      required: [true, 'Permanent address is required'],
      trim: true
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true
    },
    deletedAt: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
      index: true
    }
  },
  {
    timestamps: true
  }
);

const User = mongoose.model('User', UserSchema);

module.exports = User;
