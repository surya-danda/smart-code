import axios from 'axios';
import { auth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE,
  timeout: 120000, // 2 min timeout for AI analysis
});

// Auto-attach Firebase ID token to every request
api.interceptors.request.use(async (config) => {
  try {
    const user = auth.currentUser;
    if (user) {
      const token = await user.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (err) {
    console.warn('[API] Could not get ID token:', err.message);
  }
  return config;
});

// ── CODE ANALYSIS ──────────────────────────────────────────
/**
 * Analyze code using the hybrid AI pipeline.
 * @param {string} code
 * @param {string} language
 */
export async function analyzeCode(code, language = 'javascript') {
  const res = await api.post('/api/analyze', { code, language });
  return res.data;
}

// ── REPO SCANNER ───────────────────────────────────────────
/**
 * Scan a GitHub repository.
 * @param {string} repoUrl
 */
export async function scanRepo(repoUrl) {
  const res = await api.post('/api/scan-repo', { repoUrl });
  return res.data;
}

// ── HISTORY ────────────────────────────────────────────────
/**
 * Get the authenticated user's review history.
 */
export async function getHistory(limit = 20) {
  const res = await api.get(`/api/history?limit=${limit}`);
  return res.data;
}

/**
 * Get a single review by ID.
 */
export async function getReviewById(id) {
  const res = await api.get(`/api/history/${id}`);
  return res.data;
}

export default api;
