import { useState } from 'react';
import { Database } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageActionBar from '../../../layout/PageActionBar';
import SelectionCheckbox from '../../../components/forms/SelectionCheckbox';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { useAuthStore } from '../../../stores/useAuthStore';
import {
  getSelectedDatasetIds,
  useStudentMissionStore,
} from '../../../stores/useStudentMissionStore';
import { studentMissions } from './studentMissionData';
import useMissionDatasets from '../../../hooks/useMissionDatasets';
import MissionDatasetPreviewDialog from './MissionDatasetPreviewDialog';
import { getDatasetProgress } from './missionProgress';

function DatasetSelection({ mission }) {
  const navigate = useNavigate();
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const savedSelection = useStudentMissionStore(
    state => state.datasetSelections[studentId]?.[mission.id]
  );
  const selectDataset = useStudentMissionStore(state => state.selectDataset);
  const profilingRuns = useStudentMissionStore(state => state.profilingRuns);
  const profilingReviews = useStudentMissionStore(state => state.profilingReviews);
  const qualityIssues = useStudentMissionStore(state => state.qualityIssues);
  const governanceReviews = useStudentMissionStore(state => state.governanceReviews);
  const [previewId, setPreviewId] = useState(null);
  const datasets = useMissionDatasets(mission.id);
  const selectedIds = getSelectedDatasetIds(savedSelection);
  const selected = datasets.filter(dataset => selectedIds.includes(dataset.id));
  const preview = datasets.find(dataset => dataset.id === previewId);
  const canPractice = ['notStarted', 'inProgress'].includes(mission.status);

  return (
    <section aria-labelledby="dataset-selection-title" className="space-y-5">
      <h1 id="dataset-selection-title" className="sr-only">
        데이터 선택
      </h1>
      <fieldset className="min-w-0 space-y-3">
        <legend className="sr-only">실습에 사용할 데이터셋 선택</legend>
        {datasets.map(dataset => {
          const progress = getDatasetProgress(dataset, studentId, mission.id, {
            profilingRuns,
            profilingReviews,
            qualityIssues,
            governanceReviews,
          });
          return (
            <article
              key={dataset.id}
              className={`relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 gap-y-3 rounded-xl border bg-surface p-4 transition-colors duration-150 motion-reduce:transition-none sm:p-5 ${selectedIds.includes(dataset.id) ? 'border-primary' : 'border-border'} ${canPractice ? 'hover:bg-background' : ''}`}
            >
              {canPractice && (
                <label
                  htmlFor={`dataset-${dataset.id}`}
                  className="absolute inset-0 z-10 cursor-pointer rounded-xl"
                >
                  <span className="sr-only">{dataset.name} 선택</span>
                </label>
              )}
              <SelectionCheckbox
                type="radio"
                id={`dataset-${dataset.id}`}
                aria-labelledby={`dataset-${dataset.id}-title`}
                aria-describedby={`dataset-${dataset.id}-description`}
                name={`mission-dataset-${mission.id}`}
                value={dataset.id}
                checked={selectedIds.includes(dataset.id)}
                disabled={!canPractice}
                onChange={() => selectDataset(studentId, mission.id, dataset.id)}
                className="z-20 col-start-1 row-start-1"
              />
              <div className="col-start-2 row-start-1 min-w-0">
                <span className="flex items-start justify-between gap-3 text-xs leading-5">
                  <span className="text-muted">
                    {dataset.category} · {dataset.fileFormat}
                  </span>
                  <span
                    aria-label={`${progress.totalSteps}단계 중 ${progress.completedSteps}단계 완료`}
                    className={`shrink-0 font-semibold tabular-nums ${progress.completedSteps > 0 ? 'text-primary' : 'text-muted'}`}
                  >
                    {progress.completedSteps}/{progress.totalSteps}
                  </span>
                </span>
                <span
                  id={`dataset-${dataset.id}-title`}
                  className="mt-1 block text-sm leading-6 font-semibold text-text"
                >
                  {dataset.name}
                </span>
                <span
                  id={`dataset-${dataset.id}-description`}
                  className="mt-1 block text-sm leading-5 break-keep text-muted"
                >
                  {dataset.description}
                </span>
              </div>
              <div className="col-start-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="text-xs leading-5 whitespace-nowrap text-muted tabular-nums">
                  {dataset.rowCount.toLocaleString('ko-KR')}행 · {dataset.columnCount}열 · v
                  {dataset.version}
                </p>
                <button
                  type="button"
                  onClick={() => setPreviewId(dataset.id)}
                  aria-label={`${dataset.name} 미리보기`}
                  aria-haspopup="dialog"
                  className="relative z-20 ml-auto inline-flex h-8 min-w-20 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-surface px-3 text-sm text-muted transition-colors hover:bg-soft-blue hover:text-primary"
                >
                  미리보기
                </button>
              </div>
            </article>
          );
        })}
        {!datasets.length && (
          <div className="rounded-2xl border border-border bg-surface py-16 text-center text-sm text-muted">
            <Database size={28} className="mx-auto mb-3 text-disabled" aria-hidden="true" />
            배정된 데이터셋이 없습니다.
          </div>
        )}
      </fieldset>
      <PageActionBar label="데이터 선택 작업">
        <div className="flex w-full items-center justify-between gap-3">
          <Link
            to={`/student/missions/${encodeURIComponent(mission.id)}/overview`}
            className={secondaryButtonClass}
          >
            미션 개요로
          </Link>
          {canPractice && (
            <button
              type="button"
              disabled={selected.length === 0}
              onClick={() =>
                navigate(`/student/missions/${encodeURIComponent(mission.id)}/profiling`)
              }
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-surface transition-colors hover:bg-deep-blue disabled:cursor-not-allowed disabled:opacity-50"
            >
              데이터 프로파일링으로 이동
            </button>
          )}
        </div>
      </PageActionBar>
      {preview && (
        <MissionDatasetPreviewDialog
          key={preview.id}
          dataset={preview}
          onClose={() => setPreviewId(null)}
        />
      )}
    </section>
  );
}

export default function StudentMissionDatasetPage() {
  const { missionId } = useParams();
  const mission = studentMissions.find(item => item.id === missionId);
  if (!mission)
    return (
      <section className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <p className="text-sm text-muted">해당 실습 미션을 찾을 수 없습니다.</p>
        <Link to="/student/missions" className={secondaryButtonClass}>
          목록으로
        </Link>
      </section>
    );
  return <DatasetSelection key={mission.id} mission={mission} />;
}
