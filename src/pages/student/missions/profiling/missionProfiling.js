import { normalizeDatasetTable } from '../../../../services/profiling/table.js';
import { profileDatasetColumns } from '../../../../services/profiling/engine.js';
export { profilingChecks } from '../../../../services/profiling/engine.js';

export function getMissionDatasetKey(studentId, missionId, datasetId) {
  return JSON.stringify([studentId, missionId, datasetId]);
}

export function runMissionProfiling(dataset, columnNames, checks, table) {
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  if (!version || !Array.isArray(table))
    throw new Error('분석할 원본 데이터를 불러오지 못했습니다.');
  const { columns: allColumns, rows } = normalizeDatasetTable(table);
  if (
    allColumns.length !== version.columns.length ||
    allColumns.some((name, index) => name !== version.columns[index]) ||
    rows.length !== version.rowCount
  )
    throw new Error(
      '원본 파일과 등록된 데이터 정보가 일치하지 않습니다. 담당 교수자에게 확인해 주세요.'
    );
  return {
    ...profileDatasetColumns({ columns: allColumns, rows }, columnNames, checks),
    versionId: version.id,
    fileAssetId: version.fileAssetId,
  };
}
