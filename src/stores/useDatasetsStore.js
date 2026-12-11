import { create } from 'zustand';
import { useAuthStore } from './useAuthStore';
import { canManageDataset, getDatasetActor } from '../pages/admin/datasets/datasetAccess';
import {
  getMockDomain,
  mutateMockDomain,
  subscribeMockDomain,
} from '../services/mockDataRepository';
import { resolveInstitutionName } from '../pages/admin/datasets/datasetInstitutions';
import { normalizeDatasetSecurity } from '../pages/admin/datasets/datasetSecurity';
import { assertDatasetPurpose, getDatasetPurpose } from '../pages/admin/datasets/datasetPurpose';
import {
  getDatasetScope,
  makeVersion,
  normalizeDataset,
  formatVersion,
} from '../pages/admin/datasets/datasetData';

export const useDatasetsStore = create((_, get) => {
  function commit(transform) {
    mutateMockDomain(data => ({ ...data, datasets: transform(data.datasets) }));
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
    datasets: getMockDomain().datasets,
    addDataset: dataset => {
      assertDatasetPurpose(getDatasetPurpose(dataset));
      const actor = getDatasetActor(useAuthStore.getState());
      if (!['admin', 'professor'].includes(actor.role) || !actor.account)
        throw new Error('로그인 정보를 확인해 주세요.');
      if (!dataset.id || get().datasets.some(item => item.id === dataset.id))
        throw new Error('이미 등록된 데이터셋입니다.');
      const owned = normalizeDataset({
        ...dataset,
        ...normalizeDatasetSecurity(dataset),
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
      const dataset = requireManage(changes.id);
      if (Object.hasOwn(changes, 'purpose') && changes.purpose !== getDatasetPurpose(dataset))
        throw new Error('데이터셋 용도는 변경할 수 없습니다.');
      const editable = Object.fromEntries(
        [
          'name',
          'category',
          'type',
          'source',
          'sourceUrl',
          'description',
          'active',
          'rawDownloadPolicy',
          'resultUsePolicy',
          'usageRestrictions',
        ]
          .filter(key => Object.hasOwn(changes, key))
          .map(key => [key, changes[key]])
      );
      if (
        ['rawDownloadPolicy', 'resultUsePolicy', 'usageRestrictions'].some(key =>
          Object.hasOwn(changes, key)
        )
      ) {
        Object.assign(
          editable,
          normalizeDatasetSecurity({ ...requireManage(changes.id), ...editable })
        );
      }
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

subscribeMockDomain(data => useDatasetsStore.setState({ datasets: data.datasets }));
