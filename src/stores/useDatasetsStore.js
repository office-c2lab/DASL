import { create } from 'zustand';
import { getMockDatasetMissions } from '../pages/admin/datasets/datasetMockMissions';
import {
  initialDatasets,
  makeVersion,
  normalizeDataset,
  formatVersion,
} from '../pages/admin/datasets/datasetData';

const storageKey = 'dasl.datasets';
const storageVersion = 1;
function readDatasets() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    const hasSavedDatasets = Array.isArray(saved?.state?.datasets);
    const needsMigration = hasSavedDatasets && (saved.version ?? 0) < storageVersion;
    const datasets = (hasSavedDatasets ? saved.state.datasets : initialDatasets).map(dataset =>
      normalizeDataset(
        needsMigration && !dataset.missions?.length
          ? { ...dataset, missions: getMockDatasetMissions(dataset.id) }
          : dataset
      )
    );
    if (needsMigration) {
      try {
        sessionStorage.setItem(
          storageKey,
          JSON.stringify({ state: { datasets }, version: storageVersion })
        );
      } catch {
        /* Retain loaded records when migration cannot be persisted. */
      }
    }
    return datasets;
  } catch {
    return initialDatasets.map(normalizeDataset);
  }
}

export const useDatasetsStore = create((set, get) => {
  function commit(transform) {
    const datasets = transform(get().datasets);
    try {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({ state: { datasets }, version: storageVersion })
      );
    } catch {
      throw new Error('데이터를 저장할 수 없습니다. 브라우저 저장 공간을 확인해 주세요.');
    }
    set({ datasets });
  }
  return {
    datasets: readDatasets(),
    addDataset: dataset => commit(items => [normalizeDataset(dataset), ...items]),
    updateDataset: dataset =>
      commit(items =>
        items.map(item =>
          item.id === dataset.id
            ? normalizeDataset({
                ...dataset,
                createdAt: item.createdAt,
                registeredBy: item.registeredBy,
              })
            : item
        )
      ),
    toggleDataset: id =>
      commit(items =>
        items.map(item => (item.id === id ? { ...item, active: !item.active } : item))
      ),
    deleteDataset: id =>
      commit(items => {
        const dataset = items.find(item => item.id === id);
        if (dataset?.missions.length)
          throw new Error('사용 중인 미션의 연결을 해제한 후 삭제해 주세요.');
        return items.filter(item => item.id !== id);
      }),
    addVersion: (id, fileData, actor, note) =>
      commit(items =>
        items.map(dataset => {
          if (dataset.id !== id) return dataset;
          const version = makeVersion(fileData, dataset.versions, actor, note);
          return {
            ...dataset,
            fileFormat: version.fileFormat,
            fileSize: version.fileSize,
            rowCount: version.rowCount,
            columnCount: version.columnCount,
            version: version.version,
            currentVersionId: version.id,
            versions: [...dataset.versions, version],
          };
        })
      ),
    restoreVersion: (id, versionId, actor) =>
      commit(items =>
        items.map(dataset => {
          if (dataset.id !== id) return dataset;
          const source = dataset.versions.find(version => version.id === versionId);
          if (!source) throw new Error('선택한 버전을 찾을 수 없습니다.');
          const version = {
            ...makeVersion(source, dataset.versions, actor, `${formatVersion(source)}에서 복원`),
            restoredFrom: source.id,
          };
          return {
            ...dataset,
            fileFormat: version.fileFormat,
            fileSize: version.fileSize,
            rowCount: version.rowCount,
            columnCount: version.columnCount,
            version: version.version,
            currentVersionId: version.id,
            versions: [...dataset.versions, version],
          };
        })
      ),
  };
});
