const axios = require('axios');

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'codellama';

/**
 * Analyze code using a local Ollama LLM (CodeLlama / StarCoder).
 * Used as a fallback when Gemini API is unavailable or rate-limited.
 *
 * @param {string} code - Source code to analyze
 * @param {string} language - Programming language
 * @param {object} staticResult - Result from static analyzer
 * @returns {object} Analysis result (partial — no refactored code for speed)
 */
async function analyzeWithOllama(code, language, staticResult) {
  const prompt = `You are a code reviewer. Analyze this ${language} code and respond in JSON format.

Code:
\`\`\`${language}
${code.substring(0, 2000)}
\`\`\`

Respond with ONLY this JSON object (no other text):
{
  "bugs": [{"line": null, "description": "bug description", "severity": "error|warning|info"}],
  "suggestions": ["suggestion 1", "suggestion 2"],
  "refactoredCode": "",
  "qualityScore": {
    "grade": "B",
    "score": 70,
    "readability": 7,
    "efficiency": 6,
    "maintainability": 7,
    "bestPractices": 7,
    "reasons": ["reason 1"]
  },
  "summary": "Code quality summary here."
}`;

  const response = await axios.post(
    `${OLLAMA_BASE_URL}/api/generate`,
    {
      model: OLLAMA_MODEL,
      prompt,
      stream: false,
      options: { temperature: 0.1, num_predict: 1000 },
    },
    { timeout: 60000 }
  );

  const rawText = response.data?.response?.trim() || '';
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Ollama returned non-JSON response');

  return JSON.parse(jsonMatch[0]);
}

/**
 * Check if Ollama is running locally.
 * @returns {boolean}
 */
async function isOllamaAvailable() {
  try {
    await axios.get(`${OLLAMA_BASE_URL}/api/tags`, { timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}

module.exports = { analyzeWithOllama, isOllamaAvailable };
