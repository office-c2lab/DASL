import { readMockArtifact } from './mockBackupDatabase.js';
import { parseDatasetFile } from '../pages/admin/datasets/datasetFile.js';
import { getProvidedLinkageReference } from '../pages/student/missions/linkage/missionLinkageReferences.js';
import {
  isStudentGeneratedDataset,
  getStudentGeneratedDatasetTable,
} from '../pages/student/missions/dataset/studentGeneratedDatasets.js';

export async function loadDatasetTable(dataset, { readFile = readMockArtifact } = {}) {
  if (dataset.origin === 'linkage-reference') {
    const reference = getProvidedLinkageReference(dataset);
    if (!reference) throw new Error('연계용 데이터셋의 저장 내용을 확인할 수 없습니다.');
    const version = reference.versions[0];
    return structuredClone([version.columns, ...version.tableData]);
  }
  if (isStudentGeneratedDataset(dataset)) return getStudentGeneratedDatasetTable(dataset);
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  if (!version?.fileAssetId)
    throw new Error('등록된 원본 파일이 없습니다. 담당 교수자에게 확인해 주세요.');
  const artifact = await readFile('files', version.fileAssetId);
  if (!artifact?.blob)
    throw new Error('원본 파일을 찾을 수 없습니다. 담당 교수자에게 확인해 주세요.');
  if (artifact.checksum) {
    const hash = [
      ...new Uint8Array(await crypto.subtle.digest('SHA-256', await artifact.blob.arrayBuffer())),
    ]
      .map(value => value.toString(16).padStart(2, '0'))
      .join('');
    if (hash !== artifact.checksum)
      throw new Error('원본 파일 무결성을 확인할 수 없습니다. 담당 교수자에게 확인해 주세요.');
  }
  const file = new File([artifact.blob], version.fileName || artifact.name, {
    type: artifact.type || artifact.blob.type,
  });
  return parseDatasetFile(file);
}
