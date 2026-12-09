import MissionDashboardCanvas from '../visualization/MissionDashboardCanvas';

export default function MissionReportContent({
  savedDashboard,
  report,
  onChange,
  readOnly = false,
}) {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-2 py-5 sm:px-4">
      <section aria-label="시각화 대시보드" className="space-y-3">
        {savedDashboard ? (
          <div className="rounded-xl bg-background p-3">
            <MissionDashboardCanvas
              dashboard={savedDashboard.dashboard}
              runs={savedDashboard.runs}
              preview
              readOnly
            />
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted">
            저장된 대시보드가 없습니다. 시각화 및 대시보드 단계에서 저장해 주세요.
          </p>
        )}
      </section>
      <section aria-label="분석 보고서" className="space-y-5 border-t border-border pt-6">
        <h2 className="text-sm font-semibold text-text">분석 보고서 {readOnly ? '' : '작성'}</h2>
        {[
          [
            'interpretation',
            '분석 결과 해석',
            '대시보드 및 분석 결과에서 확인한 주요 특징과 의미를 작성해 주세요.',
          ],
          [
            'implications',
            '주요 시사점',
            '분석 결과를 바탕으로 도출한 시사점과 활용 방향을 작성해 주세요.',
          ],
        ].map(([key, label, placeholder]) => (
          <div key={key} className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={`report-${key}`} className="text-sm font-medium text-text">
                {label}
              </label>
            </div>
            {readOnly ? (
              <p className="min-h-24 rounded-lg bg-background p-3 text-sm leading-6 whitespace-pre-wrap wrap-anywhere text-text">
                {report[key] || '작성된 내용이 없습니다.'}
              </p>
            ) : (
              <textarea
                id={`report-${key}`}
                value={report[key]}
                onChange={event => onChange({ [key]: event.target.value })}
                placeholder={placeholder}
                rows={key === 'interpretation' ? 5 : 4}
                className="w-full resize-y rounded-lg border border-border bg-surface p-3 text-sm leading-6 text-text placeholder:text-disabled focus:border-primary focus:outline-none"
              />
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
