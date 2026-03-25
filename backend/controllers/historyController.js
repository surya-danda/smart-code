const { getUserHistory, getReviewById } = require('../services/firestoreService');

/**
 * GET /api/history
 * Returns the authenticated user's past code reviews.
 */
async function getHistory(req, res) {
  const userId = req.user?.uid;
  const limit = parseInt(req.query.limit) || 20;

  try {
    const reviews = await getUserHistory(userId, Math.min(limit, 50));
    return res.json({ success: true, data: reviews });
  } catch (err) {
    console.error('[getHistory] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch history', message: err.message });
  }
}

/**
 * GET /api/history/:id
 * Returns a single review by ID (must belong to authenticated user).
 */
async function getReview(req, res) {
  const userId = req.user?.uid;
  const { id } = req.params;

  try {
    const review = await getReviewById(id, userId);
    return res.json({ success: true, data: review });
  } catch (err) {
    if (err.message === 'Review not found' || err.message === 'Unauthorized') {
      return res.status(404).json({ error: err.message });
    }
    console.error('[getReview] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch review', message: err.message });
  }
}

module.exports = { getHistory, getReview };
