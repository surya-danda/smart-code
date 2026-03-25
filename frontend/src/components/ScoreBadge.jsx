/** Maps a grade string to the CSS class defined in index.css */
const gradeToClass = {
  'A+': 'grade-aplus', 'A': 'grade-a', 'B+': 'grade-bplus',
  'B': 'grade-b', 'C': 'grade-c', 'D': 'grade-d', 'F': 'grade-f',
};

const gradeToLabel = {
  'A+': 'Excellent', 'A': 'Very Good', 'B+': 'Good', 'B': 'Above Average',
  'C': 'Average', 'D': 'Below Average', 'F': 'Poor',
};

/**
 * ScoreBadge — displays code quality grade (A+...F) with color coding.
 * @param {object} qualityScore - { grade, score, readability, efficiency, maintainability, bestPractices, reasons }
 * @param {string} size - 'sm' | 'lg'
 */
export default function ScoreBadge({ qualityScore, size = 'lg' }) {
  if (!qualityScore) return null;
  const { grade = 'N/A', score = 0, readability, efficiency, maintainability, bestPractices, reasons = [] } = qualityScore;
  const cls = gradeToClass[grade] || 'grade-c';

  if (size === 'sm') {
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-sm font-bold ${cls}`}>
        {grade}
        {score > 0 && <span className="font-normal opacity-70 text-xs">({score})</span>}
      </span>
    );
  }

  const metrics = [
    { label: 'Readability', value: readability },
    { label: 'Efficiency', value: efficiency },
    { label: 'Maintainability', value: maintainability },
    { label: 'Best Practices', value: bestPractices },
  ];

  return (
    <div className="card animate-fade-in">
      <p className="section-title">Code Quality Score</p>

      {/* Grade + Score */}
      <div className="flex items-center gap-5 mb-6">
        <div className={`w-24 h-24 rounded-2xl border-2 flex flex-col items-center justify-center ${cls}`}>
          <span className="text-4xl font-black">{grade}</span>
          <span className="text-xs opacity-70">{score}/100</span>
        </div>
        <div>
          <p className="text-xl font-bold text-vsc-text">{gradeToLabel[grade] || 'N/A'}</p>
          <p className="text-vsc-muted text-sm mt-1">{score} / 100 points</p>
          {/* Progress bar */}
          <div className="progress-bar w-48 mt-3">
            <div className="progress-fill" style={{ width: `${score}%` }} />
          </div>
        </div>
      </div>

      {/* Metric bars */}
      {metrics.some((m) => m.value != null) && (
        <div className="grid grid-cols-2 gap-3 mb-4">
          {metrics.map(({ label, value }) => value != null && (
            <div key={label}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-vsc-muted">{label}</span>
                <span className="text-vsc-text font-medium">{value}/10</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${value * 10}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reasons */}
      {reasons.length > 0 && (
        <div>
          <p className="section-title">Reasons</p>
          <ul className="space-y-1">
            {reasons.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-vsc-muted">
                <span className="mt-0.5 text-vsc-accent">›</span> {r}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
