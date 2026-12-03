import { useEffect, useState } from 'react';
import { loadDatasetTable } from '../services/loadDatasetTable';
import { normalizeDatasetTable } from '../pages/admin/datasets/datasetFile';

export default function useDatasetTable(dataset) {
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  const sourceKey = JSON.stringify([dataset.id, version?.id, version?.fileAssetId]);
  const [resource, setResource] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loadDatasetTable(dataset)
      .then(table => {
        const normalized = normalizeDatasetTable(table);
        if (active) setResource({ sourceKey, table, ...normalized, error: '' });
      })
      .catch(error => {
        if (active) setResource({ sourceKey, table: null, error: error.message });
      });
    return () => {
      active = false;
    };
  }, [dataset, sourceKey, attempt]);

  const current = resource?.sourceKey === sourceKey ? resource : null;
  return {
    table: current?.table ?? null,
    columns: current?.columns ?? [],
    rows: current?.rows ?? [],
    loading: !current || (!current.table && !current.error),
    error: current?.error ?? '',
    retry: () => {
      setResource(null);
      setAttempt(value => value + 1);
    },
  };
}
