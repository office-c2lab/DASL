import { useEffect, useId, useMemo, useRef } from 'react';
import { X } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import useDatasetTable from '../../../../hooks/useDatasetTable';
import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import {
  getCurrentPreprocessingSession,
  replayPreprocessing,
} from '../preprocessing/missionPreprocessing';
import { getMissionDatasetKey } from '../profiling/missionProfiling';
import { getAnalysisDatasetReadiness } from '../analysis/analysisDatasetReadiness';
import MissionSourceData from '../shared/MissionSourceData';
import StudentDatasetApiPreview from './StudentDatasetApiPreview';

export default function MissionDatasetPreviewDialog({
  dataset,
  studentId,
  missionId,
  onClose,
  preprocessed = false,
}) {
  const ref = useRef(null);
  const titleId = useId();
  const state = useStudentMissionStore();
  const readiness = preprocessed
    ? getAnalysisDatasetReadiness(dataset, studentId, missionId, state)
    : { allowed: false };
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <ModalPortal>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-4xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 id={titleId} className="text-base font-semibold">
            {dataset.name} {readiness.allowed ? '전처리 결과' : ''} 미리보기
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="데이터 미리보기 닫기"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col overflow-auto p-5">
          {dataset.remote ? (
            <StudentDatasetApiPreview dataset={dataset} />
          ) : (
            <LocalDatasetPreview
              dataset={dataset}
              studentId={studentId}
              missionId={missionId}
              readiness={readiness}
            />
          )}
        </div>
        <footer className="flex shrink-0 justify-end border-t border-border px-5 py-3">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            닫기
          </button>
        </footer>
      </dialog>
    </ModalPortal>
  );
}

function LocalDatasetPreview({ dataset, studentId, missionId, readiness }) {
  const source = useDatasetTable(dataset);
  const state = useStudentMissionStore();
  const session = getCurrentPreprocessingSession(
    dataset,
    getMissionDatasetKey(studentId, missionId, dataset.id),
    state
  );
  const operations = readiness.allowed ? session?.operations : null;
  const preview = useMemo(() => {
    if (!operations || source.loading || source.error) return source;
    try {
      return { ...source, ...replayPreprocessing(source.columns, source.rows, operations) };
    } catch (error) {
      return { ...source, error: error.message };
    }
  }, [operations, source]);
  return <MissionSourceData datasetName={dataset.name} source={preview} />;
}
