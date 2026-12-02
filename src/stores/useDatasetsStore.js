import { create } from 'zustand';
import { useAuthStore } from './useAuthStore';
import { canManageDataset, getDatasetActor } from '../pages/admin/datasets/datasetAccess';
import { getMockDatasetMissions } from '../pages/admin/datasets/datasetMockMissions';
import {
  normalizeDatasetInstitutions,
  resolveInstitutionName,
} from '../pages/admin/datasets/datasetInstitutions';
import {
  initialDatasets,
  exampleDatasetOwners,
  getDatasetScope,
  makeVersion,
  normalizeDataset,
  formatVersion,
} from '../pages/admin/datasets/datasetData';

const storageKey = 'dasl.datasets';
const storageVersion = 3;
function readDatasets() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    const hasSavedDatasets = Array.isArray(saved?.state?.datasets);
    const needsMigration = hasSavedDatasets && (saved.version ?? 0) < storageVersion;
    const datasets = normalizeDatasetInstitutions(
      (hasSavedDatasets ? saved.state.datasets : initialDatasets).map(dataset => {
        let updated = dataset;
        if (hasSavedDatasets && (saved.version ?? 0) < 1 && !dataset.missions?.length) {
          updated = { ...updated, missions: getMockDatasetMissions(dataset.id) };
        }
        if (
          hasSavedDatasets &&
          (saved.version ?? 0) < 2 &&
          !dataset.ownerRole &&
          !dataset.ownerAccount &&
          exampleDatasetOwners[dataset.id]
        ) {
          updated = { ...updated, ...exampleDatasetOwners[dataset.id] };
        }
        return normalizeDataset(updated);
      })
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
  function requireManage(id) {
    const dataset = get().datasets.find(item => item.id === id);
    if (!dataset) throw new Error('데이터셋을 찾을 수 없습니다.');
    if (!canManageDataset(dataset, getDatasetActor(useAuthStore.getState()))) {
      throw new Error('본인 데이터셋만 변경할 수 있습니다.');
    }
    return dataset;
  }
  return {
    datasets: readDatasets(),
    addDataset: dataset => {
      const actor = getDatasetActor(useAuthStore.getState());
      if (!['admin', 'professor'].includes(actor.role) || !actor.account)
        throw new Error('로그인 정보를 확인해 주세요.');
      if (!dataset.id || get().datasets.some(item => item.id === dataset.id))
        throw new Error('이미 등록된 데이터셋입니다.');
      const owned = normalizeDataset({
        ...dataset,
        source: resolveInstitutionName(dataset.source, get().datasets),
        scope: getDatasetScope(actor.role),
        ownerRole: actor.role,
        ownerAccount: actor.account,
        registeredBy: actor.account,
        registeredAccount: actor.account,
      });
      if (!owned.source) throw new Error('출처 기관을 입력해 주세요.');
      commit(items => [owned, ...items]);
    },
    updateDataset: changes => {
      requireManage(changes.id);
      const editable = Object.fromEntries(
        ['name', 'category', 'type', 'source', 'sourceUrl', 'description', 'active']
          .filter(key => Object.hasOwn(changes, key))
          .map(key => [key, changes[key]])
      );
      if (Object.hasOwn(editable, 'source')) {
        editable.source = resolveInstitutionName(editable.source, get().datasets);
        if (!editable.source) throw new Error('출처 기관을 입력해 주세요.');
      }
      commit(items =>
        items.map(item =>
          item.id === changes.id ? normalizeDataset({ ...item, ...editable }) : item
        )
      );
    },
    toggleDataset: id => {
      requireManage(id);
      return commit(items =>
        items.map(item => (item.id === id ? { ...item, active: !item.active } : item))
      );
    },
    deleteDataset: id => {
      requireManage(id);
      return commit(items => {
        const dataset = items.find(item => item.id === id);
        if (dataset?.missions.length)
          throw new Error('사용 중인 미션의 연결을 해제한 후 삭제해 주세요.');
        return items.filter(item => item.id !== id);
      });
    },
    addVersion: (id, fileData, note) => {
      requireManage(id);
      const actor = getDatasetActor(useAuthStore.getState()).account;
      return commit(items =>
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
      );
    },
    restoreVersion: (id, versionId) => {
      requireManage(id);
      const actor = getDatasetActor(useAuthStore.getState()).account;
      return commit(items =>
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
      );
    },
  };
});
