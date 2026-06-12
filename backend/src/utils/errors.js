/**
 * Creates a typed API error object.
 * @param {number} status HTTP status code.
 * @param {string} code Stable application error code.
 * @param {string} message Human-readable error message.
 * @returns {Error & {status:number, code:string}}
 */
export function createError(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

/**
 * Throws when a value is empty.
 * @param {unknown} value Value being validated.
 * @param {string} fieldName Field label for the error message.
 * @returns {void}
 */
export function assertPresent(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    throw createError(400, 'VALIDATION_ERROR', `${fieldName} is required.`);
  }
}
