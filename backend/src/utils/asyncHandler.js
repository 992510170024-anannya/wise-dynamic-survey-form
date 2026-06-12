/**
 * Wraps an async Express handler and forwards rejected promises.
 * @param {Function} handler Express handler.
 * @returns {Function}
 */
export function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
