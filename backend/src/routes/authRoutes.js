const express = require('express');
const router = express.Router();
const { registerAdmin, loginAdmin } = require('../controllers/authController');
const { validate, registerAdminSchema, loginAdminSchema } = require('../middlewares/validate');

// Admin registration and login endpoints
router.post('/register', validate(registerAdminSchema), registerAdmin);
router.post('/login', validate(loginAdminSchema), loginAdmin);

module.exports = router;
