import { useEffect, useMemo, useState } from 'react';
import { loadDatasetTable } from '../../../../services/loadDatasetTable';
import { createSubmissionArtifacts } from './submissionArtifacts';
import MissionSubmissionResult from './MissionSubmissionResult';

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
  if (!submission)
    return (
      <p role="status" className="p-8 text-center text-sm text-muted">
        미리보기를 준비하고 있습니다.
      </p>
    );
  return (
    <MissionSubmissionResult
      mission={mission}
      submission={submission}
      showSubmittedAt={false}
      preview
    />
  );
}
