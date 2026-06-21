const express = require('express');
const router = express.Router();
const { 
  createUser, 
  updateUser, 
  deleteUser, 
  restoreUser, 
  getUsers 
} = require('../controllers/userController');
const { 
  validate, 
  createUserSchema, 
  updateUserSchema 
} = require('../middlewares/validate');
const { protect } = require('../middlewares/auth');

// Protect all routes under admin login
router.use(protect);

// Create a new user & Get all users (paginated)
router.route('/')
  .post(validate(createUserSchema), createUser)
  .get(getUsers);

// Update & Delete specific user
router.route('/:id')
  .put(validate(updateUserSchema), updateUser)
  .delete(deleteUser);

// Restore a soft-deleted user
router.post('/:id/restore', restoreUser);

module.exports = router;
