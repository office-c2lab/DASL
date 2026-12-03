import { useAuthStore } from '../../../stores/useAuthStore';
import {
  getSelectedDatasetIds,
  useStudentMissionStore,
} from '../../../stores/useStudentMissionStore';
import useMissionDatasets from '../../../hooks/useMissionDatasets';

export default function MissionOverviewDatasets({ mission }) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const saved = useStudentMissionStore(state => state.datasetSelections[studentId]?.[mission.id]);
  const selectedIds = getSelectedDatasetIds(saved);
  const datasets = useMissionDatasets(mission.id);

  return (
    <section
      aria-labelledby="mission-datasets-title"
      className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
    >
      <h2 id="mission-datasets-title" className="border-b border-border pb-3 text-sm font-semibold">
        활용 데이터셋
      </h2>
      <ul className="mt-1 divide-y divide-border">
        {datasets.map(dataset => (
          <li
            key={dataset.id}
            className="flex flex-wrap items-center justify-between gap-3 py-3 last:pb-0"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-medium text-text">{dataset.name}</h3>
                {selectedIds.includes(dataset.id) && (
                  <span className="rounded-full bg-soft-blue px-2 py-0.5 text-xs font-medium text-primary">
                    선택한 데이터셋
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs leading-5 text-muted">{dataset.description}</p>
              <p className="mt-1 text-xs leading-5 text-muted tabular-nums">
                {dataset.fileFormat} · {dataset.rowCount.toLocaleString('ko-KR')}행 ·{' '}
                {dataset.columnCount}개 컬럼 · v{dataset.version}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
