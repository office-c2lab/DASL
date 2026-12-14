import { v4 as uuidv4 } from "uuid";
export function replaceDatasetFile(
  dataset,
  fileData,
  {
    actor,
    expectedCurrentVersionId,
    id = uuidv4(),
    createdAt = new Date().toISOString(),
  } = {}
) {
  if (!fileData) return dataset;
  if (
    expectedCurrentVersionId !== undefined &&
    expectedCurrentVersionId !== dataset.currentVersionId
  )
    throw new Error('데이터 파일이 변경되었습니다. 최신 정보를 확인한 후 다시 저장해 주세요.');
  if (
    !actor ||
    !fileData.fileAssetId ||
    !fileData.fileName ||
    !Array.isArray(fileData.columns) ||
    !fileData.columns.length ||
    !Number.isInteger(fileData.rowCount) ||
    fileData.rowCount < 0 ||
    fileData.columnCount !== fileData.columns.length ||
    !Array.isArray(fileData.preview) ||
    !Array.isArray(fileData.profiles)
  )
    throw new Error('변경할 파일을 선택하고 검증을 완료해 주세요.');
  const number = Math.max(0, ...(dataset.versions ?? []).map(item => Number(item.number) || 0)) + 1;
  const current = {
    ...structuredClone(fileData),
    id,
    number,
    version: `${number}.0`,
    createdAt,
    createdBy: actor,
    note: '원본 파일 변경',
  };
  return {
    ...dataset,
    fileFormat: current.fileFormat,
    fileSize: current.fileSize,
    rowCount: current.rowCount,
    columnCount: current.columnCount,
    version: current.version,
    currentVersionId: current.id,
    versions: [...(dataset.versions ?? []), current],
  };
}
