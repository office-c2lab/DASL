import useMissionGovernanceAccess from '../../../hooks/useMissionGovernanceAccess';
import { isCurrentQualityReview, getReviewResultView } from './missionReviewState';
import {
  PROFILING_ANALYSIS_VERSION,
  inferTableTypes,
  isNumericType,
} from '../../../services/profiling/profilingTypes.js';
import { useId, useMemo, useState } from 'react';
import { ChartNoAxesCombined, CirclePlay, LoaderCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import SelectionCheckbox from '../../../components/forms/SelectionCheckbox';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import PageActionBar from '../../../layout/PageActionBar';
import { useAuthStore } from '../../../stores/useAuthStore';
import {
  getSelectedDatasetIds,
  useStudentMissionStore,
} from '../../../stores/useStudentMissionStore';
import { studentMissions } from './studentMissionData';
import useMissionDatasets from '../../../hooks/useMissionDatasets';
import { getMissionDatasetKey, profilingChecks, runMissionProfiling } from './missionProfiling';
import MissionProfilingResults from './MissionProfilingResults';
import MissionColumnDistribution from './MissionColumnDistribution';
import MissionSourceData from './MissionSourceData';
import MissionQualityReviewDrawer from './MissionQualityReviewDrawer';
import useDatasetTable from '../../../hooks/useDatasetTable';

const cardClass = 'min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5';
function ProfilingCard({ title, children, className = '' }) {
  return (
    <section aria-label={title} className={`${cardClass} flex min-h-0 flex-col ${className}`}>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
    </section>
  );
}
function CheckOption({ label, checked, indeterminate, onChange, disabled }) {
  return (
    <label
      className={`flex min-h-9 items-center gap-2.5 text-sm ${disabled ? 'text-disabled' : 'cursor-pointer text-text'}`}
    >
      <SelectionCheckbox
        checked={checked}
        indeterminate={indeterminate}
        onChange={onChange}
        disabled={disabled}
        aria-label={label}
      />
      <span>{label}</span>
    </label>
  );
}

function DatasetProfiling({ dataset, studentId, mission }) {
  const governanceAccess = useMissionGovernanceAccess(mission.id);
  const source = useDatasetTable(dataset);
  const [view, setView] = useState('auto');
  const [distributionColumn, setDistributionColumn] = useState('');
  const [busy, setBusy] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const reviewPanelId = useId();
  const storageKey = getMissionDatasetKey(studentId, mission.id, dataset.id);
  const result = useStudentMissionStore(state => state.profilingRuns[storageKey]);
  const saveRun = useStudentMissionStore(state => state.saveProfilingRun);
  const draft = useStudentMissionStore(state => state.profilingDrafts[storageKey]);
  const saveDraft = useStudentMissionStore(state => state.saveProfilingDraft);
  const review = useStudentMissionStore(state => state.profilingReviews[storageKey]);
  const reviewSession = useStudentMissionStore(state => state.qualityReviewSessions[storageKey]);
  const qualityDraft = useStudentMissionStore(state => state.qualityReviewDrafts[storageKey]);
  const issues = useStudentMissionStore(state => state.qualityIssues[storageKey]);
  const startReview = useStudentMissionStore(state => state.startQualityReview);
  const switchQualityTarget = useStudentMissionStore(state => state.switchQualityReviewTarget);
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  const columns = (draft?.columns ?? result?.columns ?? version.columns.slice(0, 6)).filter(
    column => version.columns.includes(column)
  );
  const requestedChecks = (
    draft?.checks ??
    result?.checks ?? ['missing', 'duplicates', 'unique', 'distribution']
  ).filter(value => profilingChecks.some(check => check.value === value));
  const types = useMemo(
    () => inferTableTypes(source.columns, source.rows),
    [source.columns, source.rows]
  );
  const hasNumeric = columns.some(column => isNumericType(types[column]));
  const checks = requestedChecks.filter(check => check !== 'statistics' || hasNumeric);
  const eligibleChecks = profilingChecks.filter(
    check => check.value !== 'statistics' || hasNumeric
  );
  const reviewed = Boolean(
    result?.analysisVersion === PROFILING_ANALYSIS_VERSION &&
    result?.id &&
    review?.runId === result.id &&
    issues?.some(issue => isCurrentQualityReview(issue, result))
  );
  const reviewStarted = Boolean(
    result &&
    (reviewSession === result.id ||
      qualityDraft?.runId === result.id ||
      issues?.some(issue => issue.runId === result.id))
  );
  const reviewButtonLabel = reviewed
    ? '검토 결과 확인'
    : reviewStarted
      ? '이어서 검토하기'
      : '품질 검토하기';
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
      result.columns.length !== columns.length ||
      result.columns.some(column => !columns.includes(column)) ||
      result.checks.length !== checks.length ||
      result.checks.some(check => !checks.includes(check)))
  );

  const reviewColumn =
    qualityDraft?.runId === result?.id && result?.columns.includes(qualityDraft.column)
      ? qualityDraft.column
      : result?.profiles.find(profile => (profile.checks ?? result.checks).length)?.name;

  const selectedDistributionColumn =
    result?.profiles.find(
      profile =>
        profile.distribution &&
        profile.name ===
          (reviewOpen && !reviewed && !readOnly && !stale ? reviewColumn : distributionColumn)
    )?.name ?? result?.profiles.find(profile => profile.distribution)?.name;

  function syncReviewTarget(target) {
    if (!target || target.runId !== result?.id) return;
    setView(getReviewResultView(target.type));
    if (target.type === 'distribution') setDistributionColumn(target.column);
  }
  function selectReviewColumn(column, type) {
    if (!result || stale || reviewed || readOnly || busy) return;
    switchQualityTarget(storageKey, { column, type });
    syncReviewTarget(useStudentMissionStore.getState().qualityReviewDrafts[storageKey]);
  }

  function selectResultView(nextView) {
    if (reviewOpen && !readOnly && !stale && !reviewed && nextView !== 'source') {
      if (nextView === 'distribution')
        selectReviewColumn(selectedDistributionColumn, 'distribution');
      else if (qualityDraft?.type === 'distribution') {
        const profile = result.profiles.find(item => item.name === reviewColumn);
        const check = (profile?.checks ?? result.checks).find(item => item !== 'distribution');
        if (check) selectReviewColumn(reviewColumn, check);
      }
    }
    setView(nextView);
  }

  function setColumns(update) {
    const nextColumns = typeof update === 'function' ? update(columns) : update;
    saveDraft(storageKey, {
      columns: nextColumns,
      checks: nextColumns.some(column => isNumericType(types[column]))
        ? checks
        : checks.filter(check => check !== 'statistics'),
    });
  }
  function setChecks(update) {
    saveDraft(storageKey, {
      columns,
      checks: typeof update === 'function' ? update(checks) : update,
    });
  }
  function toggle(setter, value, checked) {
    setter(previous =>
      checked ? [...new Set([...previous, value])] : previous.filter(item => item !== value)
    );
  }
  async function run() {
    if (controlsDisabled) return;
    setReviewOpen(false);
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
        className={`grid items-stretch gap-5 lg:h-[calc(100dvh-7.25rem)] lg:min-h-[28rem] lg:grid-cols-[18rem_minmax(0,1fr)] ${reviewOpen ? 'xl:grid-cols-[18rem_minmax(0,1fr)_22rem]' : ''}`}
      >
        <ProfilingCard title="프로파일링 조건 설정">
          <div className="grid min-h-0 grid-cols-1 gap-5 divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:flex lg:flex-1 lg:flex-col lg:divide-x-0 lg:divide-y">
            <fieldset className="min-w-0 pb-4 sm:pr-5 sm:pb-0 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:pr-0 lg:pb-4">
              <legend className="sr-only">분석 대상 컬럼</legend>
              <div className="mb-2 flex items-center justify-between gap-3 text-xs text-muted">
                <p className="font-medium">분석 대상 컬럼</p>
                <span className="tabular-nums" aria-label={`${columns.length}개 선택`}>
                  {columns.length}개
                </span>
              </div>
              <div className="mb-2 border-b border-border pb-2">
                <CheckOption
                  label="전체 컬럼"
                  checked={columns.length === version.columns.length}
                  indeterminate={columns.length > 0 && columns.length < version.columns.length}
                  onChange={event => setColumns(event.target.checked ? [...version.columns] : [])}
                  disabled={controlsDisabled}
                />
              </div>
              <div className="max-h-64 overflow-y-auto overscroll-contain pr-1 lg:min-h-0 lg:max-h-none lg:flex-1">
                {version.columns.map(column => (
                  <CheckOption
                    key={column}
                    label={column}
                    checked={columns.includes(column)}
                    onChange={event => toggle(setColumns, column, event.target.checked)}
                    disabled={controlsDisabled}
                  />
                ))}
              </div>
            </fieldset>
            <fieldset className="min-w-0 pt-4 sm:pt-0 sm:pl-5 lg:shrink-0 lg:pt-4 lg:pl-0">
              <legend className="sr-only">품질 점검 항목</legend>
              <div className="mb-2 flex items-center justify-between gap-3 text-xs text-muted">
                <p className="font-medium">품질 점검 항목</p>
                <span className="tabular-nums" aria-label={`${checks.length}개 선택`}>
                  {checks.length}개
                </span>
              </div>
              <div className="mb-2 border-b border-border pb-2">
                <CheckOption
                  label="전체 항목"
                  checked={eligibleChecks.every(check => checks.includes(check.value))}
                  indeterminate={checks.length > 0 && checks.length < eligibleChecks.length}
                  onChange={event =>
                    setChecks(event.target.checked ? eligibleChecks.map(check => check.value) : [])
                  }
                  disabled={controlsDisabled}
                />
              </div>
              {profilingChecks.map(check => (
                <CheckOption
                  key={check.value}
                  label={check.value === 'statistics' ? '기초통계 · 숫자형만' : check.label}
                  checked={checks.includes(check.value)}
                  onChange={event => toggle(setChecks, check.value, event.target.checked)}
                  disabled={controlsDisabled || (check.value === 'statistics' && !hasNumeric)}
                />
              ))}
            </fieldset>
          </div>
          <div className="mt-4 flex shrink-0 flex-col gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={run}
              disabled={controlsDisabled || !columns.length || !checks.length}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:opacity-50"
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
          </div>
        </ProfilingCard>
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
                  ? '데이터 분포 항목을 선택한 뒤 프로파일링을 실행해 주세요.'
                  : undefined
              }
              onClick={() => selectResultView('distribution')}
              className={`cursor-pointer border-b-2 pb-3 text-sm font-medium disabled:cursor-not-allowed disabled:text-disabled ${activeView === 'distribution' ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'}`}
            >
              데이터 분포
            </button>
            {((showSource && !source.loading && !source.error) || (!showSource && result)) && (
              <p role="status" className="ml-auto shrink-0 pt-1 text-xs text-muted tabular-nums">
                전체 {(showSource ? source.rows.length : result.rowCount).toLocaleString('ko-KR')}행
              </p>
            )}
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
                if (reviewOpen) selectReviewColumn(column, 'distribution');
              }}
            />
          ) : (
            <MissionProfilingResults
              result={result}
              stale={stale}
              selectedColumn={reviewOpen ? reviewColumn : null}
              onSelectColumn={
                reviewOpen && !reviewed && !readOnly && !stale && !busy
                  ? selectReviewColumn
                  : undefined
              }
            />
          )}
          {!reviewOpen && (
            <div className="mt-auto flex shrink-0 justify-end pt-5">
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={reviewOpen}
                aria-controls={reviewOpen ? reviewPanelId : undefined}
                disabled={!result || stale || busy || (readOnly && !reviewed)}
                title={stale ? '변경한 조건으로 프로파일링을 다시 실행해 주세요.' : undefined}
                onClick={() => {
                  if (!result || stale || busy) return;
                  if (!reviewed && !readOnly) startReview(storageKey, result.id);
                  if (activeView === 'distribution')
                    selectReviewColumn(selectedDistributionColumn, 'distribution');
                  else if (!reviewed && !readOnly) {
                    selectReviewColumn(reviewColumn);
                  } else setView('result');
                  setReviewOpen(true);
                }}
                className={`inline-flex h-9 cursor-pointer items-center justify-center rounded-lg px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:border-border disabled:bg-border disabled:text-disabled ${reviewed ? 'border border-border bg-surface text-primary hover:bg-soft-blue' : 'bg-primary text-surface hover:bg-deep-blue'}`}
              >
                {reviewButtonLabel}
              </button>
            </div>
          )}
        </ProfilingCard>
        {reviewOpen && result && (
          <MissionQualityReviewDrawer
            id={reviewPanelId}
            dataset={dataset}
            storageKey={storageKey}
            result={result}
            stale={stale}
            reviewed={reviewed}
            readOnly={readOnly}
            onClose={() => setReviewOpen(false)}
            onTargetChange={syncReviewTarget}
          />
        )}
      </div>
      <PageActionBar label="데이터 프로파일링 작업" reserveClassName="h-16 lg:h-0">
        <Link
          to={`/student/missions/${encodeURIComponent(mission.id)}/dataset`}
          className={`${secondaryButtonClass} mr-auto`}
        >
          데이터 선택으로
        </Link>
        {governanceAccess.allowed && !busy ? (
          <Link
            to={`/student/missions/${encodeURIComponent(mission.id)}/governance`}
            className="inline-flex min-h-9 items-center justify-center rounded-lg bg-primary px-4 py-2 text-center text-sm font-semibold text-surface hover:bg-deep-blue hover:text-surface"
          >
            보안 및 거버넌스 판단으로
          </Link>
        ) : (
          <button
            type="button"
            disabled
            title={governanceAccess.reason || '프로파일링 중입니다.'}
            className="inline-flex min-h-9 cursor-not-allowed items-center justify-center rounded-lg bg-border px-4 py-2 text-center text-sm font-semibold text-disabled"
          >
            보안 및 거버넌스 판단으로
          </button>
        )}
      </PageActionBar>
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
        <PageActionBar label="데이터 프로파일링 작업">
          <Link to={`${basePath}/dataset`} className={`${secondaryButtonClass} mr-auto`}>
            데이터 선택으로
          </Link>
        </PageActionBar>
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
