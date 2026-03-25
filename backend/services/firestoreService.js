const admin = require('./firebaseAdmin');

const db = admin.firestore();
const REVIEWS_COLLECTION = 'codeReviews';
const USERS_COLLECTION = 'users';

/**
 * Save a code review result to Firestore.
 * @param {string} userId - Firebase UID
 * @param {object} reviewData - { code, language, results, score, codeHash }
 * @returns {string} Firestore document ID
 */
async function saveReview(userId, reviewData) {
  const docRef = await db.collection(REVIEWS_COLLECTION).add({
    userId,
    code: reviewData.code.substring(0, 5000), // limit stored code size
    language: reviewData.language || 'javascript',
    codeHash: reviewData.codeHash,
    results: reviewData.results,
    score: reviewData.score || null,
    grade: reviewData.grade || null,
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
    analysisType: reviewData.analysisType || 'hybrid', // 'static' | 'ai' | 'hybrid'
  });

  // Update user document with review count
  await db.collection(USERS_COLLECTION).doc(userId).set(
    { lastActiveAt: admin.firestore.FieldValue.serverTimestamp(), totalReviews: admin.firestore.FieldValue.increment(1) },
    { merge: true }
  );

  return docRef.id;
}

/**
 * Fetch a user's review history, ordered by most recent.
 * @param {string} userId - Firebase UID
 * @param {number} limit - Max reviews to return
 * @returns {Array} List of review documents
 */
async function getUserHistory(userId, limit = 20) {
  const snapshot = await db
    .collection(REVIEWS_COLLECTION)
    .where('userId', '==', userId)
    .orderBy('timestamp', 'desc')
    .limit(limit)
    .get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    timestamp: doc.data().timestamp?.toDate?.()?.toISOString() || null,
  }));
}

/**
 * Fetch a single review by ID.
 */
async function getReviewById(reviewId, userId) {
  const doc = await db.collection(REVIEWS_COLLECTION).doc(reviewId).get();
  if (!doc.exists) throw new Error('Review not found');
  const data = doc.data();
  if (data.userId !== userId) throw new Error('Unauthorized');
  return { id: doc.id, ...data, timestamp: data.timestamp?.toDate?.()?.toISOString() };
}

module.exports = { saveReview, getUserHistory, getReviewById };
