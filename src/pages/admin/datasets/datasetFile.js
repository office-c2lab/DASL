import { normalizeDatasetTable } from '../../../services/profiling/table.js';
import { profileDatasetColumns } from '../../../services/profiling/engine.js';
import { profilingText } from '../../../services/profiling/profilingTypes.js';
export { normalizeDatasetTable } from '../../../services/profiling/table.js';
import { storeDatasetFile } from '../../../services/mockBackupDatabase.js';

const PREVIEW_ROWS = 50;
const MAX_FILE_SIZE = 100 * 1024 * 1024;

export function profileTable(table) {
  const normalized = normalizeDatasetTable(table);
  const result = profileDatasetColumns(normalized);
  return {
    analysisVersion: result.analysisVersion,
    columns: normalized.columns,
    rowCount: normalized.rows.length,
    columnCount: normalized.columns.length,
    duplicateRows:
      normalized.rows.length -
      new Set(
        normalized.rows.map(row =>
          JSON.stringify(normalized.columns.map((_, index) => profilingText(row[index])))
        )
      ).size,
    profiles: result.profiles.map(profile => ({
      ...profile,
      distributionSummary: profile.distribution,
      distribution: profile.distribution?.data ?? [],
      min: profile.statistics?.min ?? null,
      max: profile.statistics?.max ?? null,
      mean: profile.statistics?.mean ?? null,
    })),
    preview: normalized.rows
      .slice(0, PREVIEW_ROWS)
      .map(row => normalized.columns.map((_, index) => profilingText(row[index]).slice(0, 500))),
  };
}

export async function parseDatasetFile(file) {
  if (!file) throw new Error('데이터 파일을 선택해 주세요.');
  const extension = file.name.split('.').pop().toLowerCase();
  if (!['csv', 'xlsx', 'xls'].includes(extension))
    throw new Error('CSV, XLSX 또는 XLS 파일을 선택해 주세요.');
  if (file.size > MAX_FILE_SIZE) throw new Error('100MB 이하의 파일을 선택해 주세요.');
  let table;
  if (extension === 'csv') {
    const { default: Papa } = await import('papaparse');
    const text = await file.text();
    if (text.includes('\0')) throw new Error('텍스트 형식의 CSV 파일을 선택해 주세요.');
    const result = Papa.parse(text, { skipEmptyLines: 'greedy' });
    if (result.errors.some(error => error.code !== 'UndetectableDelimiter'))
      throw new Error('CSV 파일의 구분자나 따옴표 형식을 확인해 주세요.');
    table = result.data;
    const width = table[0]?.length;
    if (table.some(row => row.length !== width))
      throw new Error('CSV 파일의 행별 열 개수가 일치하지 않습니다.');
  } else {
    const { read, utils } = await import('xlsx');
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const signature = extension === 'xlsx' ? [0x50, 0x4b, 0x03, 0x04] : [0xd0, 0xcf, 0x11, 0xe0];
      if (!signature.every((value, index) => bytes[index] === value))
        throw new Error('파일 형식 불일치');
      const workbook = read(bytes, { type: 'array', cellDates: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) throw new Error('빈 통합 문서');
      table = utils.sheet_to_json(sheet, { header: 1, defval: null, blankrows: false, raw: true });
    } catch {
      throw new Error('엑셀 파일을 읽을 수 없습니다. 파일 형식을 확인해 주세요.');
    }
  }
  return table;
}

export async function readDatasetFile(file) {
  const table = await parseDatasetFile(file);
  return {
    ...profileTable(table),
    fileName: file.name,
    fileSize: file.size,
    fileFormat: file.name.split('.').pop().toUpperCase(),
    fileAssetId: await storeDatasetFile(file),
  };
}
