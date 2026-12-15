export default function MissionObjectivesList({ objectives }) {
  return (
    <ol className="divide-y divide-border">
      {objectives.map((item, index) => (
        <li key={index} className="flex items-start gap-4 py-5 first:pt-0 last:pb-0">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-soft-blue text-xs font-semibold tracking-wide text-primary tabular-nums"
          >
            {String(index + 1).padStart(2, '0')}
          </span>
          <div className="min-w-0 flex-1 pt-1">
            <h3 className="text-sm font-semibold leading-6 whitespace-pre-wrap break-words text-text">
              {item.title}
            </h3>
            {item.description && (
              <p className="mt-2 text-sm leading-7 whitespace-pre-wrap break-words text-muted">
                {item.description}
              </p>
            )}
            {item.analysisScope?.length > 0 && (
              <dl className="mt-4 space-y-3 rounded-lg bg-background p-4 text-sm leading-6">
                {item.analysisScope.map((scope, scopeIndex) => (
                  <div key={scopeIndex} className="flex flex-wrap gap-x-4 gap-y-1">
                    <dt className="shrink-0 font-medium text-muted">{scope.label}</dt>
                    <dd className="min-w-0 flex-1 basis-40 whitespace-pre-wrap break-words text-text">
                      {scope.description}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
