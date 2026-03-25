/**
 * Retry a function with exponential backoff.
 * Specifically handles API rate limit errors (429).
 *
 * @param {Function} fn - Async function to retry
 * @param {number} maxRetries - Maximum number of retry attempts
 * @param {number} baseDelay - Base delay in ms (default 20 seconds for 429 errors)
 * @returns {Promise<any>}
 */
async function retryWithBackoff(fn, maxRetries = 3, baseDelay = 20000) {
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const isRateLimit =
        err?.status === 429 ||
        err?.code === 429 ||
        err?.message?.includes('429') ||
        err?.message?.toLowerCase().includes('rate limit') ||
        err?.message?.toLowerCase().includes('quota');

      if (attempt === maxRetries) {
        console.error(`[Retry] All ${maxRetries} retries exhausted.`);
        throw lastError;
      }

      const delay = isRateLimit
        ? baseDelay * Math.pow(2, attempt) + Math.random() * 5000 // 20s, 40s+, 80s+
        : 2000 * (attempt + 1); // shorter delay for non-rate-limit errors

      console.warn(`[Retry] Attempt ${attempt + 1} failed: ${err.message}. Retrying in ${Math.round(delay / 1000)}s...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

module.exports = { retryWithBackoff };
