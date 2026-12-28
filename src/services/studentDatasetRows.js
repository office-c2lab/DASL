import {
  getStudentDatasetRows,
  getStudentDatasetPreview,
  getStudentDatasetShape,
} from '../api/studentMissionApi';
import { normalizeDatasetTable } from './profiling/table';
import { subtle } from './cryptoCompat';
import { cacheStudentApiDatasetSource } from './studentApiCatalog';

export const studentDatasetRowsKey = (studentId, datasetId) => [
  'student-missions',
  studentId,
  'rows',
  datasetId,
];

export function studentDatasetRowsQuery(studentId, datasetId) {
  return {
    queryKey: studentDatasetRowsKey(studentId, datasetId),
    staleTime: Infinity,
    gcTime: Infinity,
    structuralSharing: false,
    queryFn: async ({ signal }) => {
      const [preview, shape] = await Promise.all([
        getStudentDatasetPreview(datasetId, { signal }),
        getStudentDatasetShape(datasetId, { signal }),
      ]);
      if (!Array.isArray(preview.columns) || preview.columns.length !== shape.column_count)
        throw new Error('데이터셋의 컬럼 정보를 확인할 수 없습니다. 다시 불러와 주세요.');
      const rows = [];
      let offset = 0;
      while (offset !== null) {
        const page = await getStudentDatasetRows(datasetId, { offset, limit: 1000, signal });
        if (
          !Array.isArray(page.rows) ||
          page.rows.some(row => !Array.isArray(row) || row.length !== preview.columns.length)
        )
          throw new Error('데이터셋의 행 형식이 올바르지 않습니다. 다시 불러와 주세요.');
        for (const row of page.rows) rows.push(row);
        if (rows.length > shape.row_count)
          throw new Error('조회 중 데이터셋이 변경되었습니다. 다시 불러와 주세요.');
        const next = page.next_offset;
        if (next !== null && (!Number.isSafeInteger(next) || next <= offset || !page.rows.length))
          throw new Error('데이터셋의 다음 행을 확인할 수 없습니다. 다시 불러와 주세요.');
        offset = next;
      }
      if (rows.length !== shape.row_count)
        throw new Error('전체 행을 불러오지 못했습니다. 다시 불러와 주세요.');
      const table = [preview.columns, ...rows];
      const normalized = normalizeDatasetTable(table);
      const digest = new Uint8Array(
        await subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(table)))
      );
      const fingerprint = Array.from(digest, value => value.toString(16).padStart(2, '0')).join('');
      signal.throwIfAborted();
      const sourceId = `student-rows:${datasetId}:${fingerprint}`;
      const version = {
        id: sourceId,
        fileAssetId: sourceId,
        columns: normalized.columns,
        rowCount: normalized.rows.length,
        columnCount: normalized.columns.length,
      };
      cacheStudentApiDatasetSource(studentId, datasetId, version);
      return { table, version };
    },
  };
}
