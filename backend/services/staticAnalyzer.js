const parser = require('@babel/parser');

/**
 * Severity levels for detected issues
 */
const SEVERITY = {
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info',
};

/**
 * Main static analysis function.
 * Parses code with @babel/parser and runs all detectors.
 *
 * @param {string} code - Source code to analyze
 * @param {string} language - 'javascript' | 'typescript' | 'python' (python uses regex fallback)
 * @returns {object} Analysis result
 */
function analyzeStatically(code, language = 'javascript') {
  const issues = [];
  let ast = null;
  let parseError = null;

  // ── 1. PARSE AST ────────────────────────────────────────────────────────────
  try {
    const plugins = ['jsx'];
    if (language === 'typescript') plugins.push('typescript');

    ast = parser.parse(code, {
      sourceType: 'module',
      errorRecovery: true,
      plugins,
    });
  } catch (err) {
    parseError = err.message;
    // Fall back to regex-based analysis for Python or parse failures
  }

  // ── 2. AST-BASED DETECTORS (JS/TS) ──────────────────────────────────────────
  if (ast) {
    detectNestedLoops(ast, issues);
    detectUnusedVariables(ast, code, issues);
    detectLongFunctions(ast, issues);
    detectConsoleLog(ast, issues);
    detectMagicNumbers(ast, issues);
    detectMissingErrorHandling(ast, issues);
  }

  // ── 3. REGEX-BASED DETECTORS (All languages) ────────────────────────────────
  detectEmptyCatch(code, issues);
  detectTodoComments(code, issues);
  detectHardcodedSecrets(code, issues);

  // ── 4. COMPLEXITY ESTIMATION ─────────────────────────────────────────────────
  const complexity = estimateComplexity(ast, code, issues);

  // ── 5. SCORE COMPONENTS (static only) ───────────────────────────────────────
  const errorCount = issues.filter((i) => i.severity === SEVERITY.ERROR).length;
  const warningCount = issues.filter((i) => i.severity === SEVERITY.WARNING).length;

  return {
    issues,
    complexity,
    parseError,
    stats: {
      totalIssues: issues.length,
      errors: errorCount,
      warnings: warningCount,
      info: issues.filter((i) => i.severity === SEVERITY.INFO).length,
    },
    requiresAI: requiresAIAnalysis(issues, complexity),
  };
}

// ──────────────────────────────────────────────────────────────────────────────
// DETECTORS
// ──────────────────────────────────────────────────────────────────────────────

function detectNestedLoops(ast, issues) {
  traverseAST(ast.program.body, (node, depth) => {
    const loopTypes = ['ForStatement', 'WhileStatement', 'DoWhileStatement', 'ForInStatement', 'ForOfStatement'];
    if (loopTypes.includes(node.type)) {
      const innerLoops = countInnerLoops(node, loopTypes);
      if (innerLoops >= 2) {
        issues.push({
          type: 'nested-loop',
          severity: SEVERITY.ERROR,
          message: `Triple nested loop detected — likely O(n³) complexity. Consider a more efficient algorithm.`,
          line: node.loc?.start?.line,
        });
      } else if (innerLoops === 1) {
        issues.push({
          type: 'nested-loop',
          severity: SEVERITY.WARNING,
          message: `Nested loop detected — O(n²) complexity. Consider optimizing with a hash map or different algorithm.`,
          line: node.loc?.start?.line,
        });
      }
    }
  });
}

function countInnerLoops(node, loopTypes) {
  let count = 0;
  function walk(n) {
    if (!n || typeof n !== 'object') return;
    for (const key of Object.keys(n)) {
      const child = n[key];
      if (!child || key === 'type') continue;
      if (loopTypes.includes(child.type)) {
        count++;
        return; // only count first level of nesting
      }
      if (typeof child === 'object') walk(child);
    }
  }
  if (node.body) walk(node.body);
  return count;
}

function detectUnusedVariables(ast, code, issues) {
  const declared = new Map(); // name → line
  const used = new Set();

  traverseAST(ast.program.body, (node) => {
    // Track declarations
    if (node.type === 'VariableDeclarator' && node.id?.type === 'Identifier') {
      declared.set(node.id.name, node.id.loc?.start?.line);
    }
    if (['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type)) {
      if (node.params) {
        node.params.forEach((p) => {
          if (p.type === 'Identifier') declared.set(p.name, p.loc?.start?.line);
        });
      }
    }
    // Track usages of identifiers
    if (node.type === 'Identifier') {
      used.add(node.name);
    }
  });

  const builtins = new Set(['undefined', 'null', 'true', 'false', 'console', 'Math', 'JSON', 'Object', 'Array', 'Promise', 'Error', 'require', 'module', 'exports', '__dirname', '__filename', 'process']);

  for (const [name, line] of declared.entries()) {
    if (!used.has(name) && !builtins.has(name) && !name.startsWith('_')) {
      issues.push({
        type: 'unused-variable',
        severity: SEVERITY.WARNING,
        message: `Variable '${name}' is declared but never used.`,
        line,
      });
    }
  }
}

function detectLongFunctions(ast, issues) {
  traverseAST(ast.program.body, (node) => {
    if (['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type)) {
      const start = node.loc?.start?.line;
      const end = node.loc?.end?.line;
      if (start && end) {
        const length = end - start;
        if (length > 80) {
          issues.push({
            type: 'long-function',
            severity: SEVERITY.WARNING,
            message: `Function is ${length} lines long (recommended max: 80). Consider breaking it into smaller functions.`,
            line: start,
          });
        } else if (length > 50) {
          issues.push({
            type: 'long-function',
            severity: SEVERITY.INFO,
            message: `Function is ${length} lines long. Consider splitting for better readability.`,
            line: start,
          });
        }
      }
    }
  });
}

function detectConsoleLog(ast, issues) {
  traverseAST(ast.program.body, (node) => {
    if (
      node.type === 'ExpressionStatement' &&
      node.expression?.type === 'CallExpression' &&
      node.expression?.callee?.type === 'MemberExpression' &&
      node.expression?.callee?.object?.name === 'console' &&
      node.expression?.callee?.property?.name === 'log'
    ) {
      issues.push({
        type: 'console-log',
        severity: SEVERITY.INFO,
        message: `console.log() found. Remove debug logs before production deployment.`,
        line: node.loc?.start?.line,
      });
    }
  });
}

function detectMagicNumbers(ast, issues) {
  const allowedNumbers = new Set([0, 1, -1, 2, 10, 100]);
  traverseAST(ast.program.body, (node) => {
    if (
      node.type === 'NumericLiteral' &&
      !allowedNumbers.has(node.value) &&
      node.value > 2
    ) {
      issues.push({
        type: 'magic-number',
        severity: SEVERITY.INFO,
        message: `Magic number '${node.value}' detected. Consider extracting it as a named constant.`,
        line: node.loc?.start?.line,
      });
    }
  });
}

function detectMissingErrorHandling(ast, issues) {
  traverseAST(ast.program.body, (node) => {
    // Detect async functions without try-catch
    if (
      (node.type === 'FunctionDeclaration' || node.type === 'ArrowFunctionExpression') &&
      node.async === true
    ) {
      const bodyNodes = node.body?.body || [];
      const hasTryCatch = bodyNodes.some((n) => n.type === 'TryStatement');
      const hasAwait = JSON.stringify(bodyNodes).includes('"await"');
      if (hasAwait && !hasTryCatch) {
        issues.push({
          type: 'missing-error-handling',
          severity: SEVERITY.WARNING,
          message: `Async function uses await without try-catch. Unhandled promise rejections can crash the server.`,
          line: node.loc?.start?.line,
        });
      }
    }
  });
}

function detectEmptyCatch(code, issues) {
  const regex = /catch\s*\([^)]*\)\s*\{\s*\}/g;
  let match;
  while ((match = regex.exec(code)) !== null) {
    const line = code.substring(0, match.index).split('\n').length;
    issues.push({
      type: 'empty-catch',
      severity: SEVERITY.ERROR,
      message: `Empty catch block detected. Swallowing errors silently is a dangerous anti-pattern.`,
      line,
    });
  }
}

function detectTodoComments(code, issues) {
  const lines = code.split('\n');
  lines.forEach((line, idx) => {
    if (/\/\/\s*(TODO|FIXME|HACK|XXX)/i.test(line)) {
      issues.push({
        type: 'todo-comment',
        severity: SEVERITY.INFO,
        message: `${line.trim()} — Unresolved TODO/FIXME comment found.`,
        line: idx + 1,
      });
    }
  });
}

function detectHardcodedSecrets(code, issues) {
  const patterns = [
    { regex: /api[_-]?key\s*=\s*["'][^"']{8,}["']/gi, label: 'API key' },
    { regex: /password\s*=\s*["'][^"']{4,}["']/gi, label: 'password' },
    { regex: /secret\s*=\s*["'][^"']{8,}["']/gi, label: 'secret' },
    { regex: /token\s*=\s*["'][^"']{8,}["']/gi, label: 'token' },
  ];
  let match;
  for (const { regex, label } of patterns) {
    while ((match = regex.exec(code)) !== null) {
      const line = code.substring(0, match.index).split('\n').length;
      issues.push({
        type: 'hardcoded-secret',
        severity: SEVERITY.ERROR,
        message: `Hardcoded ${label} detected! Use environment variables instead.`,
        line,
      });
    }
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// COMPLEXITY ESTIMATOR
// ──────────────────────────────────────────────────────────────────────────────

function estimateComplexity(ast, code, issues) {
  const nestedLoopIssues = issues.filter((i) => i.type === 'nested-loop');

  // Count triple nesting
  const tripleNested = nestedLoopIssues.filter((i) =>
    i.message.includes('Triple') || i.message.includes('O(n³)')
  ).length;

  if (tripleNested > 0) return 'O(n³)';

  // Count double nesting
  const doubleNested = nestedLoopIssues.filter((i) =>
    i.message.includes('O(n²)')
  ).length;

  if (doubleNested > 0) return 'O(n²)';

  // Count recursive calls (rough heuristic)
  if (ast) {
    const funcNames = new Set();
    const selfCalls = [];
    traverseAST(ast.program.body, (node) => {
      if (node.type === 'FunctionDeclaration' && node.id?.name) {
        funcNames.add(node.id.name);
      }
    });
    traverseAST(ast.program.body, (node) => {
      if (
        node.type === 'CallExpression' &&
        node.callee?.type === 'Identifier' &&
        funcNames.has(node.callee.name)
      ) {
        selfCalls.push(node.callee.name);
      }
    });
    if (selfCalls.length > 0) return 'O(2ⁿ) — Recursive (verify algorithm)';
  }

  // Check for single loops
  const singleLoopPattern = /\b(for|while)\b/g;
  const loopMatches = code.match(singleLoopPattern);
  if (loopMatches && loopMatches.length > 0) return 'O(n)';

  return 'O(1)';
}

// ──────────────────────────────────────────────────────────────────────────────
// DECISION ENGINE HELPER
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Determines if AI analysis is needed.
 * Returns false (skip AI) if code is simple with only style issues.
 */
function requiresAIAnalysis(issues, complexity) {
  const hasErrors = issues.some((i) => i.severity === SEVERITY.ERROR);
  const hasComplexity = ['O(n²)', 'O(n³)', 'O(2ⁿ)'].some((c) => complexity.startsWith(c));
  const hasMeaningfulWarnings = issues.filter((i) => i.severity === SEVERITY.WARNING).length > 0;
  return hasErrors || hasComplexity || hasMeaningfulWarnings;
}

// ──────────────────────────────────────────────────────────────────────────────
// AST TRAVERSAL HELPER
// ──────────────────────────────────────────────────────────────────────────────

function traverseAST(nodes, visitor, depth = 0) {
  if (!nodes) return;
  const arr = Array.isArray(nodes) ? nodes : [nodes];
  for (const node of arr) {
    if (!node || typeof node !== 'object') continue;
    visitor(node, depth);
    for (const key of Object.keys(node)) {
      const child = node[key];
      if (Array.isArray(child)) {
        traverseAST(child, visitor, depth + 1);
      } else if (child && typeof child === 'object' && child.type) {
        traverseAST(child, visitor, depth + 1);
      }
    }
  }
}

module.exports = { analyzeStatically };
