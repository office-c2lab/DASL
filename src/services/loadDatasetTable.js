import { subtle } from './cryptoCompat.js';
import { readMockArtifact } from './mockBackupDatabase.js';
import { parseDatasetFile } from '../pages/admin/datasets/datasetFile.js';
import { studentSourcePendingMessage } from '../pages/student/missions/shared/studentApiData.js';

export async function loadDatasetTable(dataset, { readFile = readMockArtifact } = {}) {
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  if (dataset.remote) {
    if (!version) throw new Error(studentSourcePendingMessage);
    const [{ queryClient }, { studentDatasetRowsQuery }, { useAuthStore }] = await Promise.all([
      import('../lib/queryClient'),
      import('./studentDatasetRows'),
      import('../stores/useAuthStore'),
    ]);
    const auth = useAuthStore.getState();
    if (!auth.isLoggedIn || auth.role !== 'student' || !auth.profile.userId)
      throw new Error('학생 로그인 정보를 확인해 주세요.');
    const source = await queryClient.ensureQueryData(
      studentDatasetRowsQuery(auth.profile.userId, dataset.id)
    );
    if (source.version.id !== version.id)
      throw new Error('원본 데이터가 변경되었습니다. 데이터 선택 단계에서 다시 불러와 주세요.');
    return source.table;
  }
  if (!version?.fileAssetId)
    throw new Error('등록된 원본 파일이 없습니다. 담당 교수자에게 확인해 주세요.');
  const artifact = await readFile('files', version.fileAssetId);
  if (!artifact?.blob)
    throw new Error('원본 파일을 찾을 수 없습니다. 담당 교수자에게 확인해 주세요.');
  if (artifact.checksum) {
    const hash = [
      ...new Uint8Array(await subtle.digest('SHA-256', await artifact.blob.arrayBuffer())),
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
