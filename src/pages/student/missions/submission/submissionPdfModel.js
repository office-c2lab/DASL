import { getAnalysisResultTable } from '../analysis/missionAnalysisResultData.js';
import { submissionArtifactSections } from './submissionArtifacts.js';

export const PDF_EXAMPLE_ROWS = 8;
export const pdfSectionDescriptions = {
  quality: '제출 시점의 데이터 품질 검토 및 민감도 분류',
  execution: '전처리 작업과 저장된 분석 결과 요약',
  dashboard: '제출 당시 저장된 차트 및 시각화 결과',
  report: '학생이 작성한 분석 결과 해석 및 공유·반출 판단',
};
const chunks = (items, size) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size)
  );
export function splitPdfText(value, limit = 1100) {
  if (!Number.isInteger(limit) || limit < 1) throw new Error('PDF 문단 길이가 올바르지 않습니다.');
  if (!value) return ['작성된 내용이 없습니다.'];
  return String(value)
    .split(/\n\s*\n/)
    .flatMap(paragraph => {
      const result = [];
      let remaining = Array.from(paragraph);
      while (remaining.length > limit) {
        const searchStart = Math.floor(limit / 2);
        const whitespace = remaining
          .slice(searchStart, limit)
          .findLastIndex(character => /\s/.test(character));
        const boundary = whitespace >= 0 ? searchStart + whitespace + 1 : limit;
        result.push(remaining.slice(0, boundary).join(''));
        remaining = remaining.slice(boundary);
      }
      if (remaining.length) result.push(remaining.join(''));
      return result;
    });
}
const textBlocks = (kind, text, extra = {}) =>
  splitPdfText(text).map((content, index) => ({
    kind,
    text: content,
    continued: index > 0,
    ...extra,
  }));

export function buildSubmissionPdfSections(submission, selected) {
  const artifacts = submission.artifacts;
  const blocks = {
    quality: artifacts
      ? [
          { kind: 'mission' },
          { kind: 'quality-stats' },
          ...chunks(artifacts.dataset.columns, 12).map((columns, index) => ({
            kind: 'quality-columns',
            columns,
            continued: index > 0,
          })),
          ...textBlocks(
            'governance-reason',
            artifacts.governance?.decision?.rationale ||
              '제출 당시 판단 근거가 저장되지 않았습니다.'
          ),
          ...artifacts.qualityIssues
            .filter(issue => issue.notes)
            .flatMap(issue => textBlocks('quality-note', issue.notes)),
        ]
      : [
          {
            kind: 'missing',
            text: '이전 제출에는 데이터 품질 및 보안 검토 내역이 함께 저장되지 않았습니다.',
          },
        ],
    execution: artifacts
      ? [
          { kind: 'preprocessing-stats' },
          ...chunks(artifacts.preprocessing.history, 5).map((history, index) => ({
            kind: 'preprocessing-table',
            history,
            continued: index > 0,
          })),
          ...chunks(artifacts.analysisRuns, 5).map((runs, index) => ({
            kind: 'analysis-summary',
            runs,
            continued: index > 0,
          })),
          ...artifacts.analysisRuns.flatMap(run => {
            const result = getAnalysisResultTable(run);
            return chunks(result.rows.slice(0, PDF_EXAMPLE_ROWS), 4).map((rows, index, groups) => ({
              kind: 'analysis-example',
              run,
              columns: result.columns,
              rows,
              continued: index > 0,
              last: index === groups.length - 1,
              totalRows: result.rows.length,
              exampleRows: Math.min(result.rows.length, PDF_EXAMPLE_ROWS),
            }));
          }),
        ]
      : [
          {
            kind: 'missing',
            text: '이전 제출에는 전처리 및 분석 수행 내역이 함께 저장되지 않았습니다.',
          },
        ],
    dashboard: submission.savedDashboard.dashboard.widgets.flatMap(widget => {
      if (widget.type === 'divider') return [{ kind: 'divider' }];
      if (['heading', 'text'].includes(widget.type))
        return textBlocks('dashboard-text', widget.text || '', { widget });
      const run = submission.savedDashboard.runs.find(item => item.id === widget.runId);
      if (widget.type === 'table' && run) {
        const result = getAnalysisResultTable(run);
        return chunks(result.rows.slice(0, PDF_EXAMPLE_ROWS), 4).map((rows, index, groups) => ({
          kind: 'dashboard-table',
          widget,
          columns: result.columns,
          rows,
          continued: index > 0,
          last: index === groups.length - 1,
          totalRows: result.rows.length,
          exampleRows: Math.min(result.rows.length, PDF_EXAMPLE_ROWS),
        }));
      }
      return [{ kind: 'dashboard-widget', widget, run }];
    }),
    report: [
      { kind: 'report-title' },
      ...textBlocks('report-text', submission.report.interpretation, {
        number: 1,
        title: '분석 결과 해석',
      }),
      ...textBlocks('report-text', submission.report.implications, {
        number: 2,
        title: '주요 시사점',
      }),
      ...textBlocks('report-sharing', submission.report.sharingReason, {
        number: 3,
        title: '분석 결과 공유 및 반출 판단',
      }),
    ],
  };
  return submissionArtifactSections
    .filter(section => selected.includes(section.id))
    .map(section => ({
      ...section,
      number: submissionArtifactSections.indexOf(section) + 1,
      description: pdfSectionDescriptions[section.id],
      blocks: (blocks[section.id].length
        ? blocks[section.id]
        : [{ kind: 'missing', text: '제출 당시 저장된 내용이 없습니다.' }]
      ).map((block, index) => ({
        ...block,
        key: `${section.id}:${index}`,
      })),
    }));
}

export function paginatePdfSections(sections, capacity) {
  if (!Number.isFinite(capacity) || capacity <= 0)
    throw new Error('PDF 페이지 크기를 확인할 수 없습니다.');
  const pages = [];
  for (const section of sections) {
    let page = { section, continued: false, blocks: [] };
    let used = 0;
    for (const block of section.blocks) {
      if (block.height > capacity)
        throw new Error(
          '한 항목의 길이가 PDF 페이지를 초과했습니다. 해당 결과물을 개별 선택하여 저장해 주세요.'
        );
      if (page.blocks.length && used + block.height > capacity) {
        pages.push(page);
        page = { section, continued: true, blocks: [] };
        used = 0;
      }
      page.blocks.push(block);
      used += block.height;
    }
    if (page.blocks.length) pages.push(page);
  }
  return pages;
}
