import Tooltip from '../../../../components/tooltip/Tooltip';
import { v4 as uuidv4 } from 'uuid';
import MissionToolContent from '../../../../layout/MissionToolContent';
import MissionProfilingPanel from './MissionProfilingPanel';
import { isAnalysisReviewTarget } from './missionReviewScope';
import useMissionPreprocessingAccess from '../../../../hooks/useMissionPreprocessingAccess';
import { getReviewResultView } from './missionReviewState';
import {
  PROFILING_ANALYSIS_VERSION,
  inferTableTypes,
  isNumericType,
} from '../../../../services/profiling/profilingTypes.js';
import { useId, useMemo, useRef, useState } from 'react';
import { ChartNoAxesCombined, CircleHelp } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import useStudentMissionDefinition from '../../../../hooks/useStudentMissionDefinition';
import useMissionProfilingAccess from '../../../../hooks/useMissionProfilingAccess';
import { getMissionDatasetKey, profilingChecks, runMissionProfiling } from './missionProfiling';
import MissionProfilingResults from './MissionProfilingResults';
import MissionProfilingGuideDialog from './MissionProfilingGuideDialog';
import MissionColumnDistribution from './MissionColumnDistribution';
import MissionSourceData from '../shared/MissionSourceData';
import MissionQualityReviewDrawer from './MissionQualityReviewDrawer';
import useDatasetTable from '../../../../hooks/useDatasetTable';
import MissionProfilingConditions from './MissionProfilingConditions';

const cardClass = 'min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5';
function ProfilingCard({ title, children, className = '' }) {
  return (
    <section aria-label={title} className={`${cardClass} flex min-h-0 flex-col ${className}`}>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
    </section>
  );
}
function DatasetProfiling({ dataset, studentId, mission }) {
  const preprocessingAccess = useMissionPreprocessingAccess(mission.id);
  const source = useDatasetTable(dataset);
  const [view, setView] = useState('auto');
  const [distributionColumn, setDistributionColumn] = useState('');
  const [busy, setBusy] = useState(false);
  const runningRef = useRef(false);
  const [runError, setRunError] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);
  const reviewPanelId = useId();
  const storageKey = getMissionDatasetKey(studentId, mission.id, dataset.id);
  const result = useStudentMissionStore(state => state.profilingRuns[storageKey]);
  const saveRun = useStudentMissionStore(state => state.saveProfilingRun);
  const draft = useStudentMissionStore(state => state.profilingDrafts[storageKey]);
  const saveDraft = useStudentMissionStore(state => state.saveProfilingDraft);
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  const columns = (draft?.columns ?? result?.columns ?? version.columns.slice(0, 6)).filter(
    column => version.columns.includes(column)
  );
  const types = useMemo(
    () => inferTableTypes(source.columns, source.rows),
    [source.columns, source.rows]
  );
  const hasNumeric = columns.some(column => isNumericType(types[column]));
  const checks = (
    draft?.checks ??
    result?.checks ?? ['missing', 'duplicates', 'unique', 'distribution']
  ).filter(
    check =>
      profilingChecks.some(option => option.value === check) &&
      (check !== 'statistics' || hasNumeric)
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
      result.columns.length !== columns.length ||
      result.columns.some(column => !columns.includes(column)) ||
      result.checks.length !== checks.length ||
      result.checks.some(check => !checks.includes(check)))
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

  function setColumns(nextColumns) {
    if (controlsDisabled) return;
    setRunError('');
    saveDraft(storageKey, {
      columns: nextColumns,
      checks: nextColumns.some(column => isNumericType(types[column]))
        ? checks
        : checks.filter(check => check !== 'statistics'),
    });
  }

  function setChecks(nextChecks) {
    if (controlsDisabled) return;
    setRunError('');
    saveDraft(storageKey, { columns, checks: nextChecks });
  }

  async function run() {
    if (runningRef.current || controlsDisabled || !columns.length || !checks.length) return;
    runningRef.current = true;
    setBusy(true);
    setRunError('');
    try {
      await new Promise(resolve => setTimeout(resolve, 0));
      const computed = runMissionProfiling(dataset, columns, checks, source.table);
      saveRun(storageKey, { ...computed, id: uuidv4() });
      setView(checks.length === 1 && checks.includes('distribution') ? 'distribution' : 'result');
      toast.success('프로파일링이 완료되었습니다.');
    } catch (error) {
      setRunError(error.message);
      toast.error(error.message);
    } finally {
      runningRef.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <div className="grid grid-cols-1 items-stretch gap-5 lg:h-[calc(100dvh-7.25rem)] lg:min-h-[28rem]">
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
            <Tooltip
              as="button"
              type="button"
              aria-pressed={activeView === 'distribution'}
              disabled={!hasDistribution}
              content={
                !hasDistribution
                  ? '프로파일링을 실행하면 데이터 분포를 확인할 수 있습니다.'
                  : undefined
              }
              onClick={() => selectResultView('distribution')}
              className={`cursor-pointer border-b-2 pb-3 text-sm font-medium disabled:cursor-not-allowed disabled:text-disabled ${activeView === 'distribution' ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'}`}
            >
              데이터 분포
            </Tooltip>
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
            <MissionSourceData dataset={dataset} datasetName={dataset.name} source={source} />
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
        </ProfilingCard>
        <MissionToolContent>
          <MissionProfilingPanel
            hasResult={Boolean(result)}
            conditions={
              <MissionProfilingConditions
                availableColumns={version.columns}
                selectedColumns={columns}
                checks={checks}
                hasNumeric={hasNumeric}
                disabled={controlsDisabled}
                onColumnsChange={setColumns}
                onChecksChange={setChecks}
              />
            }
            onRun={run}
            runDisabled={controlsDisabled || !columns.length || !checks.length}
            busy={busy}
            message={
              runError ||
              (source.loading
                ? '원본 데이터를 불러오는 중입니다.'
                : source.error ||
                  (readOnly
                    ? '제출·종료된 실습은 프로파일링을 실행할 수 없습니다.'
                    : stale
                      ? '데이터 또는 조건이 변경되었습니다. 프로파일링을 다시 실행해 주세요.'
                      : !columns.length
                        ? '분석 대상 컬럼을 한 개 이상 선택해 주세요.'
                        : !checks.length
                          ? '품질 점검 항목을 한 개 이상 선택해 주세요.'
                          : ''))
            }
          >
            {({ profilingAction }) => (
              <MissionQualityReviewDrawer
                embedded
                id={reviewPanelId}
                dataset={dataset}
                storageKey={storageKey}
                result={result}
                stale={stale}
                readOnly={readOnly}
                disabled={busy}
                profilingAction={profilingAction}
                needsProfiling={!result || stale}
                onTargetChange={syncReviewTarget}
              />
            )}
          </MissionProfilingPanel>
        </MissionToolContent>
      </div>
      {guideOpen && <MissionProfilingGuideDialog onClose={() => setGuideOpen(false)} />}
      <StudentMissionActionBar
        missionId={mission.id}
        current="profiling"
        previous="dataset"
        next="preprocessing"
        nextDisabled={
          !preprocessingAccess.allowed || busy || stale || source.loading || Boolean(source.error)
        }
        nextDisabledReason={
          stale
            ? '변경한 조건으로 프로파일링을 다시 실행해 주세요.'
            : preprocessingAccess.reason || source.error || '프로파일링 중입니다.'
        }
        reserveClassName="h-16 lg:h-0"
      />
    </>
  );
}

function MissionProfiling({ mission }) {
  const { studentId, dataset: selected, allowed, reason } = useMissionProfilingAccess(mission.id);

  const basePath = `/student/missions/${encodeURIComponent(mission.id)}`;

  const version = selected?.versions?.find(item => item.id === selected.currentVersionId);

  const canRenderProfiling = allowed && Boolean(version) && Array.isArray(version?.columns);

  const unavailableReason = reason || '데이터셋의 버전 정보를 확인할 수 없습니다.';

  return (
    <section aria-labelledby="mission-profiling-title" className="space-y-5">
      <h1 id="mission-profiling-title" className="sr-only">
        데이터 프로파일링
      </h1>

      {canRenderProfiling ? (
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

          <p className="text-sm text-muted">{unavailableReason}</p>

          <Link to={`${basePath}/dataset`} className={`${secondaryButtonClass} mt-4`}>
            데이터 선택으로 이동
          </Link>
        </div>
      )}

      {!canRenderProfiling && (
        <StudentMissionActionBar missionId={mission.id} current="profiling" previous="dataset" />
      )}
    </section>
  );
}

export default function StudentMissionProfilingPage() {
  const { missionId } = useParams();
  const mission = useStudentMissionDefinition(missionId);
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
