import { useState, useRef } from 'react';
import MonacoEditor from '@monaco-editor/react';
import { analyzeCode } from '../services/apiService';
import ScoreBadge from '../components/ScoreBadge';
import IssuesList from '../components/IssuesList';
import CodeDiff from '../components/CodeDiff';

const LANGUAGES = [
  { value: 'javascript', label: 'JavaScript', ext: '.js' },
  { value: 'typescript', label: 'TypeScript', ext: '.ts' },
  { value: 'python', label: 'Python', ext: '.py' },
  { value: 'java', label: 'Java', ext: '.java' },
  { value: 'go', label: 'Go', ext: '.go' },
  { value: 'cpp', label: 'C++', ext: '.cpp' },
];

const SAMPLE_CODE = `// 🔍 Paste your code here and click "Analyze"
// Example: nested loop with unused variable

function findDuplicates(arr) {
  const unused = "I am never used";
  let duplicates = [];
  
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i] === arr[j]) {
        duplicates.push(arr[i]);
        console.log("Found duplicate:", arr[i]);
      }
    }
  }
  return duplicates;
}`;

const ANALYSIS_STEPS = [
  { icon: '🔬', label: 'Running static analysis…' },
  { icon: '🧠', label: 'Decision engine routing…' },
  { icon: '✨', label: 'Calling AI for deep analysis…' },
  { icon: '📊', label: 'Calculating quality score…' },
];

export default function Editor() {
  const [code, setCode] = useState(SAMPLE_CODE);
  const [language, setLanguage] = useState('javascript');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);
  const intervalRef = useRef(null);
  const resultsRef = useRef(null);

  const handleAnalyze = async () => {
    if (!code.trim()) return;
    setError('');
    setResult(null);
    setLoading(true);
    setStep(0);

    // Animate steps
    intervalRef.current = setInterval(() => {
      setStep((s) => Math.min(s + 1, ANALYSIS_STEPS.length - 1));
    }, 1800);

    try {
      const data = await analyzeCode(code, language);
      clearInterval(intervalRef.current);
      setResult(data.data);
      // Scroll to results
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    } catch (err) {
      clearInterval(intervalRef.current);
      const msg = err.response?.data?.error || err.message || 'Analysis failed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const complexityColor = (c) => {
    if (!c) return 'text-vsc-muted';
    if (c.includes('O(1)')) return 'text-vsc-accent2';
    if (c.includes('O(n)') && !c.includes('n²') && !c.includes('n³')) return 'text-vsc-green';
    if (c.includes('O(n²)')) return 'text-vsc-yellow';
    if (c.includes('O(n³)') || c.includes('O(2')) return 'text-vsc-red';
    return 'text-vsc-text';
  };

  return (
    <div className="min-h-screen bg-vsc-bg">
      <div className="max-w-7xl mx-auto px-4 py-6">

        {/* ── PAGE HEADER ──────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold gradient-text">Code Editor</h1>
            <p className="text-vsc-muted text-sm mt-0.5">Paste code → analyze → get instant AI-powered review</p>
          </div>
          <div className="flex items-center gap-3">
            {/* Language selector */}
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="input-dark w-auto py-2 text-xs"
            >
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>{l.label}</option>
              ))}
            </select>
            {/* Analyze button */}
            <button
              onClick={handleAnalyze}
              disabled={loading || !code.trim()}
              className="btn-primary disabled:opacity-50"
              style={{ minWidth: 140 }}
            >
              {loading ? <><span className="spinner" /> Analyzing…</> : '⚡ Analyze Code'}
            </button>
          </div>
        </div>

        {/* ── EDITOR ────────────────────────────────────────────────── */}
        <div className="monaco-container mb-4" style={{ height: '400px' }}>
          <MonacoEditor
            height="400px"
            language={language}
            theme="vs-dark"
            value={code}
            onChange={(val) => setCode(val || '')}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              fontFamily: "'JetBrains Mono', monospace",
              fontLigatures: true,
              scrollBeyondLastLine: false,
              wordWrap: 'on',
              lineNumbers: 'on',
              renderLineHighlight: 'all',
              cursorBlinking: 'smooth',
            }}
          />
        </div>

        {/* ── LOADING STEPS ─────────────────────────────────────────── */}
        {loading && (
          <div className="card mb-6 animate-fade-in">
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="flex gap-3">
                {ANALYSIS_STEPS.map((s, i) => (
                  <div key={i} className={`flex items-center gap-1.5 text-sm transition-all duration-500 ${i <= step ? 'opacity-100' : 'opacity-20'}`}>
                    <span>{s.icon}</span>
                    <span className={i === step ? 'text-vsc-accent font-medium' : 'text-vsc-muted'}>{s.label}</span>
                    {i < step && <span className="text-vsc-green">✓</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── ERROR ─────────────────────────────────────────────────── */}
        {error && (
          <div className="mb-6 px-5 py-4 rounded-xl bg-red-900/20 border border-red-700/40 text-red-300 text-sm animate-fade-in">
            ⚠️ {error}
          </div>
        )}

        {/* ── RESULTS ───────────────────────────────────────────────── */}
        {result && (
          <div ref={resultsRef} className="space-y-5 animate-slide-up">
            {/* Summary bar */}
            <div className="card flex flex-wrap gap-6">
              <div>
                <p className="section-title">Complexity</p>
                <p className={`text-xl font-bold font-mono ${complexityColor(result.complexity)}`}>
                  {result.complexity || 'N/A'}
                </p>
              </div>
              <div>
                <p className="section-title">Analysis Type</p>
                <p className="text-sm text-vsc-text font-medium capitalize">
                  {result.analysisType === 'static' ? '⚡ Static Only' :
                   result.analysisType === 'ai' ? '✨ AI + Static' :
                   result.analysisType === 'ollama' ? '🦙 Ollama + Static' :
                   result.analysisType === 'static-fallback' ? '⚠️ Static Fallback' : result.analysisType}
                </p>
              </div>
              <div>
                <p className="section-title">Issues Found</p>
                <p className="text-sm text-vsc-text font-semibold">
                  <span className="text-vsc-red">{result.stats?.errors || 0} errors</span>
                  {' · '}
                  <span className="text-vsc-yellow">{result.stats?.warnings || 0} warnings</span>
                  {' · '}
                  <span className="text-vsc-blue-light">{result.stats?.info || 0} info</span>
                </p>
              </div>
              {result.fromCache && (
                <div className="ml-auto flex items-center gap-2 text-xs text-vsc-accent2 bg-teal-900/20 border border-teal-700/30 px-3 py-2 rounded-lg">
                  <span>⚡</span> Instant result from cache
                </div>
              )}
            </div>

            {/* Quality Score */}
            <ScoreBadge qualityScore={result.qualityScore} />

            {/* AI Summary */}
            {result.summary && (
              <div className="card animate-fade-in">
                <p className="section-title">AI Summary</p>
                <p className="text-vsc-text text-sm leading-relaxed">{result.summary}</p>
              </div>
            )}

            {/* Issues */}
            <IssuesList issues={result.issues || []} bugs={result.bugs || []} />

            {/* Suggestions */}
            {result.suggestions?.length > 0 && (
              <div className="card animate-fade-in">
                <p className="section-title">Improvement Suggestions</p>
                <ul className="space-y-2">
                  {result.suggestions.map((s, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-vsc-text">
                      <span className="text-vsc-accent mt-0.5 shrink-0">💡</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Refactored Code */}
            <CodeDiff
              original={code}
              refactored={result.refactoredCode}
              language={language}
            />
          </div>
        )}
      </div>
    </div>
  );
}
