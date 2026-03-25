const { fetchRepoFiles } = require('../services/githubService');
const { analyzeStatically } = require('../services/staticAnalyzer');
const { analyzeWithGemini } = require('../services/geminiService');
const { analyzeWithOllama, isOllamaAvailable } = require('../services/ollamaService');
const { getCache, setCache } = require('../services/cacheService');
const { hashCode } = require('../utils/hashCode');

/**
 * POST /api/scan-repo
 * Fetches a GitHub repo and analyzes up to 5 code files.
 */
async function scanRepo(req, res) {
  const { repoUrl } = req.body;

  if (!repoUrl || typeof repoUrl !== 'string' || !repoUrl.includes('github.com')) {
    return res.status(400).json({ error: 'Valid GitHub repository URL is required.' });
  }

  try {
    // Fetch repo file contents
    const { owner, repo, totalCodeFiles, analyzedFiles } = await fetchRepoFiles(repoUrl);

    if (!analyzedFiles || analyzedFiles.length === 0) {
      return res.status(422).json({ error: 'No analyzable code files found in this repository.' });
    }

    // Analyze each file
    const fileResults = await Promise.all(
      analyzedFiles.map(async (file) => {
        const language = detectLanguage(file.path);
        const codeHash = hashCode(file.content, language);

        // Cache check per file
        const cached = getCache(codeHash);
        if (cached) return { path: file.path, language, fromCache: true, ...cached };

        const staticResult = analyzeStatically(file.content, language);
        let aiResult = null;

        if (staticResult.requiresAI) {
          try {
            aiResult = await analyzeWithGemini(file.content, language, staticResult);
          } catch {
            if (await isOllamaAvailable()) {
              try { aiResult = await analyzeWithOllama(file.content, language, staticResult); } catch {}
            }
          }
        }

        const result = buildFileResult(file.path, language, staticResult, aiResult);
        setCache(codeHash, result);
        return result;
      })
    );

    // Calculate overall repo score
    const overallScore = calculateRepoScore(fileResults);

    return res.json({
      success: true,
      data: {
        owner,
        repo,
        repoUrl,
        totalCodeFiles,
        analyzedCount: analyzedFiles.length,
        files: fileResults,
        overallScore,
      },
    });
  } catch (err) {
    if (err.message?.includes('Invalid GitHub')) {
      return res.status(400).json({ error: err.message });
    }
    console.error('[scanRepo] Error:', err);
    return res.status(500).json({ error: 'Repository scan failed', message: err.message });
  }
}

function buildFileResult(path, language, staticResult, aiResult) {
  const score = aiResult?.qualityScore?.score || deriveScore(staticResult);
  const grade = aiResult?.qualityScore?.grade || deriveGrade(score);
  return {
    path,
    language,
    complexity: staticResult.complexity,
    issues: staticResult.issues,
    bugs: aiResult?.bugs || [],
    suggestions: aiResult?.suggestions || [],
    qualityScore: { grade, score },
    summary: aiResult?.summary || `Found ${staticResult.stats.totalIssues} static issue(s). Complexity: ${staticResult.complexity}.`,
  };
}

function deriveScore(staticResult) {
  const { errors, warnings } = staticResult.stats;
  return Math.max(0, 100 - errors * 15 - warnings * 8);
}

function deriveGrade(score) {
  if (score >= 95) return 'A+';
  if (score >= 90) return 'A';
  if (score >= 85) return 'B+';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

function calculateRepoScore(fileResults) {
  if (!fileResults.length) return { grade: 'N/A', score: 0 };
  const avg = fileResults.reduce((sum, f) => sum + (f.qualityScore?.score || 0), 0) / fileResults.length;
  return { grade: deriveGrade(Math.round(avg)), score: Math.round(avg) };
}

function detectLanguage(filePath) {
  const ext = filePath.split('.').pop()?.toLowerCase();
  const map = { js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript', py: 'python', java: 'java', go: 'go', rb: 'ruby', php: 'php', cs: 'csharp', cpp: 'cpp', c: 'c', rs: 'rust', swift: 'swift' };
  return map[ext] || 'javascript';
}

module.exports = { scanRepo };
