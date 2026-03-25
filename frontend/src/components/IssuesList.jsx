const severityIcon = { error: '🔴', warning: '🟡', info: '🔵' };
const severityLabel = { error: 'Error', warning: 'Warning', info: 'Info' };
const severityOrder = { error: 0, warning: 1, info: 2 };

/**
 * IssuesList — renders static analysis issues with severity icons.
 * @param {Array} issues - [{ type, severity, message, line }]
 * @param {Array} bugs   - AI-detected bugs [{ severity, description, line }]
 */
export default function IssuesList({ issues = [], bugs = [] }) {
  const allIssues = [
    ...issues.map((i) => ({ ...i, source: 'static', description: i.message })),
    ...bugs.map((b) => ({ ...b, source: 'ai', type: 'ai-bug' })),
  ].sort((a, b) => (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3));

  if (allIssues.length === 0) {
    return (
      <div className="card animate-fade-in flex flex-col items-center justify-center py-8 text-center gap-2">
        <div className="text-3xl">✅</div>
        <p className="text-vsc-text font-semibold">No issues detected</p>
        <p className="text-vsc-muted text-sm">Static analysis found no problems in your code.</p>
      </div>
    );
  }

  const counts = {
    error: allIssues.filter((i) => i.severity === 'error').length,
    warning: allIssues.filter((i) => i.severity === 'warning').length,
    info: allIssues.filter((i) => i.severity === 'info').length,
  };

  return (
    <div className="card animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <p className="section-title mb-0">Issues Detected</p>
        <div className="flex gap-2 text-xs">
          {counts.error > 0 && <span className="severity-error font-semibold">{counts.error} error{counts.error > 1 ? 's' : ''}</span>}
          {counts.warning > 0 && <span className="severity-warning font-semibold">{counts.warning} warning{counts.warning > 1 ? 's' : ''}</span>}
          {counts.info > 0 && <span className="severity-info font-semibold">{counts.info} info</span>}
        </div>
      </div>

      <ul className="space-y-2">
        {allIssues.map((issue, idx) => (
          <li
            key={idx}
            className="flex items-start gap-3 p-3 rounded-lg bg-vsc-panel hover:bg-[#333335] transition-colors group"
          >
            <span className="text-base mt-0.5 shrink-0">{severityIcon[issue.severity] || '⚪'}</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-0.5">
                <span className={`text-xs font-semibold uppercase tracking-wide severity-${issue.severity}`}>
                  {severityLabel[issue.severity]}
                </span>
                {issue.line && (
                  <span className="text-xs text-vsc-muted font-mono bg-vsc-bg px-1.5 py-0.5 rounded">
                    Line {issue.line}
                  </span>
                )}
                {issue.source === 'ai' && (
                  <span className="text-xs text-vsc-purple bg-purple-900/20 border border-purple-700/30 px-1.5 py-0.5 rounded">
                    ✨ AI
                  </span>
                )}
              </div>
              <p className="text-sm text-vsc-text leading-relaxed">{issue.description || issue.message}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
