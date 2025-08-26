const { executeQuery, executeQuerySingle, executeUpdate } = require('../database/database');
const { generateUUID } = require('../utils/validation');
const logger = require('../utils/logger');

/**
 * Check if a manager exists and is active
 * @param {string} managerId - The manager ID to check
 * @returns {Promise<boolean>} - True if manager exists and is active
 */
async function isManagerActive(managerId) {
  try {
    const manager = await executeQuerySingle(
      'SELECT is_active FROM managers WHERE manager_id = ?',
      [managerId]
    );
    
    return manager && manager.is_active === 1;
  } catch (error) {
    logger.error('Error checking manager status:', error);
    throw error;
  }
}

/**
 * Check if a user exists by user_id or mobile number
 * @param {string} userId - User ID (optional)
 * @param {string} mobileNumber - Mobile number (optional)
 * @returns {Promise<Object|null>} - User object if found, null otherwise
 */
async function findUser(userId = null, mobileNumber = null) {
  try {
    let sql = 'SELECT * FROM users WHERE is_active = 1';
    let params = [];

    if (userId) {
      sql += ' AND user_id = ?';
      params.push(userId);
    } else if (mobileNumber) {
      sql += ' AND mob_num = ?';
      params.push(mobileNumber);
    } else {
      return null;
    }

    const user = await executeQuerySingle(sql, params);
    return user;
  } catch (error) {
    logger.error('Error finding user:', error);
    throw error;
  }
}

/**
 * Create a new user
 * @param {Object} userData - User data object
 * @returns {Promise<Object>} - Created user object
 */
async function createUser(userData) {
  try {
    // Check if manager is active
    const managerActive = await isManagerActive(userData.manager_id);
    if (!managerActive) {
      throw new Error('Manager not found or inactive');
    }

    // Check if mobile number already exists
    const existingUserByMobile = await findUser(null, userData.mob_num);
    if (existingUserByMobile) {
      throw new Error('Mobile number already exists');
    }

    // Check if PAN number already exists
    const existingUserByPAN = await executeQuerySingle(
      'SELECT user_id FROM users WHERE pan_num = ? AND is_active = 1',
      [userData.pan_num]
    );
    if (existingUserByPAN) {
      throw new Error('PAN number already exists');
    }

    // Generate user ID
    const userId = generateUUID();

    // Insert user
    const result = await executeUpdate(
      `INSERT INTO users (user_id, full_name, mob_num, pan_num, manager_id, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [userId, userData.full_name, userData.mob_num, userData.pan_num, userData.manager_id]
    );

    if (result.changes === 0) {
      throw new Error('Failed to create user');
    }

    // Return created user
    const createdUser = await findUser(userId);
    logger.info(`User created successfully: ${userId}`);
    
    return createdUser;
  } catch (error) {
    logger.error('Error creating user:', error);
    throw error;
  }
}

/**
 * Get users based on filters
 * @param {Object} filters - Filter criteria
 * @returns {Promise<Array>} - Array of user objects
 */
async function getUsers(filters = {}) {
  try {
    let sql = `
      SELECT u.*, m.is_active as manager_active 
      FROM users u 
      LEFT JOIN managers m ON u.manager_id = m.manager_id 
      WHERE u.is_active = 1
    `;
    let params = [];

    // Apply filters
    if (filters.user_id) {
      sql += ' AND u.user_id = ?';
      params.push(filters.user_id);
    }

    if (filters.mob_num) {
      sql += ' AND u.mob_num = ?';
      params.push(filters.mob_num);
    }

    if (filters.manager_id) {
      sql += ' AND u.manager_id = ?';
      params.push(filters.manager_id);
    }

    sql += ' ORDER BY u.created_at DESC';

    const users = await executeQuery(sql, params);
    logger.info(`Retrieved ${users.length} users`);
    
    return users;
  } catch (error) {
    logger.error('Error getting users:', error);
    throw error;
  }
}

/**
 * Delete a user (soft delete)
 * @param {string} userId - User ID (optional)
 * @param {string} mobileNumber - Mobile number (optional)
 * @returns {Promise<Object>} - Deletion result
 */
async function deleteUser(userId = null, mobileNumber = null) {
  try {
    // Find user first
    const user = await findUser(userId, mobileNumber);
    if (!user) {
      throw new Error('User not found');
    }

    // Soft delete by setting is_active to false
    const result = await executeUpdate(
      'UPDATE users SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
      [user.user_id]
    );

    if (result.changes === 0) {
      throw new Error('Failed to delete user');
    }

    logger.info(`User deleted successfully: ${user.user_id}`);
    
    return {
      message: 'User deleted successfully',
      user_id: user.user_id
    };
  } catch (error) {
    logger.error('Error deleting user:', error);
    throw error;
  }
}

/**
 * Update user(s)
 * @param {Array} userIds - Array of user IDs to update
 * @param {Object} updateData - Data to update
 * @returns {Promise<Object>} - Update result
 */
async function updateUsers(userIds, updateData) {
  try {
    const results = [];
    const errors = [];

    for (const userId of userIds) {
      try {
        // Check if user exists
        const user = await findUser(userId);
        if (!user) {
          errors.push(`User not found: ${userId}`);
          continue;
        }

        // If manager_id is being updated, check if new manager is active
        if (updateData.manager_id && updateData.manager_id !== user.manager_id) {
          const managerActive = await isManagerActive(updateData.manager_id);
          if (!managerActive) {
            errors.push(`Manager not found or inactive for user: ${userId}`);
            continue;
          }
        }

        // Check for unique constraints
        if (updateData.mob_num && updateData.mob_num !== user.mob_num) {
          const existingUserByMobile = await findUser(null, updateData.mob_num);
          if (existingUserByMobile) {
            errors.push(`Mobile number already exists for user: ${userId}`);
            continue;
          }
        }

        if (updateData.pan_num && updateData.pan_num !== user.pan_num) {
          const existingUserByPAN = await executeQuerySingle(
            'SELECT user_id FROM users WHERE pan_num = ? AND is_active = 1 AND user_id != ?',
            [updateData.pan_num, userId]
          );
          if (existingUserByPAN) {
            errors.push(`PAN number already exists for user: ${userId}`);
            continue;
          }
        }

        // Build update query
        const updateFields = [];
        const updateParams = [];

        Object.keys(updateData).forEach(key => {
          if (updateData[key] !== undefined) {
            updateFields.push(`${key} = ?`);
            updateParams.push(updateData[key]);
          }
        });

        if (updateFields.length === 0) {
          errors.push(`No valid fields to update for user: ${userId}`);
          continue;
        }

        updateFields.push('updated_at = CURRENT_TIMESTAMP');
        updateParams.push(userId);

        const result = await executeUpdate(
          `UPDATE users SET ${updateFields.join(', ')} WHERE user_id = ?`,
          updateParams
        );

        if (result.changes === 0) {
          errors.push(`Failed to update user: ${userId}`);
        } else {
          results.push({
            user_id: userId,
            message: 'User updated successfully'
          });
        }
      } catch (error) {
        logger.error(`Error updating user ${userId}:`, error);
        errors.push(`Error updating user ${userId}: ${error.message}`);
      }
    }

    logger.info(`Updated ${results.length} users, ${errors.length} errors`);
    
    return {
      success: results.length > 0,
      updated: results,
      errors: errors
    };
  } catch (error) {
    logger.error('Error updating users:', error);
    throw error;
  }
}

/**
 * Get all active managers
 * @returns {Promise<Array>} - Array of active managers
 */
async function getActiveManagers() {
  try {
    const managers = await executeQuery(
      'SELECT manager_id, is_active, created_at, updated_at FROM managers WHERE is_active = 1'
    );
    return managers;
  } catch (error) {
    logger.error('Error getting active managers:', error);
    throw error;
  }
}

module.exports = {
  createUser,
  getUsers,
  deleteUser,
  updateUsers,
  findUser,
  isManagerActive,
  getActiveManagers
};
