const User = require('../models/User');

// @desc    Create User
// @route   POST /api/users
// @access  Public
const createUser = async (req, res, next) => {
  try {
    const user = await User.create(req.body);
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update User
// @route   PUT /api/users/:id
// @access  Public
const updateUser = async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.params.id, isDeleted: false });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found or has been deleted'
      });
    }

    // Update fields dynamically
    Object.keys(req.body).forEach(key => {
      user[key] = req.body[key];
    });

    const updatedUser = await user.save();
    
    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete User (Soft Delete)
// @route   DELETE /api/users/:id
// @access  Public
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.params.id, isDeleted: false });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found or already deleted'
      });
    }

    user.isDeleted = true;
    user.deletedAt = new Date();
    await user.save();

    res.status(200).json({
      success: true,
      message: 'User soft-deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Restore User
// @route   POST /api/users/:id/restore
// @access  Public
const restoreUser = async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.params.id, isDeleted: true });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Deleted user not found'
      });
    }

    user.isDeleted = false;
    user.deletedAt = null;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'User restored successfully',
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Paginated Users
// @route   GET /api/users
// @access  Public
const getUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const query = {};

    // Handle soft delete filter
    // If includeDeleted === 'only', fetch only deleted
    // If includeDeleted === 'true', fetch both active and deleted
    // By default, fetch only active (isDeleted: false)
    if (req.query.includeDeleted === 'only') {
      query.isDeleted = true;
    } else if (req.query.includeDeleted === 'true') {
      // Fetch all, so do not filter by isDeleted
    } else {
      query.isDeleted = false;
    }

    // Search query filter: search by Name, Email, or PrimaryMobile
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, 'i');
      query.$or = [
        { name: searchRegex },
        { email: searchRegex },
        { primaryMobile: searchRegex }
      ];
    }

    // Status filter
    if (req.query.status) {
      query.status = req.query.status;
    }

    const [users, totalCount] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(query)
    ]);

    const totalPages = Math.ceil(totalCount / limit);

    res.status(200).json({
      success: true,
      pagination: {
        totalCount,
        totalPages,
        currentPage: page,
        limit
      },
      data: users
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createUser,
  updateUser,
  deleteUser,
  restoreUser,
  getUsers
};
