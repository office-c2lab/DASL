import MissionDashboardWidget from '../visualization/MissionDashboardWidget';
import {
  governanceCategories,
  governanceSensitivityOptions,
} from '../governance/missionGovernance';
import { noCodeAnalysisLabel } from '../analysis/missionNoCodeAnalysis';
import { formatAnalysisValue } from '../analysis/missionAnalysisResultData';
import {
  getAnalysisConditionSummary,
  getAnalysisResultName,
} from '../analysis/missionAnalysisResultsList';
import { formatSubmissionDate, reportSharingOptions } from './missionSubmission';
import { getSubmittedPreprocessingOutcome } from './submissionArtifacts';

const count = value => (Number.isFinite(value) ? value.toLocaleString('ko-KR') : '—');
const types = {
  integer: '숫자',
  real: '숫자',
  text: '문자',
  identifier: '문자',
  date: '날짜',
  boolean: '논리',
};
const compact = value => {
  const text = String(value ?? '');
  return text.length > 70 ? `${text.slice(0, 69)}…` : text;
};

function PdfTable({ columns, rows }) {
  const abbreviated = [...columns, ...rows.flat()].some(value => String(value ?? '').length > 70);
  return (
    <>
      <table className="pdf-table">
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th key={index} scope="col">
                {compact(column)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((value, cellIndex) => (
                <td key={cellIndex}>{compact(value)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {abbreviated && <p className="pdf-note">긴 항목은 지면에 맞춰 일부 표시했습니다.</p>}
    </>
  );
}

function MissionTitle({ submission, mission, authorOnly = false }) {
  const artifacts = submission.artifacts;
  return (
    <div className="pdf-mission">
      <h3>{artifacts?.mission.title ?? mission?.title ?? submission.title}</h3>
      <p>
        {artifacts?.student.name || '작성자 미기록'}
        {!authorOnly && ' · 제출 일시'} · {formatSubmissionDate(submission.submittedAt)}
      </p>
    </div>
  );
}

export default function SubmissionPdfBlocks({ block, submission, mission }) {
  const artifacts = submission.artifacts;
  switch (block.kind) {
    case 'mission':
      return <MissionTitle submission={submission} mission={mission} />;
    case 'quality-stats':
      return (
        <>
          <h3 className="pdf-block-title">데이터 품질 검토</h3>
          <dl className="pdf-stat-grid">
            {[
              ['전체 데이터', artifacts.profiling.rowCount, '행'],
              ['전체 컬럼', artifacts.profiling.columnCount, '개'],
              ['결측값', artifacts.profiling.missingCount, '개'],
              ['중복 데이터', artifacts.profiling.duplicateRows, '행'],
            ].map(([label, value, unit]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  {count(value)}
                  {Number.isFinite(value) && <span>{unit}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </>
      );
    case 'quality-columns':
      return (
        <>
          <h3 className="pdf-block-title">컬럼별 민감도 분류{block.continued && ' (계속)'}</h3>
          <PdfTable
            columns={['컬럼명', '데이터 유형', '학생 판단']}
            rows={block.columns.map(column => {
              const profile = artifacts.profiling.profiles.find(item => item.name === column);
              return [
                column,
                types[profile?.type] ?? profile?.type ?? '—',
                governanceCategories.find(
                  item => item.value === artifacts.governance?.classifications?.[column]
                )?.label ?? '미분류',
              ];
            })}
          />
        </>
      );
    case 'governance-reason':
      return (
        <>
          <h3 className="pdf-block-title">판단 근거{block.continued && ' (계속)'}</h3>
          {!block.continued && artifacts.governance?.decision && (
            <p className="pdf-emphasis">
              {governanceSensitivityOptions.find(
                item => item.value === artifacts.governance.decision.sensitivity
              )?.label ?? '미등록'}
            </p>
          )}
          <p className="pdf-paragraph">{block.text}</p>
        </>
      );
    case 'quality-note':
      return (
        <>
          <h3 className="pdf-block-title">품질 검토 의견{block.continued && ' (계속)'}</h3>
          <p className="pdf-paragraph">{block.text}</p>
        </>
      );
    case 'preprocessing-stats':
      return (
        <>
          <h3 className="pdf-block-title">전처리 작업 내역</h3>
          <div className="pdf-processing-summary">
            <dl>
              <dt>원본 데이터</dt>
              <dd>{count(artifacts.preprocessing.originalRowCount)}행</dd>
            </dl>
            <span className="pdf-processing-line" aria-hidden="true" />
            <dl>
              <dt>전처리 결과</dt>
              <dd className="pdf-emphasis">{count(artifacts.preprocessing.resultRowCount)}행</dd>
            </dl>
            <p>{artifacts.preprocessing.history.length}건 적용</p>
          </div>
        </>
      );
    case 'preprocessing-table':
      return (
        <>
          <h3 className="pdf-block-title">전처리 처리 결과{block.continued && ' (계속)'}</h3>
          <PdfTable
            columns={['작업', '대상 컬럼', '처리 결과']}
            rows={block.history.map(item => [
              item.label,
              item.column === '__all__' ? '전체 컬럼' : item.column || '—',
              getSubmittedPreprocessingOutcome(item),
            ])}
          />
        </>
      );
    case 'analysis-summary':
      return (
        <>
          <h3 className="pdf-block-title">분석 수행 내역{block.continued && ' (계속)'}</h3>
          <PdfTable
            columns={['분석 결과명', '분석 유형', '분석 조건']}
            rows={block.runs.map(run => [
              getAnalysisResultName(run),
              noCodeAnalysisLabel(run.analysisType),
              getAnalysisConditionSummary(run),
            ])}
          />
        </>
      );
    case 'analysis-example':
      return (
        <>
          <h3 className="pdf-block-title">
            분석 결과 예시 — {getAnalysisResultName(block.run)}
            {block.continued && ' (계속)'}
          </h3>
          <PdfTable
            columns={block.columns}
            rows={block.rows.map(row => row.map(formatAnalysisValue))}
          />
          {block.last && (
            <p className="pdf-note">
              전체 {block.totalRows.toLocaleString('ko-KR')}행 중{' '}
              {block.exampleRows.toLocaleString('ko-KR')}행을 출력했습니다.
            </p>
          )}
        </>
      );
    case 'dashboard-text':
      return block.widget.type === 'heading' && !block.continued ? (
        <h3 className="pdf-dashboard-heading">{block.text}</h3>
      ) : (
        <p className="pdf-paragraph">{block.text}</p>
      );
    case 'dashboard-widget':
      return (
        <div className="pdf-dashboard-block">
          <h3 className="pdf-block-title">{block.widget.title || '분석 차트'}</h3>
          <div className={block.widget.type === 'stat' ? 'pdf-stat-widget' : 'pdf-chart'}>
            <MissionDashboardWidget widget={block.widget} run={block.run} />
          </div>
        </div>
      );
    case 'dashboard-table':
      return (
        <>
          <h3 className="pdf-block-title">
            {block.widget.title || '대시보드 데이터'}
            {block.continued && ' (계속)'}
          </h3>
          <PdfTable
            columns={block.columns}
            rows={block.rows.map(row => row.map(formatAnalysisValue))}
          />
          {block.last && (
            <p className="pdf-note">
              전체 {block.totalRows.toLocaleString('ko-KR')}행 중{' '}
              {block.exampleRows.toLocaleString('ko-KR')}행을 출력했습니다.
            </p>
          )}
        </>
      );
    case 'report-title':
      return <MissionTitle submission={submission} mission={mission} authorOnly />;
    case 'report-text':
      return (
        <>
          <h3 className="pdf-report-heading">
            {block.number}. {block.title}
            {block.continued && ' (계속)'}
          </h3>
          <p className="pdf-paragraph">{block.text}</p>
        </>
      );
    case 'report-sharing':
      return (
        <>
          <h3 className="pdf-report-heading">
            {block.number}. {block.title}
            {block.continued && ' (계속)'}
          </h3>
          <div className="pdf-sharing">
            {!block.continued && (
              <>
                <p className="pdf-note">학생 판단 결과</p>
                <p className="pdf-sharing-decision">
                  {reportSharingOptions.find(
                    item => item.value === submission.report.sharingDecision
                  )?.label ?? '미등록'}
                </p>
                <p className="pdf-note">판단 근거</p>
              </>
            )}
            <p className="pdf-paragraph">{block.text}</p>
          </div>
        </>
      );
    case 'divider':
      return <hr className="pdf-divider" />;
    default:
      return <p className="pdf-paragraph">{block.text}</p>;
  }
}
