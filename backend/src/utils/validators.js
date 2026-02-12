/**
 * Email validator
 */
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Password strength validator
 */
const isStrongPassword = (password) => {
  // At least 8 characters, 1 uppercase, 1 lowercase, 1 number
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
  return passwordRegex.test(password);
};

/**
 * Phone number validator
 */
const isValidPhoneNumber = (phone) => {
  const phoneRegex = /^\+?[\d\s-]{10,}$/;
  return phoneRegex.test(phone);
};

/**
 * Coordinates validator
 */
const isValidCoordinates = (lat, lng) => {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
};

/**
 * UUID validator
 */
const isValidUUID = (uuid) => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

/**
 * URL validator
 */
const isValidUrl = (url) => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

/**
 * Spotify URI validator
 */
const isValidSpotifyUri = (uri) => {
  const spotifyUriRegex = /^spotify:(track|album|artist|playlist|show|episode):[a-zA-Z0-9]+$/;
  return spotifyUriRegex.test(uri);
};

/**
 * Object ID validator (MongoDB)
 */
const isValidObjectId = (id) => {
  const objectIdRegex = /^[0-9a-fA-F]{24}$/;
  return objectIdRegex.test(id);
};

/**
 * Validate required fields in an object
 */
const validateRequiredFields = (obj, requiredFields) => {
  const missing = requiredFields.filter(field => {
    const value = obj[field];
    return value === undefined || value === null || value === '';
  });
  
  return {
    isValid: missing.length === 0,
    missingFields: missing,
  };
};

/**
 * Validate object against schema
 */
const validateSchema = (obj, schema) => {
  const errors = [];
  
  for (const [field, rules] of Object.entries(schema)) {
    const value = obj[field];
    
    // Check required
    if (rules.required && (value === undefined || value === null)) {
      errors.push({ field, message: `${field} is required` });
      continue;
    }
    
    // Skip validation if value is not provided and not required
    if (value === undefined || value === null) continue;
    
    // Check type
    if (rules.type && typeof value !== rules.type) {
      errors.push({ field, message: `${field} must be of type ${rules.type}` });
    }
    
    // Check min length (for strings)
    if (rules.minLength && typeof value === 'string' && value.length < rules.minLength) {
      errors.push({ field, message: `${field} must be at least ${rules.minLength} characters` });
    }
    
    // Check max length (for strings)
    if (rules.maxLength && typeof value === 'string' && value.length > rules.maxLength) {
      errors.push({ field, message: `${field} must not exceed ${rules.maxLength} characters` });
    }
    
    // Check min value (for numbers)
    if (rules.min !== undefined && typeof value === 'number' && value < rules.min) {
      errors.push({ field, message: `${field} must be at least ${rules.min}` });
    }
    
    // Check max value (for numbers)
    if (rules.max !== undefined && typeof value === 'number' && value > rules.max) {
      errors.push({ field, message: `${field} must not exceed ${rules.max}` });
    }
    
    // Check enum values
    if (rules.enum && !rules.enum.includes(value)) {
      errors.push({ field, message: `${field} must be one of: ${rules.enum.join(', ')}` });
    }
    
    // Custom validator
    if (rules.validator && typeof rules.validator === 'function') {
      const customResult = rules.validator(value);
      if (!customResult.isValid) {
        errors.push({ field, message: customResult.message || `${field} is invalid` });
      }
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  };
};

module.exports = {
  isValidEmail,
  isStrongPassword,
  isValidPhoneNumber,
  isValidCoordinates,
  isValidUUID,
  isValidUrl,
  isValidSpotifyUri,
  isValidObjectId,
  validateRequiredFields,
  validateSchema,
};
