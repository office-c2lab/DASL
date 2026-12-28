import { useEffect, useMemo, useState } from 'react';
import { loadDatasetTable } from '../../../../services/loadDatasetTable';
import { createSubmissionArtifacts, submissionArtifactSections } from './submissionArtifacts';
import SubmissionArtifactContent from './SubmissionArtifactContent';

export default function MissionSubmissionPreview({
  mission,
  student,
  professorName,
  dataset,
  missionState,
  analysisState,
  savedDashboard,
  report,
}) {
  const versionId =
    savedDashboard?.runs?.find(run => run.sourceSnapshot?.datasetId === dataset?.id)?.sourceSnapshot
      ?.versionId ?? dataset?.currentVersionId;
  const source = useMemo(
    () => (dataset ? { ...dataset, currentVersionId: versionId } : null),
    [dataset, versionId]
  );
  const [loaded, setLoaded] = useState(null);
  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    loadDatasetTable(source).then(
      table => {
        if (!cancelled) setLoaded({ source, table });
      },
      () => {
        if (!cancelled) setLoaded({ source, table: null });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [source]);
  const submission = useMemo(() => {
    if (!source || !savedDashboard || loaded?.source !== source) return null;
    return {
      id: 'draft-preview',
      report,
      savedDashboard,
      artifacts: createSubmissionArtifacts({
        mission,
        student,
        professorName,
        dataset: source,
        missionState,
        analysisState,
        savedDashboard,
        sourceTable: loaded.table,
      }),
    };
  }, [
    source,
    loaded,
    mission,
    student,
    professorName,
    missionState,
    analysisState,
    savedDashboard,
    report,
  ]);
  if (!source || !savedDashboard)
    return (
      <p role="status" className="p-8 text-center text-sm text-muted">
        {!source
          ? '선택한 데이터셋의 정보를 확인할 수 없습니다. 데이터 선택 단계에서 다시 확인해 주세요.'
          : '저장된 대시보드가 없습니다. 시각화 및 보고서 작성 단계에서 먼저 저장해 주세요.'}
      </p>
    );
  if (!submission)
    return (
      <p role="status" className="p-8 text-center text-sm text-muted">
        미리보기를 준비하고 있습니다.
      </p>
    );
  return (
    <div
      role="region"
      aria-label="최종 결과물 미리보기"
      tabIndex={0}
      className="min-h-0 min-w-0 flex-1 space-y-14 overflow-y-auto overscroll-contain px-2 pt-8 pb-10 [scrollbar-gutter:stable] focus-visible:outline-2 focus-visible:outline-primary sm:px-4"
    >
      {submissionArtifactSections.map(item => (
        <SubmissionArtifactContent
          key={item.id}
          section={item.id}
          submission={submission}
          mission={mission}
          showHeading
        />
      ))}
    </div>
  );
}
