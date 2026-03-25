/**
 * In-memory cache using a Map.
 * Stores analysis results keyed by SHA-256 hash of code+language.
 * TTL: 1 hour. Prevents duplicate API calls for identical code.
 */
const cache = new Map();
const TTL = 60 * 60 * 1000; // 1 hour in ms

/**
 * Get a cached result.
 * @param {string} key - Cache key (SHA-256 hash)
 * @returns {object|null} Cached result or null if miss/expired
 */
function getCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.createdAt > TTL) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

/**
 * Store a result in cache.
 * @param {string} key - Cache key
 * @param {object} value - Analysis result to cache
 */
function setCache(key, value) {
  cache.set(key, { value, createdAt: Date.now() });
  // Cleanup stale entries if cache grows large
  if (cache.size > 500) {
    cleanupCache();
  }
}

/**
 * Remove expired entries from cache.
 */
function cleanupCache() {
  const now = Date.now();
  for (const [key, entry] of cache.entries()) {
    if (now - entry.createdAt > TTL) {
      cache.delete(key);
    }
  }
}

/**
 * Get cache statistics.
 */
function getCacheStats() {
  return { size: cache.size, ttlMs: TTL };
}

module.exports = { getCache, setCache, getCacheStats };
