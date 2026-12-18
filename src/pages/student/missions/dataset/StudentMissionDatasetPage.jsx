import { useState } from 'react';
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
import useStudentMissionDefinition from '../../../../hooks/useStudentMissionDefinition';
import useMissionDatasets from '../../../../hooks/useMissionDatasets';
import MissionDatasetPreviewDialog from './MissionDatasetPreviewDialog';
import { useStudentAnalysisStore } from '../../../../stores/useStudentAnalysisStore';
import { useStudentDashboardStore } from '../../../../stores/useStudentDashboardStore';
import { useStudentSubmissionStore } from '../../../../stores/useStudentSubmissionStore';
import { getDatasetMissionProgress } from './datasetMissionProgress';
import { studentSourcePendingMessage } from '../shared/studentApiData';

function DatasetSelection({ mission }) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const missionState = useStudentMissionStore();
  const analysisState = useStudentAnalysisStore();
  const dashboardState = useStudentDashboardStore();
  const submissionState = useStudentSubmissionStore();
  const savedSelection = missionState.datasetSelections[studentId]?.[mission.id];
  const selectDataset = useStudentMissionStore(state => state.selectDataset);
  const [previewId, setPreviewId] = useState(null);
  const datasets = useMissionDatasets(mission.id);
  const selectedIds = getSelectedDatasetIds(savedSelection);
  const selected = datasets.filter(dataset => selectedIds.includes(dataset.id));
  const preview = datasets.find(dataset => dataset.id === previewId);
  const canPractice = ['notStarted', 'inProgress'].includes(mission.status);
  const sourcePending = selected.some(dataset => dataset.remote && !dataset.currentVersionId);

  function renderPracticeDataset(dataset) {
    const progress = getDatasetMissionProgress(dataset, studentId, mission.id, {
      missionState,
      analysisState,
      dashboardState,
      submissionState,
    });
    const progressDescription = progress.lastCompletedStep
      ? `${progress.lastCompletedStep}까지 완료${progress.nextStep ? ` · 다음 단계: ${progress.nextStep}` : ''}`
      : '완료한 단계 없음 · 다음 단계: 데이터 프로파일링';
    return (
      <MissionDatasetSelectionCard
        key={dataset.id}
        dataset={dataset}
        id={`dataset-${dataset.id}`}
        name={`mission-dataset-${mission.id}`}
        selected={selectedIds.includes(dataset.id)}
        selectable={canPractice}
        status={`${progress.completedSteps}/${progress.totalSteps}`}
        statusLabel={`${dataset.name}: 전체 ${progress.totalSteps}단계 중 ${progress.completedSteps}단계 완료. ${progressDescription}`}
        statusReason={progressDescription}
        statusClassName={`relative z-20 ${progress.completedSteps ? 'text-primary' : 'text-muted'}`}
        onSelect={() => selectDataset(studentId, mission.id, dataset.id)}
        onPreview={() => setPreviewId(dataset.id)}
      />
    );
  }

  return (
    <section aria-labelledby="dataset-selection-title" className="space-y-5">
      <h1 id="dataset-selection-title" className="sr-only">
        데이터 선택
      </h1>
      <fieldset className="min-w-0 space-y-3">
        <legend className="sr-only">실습에 사용할 데이터셋 선택</legend>

        {datasets.map(renderPracticeDataset)}
        {!datasets.length && (
          <div className="rounded-2xl border border-border bg-surface py-16 text-center text-sm text-muted">
            <Database size={28} className="mx-auto mb-3 text-disabled" aria-hidden="true" />
            배정된 데이터셋이 없습니다.
          </div>
        )}
      </fieldset>
      {sourcePending && (
        <p role="status" className="rounded-lg bg-soft-blue px-4 py-3 text-sm text-text">
          {studentSourcePendingMessage}
        </p>
      )}
      <StudentMissionActionBar
        missionId={mission.id}
        current="dataset"
        previous="overview"
        next={canPractice || mission.readOnlyRound ? 'profiling' : undefined}
        nextDisabled={selected.length === 0 || sourcePending}
        nextDisabledReason={
          sourcePending ? studentSourcePendingMessage : '실습에 사용할 데이터셋을 선택해 주세요.'
        }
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
  const mission = useStudentMissionDefinition(missionId);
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
