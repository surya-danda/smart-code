const { analyzeStatically } = require('../services/staticAnalyzer');
const { analyzeWithGemini } = require('../services/geminiService');
const { analyzeWithOllama, isOllamaAvailable } = require('../services/ollamaService');
const { getCache, setCache } = require('../services/cacheService');
const { enqueue } = require('../services/queueService');
const { saveReview } = require('../services/firestoreService');
const { hashCode } = require('../utils/hashCode');

/**
 * POST /api/analyze
 * Main hybrid code analysis endpoint.
 */
async function analyzeCode(req, res) {
  const { code, language = 'javascript' } = req.body;
  const userId = req.user?.uid;

  // ── INPUT VALIDATION ────────────────────────────────────────────────────────
  if (!code || typeof code !== 'string' || code.trim().length === 0) {
    return res.status(400).json({ error: 'Code is required and must be a non-empty string.' });
  }
  if (code.length > 50000) {
    return res.status(400).json({ error: 'Code exceeds maximum length of 50,000 characters.' });
  }

  const codeHash = hashCode(code, language);

  try {
    const result = await enqueue(async () => {
      // ── 1. CACHE CHECK ───────────────────────────────────────────────────────
      const cached = getCache(codeHash);
      if (cached) {
        console.log(`[Cache HIT] ${codeHash.substring(0, 8)}…`);
        return { ...cached, fromCache: true };
      }

      // ── 2. STATIC ANALYSIS (always runs, no API) ────────────────────────────
      console.log(`[Analysis] Running static analysis for hash ${codeHash.substring(0, 8)}…`);
      const staticResult = analyzeStatically(code, language);
      let aiResult = null;
      let analysisType = 'static';

      // ── 3. DECISION ENGINE ───────────────────────────────────────────────────
      if (staticResult.requiresAI) {
        console.log(`[Analysis] AI analysis required. Calling Gemini…`);
        analysisType = 'ai';

        try {
          aiResult = await analyzeWithGemini(code, language, staticResult);
        } catch (geminiErr) {
          console.warn(`[Gemini] Failed: ${geminiErr.message}. Trying Ollama fallback…`);

          // ── FALLBACK 1: Ollama local LLM ────────────────────────────────────
          if (await isOllamaAvailable()) {
            try {
              aiResult = await analyzeWithOllama(code, language, staticResult);
              analysisType = 'ollama';
              console.log(`[Ollama] Fallback succeeded.`);
            } catch (ollamaErr) {
              console.warn(`[Ollama] Fallback failed: ${ollamaErr.message}. Using static only.`);
              analysisType = 'static-fallback';
            }
          } else {
            console.warn(`[Ollama] Not available. Using static-only result.`);
            analysisType = 'static-fallback';
          }
        }
      }

      // ── 4. MERGE RESULTS ─────────────────────────────────────────────────────
      const mergedResult = mergeResults(staticResult, aiResult, analysisType);

      // ── 5. CACHE RESULT ──────────────────────────────────────────────────────
      setCache(codeHash, mergedResult);

      // ── 6. SAVE TO FIRESTORE (async, don't await to keep response fast) ──────
      if (userId) {
        saveReview(userId, {
          code,
          language,
          codeHash,
          results: mergedResult,
          score: mergedResult.qualityScore?.score,
          grade: mergedResult.qualityScore?.grade,
          analysisType,
        }).catch((err) => console.error('[Firestore] Save failed:', err.message));
      }

      return { ...mergedResult, fromCache: false };
    });

    return res.json({ success: true, data: result });

  } catch (err) {
    if (err.message?.includes('Queue is full')) {
      return res.status(503).json({ error: err.message });
    }
    console.error('[analyzeCode] Error:', err);
    return res.status(500).json({ error: 'Analysis failed', message: err.message });
  }
}

/**
 * Merges static analysis results with AI results into a unified response.
 */
function mergeResults(staticResult, aiResult, analysisType) {
  // Build quality score from AI result or derive from static
  const qualityScore = aiResult?.qualityScore || deriveScoreFromStatic(staticResult);

  // Merge issues: static issues always included, AI bugs added if not duplicate
  const staticIssues = staticResult.issues || [];
  const aiBugs = (aiResult?.bugs || []).filter(
    (bug) => !staticIssues.some((si) => si.line === bug.line && si.severity === bug.severity)
  );

  return {
    language: staticResult.language,
    complexity: staticResult.complexity,
    issues: staticIssues,
    bugs: aiBugs,
    suggestions: aiResult?.suggestions || generateBasicSuggestions(staticResult),
    refactoredCode: aiResult?.refactoredCode || null,
    qualityScore,
    summary: aiResult?.summary || generateBasicSummary(staticResult),
    stats: staticResult.stats,
    analysisType,
  };
}

/**
 * Derive a basic quality score from static analysis when AI is not used.
 */
function deriveScoreFromStatic(staticResult) {
  const { errors, warnings, info } = staticResult.stats;
  let score = 100;
  score -= errors * 15;
  score -= warnings * 8;
  score -= info * 3;
  score = Math.max(0, Math.min(100, score));

  const grades = [
    [95, 'A+'], [90, 'A'], [85, 'B+'], [80, 'B'],
    [70, 'C'], [60, 'D'], [0, 'F'],
  ];
  const grade = grades.find(([min]) => score >= min)?.[1] || 'F';

  return {
    grade,
    score,
    readability: Math.max(1, 10 - info),
    efficiency: Math.max(1, 10 - Math.floor(errors * 2 + warnings)),
    maintainability: Math.max(1, 10 - warnings),
    bestPractices: Math.max(1, 10 - errors * 2),
    reasons: staticResult.issues.slice(0, 3).map((i) => i.message),
  };
}

function generateBasicSuggestions(staticResult) {
  const suggestions = [];
  if (staticResult.issues.some((i) => i.type === 'nested-loop'))
    suggestions.push('Replace nested loops with hash maps or more efficient data structures.');
  if (staticResult.issues.some((i) => i.type === 'unused-variable'))
    suggestions.push('Remove unused variables to improve code clarity.');
  if (staticResult.issues.some((i) => i.type === 'missing-error-handling'))
    suggestions.push('Wrap async operations in try-catch blocks for robust error handling.');
  if (staticResult.issues.some((i) => i.type === 'console-log'))
    suggestions.push('Remove console.log statements before deploying to production.');
  return suggestions;
}

function generateBasicSummary(staticResult) {
  const { errors, warnings } = staticResult.stats;
  if (errors === 0 && warnings === 0) return 'Code looks clean with no major issues detected.';
  return `Static analysis found ${errors} error(s) and ${warnings} warning(s). Estimated complexity: ${staticResult.complexity}.`;
}

module.exports = { analyzeCode };
