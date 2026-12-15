import { ArrowRight, ChevronDown, Eye } from 'lucide-react';
import {
  governanceCategories,
  governanceSensitivityOptions,
} from '../governance/missionGovernance';
import MissionDashboardCanvas from '../visualization/MissionDashboardCanvas';
import MissionAnalysisResults from '../analysis/MissionAnalysisResults';
import { getAnalysisResultTable, formatAnalysisValue } from '../analysis/missionAnalysisResultData';
import {
  getAnalysisResultName,
  getAnalysisConditionSummary,
} from '../analysis/missionAnalysisResultsList';
import { noCodeAnalysisLabel } from '../analysis/missionNoCodeAnalysis';
import { reportSharingOptions, formatSubmissionDate } from './missionSubmission';
import {
  getSubmittedPreprocessingOutcome,
  submissionArtifactSections,
} from './submissionArtifacts';

const count = value => (Number.isFinite(value) ? value.toLocaleString('ko-KR') : '—');
const typeLabels = {
  text: '문자',
  identifier: '문자',
  integer: '숫자',
  real: '숫자',
  date: '날짜',
  boolean: '논리',
};
const categoryColors = {
  general: 'primary',
  quasiIdentifier: 'light-blue',
  sensitive: 'muted',
  identifier: 'navy',
};
const tableHead =
  'border-b border-border bg-background px-3 py-2 text-left text-xs font-normal text-muted';
const tableCell = 'border-b border-border px-3 py-3 text-xs text-text';

function MissingArtifact({ children }) {
  return (
    <p className="rounded-lg border border-dashed border-border p-5 text-sm leading-6 text-muted">
      {children}
    </p>
  );
}

function QualityArtifact({ artifacts }) {
  if (!artifacts)
    return (
      <MissingArtifact>
        이전 제출에는 데이터 품질 및 보안 검토 내역이 함께 저장되지 않았습니다.
      </MissingArtifact>
    );
  const { profiling, governance, dataset } = artifacts;
  const classifications = governance?.classifications ?? {};
  const categoryCounts = governanceCategories.map(category => ({
    ...category,
    count: dataset.columns.filter(column => classifications[column] === category.value).length,
  }));
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold">데이터 품질 검토</h3>
          <span className="text-xs text-muted">{dataset.name}</span>
        </header>
        <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {[
            ['전체 행', profiling.rowCount, '행'],
            ['전체 컬럼', profiling.columnCount, '개'],
            ['결측값', profiling.missingCount, '개'],
            ['중복 데이터', profiling.duplicateRows, '행'],
          ].map(([label, value, unit]) => (
            <div key={label} className="rounded-lg bg-background p-3">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="mt-2 text-lg font-semibold tabular-nums">
                {count(value)}
                {Number.isFinite(value) && <span className="ml-1 text-xs font-normal">{unit}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="space-y-3 border-t border-border pt-5">
        <header className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold">데이터 민감도 분류</h3>
          <span className="text-xs text-muted">{dataset.columns.length}개 컬럼</span>
        </header>
        {governance ? (
          <>
            <ul className="flex flex-wrap gap-x-3 gap-y-2 text-xs text-muted">
              {categoryCounts.map(category => (
                <li key={category.value} className="flex items-center gap-1.5">
                  <span
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: `var(--color-${categoryColors[category.value]})` }}
                    aria-hidden="true"
                  />
                  {category.label} {category.count}
                </li>
              ))}
            </ul>
            <div className="flex h-1 overflow-hidden rounded-full bg-border" aria-hidden="true">
              {categoryCounts.map(category => (
                <div
                  key={category.value}
                  style={{
                    width: `${dataset.columns.length ? (category.count / dataset.columns.length) * 100 : 0}%`,
                    backgroundColor: `var(--color-${categoryColors[category.value]})`,
                  }}
                />
              ))}
            </div>
          </>
        ) : (
          <p className="text-xs text-muted">제출 당시 분류 내역이 저장되지 않았습니다.</p>
        )}
        <table className="w-full table-fixed">
          <caption className="sr-only">제출 당시 데이터 유형과 민감도 분류</caption>
          <thead>
            <tr>
              {['컬럼명', '데이터 유형', '민감도 분류'].map(label => (
                <th key={label} scope="col" className={tableHead}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dataset.columns.map(column => {
              const profile = profiling.profiles.find(item => item.name === column);
              const category = governanceCategories.find(
                item => item.value === classifications[column]
              );
              return (
                <tr key={column}>
                  <th scope="row" className={`${tableCell} text-left font-normal break-words`}>
                    {column}
                  </th>
                  <td className={tableCell}>{typeLabels[profile?.type] ?? profile?.type ?? '—'}</td>
                  <td className={tableCell}>{category?.label ?? '미분류'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      {governance?.decision && (
        <section className="space-y-2">
          <h3 className="text-xs font-semibold">판단 근거</h3>
          <div className="space-y-2 rounded-lg bg-background p-3 text-xs leading-6">
            <p className="font-medium text-primary">
              {governanceSensitivityOptions.find(
                option => option.value === governance.decision.sensitivity
              )?.label ?? '미등록'}
            </p>
            <p className="whitespace-pre-wrap wrap-anywhere text-muted">
              {governance.decision.rationale || '등록된 판단 근거가 없습니다.'}
            </p>
          </div>
        </section>
      )}
      {artifacts.qualityIssues.some(issue => issue.notes) && (
        <section className="space-y-2 border-t border-border pt-5">
          <h3 className="text-xs font-semibold">품질 검토 의견</h3>
          {artifacts.qualityIssues
            .filter(issue => issue.notes)
            .map((issue, index) => (
              <p
                key={issue.id ?? index}
                className="text-xs leading-6 whitespace-pre-wrap wrap-anywhere text-muted"
              >
                {issue.notes}
              </p>
            ))}
        </section>
      )}
    </div>
  );
}

function PrintedAnalysisTable({ run }) {
  const result = getAnalysisResultTable(run);
  return (
    <table className="mt-3 w-full table-fixed">
      <caption className="sr-only">{getAnalysisResultName(run)} 결과</caption>
      <thead>
        <tr>
          {result.columns.map((column, index) => (
            <th key={index} className={tableHead} scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {result.rows.map((row, index) => (
          <tr key={index}>
            {row.map((value, columnIndex) => (
              <td key={columnIndex} className={`${tableCell} break-words`}>
                {formatAnalysisValue(value)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ExecutionArtifact({ artifacts, print }) {
  if (!artifacts)
    return (
      <MissingArtifact>
        이전 제출에는 전처리 및 분석 수행 이력이 함께 저장되지 않았습니다.
      </MissingArtifact>
    );
  const { preprocessing, analysisRuns } = artifacts;
  const difference =
    Number.isFinite(preprocessing.originalRowCount) && Number.isFinite(preprocessing.resultRowCount)
      ? preprocessing.originalRowCount - preprocessing.resultRowCount
      : null;
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <header className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold">전처리 작업 내역</h3>
          <span className="text-xs text-muted">{preprocessing.history.length}건</span>
        </header>
        <div
          aria-label="전처리 전후 행 수"
          className="flex flex-wrap items-center gap-4 rounded-lg bg-background p-3 text-xs"
        >
          <dl>
            <dt className="text-muted">원본 데이터</dt>
            <dd className="mt-1 text-base font-semibold tabular-nums">
              {count(preprocessing.originalRowCount)}행
            </dd>
          </dl>
          <ArrowRight size={14} className="text-muted" aria-hidden="true" />
          <dl>
            <dt className="text-muted">전처리 결과</dt>
            <dd className="mt-1 text-base font-semibold text-primary tabular-nums">
              {count(preprocessing.resultRowCount)}행
            </dd>
          </dl>
          {difference > 0 && (
            <dl className="ml-auto text-muted">
              <dt className="sr-only">제거된 행</dt>
              <dd>{difference}행 제거</dd>
            </dl>
          )}
        </div>
        {preprocessing.history.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <caption className="sr-only">제출 당시 전처리 작업</caption>
              <thead>
                <tr>
                  {['작업', '대상 컬럼', '처리 결과'].map(label => (
                    <th key={label} scope="col" className={tableHead}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preprocessing.history.map((item, index) => (
                  <tr key={index}>
                    <th scope="row" className={`${tableCell} font-normal`}>
                      <span>{item.label}</span>
                      {item.detail && <span className="mt-1 block text-muted">{item.detail}</span>}
                    </th>
                    <td className={tableCell}>
                      {item.column === '__all__' ? '전체 컬럼' : item.column || '—'}
                    </td>
                    <td className={`${tableCell} whitespace-nowrap`}>
                      {getSubmittedPreprocessingOutcome(item)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-muted">적용한 전처리 작업이 없습니다.</p>
        )}
      </section>
      <section className="space-y-3 border-t border-border pt-5">
        <header className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold">분석 수행 내역</h3>
          <span className="text-xs text-muted">{analysisRuns.length}건</span>
        </header>
        <div className="divide-y divide-border">
          {analysisRuns.map(run => {
            const result = getAnalysisResultTable(run);
            const title = (
              <>
                <h4 className="text-sm font-medium text-text">{getAnalysisResultName(run)}</h4>
                <p className="mt-1 text-xs text-muted">
                  {noCodeAnalysisLabel(run.analysisType)} · {result.rows.length}행 ·{' '}
                  {result.columns.length}열
                </p>
                <p className="mt-1 text-xs leading-5 text-muted">
                  {getAnalysisConditionSummary(run)}
                </p>
              </>
            );
            return print ? (
              <section key={run.id} className="py-4">
                {title}
                <PrintedAnalysisTable run={run} />
              </section>
            ) : (
              <details key={run.id} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                  <div className="min-w-0">{title}</div>
                  <span className="flex shrink-0 items-center gap-1 text-xs text-primary">
                    <Eye size={13} aria-hidden="true" />
                    결과 보기
                    <ChevronDown
                      size={13}
                      className="transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </span>
                </summary>
                <div className="mt-3 flex h-96 min-w-0 flex-col overflow-hidden rounded-xl border border-border p-3">
                  <MissionAnalysisResults run={run} />
                </div>
              </details>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function ReportArtifact({ submission, mission }) {
  const report = submission.report;
  const artifacts = submission.artifacts;
  return (
    <div className="space-y-5">
      <header className="space-y-2 border-b border-border pb-5">
        <p className="text-xs text-muted">분석 보고서</p>
        <h3 className="text-base font-semibold leading-7">
          {artifacts?.mission.title ?? mission?.title ?? submission.title}
        </h3>
        <p className="text-xs text-muted">
          {artifacts?.student.name || '작성자 미기록'} ·{' '}
          {formatSubmissionDate(submission.submittedAt)}
        </p>
      </header>
      <ol className="divide-y divide-border">
        {[
          ['분석 결과 해석', report.interpretation],
          ['주요 시사점', report.implications],
          ['분석 결과 공유 및 반출 판단', null],
        ].map(([label, text], index) => (
          <li key={label} className="py-5 first:pt-0 last:pb-0">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <span className="text-xs font-normal text-muted tabular-nums">
                {String(index + 1).padStart(2, '0')}
              </span>
              {label}
            </h3>
            {index < 2 ? (
              <p className="text-sm leading-7 whitespace-pre-wrap wrap-anywhere text-muted">
                {text || '작성된 내용이 없습니다.'}
              </p>
            ) : (
              <div className="divide-y divide-border rounded-lg bg-background px-3">
                <div className="space-y-2 py-3">
                  <p className="text-xs text-muted">학생 판단 결과</p>
                  <p className="text-sm font-medium text-primary">
                    {reportSharingOptions.find(option => option.value === report.sharingDecision)
                      ?.label ?? '미등록'}
                  </p>
                </div>
                <div className="space-y-2 py-3">
                  <p className="text-xs text-muted">판단 근거</p>
                  <p className="text-xs leading-6 whitespace-pre-wrap wrap-anywhere text-muted">
                    {report.sharingReason || '작성된 판단 근거가 없습니다.'}
                  </p>
                </div>
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function SubmissionArtifactContent({ section, submission, mission, print = false }) {
  const label = submissionArtifactSections.find(item => item.id === section)?.label;
  return (
    <section aria-label={label} className="min-w-0">
      <h2 className="mb-5 text-sm font-semibold text-text">{label}</h2>
      {section === 'quality' ? (
        <QualityArtifact artifacts={submission.artifacts} />
      ) : section === 'execution' ? (
        <ExecutionArtifact artifacts={submission.artifacts} print={print} />
      ) : section === 'report' ? (
        <ReportArtifact submission={submission} mission={mission} />
      ) : (
        <div className="space-y-4">
          <header className="space-y-1">
            <h3 className="text-sm font-medium">
              {submission.savedDashboard.dashboard.title || mission?.title}
            </h3>
            <p className="text-xs text-muted">제출 당시 저장된 대시보드</p>
          </header>
          <MissionDashboardCanvas
            dashboard={submission.savedDashboard.dashboard}
            runs={submission.savedDashboard.runs}
            preview
            readOnly
          />
        </div>
      )}
    </section>
  );
}
