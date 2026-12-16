import ReviewTriggerButton from '../../../../components/review/ReviewTriggerButton';
import MissionGovernanceDecision from './MissionGovernanceDecision';
import MissionGovernanceGuideDialog from './MissionGovernanceGuideDialog';
import { CircleHelp } from 'lucide-react';
import useMissionGovernanceAccess from '../../../../hooks/useMissionGovernanceAccess';
import { useId, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import useDatasetTable from '../../../../hooks/useDatasetTable';
import useMissionDatasets from '../../../../hooks/useMissionDatasets';
import { useAuthStore } from '../../../../stores/useAuthStore';
import {
  getSelectedDatasetIds,
  useStudentMissionStore,
} from '../../../../stores/useStudentMissionStore';
import { inferTableTypes } from '../../../../services/profiling/profilingTypes';
import { getMissionDatasetKey } from '../profiling/missionProfiling';
import {
  getCurrentGovernanceReview,
  getGovernanceSummary,
  isGovernanceReviewComplete,
  governanceCategories,
  governanceOptions,
} from './missionGovernance';
import MissionSourceData from '../shared/MissionSourceData';
import useStudentMissionDefinition from '../../../../hooks/useStudentMissionDefinition';

function DatasetGovernance({ dataset, studentId, mission }) {
  const [tab, setTab] = useState('source');
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const decisionPanelId = useId();
  const source = useDatasetTable(dataset);
  const key = getMissionDatasetKey(studentId, mission.id, dataset.id);
  const versions = useStudentMissionStore(state => state.governanceReviews[key]);
  const saveClassification = useStudentMissionStore(state => state.saveGovernanceClassification);
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  const review = getCurrentGovernanceReview(dataset, versions);
  const types = useMemo(
    () => inferTableTypes(source.columns, source.rows),
    [source.columns, source.rows]
  );
  const summary = getGovernanceSummary(version.columns, review?.classifications);
  const completed = isGovernanceReviewComplete(review);
  const reviewStarted = Boolean(
    summary.classified ||
    review?.decision?.sensitivity ||
    review?.decision?.allowedUses.length ||
    review?.decision?.rationale.trim()
  );
  const readOnly = !['notStarted', 'inProgress'].includes(mission.status);
  const mismatch =
    source.table &&
    (source.columns.length !== version.columns.length ||
      source.columns.some((column, index) => column !== version.columns[index]) ||
      source.rows.length !== version.rowCount);
  const error =
    source.error || (mismatch ? '원본 데이터와 등록된 데이터 정보가 일치하지 않습니다.' : '');
  const disabled = readOnly || source.loading || Boolean(error);

  function save(column, value) {
    if (disabled) return;
    saveClassification(key, {
      versionId: version.id,
      fileAssetId: version.fileAssetId,
      columns: version.columns,
      column,
      value,
    });
  }

  return (
    <>
      <div
        className={`grid items-stretch gap-5 lg:h-[calc(100dvh-7.25rem)] lg:min-h-[28rem] ${decisionOpen ? 'xl:grid-cols-[minmax(0,1fr)_22rem]' : ''}`}
      >
        <section
          aria-label="보안 및 거버넌스 판단"
          className="flex min-h-[32rem] min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:min-h-0"
        >
          <div
            aria-label="보안 및 거버넌스 보기"
            className="mb-4 flex shrink-0 flex-wrap gap-x-4 gap-y-2 border-b border-border"
          >
            {[
              ['source', '원본 데이터'],
              ['classification', '데이터 특성 분류'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={tab === value}
                onClick={() => setTab(value)}
                className={`cursor-pointer border-b-2 pb-3 text-sm font-medium ${tab === value ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'}`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              aria-haspopup="dialog"
              className="ml-auto inline-flex cursor-pointer items-center gap-1.5 self-start rounded-lg border-b-2 border-surface pb-3 text-sm font-medium text-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
            >
              분류 기준 안내 <CircleHelp size={16} aria-hidden="true" />
            </button>
          </div>
          {tab === 'source' ? (
            <MissionSourceData datasetName={dataset.name} source={{ ...source, error }} />
          ) : (
            <>
              <dl
                aria-label="데이터 특성별 컬럼 수"
                aria-live="polite"
                className="mb-4 grid shrink-0 grid-cols-2 gap-3 sm:grid-cols-4"
              >
                {governanceCategories.map(category => (
                  <div key={category.value} className="min-w-0 rounded-xl bg-background p-4">
                    <dt className="text-sm text-muted">{category.label}</dt>
                    <dd
                      className={`mt-2 text-xl font-semibold tabular-nums ${summary.counts[category.value] ? 'text-primary' : 'text-text'}`}
                    >
                      {summary.counts[category.value]}
                      <span className="ml-0.5 text-sm font-normal text-muted">개</span>
                    </dd>
                  </div>
                ))}
              </dl>
              {source.loading || error ? (
                <MissionSourceData datasetName={dataset.name} source={{ ...source, error }} />
              ) : (
                <div
                  tabIndex={0}
                  aria-label="컬럼별 데이터 특성 분류 영역"
                  className="min-h-0 flex-1 overflow-auto overscroll-contain"
                >
                  <table className="w-full table-fixed text-left text-sm">
                    <caption className="sr-only">
                      {dataset.name} 컬럼별 데이터 유형 및 특성 분류
                    </caption>
                    <thead className="sticky top-0 z-10 bg-surface text-xs text-muted">
                      <tr>
                        <th
                          scope="col"
                          className="w-[30%] border-b border-border py-3 pr-3 font-medium"
                        >
                          컬럼명
                        </th>
                        <th
                          scope="col"
                          className="w-[20%] border-b border-border py-3 pr-3 font-medium"
                        >
                          유형
                        </th>
                        <th scope="col" className="border-b border-border py-3 font-medium">
                          데이터 특성
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {source.columns.map(column => (
                        <tr key={column}>
                          <th scope="row" className="break-words py-2 pr-3 font-medium text-text">
                            {column}
                          </th>
                          <td
                            title={types[column]?.typeLabel}
                            className="break-keep py-2 pr-3 text-xs text-muted"
                          >
                            {types[column]?.type}
                          </td>
                          <td className="py-2">
                            <CustomDropdown
                              floating
                              ariaLabel={`${column} 데이터 특성`}
                              value={review?.classifications[column] ?? ''}
                              options={governanceOptions}
                              onChange={value => save(column, value)}
                              disabled={disabled}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
          <div className="mt-auto flex shrink-0 items-center justify-end gap-4 pt-5">
            {tab === 'source' && (
              <p role="status" className="mr-auto min-w-0 text-xs text-muted tabular-nums">
                전체 {version.rowCount.toLocaleString('ko-KR')}행 ·{' '}
                {version.columns.length.toLocaleString('ko-KR')}개 컬럼
              </p>
            )}
            <ReviewTriggerButton
              panelId={decisionPanelId}
              expanded={decisionOpen}
              completed={completed}
              started={reviewStarted}
              readOnly={readOnly}
              initialLabel="보안 및 거버넌스 검토하기"
              disabled={source.loading || Boolean(error)}
              disabledReason={source.loading ? '원본 데이터를 불러오는 중입니다.' : error}
              onClick={() => setDecisionOpen(open => !open)}
            />
          </div>
        </section>
        {decisionOpen && (
          <MissionGovernanceDecision
            id={decisionPanelId}
            onClose={() => setDecisionOpen(false)}
            storageKey={key}
            version={version}
            review={review}
            disabled={disabled}
            disabledReason={source.loading ? '원본 데이터를 불러오는 중입니다.' : error}
            readOnly={readOnly}
          />
        )}
      </div>
      {guideOpen && <MissionGovernanceGuideDialog onClose={() => setGuideOpen(false)} />}
      <StudentMissionActionBar
        missionId={mission.id}
        current="governance"
        previous="profiling"
        next="preprocessing"
        nextDisabled={!completed || source.loading || Boolean(error)}
        nextDisabledReason={
          source.loading
            ? '원본 데이터를 불러오는 중입니다.'
            : error || '보안 및 거버넌스 검토를 완료해 주세요.'
        }
        reserveClassName="h-16 lg:h-0"
      />
    </>
  );
}

export default function StudentMissionGovernancePage() {
  const { missionId } = useParams();
  const access = useMissionGovernanceAccess(missionId);
  const mission = useStudentMissionDefinition(missionId);
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const selection = useStudentMissionStore(
    state => state.datasetSelections[studentId]?.[missionId]
  );
  const datasets = useMissionDatasets(missionId);
  const selected = datasets.find(dataset => getSelectedDatasetIds(selection).includes(dataset.id));
  const sourceAvailable = selected?.versions.some(
    version => version.id === selected.currentVersionId && version.fileAssetId
  );
  if (!mission)
    return (
      <section className="rounded-2xl border border-border bg-surface p-5">
        <p className="text-sm text-muted">해당 실습 미션을 찾을 수 없습니다.</p>
        <Link to="/student/missions" className={`${secondaryButtonClass} mt-4`}>
          목록으로
        </Link>
      </section>
    );
  return (
    <section aria-labelledby="mission-governance-title">
      <h1 id="mission-governance-title" className="sr-only">
        보안 및 거버넌스 판단
      </h1>
      {selected && sourceAvailable && !access.allowed ? (
        <>
          <div
            role="status"
            className="rounded-2xl border border-border bg-surface px-5 py-16 text-center"
          >
            <p className="text-sm text-muted">{access.reason}</p>
            <Link
              to={`/student/missions/${encodeURIComponent(mission.id)}/profiling`}
              className={`${secondaryButtonClass} mt-4`}
            >
              데이터 프로파일링으로
            </Link>
          </div>
          <StudentMissionActionBar
            missionId={mission.id}
            current="governance"
            previous="profiling"
          />
        </>
      ) : selected && sourceAvailable ? (
        <DatasetGovernance
          key={`${studentId}-${mission.id}-${selected.id}-${selected.currentVersionId}`}
          dataset={selected}
          studentId={studentId}
          mission={mission}
        />
      ) : (
        <>
          <div className="rounded-2xl border border-border bg-surface px-5 py-16 text-center text-sm text-muted">
            {selected
              ? '선택한 데이터셋에 등록된 원본 파일이 없습니다.'
              : '실습에 사용할 데이터셋을 먼저 선택해 주세요.'}
          </div>
          <StudentMissionActionBar missionId={mission.id} current="governance" previous="dataset" />
        </>
      )}
    </section>
  );
}
