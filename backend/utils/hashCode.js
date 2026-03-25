const crypto = require('crypto');

/**
 * Generates a SHA-256 hash of code + language.
 * Used as the cache key to identify identical analysis requests.
 *
 * @param {string} code - Source code string
 * @param {string} language - Programming language (e.g., 'javascript')
 * @returns {string} Hex hash string
 */
function hashCode(code, language = 'javascript') {
  return crypto
    .createHash('sha256')
    .update(`${language}::${code.trim()}`)
    .digest('hex');
}

module.exports = { hashCode };
