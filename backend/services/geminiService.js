const { GoogleGenerativeAI } = require('@google/generative-ai');
const { retryWithBackoff } = require('../utils/retry');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Analyze code using Gemini 1.5 Flash.
 * Sends static analysis context to save tokens and improve accuracy.
 *
 * @param {string} code - Source code to analyze
 * @param {string} language - Programming language
 * @param {object} staticResult - Result from static analyzer (for context)
 * @returns {object} AI analysis result
 */
async function analyzeWithGemini(code, language, staticResult) {
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const staticSummary = staticResult.issues.length > 0
    ? `Static analysis already found these issues:\n${staticResult.issues.map(i => `- [${i.severity.toUpperCase()}] Line ${i.line}: ${i.message}`).join('\n')}\nEstimated complexity: ${staticResult.complexity}`
    : 'Static analysis found no structural issues.';

  const prompt = `You are a senior software engineer performing a code review. Analyze the following ${language} code for bugs, security issues, and improvements.

CONTEXT FROM STATIC ANALYSIS:
${staticSummary}

CODE TO REVIEW:
\`\`\`${language}
${code}
\`\`\`

Provide your response in EXACTLY the following JSON format (no markdown, pure JSON):
{
  "bugs": [
    {"line": <number or null>, "description": "<bug description>", "severity": "error|warning|info"}
  ],
  "suggestions": [
    "<actionable improvement suggestion>"
  ],
  "refactoredCode": "<the improved version of the code as a string>",
  "qualityScore": {
    "grade": "<A+|A|B+|B|C|D|F>",
    "score": <number 0-100>,
    "readability": <number 0-10>,
    "efficiency": <number 0-10>,
    "maintainability": <number 0-10>,
    "bestPractices": <number 0-10>,
    "reasons": ["<reason 1>", "<reason 2>"]
  },
  "summary": "<2-3 sentence overall code quality summary>"
}`;

  const result = await retryWithBackoff(async () => {
    const response = await model.generateContent(prompt);
    return response;
  }, 3, 20000);

  const rawText = result.response.text().trim();

  // Strip markdown code block if present
  const jsonText = rawText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();

  try {
    return JSON.parse(jsonText);
  } catch (parseErr) {
    console.error('[Gemini] Failed to parse JSON response:', rawText.substring(0, 200));
    throw new Error('Gemini returned invalid JSON response');
  }
}

module.exports = { analyzeWithGemini };
