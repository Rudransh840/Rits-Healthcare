/**
 * Validates the login form fields.
 * Returns an object of field-level error strings.
 */
export const validateLoginForm = ({ username, password }) => {
  const errors = {};

  if (!username.trim()) {
    errors.username = 'Username is required.';
  } else if (username.trim().length < 3) {
    errors.username = 'Username must be at least 3 characters.';
  } else if (!/^[a-zA-Z0-9._@-]+$/.test(username.trim())) {
    errors.username = 'Username contains invalid characters.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 4) {
    errors.password = 'Password must be at least 4 characters.';
  }

  return errors;
};

/**
 * Returns true when the errors object has no keys.
 */
export const isFormValid = (errors) => Object.keys(errors).length === 0;
