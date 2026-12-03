import { useState } from 'react';
import { ChartNoAxesCombined, CircleCheck, CirclePlay, LoaderCircle } from 'lucide-react';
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
import MissionProfilingDistribution from './MissionProfilingDistribution';
import MissionQualityAssessment from './MissionQualityAssessment';
import { loadDatasetTable } from '../../../services/loadDatasetTable';

const cardClass = 'min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5';
function ProfilingCard({ title, children, className = '' }) {
  return (
    <section aria-label={title} className={`${cardClass} flex flex-col ${className}`}>
      <div className="min-w-0 flex-1">{children}</div>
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
  const [busy, setBusy] = useState(false);
  const storageKey = getMissionDatasetKey(studentId, mission.id, dataset.id);
  const result = useStudentMissionStore(state => state.profilingRuns[storageKey]);
  const saveRun = useStudentMissionStore(state => state.saveProfilingRun);
  const draft = useStudentMissionStore(state => state.profilingDrafts[storageKey]);
  const saveDraft = useStudentMissionStore(state => state.saveProfilingDraft);
  const review = useStudentMissionStore(state => state.profilingReviews[storageKey]);
  const completeReview = useStudentMissionStore(state => state.completeProfilingReview);
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  const columns = (draft?.columns ?? result?.columns ?? version.columns.slice(0, 6)).filter(
    column => version.columns.includes(column)
  );
  const checks = draft?.checks ?? result?.checks ?? ['missing', 'duplicates', 'unique'];
  const reviewed = Boolean(result?.id && review?.runId === result.id);
  const readOnly = !['notStarted', 'inProgress'].includes(mission.status);
  const controlsDisabled = readOnly || busy;
  const stale = Boolean(
    result &&
    (result.scope !== 'full' ||
      version.id !== result.versionId ||
      version.fileAssetId !== result.fileAssetId ||
      result.columns.length !== columns.length ||
      result.columns.some(column => !columns.includes(column)) ||
      result.checks.length !== checks.length ||
      result.checks.some(check => !checks.includes(check)))
  );

  function setColumns(update) {
    saveDraft(storageKey, {
      columns: typeof update === 'function' ? update(columns) : update,
      checks,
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
    setBusy(true);
    try {
      const table = await loadDatasetTable(dataset);
      const computed = runMissionProfiling(dataset, columns, checks, table);
      saveRun(storageKey, { ...computed, id: crypto.randomUUID() });
      toast.success('프로파일링이 완료되었습니다.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid items-stretch gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <ProfilingCard title="프로파일링 조건 설정">
        <div className="grid grid-cols-1 gap-5 divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-1 lg:divide-x-0 lg:divide-y">
          <fieldset className="min-w-0 pb-4 sm:pr-5 sm:pb-0 lg:pr-0 lg:pb-4">
            <legend className="sr-only">분석 대상 컬럼</legend>
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-muted">분석 대상 컬럼</p>
              <span className="text-xs text-muted">{columns.length}개 선택</span>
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
            <div className="max-h-64 overflow-y-auto pr-1">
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
          <fieldset className="min-w-0 pt-4 sm:pt-0 sm:pl-5 lg:pt-4 lg:pl-0">
            <legend className="sr-only">품질 점검 항목</legend>
            <p className="mb-2 text-xs font-medium text-muted">품질 점검 항목</p>
            <div className="mb-2 border-b border-border pb-2">
              <CheckOption
                label="전체 항목"
                checked={checks.length === profilingChecks.length}
                indeterminate={checks.length > 0 && checks.length < profilingChecks.length}
                onChange={event =>
                  setChecks(event.target.checked ? profilingChecks.map(check => check.value) : [])
                }
                disabled={controlsDisabled}
              />
            </div>
            {profilingChecks.map(check => (
              <CheckOption
                key={check.value}
                label={check.label}
                checked={checks.includes(check.value)}
                onChange={event => toggle(setChecks, check.value, event.target.checked)}
                disabled={controlsDisabled}
              />
            ))}
          </fieldset>
        </div>
        <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
          <p className="text-xs text-muted">
            {columns.length}개 컬럼 · {checks.length}개 점검 항목
          </p>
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
        <MissionProfilingResults result={result} stale={stale} />
      </ProfilingCard>
      {result?.checks.includes('distribution') && (
        <ProfilingCard title="데이터 분포" className="lg:col-span-2">
          <MissionProfilingDistribution result={result} stale={stale} />
        </ProfilingCard>
      )}
      <ProfilingCard title="데이터 품질 판단" className="lg:col-span-2">
        <MissionQualityAssessment
          storageKey={storageKey}
          result={result}
          stale={stale}
          readOnly={controlsDisabled}
        />
        {!readOnly && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-xs leading-5 text-muted">
              품질 문제 유무를 확인한 뒤 검토를 완료해 주세요.
            </p>
            <button
              type="button"
              disabled={!result || stale || reviewed || busy}
              onClick={() => {
                if (completeReview(storageKey, result.id))
                  toast.success('데이터셋 검토가 완료되었습니다.');
              }}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CircleCheck size={16} aria-hidden="true" />
              {reviewed ? '검토 완료됨' : '검토 완료'}
            </button>
          </div>
        )}
      </ProfilingCard>
    </div>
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
      <PageActionBar label="데이터 프로파일링 작업">
        <Link to={`${basePath}/dataset`} className={`${secondaryButtonClass} mr-auto`}>
          데이터 선택으로
        </Link>
      </PageActionBar>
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
