import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSubmissionPdfSections,
  paginatePdfSections,
  splitPdfText,
  PDF_EXAMPLE_ROWS,
} from '../src/pages/student/missions/submission/submissionPdfModel.js';

function fixture() {
  const columns = Array.from({ length: 29 }, (_, index) => `컬럼 ${index}`);
  const run = {
    id: 'analysis',
    analysisType: 'basic',
    resultName: '지역별 합계',
    result: {
      columns: ['지역', '합계'],
      rows: Array.from({ length: 90 }, (_, index) => [`지역 ${index}`, index]),
    },
  };
  return {
    id: 'submission',
    submittedAt: '2026-12-14T11:30:00Z',
    report: {
      interpretation: '해석 내용을 보존합니다. '.repeat(200),
      implications: '지역별 차이가 있습니다.',
      sharingDecision: 'public',
      sharingReason: '지역 단위 집계입니다.',
    },
    artifacts: {
      dataset: { columns },
      governance: { decision: { rationale: '공개된 집계 자료' } },
      qualityIssues: [],
      preprocessing: { history: Array.from({ length: 13 }, (_, index) => ({ id: index })) },
      analysisRuns: [run],
    },
    savedDashboard: {
      dashboard: {
        widgets: [
          { id: 'bar', type: 'bar', runId: run.id },
          { id: 'table', type: 'table', runId: run.id },
        ],
      },
      runs: [run],
    },
  };
}

test('PDF document keeps selected artifacts in order and preserves every quality column and preprocessing record', () => {
  const source = fixture();
  const original = structuredClone(source);
  const sections = buildSubmissionPdfSections(source, ['report', 'quality', 'execution']);
  assert.deepEqual(
    sections.map(section => [section.id, section.number]),
    [
      ['quality', 1],
      ['execution', 2],
      ['report', 4],
    ]
  );
  const qualityColumns = sections[0].blocks
    .filter(block => block.kind === 'quality-columns')
    .flatMap(block => block.columns);
  assert.deepEqual(qualityColumns, source.artifacts.dataset.columns);
  assert.deepEqual(
    sections[1].blocks
      .filter(block => block.kind === 'preprocessing-table')
      .flatMap(block => block.history),
    source.artifacts.preprocessing.history
  );
  const examples = sections[1].blocks.filter(block => block.kind === 'analysis-example');
  assert.equal(examples.flatMap(block => block.rows).length, PDF_EXAMPLE_ROWS);
  assert.equal(examples.at(-1).totalRows, 90);
  assert.equal(examples.at(-1).exampleRows, PDF_EXAMPLE_ROWS);
  assert.equal(examples.at(-1).last, true);
  const reportText = sections[2].blocks
    .filter(block => block.kind === 'report-text' && block.number === 1)
    .map(block => block.text)
    .join('');
  assert.equal(reportText, source.report.interpretation);
  assert.deepEqual(source, original);
});

test('PDF pagination starts each artifact on a new page and continues long sections without losing blocks', () => {
  const sections = [
    {
      id: 'quality',
      blocks: [
        { key: 'a', height: 60 },
        { key: 'b', height: 50 },
        { key: 'c', height: 30 },
      ],
    },
    { id: 'report', blocks: [{ key: 'd', height: 20 }] },
  ];
  const pages = paginatePdfSections(sections, 100);
  assert.deepEqual(
    pages.map(page => [page.section.id, page.continued, page.blocks.map(block => block.key)]),
    [
      ['quality', false, ['a']],
      ['quality', true, ['b', 'c']],
      ['report', false, ['d']],
    ]
  );
  assert.ok(pages.every(page => page.blocks.reduce((sum, block) => sum + block.height, 0) <= 100));
  assert.throws(
    () => paginatePdfSections([{ id: 'oversize', blocks: [{ height: 101 }] }], 100),
    /초과/
  );
  assert.throws(() => paginatePdfSections(sections, 0), /크기/);
});

test('long Korean text and emoji survive paragraph splitting', () => {
  const text = '지역별 분석 결과입니다. 🧪 '.repeat(200);
  const blocks = splitPdfText(text, 81);
  assert.equal(blocks.join(''), text);
  assert.ok(blocks.every(block => Array.from(block).length <= 81));
  assert.throws(() => splitPdfText(text, 0), /문단/);
});

test('older submissions produce explicit missing-evidence pages rather than borrowing current data', () => {
  const source = fixture();
  delete source.artifacts;
  const sections = buildSubmissionPdfSections(source, ['quality', 'execution', 'report']);
  assert.equal(sections[0].blocks[0].kind, 'missing');
  assert.equal(sections[1].blocks[0].kind, 'missing');
  assert.ok(sections[2].blocks.some(block => block.kind === 'report-sharing'));
});
