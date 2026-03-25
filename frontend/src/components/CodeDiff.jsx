import Editor from '@monaco-editor/react';
import { useState } from 'react';

/**
 * CodeDiff — shows original vs refactored code side-by-side using Monaco diff editor.
 * Falls back to a styled code block if no refactored code is provided.
 */
export default function CodeDiff({ original = '', refactored = '', language = 'javascript' }) {
  const [view, setView] = useState('diff'); // 'diff' | 'code'

  if (!refactored) {
    return (
      <div className="card animate-fade-in">
        <p className="section-title">Refactored Code</p>
        <div className="flex items-center gap-2 py-8 text-vsc-muted text-sm justify-center">
          <span>ℹ️</span>
          <span>No refactored code was generated (code may be simple or AI was not called).</span>
        </div>
      </div>
    );
  }

  return (
    <div className="card animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <p className="section-title mb-0">Refactored Code</p>
        <div className="flex gap-1 bg-vsc-bg rounded-lg p-0.5 text-xs">
          {['diff', 'code'].map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                view === v ? 'bg-vsc-accent text-white' : 'text-vsc-muted hover:text-vsc-text'
              }`}
            >
              {v === 'diff' ? '⇄ Diff View' : '📄 Code Only'}
            </button>
          ))}
        </div>
      </div>

      <div className="monaco-container" style={{ height: '400px' }}>
        {view === 'diff' ? (
          <Editor
            height="400px"
            language={language}
            theme="vs-dark"
            original={original}
            modified={refactored}
            options={{
              readOnly: true,
              renderSideBySide: true,
              minimap: { enabled: false },
              fontSize: 13,
              fontFamily: "'JetBrains Mono', monospace",
              scrollBeyondLastLine: false,
              lineNumbers: 'on',
              wordWrap: 'on',
            }}
            // Use DiffEditor for side-by-side
            beforeMount={(monaco) => {
              monaco.editor.setTheme('vs-dark');
            }}
          />
        ) : (
          <Editor
            height="400px"
            language={language}
            theme="vs-dark"
            value={refactored}
            options={{
              readOnly: true,
              minimap: { enabled: false },
              fontSize: 13,
              fontFamily: "'JetBrains Mono', monospace",
              scrollBeyondLastLine: false,
              lineNumbers: 'on',
              wordWrap: 'on',
            }}
          />
        )}
      </div>

      {/* Copy button */}
      <div className="flex justify-end mt-3">
        <button
          className="btn-secondary text-xs px-3 py-1.5"
          onClick={() => navigator.clipboard.writeText(refactored)}
        >
          📋 Copy Refactored Code
        </button>
      </div>
    </div>
  );
}
