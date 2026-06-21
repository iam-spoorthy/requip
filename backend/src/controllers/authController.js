const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

// Helper function to generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'requip_jwt_secret_key_12345', {
    expiresIn: '30d'
  });
};

// @desc    Register Admin
// @route   POST /api/auth/register
// @access  Public (Can be restricted/seeded, public for demo deployment purposes)
const registerAdmin = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const adminExists = await Admin.findOne({ username: username.toLowerCase() });
    
    if (adminExists) {
      return res.status(409).json({
        success: false,
        message: 'Username is already taken'
      });
    }

    const admin = await Admin.create({ username, password });

    res.status(201).json({
      success: true,
      message: 'Admin registered successfully',
      token: generateToken(admin._id),
      data: {
        id: admin._id,
        username: admin.username,
        role: admin.role
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login Admin
// @route   POST /api/auth/login
// @access  Public
const loginAdmin = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const admin = await Admin.findOne({ username: username.toLowerCase() });
    
    if (!admin || !(await admin.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token: generateToken(admin._id),
      data: {
        id: admin._id,
        username: admin.username,
        role: admin.role
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerAdmin,
  loginAdmin
};
