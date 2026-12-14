import { subtle } from './cryptoCompat.js';
import { v4 as uuidv4 } from "uuid";
let opening;
function database() {
  if (!opening)
    opening = new Promise((resolve, reject) => {
      const request = indexedDB.open('dasl.mock-backups', 1);
      request.onupgradeneeded = () => {
        for (const name of ['files', 'snapshots'])
          if (!request.result.objectStoreNames.contains(name))
            request.result.createObjectStore(name, { keyPath: 'id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(new Error('백업 저장소를 열 수 없습니다. 브라우저 저장 공간을 확인해 주세요.'));
      request.onblocked = () => reject(new Error('다른 탭의 작업이 끝난 후 다시 시도해 주세요.'));
    }).catch(error => {
      opening = undefined;
      throw error;
    });
  return opening;
}

export async function readMockArtifact(store, id) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const request = tx.objectStore(store).get(id);
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(new Error('저장된 백업 데이터를 읽을 수 없습니다.'));
  });
}

export async function writeMockArtifacts(store, values) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    for (const value of values) tx.objectStore(store).put(value);
    tx.oncomplete = resolve;
    tx.onerror = () =>
      reject(new Error('백업 파일을 저장할 수 없습니다. 브라우저 저장 공간을 확인해 주세요.'));
    tx.onabort = () => reject(new Error('백업 파일 저장이 취소되었습니다.'));
  });
}

export async function deleteMockArtifact(store, id) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(id);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(new Error('백업 파일을 삭제할 수 없습니다.'));
  });
}

export async function storeDatasetFile(file) {
  const id = uuidv4();
  const checksum = [
    ...new Uint8Array(await subtle.digest('SHA-256', await file.arrayBuffer())),
  ]
    .map(value => value.toString(16).padStart(2, '0'))
    .join('');
  await writeMockArtifacts('files', [
    { id, name: file.name, blob: file, type: file.type, checksum },
  ]);
  return id;
}
