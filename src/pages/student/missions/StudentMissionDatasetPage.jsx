import { useState } from 'react';
import { ArrowRight, Database } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import PageActionBar from '../../../layout/PageActionBar';
import SelectionCheckbox from '../../../components/forms/SelectionCheckbox';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { useAuthStore } from '../../../stores/useAuthStore';
import {
  getSelectedDatasetIds,
  useStudentMissionStore,
} from '../../../stores/useStudentMissionStore';
import { studentMissions } from './studentMissionData';
import { getMissionDatasets } from './studentMissionDatasetData';
import MissionDatasetPreviewDialog from './MissionDatasetPreviewDialog';

function DatasetSelection({ mission }) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const savedSelection = useStudentMissionStore(
    state => state.datasetSelections[studentId]?.[mission.id]
  );
  const setDatasetSelected = useStudentMissionStore(state => state.setDatasetSelected);
  const setDatasetsSelected = useStudentMissionStore(state => state.setDatasetsSelected);
  const [previewId, setPreviewId] = useState(null);
  const datasets = getMissionDatasets(mission.id);
  const selectedIds = getSelectedDatasetIds(savedSelection);
  const selected = datasets.filter(dataset => selectedIds.includes(dataset.id));
  const allSelected = datasets.length > 0 && selected.length === datasets.length;
  const partiallySelected = selected.length > 0 && !allSelected;
  const preview = datasets.find(dataset => dataset.id === previewId);
  const canPractice = ['notStarted', 'inProgress'].includes(mission.status);

  return (
    <section aria-labelledby="dataset-selection-title" className="space-y-5">
      <header>
        <h1 id="dataset-selection-title" className="text-lg font-semibold text-text">
          데이터 선택
        </h1>
        <p className="mt-1 text-sm text-muted">
          미리보기로 데이터를 확인한 후 실습에 사용할 데이터셋을 선택하세요. 복수 선택이 가능합니다.
        </p>
      </header>
      <fieldset className="min-w-0 space-y-3">
        <legend className="sr-only">실습에 사용할 데이터셋 선택</legend>
        <div className="flex items-center justify-between gap-3 py-1">
          <div className="flex items-center gap-3">
            <SelectionCheckbox
              id={`select-all-${mission.id}`}
              aria-label="데이터셋 전체 선택"
              checked={allSelected}
              indeterminate={partiallySelected}
              disabled={!canPractice || datasets.length === 0}
              onChange={event =>
                setDatasetsSelected(
                  studentId,
                  mission.id,
                  datasets.map(dataset => dataset.id),
                  event.target.checked
                )
              }
            />
            <label
              htmlFor={`select-all-${mission.id}`}
              className={`text-sm text-text ${canPractice && datasets.length > 0 ? 'cursor-pointer' : ''}`}
            >
              전체 선택
            </label>
          </div>
          <p role="status" className="text-xs font-medium text-primary tabular-nums">
            {selected.length} / {datasets.length}개 선택
          </p>
        </div>
        {datasets.map(dataset => (
          <article
            key={dataset.id}
            className={`relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 gap-y-3 rounded-xl border p-4 transition-colors duration-150 motion-reduce:transition-none sm:p-5 ${canPractice ? 'focus-within:border-primary' : ''} ${selectedIds.includes(dataset.id) ? 'border-primary bg-soft-blue' : `border-border bg-surface ${canPractice ? 'hover:border-light-blue hover:bg-background' : ''}`}`}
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
              id={`dataset-${dataset.id}`}
              aria-labelledby={`dataset-${dataset.id}-title`}
              aria-describedby={`dataset-${dataset.id}-description`}
              name={`mission-dataset-${mission.id}`}
              value={dataset.id}
              checked={selectedIds.includes(dataset.id)}
              disabled={!canPractice}
              onChange={event =>
                setDatasetSelected(studentId, mission.id, dataset.id, event.target.checked)
              }
              className="z-20 col-start-1 row-start-1"
            />
            <div className="col-start-2 row-start-1 min-w-0">
              <span className="block text-xs leading-5 text-muted">
                {dataset.category} · {dataset.fileFormat}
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
        ))}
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
              onClick={() => toast.info('데이터 프로파일링 화면은 준비 중입니다.')}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-surface transition-colors hover:bg-deep-blue disabled:cursor-not-allowed disabled:opacity-50"
            >
              데이터 프로파일링으로 이동
              <ArrowRight size={16} aria-hidden="true" />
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
