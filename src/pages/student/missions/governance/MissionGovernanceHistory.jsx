import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import {
  governanceSensitivityOptions,
  governanceUsageOptions,
  governanceCategories,
} from './missionGovernance';

const emptyHistory = [];
const sensitivity = value =>
  governanceSensitivityOptions.find(item => item.value === value)?.label ?? '미등록';
const usages = values =>
  values
    .map(value => governanceUsageOptions.find(item => item.value === value)?.label ?? value)
    .join(', ');

export default function MissionGovernanceHistory({ storageKey }) {
  const history = useStudentMissionStore(
    state => state.governanceDecisionHistory[storageKey] ?? emptyHistory
  );
  return (
    <details className="mt-5 border-t border-border pt-5">
      <summary className="cursor-pointer text-sm font-semibold text-text">
        민감도 판단 수정 이력 {history.length}건
      </summary>
      {!history.length && (
        <p className="mt-3 text-xs leading-5 text-muted">
          검토 결과를 등록하면 판단과 수정 이력이 누적 저장됩니다.
        </p>
      )}
      <ol className="mt-3 space-y-3">
        {[...history].reverse().map((item, index) => (
          <li key={item.id} className="rounded-xl border border-border bg-background p-3 text-xs">
            <p className="font-semibold text-text">
              {history.length - index}차 등록 · {sensitivity(item.before?.decision.sensitivity)} →{' '}
              {sensitivity(item.after.decision.sensitivity)}
            </p>
            <p className="mt-2 text-muted">
              {item.savedAt ? (
                <time dateTime={item.savedAt}>
                  {new Intl.DateTimeFormat('ko-KR', {
                    timeZone: 'Asia/Seoul',
                    dateStyle: 'medium',
                    timeStyle: 'medium',
                  }).format(new Date(item.savedAt))}
                </time>
              ) : (
                '기존 등록 결과 · 등록 시각 미기록'
              )}
            </p>
            <p className="mt-1 break-all text-muted">
              작성자: {item.actorId || '기록 없음'} · 버전: {item.versionId}
            </p>
            <dl className="mt-3 space-y-2 leading-5 text-muted">
              {item.before && (
                <div>
                  <dt className="font-medium text-text">이전 활용 범위</dt>
                  <dd>{usages(item.before.decision.allowedUses)}</dd>
                  <dt className="mt-1 font-medium text-text">이전 판단 근거</dt>
                  <dd className="whitespace-pre-wrap">{item.before.decision.rationale}</dd>
                </div>
              )}
              <div>
                <dt className="font-medium text-text">등록한 활용 범위</dt>
                <dd>{usages(item.after.decision.allowedUses)}</dd>
              </div>
              <div>
                <dt className="font-medium text-text">등록한 판단 근거</dt>
                <dd className="whitespace-pre-wrap">{item.after.decision.rationale}</dd>
              </div>
              <div>
                <dt className="font-medium text-text">등록한 컬럼 분류</dt>
                <dd>
                  {Object.entries(item.after.classifications)
                    .map(
                      ([column, category]) =>
                        `${column}: ${governanceCategories.find(option => option.value === category)?.label ?? category}`
                    )
                    .join(', ')}
                </dd>
              </div>
            </dl>
          </li>
        ))}
      </ol>
    </details>
  );
}
