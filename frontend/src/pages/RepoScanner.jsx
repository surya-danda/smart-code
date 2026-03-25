import { useState } from 'react';
import { scanRepo } from '../services/apiService';
import ScoreBadge from '../components/ScoreBadge';
import IssuesList from '../components/IssuesList';

const SAMPLE_REPOS = [
  'https://github.com/expressjs/express',
  'https://github.com/facebook/react',
  'https://github.com/axios/axios',
];

export default function RepoScanner() {
  const [repoUrl, setRepoUrl] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [openFile, setOpenFile] = useState(null);

  const handleScan = async (e) => {
    e.preventDefault();
    if (!repoUrl.trim()) return;
    setError('');
    setResult(null);
    setLoading(true);
    setOpenFile(null);
    try {
      const data = await scanRepo(repoUrl.trim());
      setResult(data.data);
      if (data.data?.files?.length > 0) setOpenFile(0);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Repo scan failed.');
    } finally {
      setLoading(false);
    }
  };

  const gradeClass = (g) => {
    const map = { 'A+': 'grade-aplus', A: 'grade-a', 'B+': 'grade-bplus', B: 'grade-b', C: 'grade-c', D: 'grade-d', F: 'grade-f' };
    return map[g] || 'text-vsc-muted';
  };

  return (
    <div className="min-h-screen bg-vsc-bg">
      <div className="max-w-6xl mx-auto px-4 py-6">

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold gradient-text">GitHub Repo Scanner</h1>
          <p className="text-vsc-muted text-sm mt-0.5">
            Scan any public GitHub repository — analyzes up to 5 code files automatically
          </p>
        </div>

        {/* Input form */}
        <form onSubmit={handleScan} className="card mb-6">
          <label className="text-xs text-vsc-muted block mb-2 font-medium">GitHub Repository URL</label>
          <div className="flex gap-3">
            <input
              type="url"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/owner/repository"
              className="input-dark flex-1"
              disabled={loading}
            />
            <button type="submit" disabled={loading || !repoUrl.trim()} className="btn-primary whitespace-nowrap disabled:opacity-50">
              {loading ? <><span className="spinner" /> Scanning…</> : '🔍 Scan Repo'}
            </button>
          </div>
          {/* Quick picks */}
          <div className="flex flex-wrap gap-2 mt-3">
            <span className="text-xs text-vsc-muted">Try:</span>
            {SAMPLE_REPOS.map((url) => (
              <button
                key={url}
                type="button"
                onClick={() => setRepoUrl(url)}
                className="text-xs text-vsc-accent hover:text-blue-300 underline transition-colors font-mono"
              >
                {url.replace('https://github.com/', '')}
              </button>
            ))}
          </div>
        </form>

        {/* Loading */}
        {loading && (
          <div className="card animate-fade-in mb-6">
            <div className="flex flex-col items-center gap-3 py-6">
              <span className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
              <p className="text-vsc-text font-medium">Fetching repo files…</p>
              <p className="text-vsc-muted text-sm">Fetching file tree → sorting code files → running analysis pipeline…</p>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="px-5 py-4 rounded-xl bg-red-900/20 border border-red-700/40 text-red-300 text-sm mb-6 animate-fade-in">
            ⚠️ {error}
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="animate-slide-up space-y-5">
            {/* Repo overview */}
            <div className="card">
              <div className="flex flex-wrap items-center gap-6">
                <div>
                  <p className="section-title">Repository</p>
                  <a href={result.repoUrl} target="_blank" rel="noreferrer"
                    className="text-vsc-accent hover:underline font-semibold text-lg">
                    {result.owner}/{result.repo}
                  </a>
                </div>
                <div>
                  <p className="section-title">Files Analyzed</p>
                  <p className="text-2xl font-bold text-vsc-text">
                    {result.analyzedCount}
                    <span className="text-sm font-normal text-vsc-muted"> / {result.totalCodeFiles} code files</span>
                  </p>
                </div>
                <div className="ml-auto flex flex-col items-center">
                  <p className="section-title">Overall Repo Score</p>
                  <div className={`w-20 h-20 rounded-2xl border-2 flex flex-col items-center justify-center ${gradeClass(result.overallScore?.grade)}`}>
                    <span className="text-3xl font-black">{result.overallScore?.grade || 'N/A'}</span>
                    <span className="text-xs opacity-70">{result.overallScore?.score}/100</span>
                  </div>
                </div>
              </div>
            </div>

            {/* File results accordion */}
            <div>
              <p className="section-title">File Analysis Results</p>
              <div className="space-y-3">
                {result.files.map((file, idx) => (
                  <div key={idx} className="border border-vsc-border rounded-xl overflow-hidden">
                    {/* File header */}
                    <button
                      onClick={() => setOpenFile(openFile === idx ? null : idx)}
                      className="w-full flex items-center justify-between px-5 py-4 bg-vsc-sidebar hover:bg-vsc-panel transition-colors text-left"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-vsc-accent2 font-mono text-xs">📄</span>
                        <span className="font-mono text-sm text-vsc-text truncate max-w-md">{file.path}</span>
                        <span className="text-xs text-vsc-muted bg-vsc-bg px-2 py-0.5 rounded">{file.language}</span>
                        <span className="text-xs text-vsc-muted font-mono">{file.complexity}</span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className={`text-base font-black border rounded-lg px-2 py-0.5 ${gradeClass(file.qualityScore?.grade)}`}>
                          {file.qualityScore?.grade || '?'}
                        </span>
                        <span className="text-vsc-muted text-sm">{openFile === idx ? '▲' : '▼'}</span>
                      </div>
                    </button>

                    {/* File detail */}
                    {openFile === idx && (
                      <div className="px-5 py-4 bg-vsc-bg border-t border-vsc-border space-y-4 animate-fade-in">
                        {file.summary && (
                          <p className="text-sm text-vsc-muted">{file.summary}</p>
                        )}
                        <IssuesList issues={file.issues || []} bugs={file.bugs || []} />
                        {file.suggestions?.length > 0 && (
                          <div>
                            <p className="section-title">Suggestions</p>
                            <ul className="space-y-1">
                              {file.suggestions.map((s, si) => (
                                <li key={si} className="flex gap-2 text-sm text-vsc-text">
                                  <span className="text-vsc-accent shrink-0">💡</span> {s}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
