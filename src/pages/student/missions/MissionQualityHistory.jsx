import { canEditQualityReview } from './missionReviewEvidence';
import { ChevronDown, Pencil, Trash2 } from 'lucide-react';
import { useStudentMissionStore } from '../../../stores/useStudentMissionStore';
import { profilingChecks } from './missionProfiling';
import { qualityJudgments } from './missionQualityReview';
import { isCurrentQualityReview } from './missionReviewState';
import MissionReviewReference from './MissionReviewReference';
const emptyIssues = [];

export default function MissionQualityHistory({ storageKey, result, stale, readOnly, onEdit }) {
  const issues = useStudentMissionStore(state => state.qualityIssues[storageKey] ?? emptyIssues);
  const beginEdit = useStudentMissionStore(state => state.beginQualityIssueEdit);
  const removeIssue = useStudentMissionStore(state => state.removeQualityIssue);
  const validIssues = issues.filter(issue => isCurrentQualityReview(issue, result));
  return (
    <div>
      <dl
        aria-label="유효한 판단별 검토 건수"
        aria-live="polite"
        className="mb-4 grid grid-cols-3 divide-x divide-border border-b border-border pb-4 text-center text-xs"
      >
        {qualityJudgments.map(item => (
          <div key={item.value} className={`min-w-0 px-2 ${item.className}`}>
            <dt className="whitespace-nowrap">{item.label}</dt>
            <dd className="mt-2 text-lg font-semibold tabular-nums">
              {validIssues.filter(issue => issue.judgment === item.value).length}건
            </dd>
          </div>
        ))}
      </dl>
      {issues.length ? (
        <ul className="space-y-3">
          {issues.map(issue => {
            const verdict = qualityJudgments.find(item => item.value === issue.judgment);
            return (
              <li key={issue.id} className="rounded-xl border border-border bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-sm font-semibold text-text">{issue.column}</p>
                      <span aria-hidden="true" className="text-xs text-disabled">
                        ·
                      </span>
                      <span className="text-xs text-muted">
                        {profilingChecks.find(check => check.value === issue.type)?.label ??
                          '이전 점검 항목'}
                      </span>
                    </div>
                  </div>
                  {!readOnly && (
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        disabled={stale || !canEditQualityReview(issue, result)}
                        onClick={() => {
                          if (beginEdit(storageKey, issue.id)) onEdit?.();
                        }}
                        aria-label={`${issue.column} 검토 결과 수정`}
                        title={
                          !canEditQualityReview(issue, result)
                            ? '해당 컬럼과 점검 항목을 선택한 뒤 다시 실행해 주세요.'
                            : '검토 결과 수정'
                        }
                        className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background disabled:cursor-not-allowed disabled:text-disabled"
                      >
                        <Pencil size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeIssue(storageKey, issue.id)}
                        aria-label={`${issue.column} 검토 결과 삭제`}
                        className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted">
                  {verdict && (
                    <span className={`font-medium ${verdict.className}`}>{verdict.label}</span>
                  )}
                  {issue.reviewState === 'needsReview' && (
                    <span className="font-medium text-warning">재검토 필요</span>
                  )}
                  {issue.reviewState === 'inactive' && <span>현재 점검 대상 아님</span>}
                  {issue.reviewState === 'superseded' && <span>이후 판단으로 대체됨</span>}
                  {!issue.reviewState && !isCurrentQualityReview(issue, result) && (
                    <span>재검토 필요</span>
                  )}
                </div>
                <details className="group mt-3 border-t border-border pt-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-text outline-offset-4 focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                    판단 근거 및 분석 시 주의사항
                    <ChevronDown
                      size={16}
                      aria-hidden="true"
                      className="shrink-0 transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <p className="mt-3 text-sm leading-6 break-words whitespace-pre-wrap text-text">
                    {issue.notes}
                  </p>
                </details>
                <MissionReviewReference
                  reference={issue.reference}
                  detail={issue.referenceDetail}
                  distributionReview={issue.type === 'distribution'}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="py-10 text-center text-sm text-muted">등록된 검토 내역이 없습니다.</p>
      )}
    </div>
  );
}
