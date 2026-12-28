import MissionDashboardCanvas from '../visualization/MissionDashboardCanvas';
import { useId } from 'react';
import SelectionCheckbox from '../../../../components/forms/SelectionCheckbox';
import { reportSharingOptions } from './missionSubmission';

export default function MissionReportContent({
  savedDashboard,
  report,
  onChange,
  readOnly = false,
  view = 'all',
  panel = false,
}) {
  const sharingGroupId = useId();
  const originalLayout = view === 'all' || panel;
  const fields = [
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
  ];
  return (
    <div
      className={`w-full space-y-6 ${panel ? '' : 'py-5'} ${originalLayout && !panel ? 'px-2 sm:px-4' : ''}`}
    >
      {view !== 'report' && (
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
              저장된 대시보드가 없습니다. 시각화 및 보고서 작성 단계에서 저장해 주세요.
            </p>
          )}
        </section>
      )}
      {view !== 'dashboard' && (
        <section
          aria-label="분석 보고서"
          className={
            panel
              ? 'space-y-5'
              : originalLayout
                ? 'space-y-5 border-t border-border pt-6'
                : 'space-y-4'
          }
        >
          {!panel &&
            (originalLayout ? (
              <h2 className="text-sm font-semibold text-text">
                분석 보고서 {readOnly ? '' : '작성'}
              </h2>
            ) : (
              !readOnly && <h2 className="text-sm font-semibold text-text">분석 보고서 작성</h2>
            ))}
          <div
            className={
              originalLayout
                ? 'space-y-5'
                : 'divide-y divide-border rounded-xl border border-border px-4 sm:px-5'
            }
          >
            {fields.map(([key, label, placeholder]) => (
              <div key={key} className={originalLayout ? 'space-y-2' : 'space-y-3 py-5'}>
                <label
                  htmlFor={`report-${key}`}
                  className={`block text-sm text-text ${originalLayout ? 'font-medium' : 'font-semibold'}`}
                >
                  {label}
                </label>
                {readOnly ? (
                  <p
                    className={
                      originalLayout
                        ? 'min-h-24 rounded-lg bg-background p-3 text-sm leading-6 whitespace-pre-wrap wrap-anywhere text-text'
                        : 'text-sm leading-7 whitespace-pre-wrap wrap-anywhere text-muted'
                    }
                  >
                    {report?.[key] || '작성된 내용이 없습니다.'}
                  </p>
                ) : (
                  <textarea
                    id={`report-${key}`}
                    value={report?.[key] ?? ''}
                    onChange={event => onChange({ [key]: event.target.value })}
                    placeholder={placeholder}
                    rows={key === 'interpretation' ? 5 : 4}
                    className="w-full resize-y rounded-lg border border-border bg-surface p-3 text-sm leading-7 text-text placeholder:text-disabled focus-visible:outline-2 focus-visible:outline-primary"
                  />
                )}
              </div>
            ))}
            <div className={originalLayout ? 'space-y-3' : 'space-y-3 py-5'}>
              <h3 className="text-sm font-semibold text-text">
                분석 결과의 공유 및 반출 가능 여부
              </h3>

              {readOnly ? (
                <>
                  <p className="text-sm font-medium text-primary">
                    {reportSharingOptions.find(option => option.value === report?.sharingDecision)
                      ?.label ?? '판단 내용이 등록되지 않았습니다.'}
                  </p>
                  <p className="rounded-lg bg-background p-3 text-sm leading-7 whitespace-pre-wrap wrap-anywhere text-text">
                    {report?.sharingReason || '작성된 판단 사유가 없습니다.'}
                  </p>
                </>
              ) : (
                <>
                  <fieldset className="@container min-w-0">
                    <legend className="sr-only">공유 및 반출 범위</legend>
                    <div className="grid grid-cols-1 gap-3 @min-[18rem]:grid-cols-3 @min-[18rem]:gap-2">
                      {reportSharingOptions.map(option => (
                        <label
                          key={option.value}
                          className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm whitespace-nowrap text-text"
                        >
                          <SelectionCheckbox
                            type="radio"
                            name={sharingGroupId}
                            value={option.value}
                            checked={report?.sharingDecision === option.value}
                            onChange={() => onChange({ sharingDecision: option.value })}
                          />
                          {option.choiceLabel}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <label
                    htmlFor="report-sharing-reason"
                    className="block text-sm font-medium text-text"
                  >
                    판단 사유
                  </label>

                  <textarea
                    id="report-sharing-reason"
                    value={report?.sharingReason ?? ''}
                    onChange={event => onChange({ sharingReason: event.target.value })}
                    placeholder="분석 결과에 원본 정보가 포함되어 있는지, 개인을 재식별할 위험이 있는지 검토하여 공유 및 반출 판단 사유를 작성해 주세요."
                    rows={3}
                    className="w-full resize-y rounded-lg border border-border bg-surface p-3 text-sm leading-7 text-text placeholder:text-disabled focus-visible:outline-2 focus-visible:outline-primary"
                  />
                </>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
