import { useState } from 'react';
import { Database } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import useMissionLinkageAccess from '../../../../hooks/useMissionLinkageAccess';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import MissionDatasetSelectionCard from '../dataset/MissionDatasetSelectionCard';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import { studentMissions } from '../shared/studentMissionData';
import MissionDatasetPreviewDialog from '../dataset/MissionDatasetPreviewDialog';

function LinkageDatasetSelection({ mission }) {
  const { entries, selected, canConfigure, studentId } = useMissionLinkageAccess(mission.id);
  const selectDataset = useStudentMissionStore(state => state.selectLinkageDataset);
  const [previewId, setPreviewId] = useState(null);
  const preview = entries.find(entry => entry.dataset.id === previewId)?.dataset;
  const readOnly = !['notStarted', 'inProgress'].includes(mission.status);
  return (
    <section aria-labelledby="linkage-selection-title" className="space-y-5">
      <h1 id="linkage-selection-title" className="sr-only">
        연계 데이터셋 선택
      </h1>
      <p aria-live="polite" aria-atomic="true" className="text-right text-xs text-muted">
        <span className="font-medium text-primary">{selected.length}개</span> 데이터셋 선택
      </p>
      <fieldset className="min-w-0 space-y-3">
        <legend className="sr-only">전처리가 완료된 데이터셋을 하나 이상 선택하세요.</legend>
        {entries.map(({ dataset, allowed, reason, selected: checked }) => {
          const selectable = allowed && !readOnly;
          return (
            <MissionDatasetSelectionCard
              key={dataset.id}
              dataset={dataset}
              id={`linkage-dataset-${dataset.id}`}
              type="checkbox"
              selected={checked}
              selectable={selectable}
              unavailable={!allowed}
              status={allowed ? '연계 가능' : '전처리 미완료'}
              statusClassName={allowed ? 'text-primary' : 'text-disabled'}
              statusReason={reason}
              onSelect={checked => selectDataset(studentId, mission.id, dataset, checked)}
              onPreview={() => setPreviewId(dataset.id)}
            />
          );
        })}
        {!entries.length && (
          <div className="rounded-2xl border border-border bg-surface py-16 text-center text-sm text-muted">
            <Database size={28} className="mx-auto mb-3 text-disabled" aria-hidden="true" />
            배정된 데이터셋이 없습니다.
          </div>
        )}
      </fieldset>
      <StudentMissionActionBar
        missionId={mission.id}
        current="linkage"
        previous="preprocessing"
        next={readOnly ? undefined : 'linkageSettings'}
        nextDisabled={!canConfigure}
        nextDisabledReason="전처리가 완료된 데이터셋을 하나 이상 선택해 주세요."
      />
      {preview && (
        <MissionDatasetPreviewDialog
          key={preview.id}
          dataset={preview}
          preprocessed
          studentId={studentId}
          missionId={mission.id}
          onClose={() => setPreviewId(null)}
        />
      )}
    </section>
  );
}

export default function StudentMissionLinkagePage() {
  const { missionId } = useParams();
  const mission = studentMissions.find(item => item.id === missionId);
  if (!mission)
    return (
      <section className="rounded-2xl border border-border bg-surface p-5">
        <p className="text-sm text-muted">해당 실습 미션을 찾을 수 없습니다.</p>
        <Link to="/student/missions" className={`${secondaryButtonClass} mt-4`}>
          실습 미션 목록
        </Link>
      </section>
    );
  return <LinkageDatasetSelection key={mission.id} mission={mission} />;
}
