import { Fragment, useState } from 'react';
import { isStudentGeneratedDataset } from './studentGeneratedDatasets';
import { Database } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import MissionDatasetSelectionCard from './MissionDatasetSelectionCard';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import { useAuthStore } from '../../../../stores/useAuthStore';
import {
  getSelectedDatasetIds,
  useStudentMissionStore,
} from '../../../../stores/useStudentMissionStore';
import { studentMissions } from '../shared/studentMissionData';
import useMissionDatasets from '../../../../hooks/useMissionDatasets';
import MissionDatasetPreviewDialog from './MissionDatasetPreviewDialog';
import { getDatasetProgress } from '../shared/missionProgress';

function DatasetSelection({ mission }) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const savedSelection = useStudentMissionStore(
    state => state.datasetSelections[studentId]?.[mission.id]
  );
  const selectDataset = useStudentMissionStore(state => state.selectDataset);
  const profilingRuns = useStudentMissionStore(state => state.profilingRuns);
  const profilingDrafts = useStudentMissionStore(state => state.profilingDrafts);
  const qualityReviewDrafts = useStudentMissionStore(state => state.qualityReviewDrafts);
  const qualityReviewDraftBank = useStudentMissionStore(state => state.qualityReviewDraftBank);
  const profilingReviews = useStudentMissionStore(state => state.profilingReviews);
  const qualityIssues = useStudentMissionStore(state => state.qualityIssues);
  const preprocessingSessions = useStudentMissionStore(state => state.preprocessingSessions);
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
        {datasets.map((dataset, index) => {
          const progress = getDatasetProgress(dataset, studentId, mission.id, {
            profilingDrafts,
            qualityReviewDrafts,
            qualityReviewDraftBank,
            profilingRuns,
            profilingReviews,
            qualityIssues,
            governanceReviews,
            preprocessingSessions,
          });
          return (
            <Fragment key={dataset.id}>
              {isStudentGeneratedDataset(dataset) &&
                !isStudentGeneratedDataset(datasets[index - 1]) && (
                  <p className="mt-5 border-t border-border pt-4 text-xs text-muted">
                    나의 생성 데이터셋 · {datasets.filter(isStudentGeneratedDataset).length}개
                  </p>
                )}
              <MissionDatasetSelectionCard
                dataset={dataset}
                id={`dataset-${dataset.id}`}
                name={`mission-dataset-${mission.id}`}
                selected={selectedIds.includes(dataset.id)}
                selectable={canPractice}
                status={`${progress.completedSteps}/${progress.totalSteps}`}
                statusLabel={`${progress.totalSteps}단계 중 ${progress.completedSteps}단계 완료`}
                statusClassName={progress.completedSteps > 0 ? 'text-primary' : 'text-muted'}
                onSelect={() => selectDataset(studentId, mission.id, dataset.id)}
                onPreview={() => setPreviewId(dataset.id)}
              />
            </Fragment>
          );
        })}
        {!datasets.length && (
          <div className="rounded-2xl border border-border bg-surface py-16 text-center text-sm text-muted">
            <Database size={28} className="mx-auto mb-3 text-disabled" aria-hidden="true" />
            배정된 데이터셋이 없습니다.
          </div>
        )}
      </fieldset>
      <StudentMissionActionBar
        missionId={mission.id}
        current="dataset"
        previous="overview"
        next={canPractice ? 'profiling' : undefined}
        nextDisabled={selected.length === 0}
        nextDisabledReason="실습에 사용할 데이터셋을 선택해 주세요."
      />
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
