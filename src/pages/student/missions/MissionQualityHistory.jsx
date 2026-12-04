import { ChevronDown, Pencil, Trash2 } from 'lucide-react';
import { useStudentMissionStore } from '../../../stores/useStudentMissionStore';
import { profilingChecks } from './missionProfiling';
import { qualityJudgments } from './missionQualityReview';
import { getPendingQualityDrafts, qualityDraftContext } from './missionReviewState';
import MissionReviewReference from './MissionReviewReference';
const emptyIssues = [];

export default function MissionQualityHistory({ storageKey, result, stale, readOnly, onEdit }) {
  const issues = useStudentMissionStore(state => state.qualityIssues[storageKey] ?? emptyIssues);
  const activeDraft = useStudentMissionStore(state => state.qualityReviewDrafts[storageKey]);
  const draftBank = useStudentMissionStore(state => state.qualityReviewDraftBank[storageKey]);
  const beginEdit = useStudentMissionStore(state => state.beginQualityIssueEdit);
  const removeIssue = useStudentMissionStore(state => state.removeQualityIssue);
  const resumeDraft = useStudentMissionStore(state => state.resumeQualityReviewDraft);
  const discardDraft = useStudentMissionStore(state => state.discardQualityReviewDraft);
  const pendingDrafts = getPendingQualityDrafts(result, activeDraft, draftBank);
  return (
    <div>
      <dl
        aria-label="판단별 검토 건수"
        aria-live="polite"
        className="mb-4 grid grid-cols-3 divide-x divide-border border-b border-border pb-4 text-center text-xs"
      >
        {qualityJudgments.map(item => (
          <div key={item.value} className={`min-w-0 px-2 ${item.className}`}>
            <dt className="whitespace-nowrap">{item.label}</dt>
            <dd className="mt-2 text-lg font-semibold tabular-nums">
              {issues.filter(issue => issue.judgment === item.value).length}건
            </dd>
          </div>
        ))}
      </dl>
      {!readOnly && pendingDrafts.length > 0 && (
        <section aria-label="미등록 판단" className="mb-4 rounded-xl border border-border p-3">
          <h3 className="mb-2 text-sm font-semibold text-text">
            미등록 판단 {pendingDrafts.length}건
          </h3>
          <ul className="space-y-2">
            {pendingDrafts.map(item => (
              <li
                key={qualityDraftContext(item)}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="min-w-0 break-words text-text">
                  {item.column} ·{' '}
                  {profilingChecks.find(check => check.value === item.type)?.label ?? '점검 항목'}
                  {item.editingIssueId ? ' (수정 중)' : ''}
                </span>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={stale}
                    onClick={() => {
                      if (resumeDraft(storageKey, qualityDraftContext(item))) onEdit?.();
                    }}
                    className="cursor-pointer font-medium text-primary disabled:cursor-not-allowed disabled:text-disabled"
                  >
                    이어서 작성
                  </button>
                  <button
                    type="button"
                    aria-label={`${item.column} 미등록 판단 삭제`}
                    onClick={() => discardDraft(storageKey, qualityDraftContext(item))}
                    className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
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
                        disabled={
                          stale || issue.runId !== result.id || issue.versionId !== result.versionId
                        }
                        onClick={() => {
                          if (beginEdit(storageKey, issue.id)) onEdit?.();
                        }}
                        aria-label={`${issue.column} 검토 결과 수정`}
                        title={
                          issue.runId !== result.id || issue.versionId !== result.versionId
                            ? '이전 분석 기록은 수정할 수 없습니다.'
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
                  {(issue.runId !== result.id || issue.versionId !== result.versionId) && (
                    <span>이전 분석 기록</span>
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
