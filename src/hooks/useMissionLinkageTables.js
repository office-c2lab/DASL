import { getCurrentGovernanceReview } from '../pages/student/missions/governance/missionGovernance';
import { useEffect, useState } from 'react';
import { loadDatasetTable } from '../services/loadDatasetTable';
import { normalizeDatasetTable } from '../services/profiling/table';
import { useStudentMissionStore } from '../stores/useStudentMissionStore';
import { getMissionDatasetKey } from '../pages/student/missions/profiling/missionProfiling';
import {
  getCurrentPreprocessingSession,
  replayPreprocessing,
} from '../pages/student/missions/preprocessing/missionPreprocessing';
import { getLinkageDatasetReadiness } from '../pages/student/missions/linkage/missionLinkage';
import { getLinkageSourceSignature } from '../pages/student/missions/linkage/missionLinkageState';
import { getProvidedLinkageReference } from '../pages/student/missions/linkage/missionLinkageReferences';

export default function useMissionLinkageTables(datasets, studentId, missionId) {
  const state = useStudentMissionStore();
  const inputsJson = JSON.stringify(
    datasets.map(dataset => ({
      dataset: {
        id: dataset.id,
        name: dataset.name,
        dataUnit: dataset.dataUnit,
        origin: dataset.origin,
        active: dataset.active,
        missionId: dataset.missionId,
        ownerRole: dataset.ownerRole,
        ownerStudentId: dataset.ownerStudentId,
        provenance: dataset.provenance
          ? { privacyVersion: dataset.provenance.privacyVersion }
          : undefined,
        currentVersionId: dataset.currentVersionId,
        versions: dataset.versions
          .filter(version => version.id === dataset.currentVersionId)
          .map(
            ({
              id,
              fileAssetId,
              fileName,
              columns,
              rowCount,
              storage,
              tableData,
              columnTypes,
            }) => ({
              id,
              fileAssetId,
              fileName,
              columns,
              rowCount,
              storage,
              tableData,
              columnTypes,
            })
          ),
      },
      classifications:
        getProvidedLinkageReference(dataset, missionId)?.classifications ??
        getCurrentGovernanceReview(
          dataset,
          state.governanceReviews?.[getMissionDatasetKey(studentId, missionId, dataset.id)]
        )?.classifications ??
        {},
      fingerprint: getLinkageDatasetReadiness(dataset, studentId, missionId, state).fingerprint,
      operations: getProvidedLinkageReference(dataset, missionId)
        ? []
        : getCurrentPreprocessingSession(
            dataset,
            getMissionDatasetKey(studentId, missionId, dataset.id),
            state
          )?.operations,
    }))
  );
  const [resource, setResource] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    const descriptors = JSON.parse(inputsJson);
    Promise.all(
      descriptors.map(async ({ dataset, fingerprint, operations, classifications }) => {
        if (!fingerprint || !operations)
          throw new Error('전처리가 완료된 데이터셋을 다시 선택해 주세요.');
        const raw = normalizeDatasetTable(await loadDatasetTable(dataset));
        const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
        if (
          raw.rows.length !== version.rowCount ||
          raw.columns.length !== version.columns.length ||
          raw.columns.some((column, index) => column !== version.columns[index])
        )
          throw new Error(`${dataset.name}: 원본 파일과 버전 정보가 일치하지 않습니다.`);
        return {
          ...replayPreprocessing(raw.columns, raw.rows, operations),
          ...(dataset.origin === 'student-linkage' ? { columnTypes: version.columnTypes } : {}),
          original: raw,
          classifications,
          dataUnit: dataset.dataUnit,
          id: dataset.id,
          name: dataset.name,
          versionId: version.id,
          fileAssetId: version.fileAssetId,
          fingerprint,
          preprocessingOperations: operations,
        };
      })
    )
      .then(inputs => {
        if (active) setResource({ inputsJson, inputs, error: '' });
      })
      .catch(error => {
        if (active) setResource({ inputsJson, inputs: [], error: error.message });
      });
    return () => {
      active = false;
    };
  }, [inputsJson, attempt]);
  const current = resource?.inputsJson === inputsJson ? resource : null;
  return {
    inputs: current?.inputs ?? [],
    loading: !current,
    error: current?.error ?? '',
    sourceId: current ? getLinkageSourceSignature(current.inputs) : '',
    retry: () => {
      setResource(null);
      setAttempt(value => value + 1);
    },
  };
}
