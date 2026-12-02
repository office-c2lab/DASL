const PREVIEW_ROWS = 50;
const MAX_FILE_SIZE = 20 * 1024 * 1024;

function isEmpty(value) {
  return value === null || value === undefined || String(value).trim() === '';
}

function cellType(value) {
  if (typeof value === 'number') return '숫자';
  if (typeof value === 'boolean') return '논리';
  if (value instanceof Date) return '날짜';
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(String(value).trim())) return '숫자';
  return '문자';
}

export function profileTable(table) {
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
  const rows = table.slice(1).filter(row => row.some(value => !isEmpty(value)));
  if (!rows.length) throw new Error('열 이름 아래에 한 행 이상의 데이터를 입력해 주세요.');
  if (rows.some(row => row.length > width)) throw new Error('열 개수가 일치하지 않습니다.');
  const profiles = columns.map((name, index) => {
    const values = rows.map(row => row[index]);
    const filled = values.filter(value => !isEmpty(value));
    const types = new Set(filled.map(cellType));
    const numeric = filled.filter(value => cellType(value) === '숫자').map(Number);
    const type = types.size === 1 ? [...types][0] : types.size ? '혼합' : '값 없음';
    return {
      name,
      type,
      missing: values.length - filled.length,
      unique: new Set(
        filled.map(value => (value instanceof Date ? value.toISOString() : String(value)))
      ).size,
      min: type === '숫자' ? numeric.reduce((a, b) => Math.min(a, b), Infinity) : null,
      max: type === '숫자' ? numeric.reduce((a, b) => Math.max(a, b), -Infinity) : null,
      mean: type === '숫자' ? numeric.reduce((a, b) => a + b, 0) / numeric.length : null,
    };
  });
  return {
    columns,
    rowCount: rows.length,
    columnCount: columns.length,
    profiles,
    preview: rows.slice(0, PREVIEW_ROWS).map(row =>
      columns.map((_, index) => {
        const value = row[index];
        return value instanceof Date ? value.toISOString() : String(value ?? '').slice(0, 500);
      })
    ),
  };
}

export async function readDatasetFile(file) {
  if (!file) throw new Error('데이터 파일을 선택해 주세요.');
  const extension = file.name.split('.').pop().toLowerCase();
  if (!['csv', 'xlsx', 'xls'].includes(extension))
    throw new Error('CSV, XLSX 또는 XLS 파일을 선택해 주세요.');
  if (file.size > MAX_FILE_SIZE) throw new Error('20MB 이하의 파일을 선택해 주세요.');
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
  return {
    ...profileTable(table),
    fileName: file.name,
    fileSize: file.size,
    fileFormat: extension.toUpperCase(),
  };
}
