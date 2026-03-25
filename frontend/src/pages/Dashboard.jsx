import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getHistory } from '../services/apiService';
import { useAuth } from '../context/AuthContext';
import ScoreBadge from '../components/ScoreBadge';
import IssuesList from '../components/IssuesList';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const data = await getHistory(20);
        setReviews(data.data || []);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load history.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const gradeClass = (g) => {
    const map = { 'A+': 'grade-aplus', A: 'grade-a', 'B+': 'grade-bplus', B: 'grade-b', C: 'grade-c', D: 'grade-d', F: 'grade-f' };
    return map[g] || 'text-vsc-muted';
  };

  return (
    <div className="min-h-screen bg-vsc-bg">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold gradient-text">Dashboard</h1>
            <p className="text-vsc-muted text-sm mt-0.5">Your code review history &amp; analytics</p>
          </div>
          <button onClick={() => navigate('/editor')} className="btn-primary">
            ⚡ New Analysis
          </button>
        </div>

        {/* Stats bar */}
        {reviews.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Total Reviews', value: reviews.length, icon: '📁' },
              { label: 'Avg Score', value: Math.round(reviews.reduce((s, r) => s + (r.score || 0), 0) / reviews.length), icon: '📊' },
              { label: 'Languages', value: [...new Set(reviews.map((r) => r.language))].length, icon: '💻' },
              { label: 'AI Reviews', value: reviews.filter((r) => r.analysisType?.includes('ai') || r.analysisType?.includes('ollama')).length, icon: '✨' },
            ].map(({ label, value, icon }) => (
              <div key={label} className="card text-center hover-glow">
                <div className="text-2xl mb-1">{icon}</div>
                <div className="text-2xl font-bold text-vsc-text">{value}</div>
                <div className="text-xs text-vsc-muted">{label}</div>
              </div>
            ))}
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center py-24 gap-3 text-vsc-muted">
            <span className="spinner" /> Loading history…
          </div>
        )}

        {error && (
          <div className="px-5 py-4 rounded-xl bg-red-900/20 border border-red-700/40 text-red-300 text-sm">{error}</div>
        )}

        {!loading && reviews.length === 0 && !error && (
          <div className="text-center py-24">
            <div className="text-6xl mb-4">📭</div>
            <p className="text-vsc-text font-semibold text-lg mb-2">No reviews yet</p>
            <p className="text-vsc-muted text-sm mb-6">Analyze your first code snippet to see results here.</p>
            <button onClick={() => navigate('/editor')} className="btn-primary">Go to Editor</button>
          </div>
        )}

        {/* Two-column layout: list + detail */}
        {!loading && reviews.length > 0 && (
          <div className="flex gap-5">
            {/* List */}
            <div className="w-full max-w-sm flex flex-col gap-2">
              {reviews.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setSelected(r)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${
                    selected?.id === r.id
                      ? 'border-vsc-accent bg-vsc-panel glow-border'
                      : 'border-vsc-border bg-vsc-sidebar hover:border-vsc-border hover-glow'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-vsc-muted font-mono truncate mb-1">
                        {r.language || 'javascript'} • {r.analysisType || 'hybrid'}
                      </p>
                      <p className="text-sm text-vsc-text font-code truncate leading-snug">
                        {r.code?.split('\n')[0]?.trim().replace(/^\/\/\s*/, '') || '(code)'}
                      </p>
                    </div>
                    <span className={`shrink-0 text-lg font-black border rounded-lg px-2 py-0.5 ${gradeClass(r.grade)}`}>
                      {r.grade || '?'}
                    </span>
                  </div>
                  <p className="text-[11px] text-vsc-muted mt-2">
                    {r.timestamp ? new Date(r.timestamp).toLocaleString() : ''}
                  </p>
                </button>
              ))}
            </div>

            {/* Detail panel */}
            <div className="flex-1 min-w-0">
              {!selected ? (
                <div className="card flex flex-col items-center justify-center h-64 text-vsc-muted gap-2">
                  <span className="text-4xl">👈</span>
                  <p>Select a review to see details</p>
                </div>
              ) : (
                <div className="space-y-4 animate-fade-in">
                  <div className="card">
                    <p className="section-title">Code Snippet</p>
                    <pre className="font-code text-vsc-text text-xs bg-vsc-bg rounded-lg p-4 overflow-auto max-h-40 whitespace-pre-wrap">
                      {selected.code}
                    </pre>
                  </div>
                  <ScoreBadge qualityScore={selected.results?.qualityScore} />
                  <IssuesList issues={selected.results?.issues || []} bugs={selected.results?.bugs || []} />
                  {selected.results?.summary && (
                    <div className="card">
                      <p className="section-title">Summary</p>
                      <p className="text-sm text-vsc-text">{selected.results.summary}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
