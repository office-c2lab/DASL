import { profilingText } from './profilingTypes.js';

export function normalizeDatasetTable(table) {
  if (!table.length) throw new Error('파일에 데이터가 없습니다.');
  const width = table.reduce((max, row) => Math.max(max, row.length), 0);
  if (!width || width > 200) throw new Error('열은 1개 이상 200개 이하로 구성해 주세요.');
  const columns = table[0].map(value => String(value ?? '').trim());
  if (
    columns.length !== width ||
    columns.some(value => !value) ||
    new Set(columns).size !== columns.length
  ) {
    throw new Error('첫 행에 비어 있지 않은 고유한 열 이름을 입력해 주세요.');
  }
  const rows = table.slice(1).filter(row => row.some(value => profilingText(value) !== ''));
  if (!rows.length) throw new Error('열 이름 아래에 한 행 이상의 데이터를 입력해 주세요.');
  if (rows.some(row => row.length > width)) throw new Error('열 개수가 일치하지 않습니다.');
  return { columns, rows };
}
