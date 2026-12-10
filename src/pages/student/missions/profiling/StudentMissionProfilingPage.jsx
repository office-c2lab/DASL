import ReviewTriggerButton from '../../../../components/review/ReviewTriggerButton';
import { getAnalysisReviewTarget, isAnalysisReviewTarget } from './missionReviewScope';
import { hasPendingQualityDraft } from './missionReviewState';
import useMissionGovernanceAccess from '../../../../hooks/useMissionGovernanceAccess';
import { getProfilingCompletion, getReviewResultView } from './missionReviewState';
import {
  PROFILING_ANALYSIS_VERSION,
  inferTableTypes,
  isNumericType,
} from '../../../../services/profiling/profilingTypes.js';
import { useId, useMemo, useState } from 'react';
import { ChartNoAxesCombined, CircleHelp, CirclePlay, LoaderCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import { useAuthStore } from '../../../../stores/useAuthStore';
import {
  getSelectedDatasetIds,
  useStudentMissionStore,
} from '../../../../stores/useStudentMissionStore';
import { studentMissions } from '../shared/studentMissionData';
import useMissionDatasets from '../../../../hooks/useMissionDatasets';
import { getMissionDatasetKey, profilingChecks, runMissionProfiling } from './missionProfiling';
import MissionProfilingResults from './MissionProfilingResults';
import MissionProfilingGuideDialog from './MissionProfilingGuideDialog';
import MissionColumnDistribution from './MissionColumnDistribution';
import MissionSourceData from '../shared/MissionSourceData';
import MissionQualityReviewDrawer from './MissionQualityReviewDrawer';
import useDatasetTable from '../../../../hooks/useDatasetTable';

const cardClass = 'min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5';
function ProfilingCard({ title, children, className = '' }) {
  return (
    <section aria-label={title} className={`${cardClass} flex min-h-0 flex-col ${className}`}>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
    </section>
  );
}
function DatasetProfiling({ dataset, studentId, mission }) {
  const governanceAccess = useMissionGovernanceAccess(mission.id);
  const source = useDatasetTable(dataset);
  const [view, setView] = useState('auto');
  const [distributionColumn, setDistributionColumn] = useState('');
  const [busy, setBusy] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const reviewPanelId = useId();
  const storageKey = getMissionDatasetKey(studentId, mission.id, dataset.id);
  const result = useStudentMissionStore(state => state.profilingRuns[storageKey]);
  const saveRun = useStudentMissionStore(state => state.saveProfilingRun);
  const draft = useStudentMissionStore(state => state.profilingDrafts[storageKey]);
  const review = useStudentMissionStore(state => state.profilingReviews[storageKey]);
  const draftBank = useStudentMissionStore(state => state.qualityReviewDraftBank[storageKey]);
  const reviewSession = useStudentMissionStore(state => state.qualityReviewSessions[storageKey]);
  const qualityDraft = useStudentMissionStore(state => state.qualityReviewDrafts[storageKey]);
  const issues = useStudentMissionStore(state => state.qualityIssues[storageKey]);
  const startReview = useStudentMissionStore(state => state.startQualityReview);
  const switchQualityTarget = useStudentMissionStore(state => state.switchQualityReviewTarget);
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  const columns = version.columns;
  const types = useMemo(
    () => inferTableTypes(source.columns, source.rows),
    [source.columns, source.rows]
  );
  const hasNumeric = columns.some(column => isNumericType(types[column]));
  const checks = profilingChecks
    .filter(check => check.value !== 'statistics' || hasNumeric)
    .map(check => check.value);
  const reviewed = getProfilingCompletion({
    dataset,
    result,
    conditions: draft,
    completed: review,
    issues,
    activeDraft: qualityDraft,
    draftBank,
  }).complete;
  const reviewStarted = Boolean(
    result &&
    (reviewSession === result.id ||
      qualityDraft?.runId === result.id ||
      issues?.some(issue => issue.runId === result.id))
  );
  const readOnly = !['notStarted', 'inProgress'].includes(mission.status);
  const controlsDisabled = readOnly || busy || source.loading || Boolean(source.error);
  const activeView = view === 'auto' ? (result ? 'result' : 'source') : view;
  const showSource = activeView === 'source';
  const hasDistribution = Boolean(
    result?.checks.includes('distribution') && result.profiles.some(profile => profile.distribution)
  );
  const stale = Boolean(
    result &&
    (result.scope !== 'full' ||
      result.analysisVersion !== PROFILING_ANALYSIS_VERSION ||
      version.id !== result.versionId ||
      version.fileAssetId !== result.fileAssetId ||
      (draft &&
        (result.columns.length !== draft.columns.length ||
          result.columns.some(column => !draft.columns.includes(column)) ||
          result.checks.length !== draft.checks.length ||
          result.checks.some(check => !draft.checks.includes(check)))))
  );

  const selectedDistributionColumn =
    result?.profiles.find(profile => profile.distribution && profile.name === distributionColumn)
      ?.name ?? result?.profiles.find(profile => profile.distribution)?.name;

  function syncReviewTarget(target) {
    if (
      !target ||
      target.runId !== result?.id ||
      isAnalysisReviewTarget(target.column, target.type)
    )
      return;
    setView(getReviewResultView(target.type));
    if (target.type === 'distribution') setDistributionColumn(target.column);
  }
  function selectResultView(nextView) {
    setView(nextView);
  }

  async function run() {
    if (controlsDisabled || !columns.length || !checks.length) return;
    setBusy(true);
    try {
      const computed = runMissionProfiling(dataset, columns, checks, source.table);
      saveRun(storageKey, { ...computed, id: crypto.randomUUID() });
      setView(checks.length === 1 && checks.includes('distribution') ? 'distribution' : 'result');
      toast.success('프로파일링이 완료되었습니다.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div
        className={`grid items-stretch gap-5 lg:h-[calc(100dvh-7.25rem)] lg:min-h-[28rem] ${reviewOpen ? 'xl:grid-cols-[minmax(0,1fr)_22rem]' : 'grid-cols-1'}`}
      >
        <ProfilingCard title="프로파일링 결과">
          <div className="mb-4 flex shrink-0 flex-wrap gap-x-4 gap-y-2 border-b border-border">
            <button
              type="button"
              aria-pressed={showSource}
              onClick={() => selectResultView('source')}
              className={`cursor-pointer border-b-2 pb-3 text-sm font-medium ${showSource ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'}`}
            >
              원본 데이터
            </button>
            <button
              type="button"
              aria-pressed={activeView === 'result'}
              disabled={!result}
              onClick={() => selectResultView('result')}
              className={`cursor-pointer border-b-2 pb-3 text-sm font-medium disabled:cursor-not-allowed disabled:text-disabled ${activeView === 'result' ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'}`}
            >
              프로파일링 결과
            </button>
            <button
              type="button"
              aria-pressed={activeView === 'distribution'}
              disabled={!hasDistribution}
              title={
                !hasDistribution
                  ? '프로파일링을 실행하면 데이터 분포를 확인할 수 있습니다.'
                  : undefined
              }
              onClick={() => selectResultView('distribution')}
              className={`cursor-pointer border-b-2 pb-3 text-sm font-medium disabled:cursor-not-allowed disabled:text-disabled ${activeView === 'distribution' ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'}`}
            >
              데이터 분포
            </button>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              aria-haspopup="dialog"
              className="ml-auto inline-flex cursor-pointer items-center gap-1.5 self-start rounded-lg border-b-2 border-surface pb-3 text-sm font-medium text-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
            >
              프로파일링 안내 <CircleHelp size={16} aria-hidden="true" />
            </button>
          </div>
          {showSource ? (
            <MissionSourceData datasetName={dataset.name} source={source} />
          ) : activeView === 'distribution' && hasDistribution ? (
            <MissionColumnDistribution
              result={result}
              stale={stale}
              column={selectedDistributionColumn}
              onColumnChange={column => {
                setDistributionColumn(column);
              }}
            />
          ) : (
            <MissionProfilingResults result={result} stale={stale} />
          )}
          <div className="mt-auto flex shrink-0 items-center justify-end gap-4 pt-5">
            {showSource && (
              <p role="status" className="mr-auto min-w-0 text-xs text-muted tabular-nums">
                전체 {version.rowCount.toLocaleString('ko-KR')}행 ·{' '}
                {version.columns.length.toLocaleString('ko-KR')}개 컬럼
              </p>
            )}
            {showSource || !result || (stale && !readOnly) ? (
              <button
                type="button"
                onClick={run}
                disabled={controlsDisabled || !columns.length || !checks.length}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:bg-border disabled:text-disabled"
              >
                {busy ? (
                  <LoaderCircle
                    size={16}
                    className="animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <CirclePlay size={16} aria-hidden="true" />
                )}
                {busy ? '전체 데이터 분석 중' : '프로파일링 실행'}
              </button>
            ) : (
              <ReviewTriggerButton
                panelId={reviewPanelId}
                expanded={reviewOpen}
                completed={reviewed}
                started={reviewStarted}
                readOnly={readOnly}
                initialLabel="품질 검토하기"
                disabled={!result || stale || busy || (readOnly && !reviewed)}
                disabledReason={
                  stale
                    ? '변경한 조건으로 프로파일링을 다시 실행해 주세요.'
                    : !result
                      ? '프로파일링을 먼저 실행해 주세요.'
                      : undefined
                }
                onClick={() => {
                  if (reviewOpen) {
                    setReviewOpen(false);
                    return;
                  }
                  if (!result || stale || busy) return;
                  if (!reviewed && !readOnly) startReview(storageKey, result.id);
                  if (!readOnly && !hasPendingQualityDraft(qualityDraft))
                    switchQualityTarget(storageKey, getAnalysisReviewTarget(result));
                  setReviewOpen(true);
                }}
              />
            )}
          </div>
        </ProfilingCard>
        {reviewOpen && result && (
          <MissionQualityReviewDrawer
            id={reviewPanelId}
            dataset={dataset}
            storageKey={storageKey}
            result={result}
            stale={stale}
            readOnly={readOnly}
            onClose={() => setReviewOpen(false)}
            onTargetChange={syncReviewTarget}
          />
        )}
      </div>
      {guideOpen && <MissionProfilingGuideDialog onClose={() => setGuideOpen(false)} />}
      <StudentMissionActionBar
        missionId={mission.id}
        current="profiling"
        previous="dataset"
        next="governance"
        nextDisabled={!governanceAccess.allowed || busy}
        nextDisabledReason={governanceAccess.reason || '프로파일링 중입니다.'}
        reserveClassName="h-16 lg:h-0"
      />
    </>
  );
}

function MissionProfiling({ mission }) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const savedSelection = useStudentMissionStore(
    state => state.datasetSelections[studentId]?.[mission.id]
  );
  const selectedIds = getSelectedDatasetIds(savedSelection);
  const datasets = useMissionDatasets(mission.id).filter(dataset =>
    selectedIds.includes(dataset.id)
  );
  const selected = datasets[0];
  const basePath = `/student/missions/${encodeURIComponent(mission.id)}`;

  return (
    <section aria-labelledby="mission-profiling-title" className="space-y-5">
      <h1 id="mission-profiling-title" className="sr-only">
        데이터 프로파일링
      </h1>
      {selected ? (
        <DatasetProfiling
          key={`${studentId}-${mission.id}-${selected.id}-${selected.currentVersionId}`}
          dataset={selected}
          studentId={studentId}
          mission={mission}
        />
      ) : (
        <div className={`${cardClass} py-12 text-center`}>
          <ChartNoAxesCombined
            size={28}
            className="mx-auto mb-3 text-disabled"
            aria-hidden="true"
          />
          <p className="text-sm text-muted">실습에 사용할 데이터셋을 먼저 선택해 주세요.</p>
          <Link to={`${basePath}/dataset`} className={`${secondaryButtonClass} mt-4`}>
            데이터 선택으로 이동
          </Link>
        </div>
      )}
      {!selected && (
        <StudentMissionActionBar missionId={mission.id} current="profiling" previous="dataset" />
      )}
    </section>
  );
}

export default function StudentMissionProfilingPage() {
  const { missionId } = useParams();
  const mission = studentMissions.find(item => item.id === missionId);
  if (!mission)
    return (
      <section className={`${cardClass} space-y-4`}>
        <p className="text-sm text-muted">해당 실습 미션을 찾을 수 없습니다.</p>
        <Link to="/student/missions" className={secondaryButtonClass}>
          목록으로
        </Link>
      </section>
    );
  return <MissionProfiling key={mission.id} mission={mission} />;
}
