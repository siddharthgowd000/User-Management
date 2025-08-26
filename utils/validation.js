const { v4: uuidv4 } = require('uuid');
const logger = require('./logger');

/**
 * Validates if a string is not empty
 * @param {string} value - The value to validate
 * @param {string} fieldName - The name of the field for error messages
 * @returns {Object} - Validation result
 */
function validateRequired(value, fieldName) {
  if (!value || typeof value !== 'string' || value.trim().length === 0) {
    return {
      isValid: false,
      error: `${fieldName} is required and cannot be empty`
    };
  }
  return { isValid: true };
}

/**
 * Validates and normalizes mobile number
 * @param {string} mobNum - The mobile number to validate
 * @returns {Object} - Validation result with normalized number
 */
function validateMobileNumber(mobNum) {
  if (!mobNum || typeof mobNum !== 'string') {
    return {
      isValid: false,
      error: 'Mobile number is required and must be a string'
    };
  }

  // Remove all non-digit characters
  let cleanNumber = mobNum.replace(/\D/g, '');
  
  // Handle common prefixes
  if (cleanNumber.startsWith('91') && cleanNumber.length === 12) {
    cleanNumber = cleanNumber.substring(2);
  } else if (cleanNumber.startsWith('0') && cleanNumber.length === 11) {
    cleanNumber = cleanNumber.substring(1);
  }

  // Validate 10-digit format
  if (cleanNumber.length !== 10) {
    return {
      isValid: false,
      error: 'Mobile number must be a valid 10-digit number'
    };
  }

  // Check if it's all digits
  if (!/^\d{10}$/.test(cleanNumber)) {
    return {
      isValid: false,
      error: 'Mobile number must contain only digits'
    };
  }

  return {
    isValid: true,
    normalizedNumber: cleanNumber
  };
}

/**
 * Validates and normalizes PAN number
 * @param {string} panNum - The PAN number to validate
 * @returns {Object} - Validation result with normalized PAN
 */
function validatePANNumber(panNum) {
  if (!panNum || typeof panNum !== 'string') {
    return {
      isValid: false,
      error: 'PAN number is required and must be a string'
    };
  }

  // Convert to uppercase and remove spaces
  const normalizedPAN = panNum.toUpperCase().replace(/\s/g, '');
  
  // PAN format: ABCDE1234F (5 letters + 4 digits + 1 letter)
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  
  if (!panRegex.test(normalizedPAN)) {
    return {
      isValid: false,
      error: 'PAN number must be in the format ABCDE1234F (5 letters + 4 digits + 1 letter)'
    };
  }

  return {
    isValid: true,
    normalizedPAN: normalizedPAN
  };
}

/**
 * Validates UUID format
 * @param {string} uuid - The UUID to validate
 * @param {string} fieldName - The name of the field for error messages
 * @returns {Object} - Validation result
 */
function validateUUID(uuid, fieldName) {
  if (!uuid || typeof uuid !== 'string') {
    return {
      isValid: false,
      error: `${fieldName} is required and must be a string`
    };
  }

  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  
  if (!uuidRegex.test(uuid)) {
    return {
      isValid: false,
      error: `${fieldName} must be a valid UUID v4 format`
    };
  }

  return { isValid: true };
}

/**
 * Validates user creation payload
 * @param {Object} payload - The user creation payload
 * @returns {Object} - Validation result
 */
function validateCreateUserPayload(payload) {
  const errors = [];
  const validatedData = {};

  // Check for required fields
  const requiredFields = ['full_name', 'mob_num', 'pan_num', 'manager_id'];
  
  for (const field of requiredFields) {
    if (!payload.hasOwnProperty(field)) {
      errors.push(`${field} is required`);
      continue;
    }

    switch (field) {
      case 'full_name':
        const nameValidation = validateRequired(payload.full_name, 'Full name');
        if (!nameValidation.isValid) {
          errors.push(nameValidation.error);
        } else {
          validatedData.full_name = payload.full_name.trim();
        }
        break;

      case 'mob_num':
        const mobileValidation = validateMobileNumber(payload.mob_num);
        if (!mobileValidation.isValid) {
          errors.push(mobileValidation.error);
        } else {
          validatedData.mob_num = mobileValidation.normalizedNumber;
        }
        break;

      case 'pan_num':
        const panValidation = validatePANNumber(payload.pan_num);
        if (!panValidation.isValid) {
          errors.push(panValidation.error);
        } else {
          validatedData.pan_num = panValidation.normalizedPAN;
        }
        break;

      case 'manager_id':
        const managerValidation = validateUUID(payload.manager_id, 'Manager ID');
        if (!managerValidation.isValid) {
          errors.push(managerValidation.error);
        } else {
          validatedData.manager_id = payload.manager_id;
        }
        break;
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    validatedData
  };
}

/**
 * Validates user update payload
 * @param {Object} payload - The user update payload
 * @returns {Object} - Validation result
 */
function validateUpdateUserPayload(payload) {
  const errors = [];
  const validatedData = {};

  // Check for required fields
  if (!payload.user_ids || !Array.isArray(payload.user_ids) || payload.user_ids.length === 0) {
    errors.push('user_ids is required and must be a non-empty array');
  } else {
    // Validate each user_id
    for (let i = 0; i < payload.user_ids.length; i++) {
      const uuidValidation = validateUUID(payload.user_ids[i], `user_ids[${i}]`);
      if (!uuidValidation.isValid) {
        errors.push(uuidValidation.error);
      }
    }
    validatedData.user_ids = payload.user_ids;
  }

  if (!payload.update_data || typeof payload.update_data !== 'object') {
    errors.push('update_data is required and must be an object');
  } else {
    const updateData = payload.update_data;
    const validatedUpdateData = {};

    // Validate each field in update_data if provided
    if (updateData.hasOwnProperty('full_name')) {
      const nameValidation = validateRequired(updateData.full_name, 'Full name');
      if (!nameValidation.isValid) {
        errors.push(nameValidation.error);
      } else {
        validatedUpdateData.full_name = updateData.full_name.trim();
      }
    }

    if (updateData.hasOwnProperty('mob_num')) {
      const mobileValidation = validateMobileNumber(updateData.mob_num);
      if (!mobileValidation.isValid) {
        errors.push(mobileValidation.error);
      } else {
        validatedUpdateData.mob_num = mobileValidation.normalizedNumber;
      }
    }

    if (updateData.hasOwnProperty('pan_num')) {
      const panValidation = validatePANNumber(updateData.pan_num);
      if (!panValidation.isValid) {
        errors.push(panValidation.error);
      } else {
        validatedUpdateData.pan_num = panValidation.normalizedPAN;
      }
    }

    if (updateData.hasOwnProperty('manager_id')) {
      const managerValidation = validateUUID(updateData.manager_id, 'Manager ID');
      if (!managerValidation.isValid) {
        errors.push(managerValidation.error);
      } else {
        validatedUpdateData.manager_id = updateData.manager_id;
      }
    }

    validatedData.update_data = validatedUpdateData;
  }

  return {
    isValid: errors.length === 0,
    errors,
    validatedData
  };
}

/**
 * Validates get users payload
 * @param {Object} payload - The get users payload
 * @returns {Object} - Validation result
 */
function validateGetUsersPayload(payload) {
  const errors = [];
  const validatedData = {};

  // All fields are optional, but if provided, validate them
  if (payload.user_id) {
    const uuidValidation = validateUUID(payload.user_id, 'User ID');
    if (!uuidValidation.isValid) {
      errors.push(uuidValidation.error);
    } else {
      validatedData.user_id = payload.user_id;
    }
  }

  if (payload.mob_num) {
    const mobileValidation = validateMobileNumber(payload.mob_num);
    if (!mobileValidation.isValid) {
      errors.push(mobileValidation.error);
    } else {
      validatedData.mob_num = mobileValidation.normalizedNumber;
    }
  }

  if (payload.manager_id) {
    const managerValidation = validateUUID(payload.manager_id, 'Manager ID');
    if (!managerValidation.isValid) {
      errors.push(managerValidation.error);
    } else {
      validatedData.manager_id = payload.manager_id;
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    validatedData
  };
}

/**
 * Validates delete user payload
 * @param {Object} payload - The delete user payload
 * @returns {Object} - Validation result
 */
function validateDeleteUserPayload(payload) {
  const errors = [];
  const validatedData = {};

  // At least one of user_id or mob_num must be provided
  if (!payload.user_id && !payload.mob_num) {
    errors.push('Either user_id or mob_num must be provided');
  }

  if (payload.user_id) {
    const uuidValidation = validateUUID(payload.user_id, 'User ID');
    if (!uuidValidation.isValid) {
      errors.push(uuidValidation.error);
    } else {
      validatedData.user_id = payload.user_id;
    }
  }

  if (payload.mob_num) {
    const mobileValidation = validateMobileNumber(payload.mob_num);
    if (!mobileValidation.isValid) {
      errors.push(mobileValidation.error);
    } else {
      validatedData.mob_num = mobileValidation.normalizedNumber;
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    validatedData
  };
}

/**
 * Generates a new UUID v4
 * @returns {string} - New UUID
 */
function generateUUID() {
  return uuidv4();
}

module.exports = {
  validateRequired,
  validateMobileNumber,
  validatePANNumber,
  validateUUID,
  validateCreateUserPayload,
  validateUpdateUserPayload,
  validateGetUsersPayload,
  validateDeleteUserPayload,
  generateUUID
};
