import { useRef } from 'react';
import { Copy } from 'lucide-react';
import './MissionSqlEditor.css';

const sqlTokens =
  /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:''|[^'])*'|"(?:""|[^"])*"|`[^`]*`|\[[^\]]*\]|\b[A-Za-z_][A-Za-z_0-9]*\b)/g;
const keywords = new Set(
  'SELECT FROM WHERE GROUP BY ORDER HAVING LIMIT OFFSET AS DISTINCT ALL ASC DESC JOIN INNER LEFT RIGHT FULL OUTER CROSS ON AND OR NOT IN IS NULL LIKE BETWEEN UNION INTERSECT EXCEPT WITH RECURSIVE CASE WHEN THEN ELSE END EXISTS TRUE FALSE COUNT SUM AVG MIN MAX COALESCE ROUND CAST INTEGER REAL TEXT'.split(
    ' '
  )
);
function highlight(sql) {
  return sql.split(sqlTokens).map((part, index) => (
    <span
      key={index}
      className={
        keywords.has(part.toUpperCase())
          ? 'text-primary'
          : /^(--|\/\*)/.test(part)
            ? 'text-muted'
            : 'text-text'
      }
    >
      {part}
    </span>
  ));
}

export default function MissionSqlEditor({ sql, onChange, disabled, onCopy, onReset }) {
  const textRef = useRef(null);
  const gutterRef = useRef(null);
  const lines = sql.split('\n').length;
  return (
    <div className="flex min-h-56 min-w-0 flex-col overflow-hidden rounded-lg border border-border sm:min-h-0">
      <div className="flex shrink-0 items-center justify-between gap-2 bg-background px-3 py-1">
        <span className="text-xs font-medium text-text">SQL 편집기</span>
        <button
          type="button"
          aria-label="SQL 복사"
          onClick={onCopy}
          className="flex size-7 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-soft-blue hover:text-primary"
        >
          <Copy size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="mission-sql-editor flex min-h-40 flex-1 overflow-hidden bg-surface sm:min-h-0">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-10 shrink-0 overflow-hidden py-3 pr-2 text-right font-mono text-sm leading-6 text-disabled"
        >
          {Array.from({ length: lines }, (_, index) => (
            <div key={index}>{index + 1}</div>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <pre
            ref={textRef}
            aria-hidden="true"
            className="mission-sql-editor-highlight pointer-events-none absolute inset-0 m-0 overflow-hidden py-3 pr-3 font-mono text-sm leading-6 whitespace-pre"
          >
            {highlight(sql)}
            {'\n'}
          </pre>
          <textarea
            aria-label="SQL 편집기"
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            wrap="off"
            value={sql}
            maxLength={20000}
            disabled={disabled}
            onChange={event => onChange(event.target.value)}
            onScroll={event => {
              textRef.current.scrollTop = event.currentTarget.scrollTop;
              textRef.current.scrollLeft = event.currentTarget.scrollLeft;
              gutterRef.current.scrollTop = event.currentTarget.scrollTop;
            }}
            className="mission-sql-editor-input absolute inset-0 h-full w-full resize-none overflow-auto border-0 bg-transparent py-3 pr-3 font-mono text-sm leading-6 whitespace-pre outline-none"
          />
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-end border-t border-border px-3 py-2 text-xs text-muted">
        <button
          type="button"
          disabled={disabled}
          onClick={onReset}
          className="cursor-pointer text-muted hover:text-primary disabled:cursor-not-allowed disabled:text-disabled"
        >
          초기화
        </button>
      </div>
    </div>
  );
}
