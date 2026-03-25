/**
 * Queue Service - Sequential async job runner.
 * Processes one analysis request at a time to prevent API overload.
 * Uses a promise chain as the queue backbone.
 */

let currentQueue = Promise.resolve();
let queueLength = 0;
const MAX_QUEUE_LENGTH = 20;

/**
 * Add a job to the queue and wait for it to execute.
 * @param {Function} job - Async function to execute
 * @returns {Promise<any>} Result of the job
 */
function enqueue(job) {
  if (queueLength >= MAX_QUEUE_LENGTH) {
    return Promise.reject(new Error('Server is busy. Queue is full. Please try again shortly.'));
  }

  queueLength++;

  const result = currentQueue.then(async () => {
    try {
      return await job();
    } catch (err) {
      throw err;
    } finally {
      queueLength--;
    }
  });

  // Chain onto the queue (ignore errors so queue continues)
  currentQueue = result.catch(() => {});

  return result;
}

/**
 * Get current queue length.
 */
function getQueueLength() {
  return queueLength;
}

module.exports = { enqueue, getQueueLength };
