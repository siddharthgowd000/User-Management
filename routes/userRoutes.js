const express = require('express');
const router = express.Router();
const userService = require('../services/userService');
const {
  validateCreateUserPayload,
  validateUpdateUserPayload,
  validateGetUsersPayload,
  validateDeleteUserPayload
} = require('../utils/validation');
const logger = require('../utils/logger');

/**
 * Create User Endpoint
 * POST /api/create_user
 */
router.post('/create_user', async (req, res) => {
  try {
    logger.info('Create user request received:', { body: req.body });

    // Validate request payload
    const validation = validateCreateUserPayload(req.body);
    if (!validation.isValid) {
      logger.warn('Create user validation failed:', validation.errors);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validation.errors
      });
    }

    // Create user
    const user = await userService.createUser(validation.validatedData);
    
    logger.info('User created successfully:', { user_id: user.user_id });
    
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        user_id: user.user_id,
        full_name: user.full_name,
        mob_num: user.mob_num,
        pan_num: user.pan_num,
        manager_id: user.manager_id,
        created_at: user.created_at
      }
    });
  } catch (error) {
    logger.error('Error in create user endpoint:', error);
    
    // Handle specific error types
    if (error.message.includes('Manager not found') || 
        error.message.includes('Mobile number already exists') ||
        error.message.includes('PAN number already exists')) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

/**
 * Get Users Endpoint
 * POST /api/get_users
 */
router.post('/get_users', async (req, res) => {
  try {
    logger.info('Get users request received:', { body: req.body });

    // Validate request payload (all fields are optional)
    const validation = validateGetUsersPayload(req.body);
    if (!validation.isValid) {
      logger.warn('Get users validation failed:', validation.errors);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validation.errors
      });
    }

    // Get users based on filters
    const users = await userService.getUsers(validation.validatedData);
    
    logger.info(`Retrieved ${users.length} users`);
    
    res.status(200).json({
      success: true,
      message: 'Users retrieved successfully',
      data: {
        users: users,
        count: users.length
      }
    });
  } catch (error) {
    logger.error('Error in get users endpoint:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

/**
 * Delete User Endpoint
 * POST /api/delete_user
 */
router.post('/delete_user', async (req, res) => {
  try {
    logger.info('Delete user request received:', { body: req.body });

    // Validate request payload
    const validation = validateDeleteUserPayload(req.body);
    if (!validation.isValid) {
      logger.warn('Delete user validation failed:', validation.errors);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validation.errors
      });
    }

    // Delete user
    const result = await userService.deleteUser(
      validation.validatedData.user_id,
      validation.validatedData.mob_num
    );
    
    logger.info('User deleted successfully:', { user_id: result.user_id });
    
    res.status(200).json({
      success: true,
      message: result.message,
      data: {
        user_id: result.user_id
      }
    });
  } catch (error) {
    logger.error('Error in delete user endpoint:', error);
    
    // Handle specific error types
    if (error.message.includes('User not found')) {
      return res.status(404).json({
        success: false,
        message: error.message
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

/**
 * Update User Endpoint
 * POST /api/update_user
 */
router.post('/update_user', async (req, res) => {
  try {
    logger.info('Update user request received:', { body: req.body });

    // Validate request payload
    const validation = validateUpdateUserPayload(req.body);
    if (!validation.isValid) {
      logger.warn('Update user validation failed:', validation.errors);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validation.errors
      });
    }

    // Update users
    const result = await userService.updateUsers(
      validation.validatedData.user_ids,
      validation.validatedData.update_data
    );
    
    logger.info('Users update completed:', { 
      updated: result.updated.length, 
      errors: result.errors.length 
    });
    
    // Prepare response
    const response = {
      success: result.success,
      message: result.success ? 'Users updated successfully' : 'Some users could not be updated',
      data: {
        updated: result.updated,
        total_requested: validation.validatedData.user_ids.length,
        successfully_updated: result.updated.length,
        failed_updates: result.errors.length
      }
    };

    // Add errors to response if any
    if (result.errors.length > 0) {
      response.data.errors = result.errors;
    }

    // Set appropriate status code
    const statusCode = result.success ? 200 : (result.updated.length > 0 ? 207 : 400);
    
    res.status(statusCode).json(response);
  } catch (error) {
    logger.error('Error in update user endpoint:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

/**
 * Get Active Managers Endpoint (Utility endpoint)
 * GET /api/managers
 */
router.get('/managers', async (req, res) => {
  try {
    logger.info('Get managers request received');

    const managers = await userService.getActiveManagers();
    
    logger.info(`Retrieved ${managers.length} active managers`);
    
    res.status(200).json({
      success: true,
      message: 'Managers retrieved successfully',
      data: {
        managers: managers,
        count: managers.length
      }
    });
  } catch (error) {
    logger.error('Error in get managers endpoint:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;
