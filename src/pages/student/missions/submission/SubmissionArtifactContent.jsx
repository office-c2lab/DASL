import { useState } from 'react';
import { ArrowRight, Eye } from 'lucide-react';
import { analysisTypeIcons } from '../analysis/missionAnalysisIcons';
import { qualityJudgments } from '../profiling/missionQualityReview';
import {
  governanceCategories,
  governanceSensitivityOptions,
} from '../governance/missionGovernance';
import MissionDashboardCanvas from '../visualization/MissionDashboardCanvas';
import SubmissionAnalysisResultDialog from './SubmissionAnalysisResultDialog';
import { getAnalysisResultTable } from '../analysis/missionAnalysisResultData';
import {
  getAnalysisResultName,
  getAnalysisConditionSummary,
} from '../analysis/missionAnalysisResultsList';
import { noCodeAnalysisLabel } from '../analysis/missionNoCodeAnalysis';
import { reportSharingOptions, getSubmissionTitle } from './missionSubmission';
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
const tableHead =
  'border-b border-border bg-background px-4 py-3 text-left text-xs font-medium leading-5 text-muted';
const tableCell = 'border-b border-border px-4 py-4 align-top text-sm leading-6 text-text';
const artifactSectionClass = 'space-y-4 py-6 first:pt-0 last:pb-0';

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
  const qualityIssues = artifacts.qualityIssues ?? [];
  return (
    <div className="divide-y divide-border">
      <section className={artifactSectionClass}>
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold leading-6">데이터 품질 검토</h3>
          <span className="text-xs text-muted">{dataset.name}</span>
        </header>
        <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {[
            ['전체 행', profiling.rowCount, '행'],
            ['전체 컬럼', profiling.columnCount, '개'],
            ['결측값', profiling.missingCount, '개'],
            ['중복 데이터', profiling.duplicateRows, '행'],
          ].map(([label, value, unit]) => (
            <div key={label} className="rounded-xl bg-background p-4">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="mt-2 text-2xl leading-8 font-semibold text-text tabular-nums">
                {count(value)}
                {Number.isFinite(value) && (
                  <span className="ml-1.5 text-xs font-normal text-muted">{unit}</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section className={artifactSectionClass}>
        <header className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold leading-6">품질 판단 결과</h3>
          <span className="text-xs text-muted">{qualityIssues.length}건</span>
        </header>
        {qualityIssues.length ? (
          <ul className="space-y-4">
            {qualityIssues.map((issue, index) => {
              const judgment = qualityJudgments.find(item => item.value === issue.judgment);
              return (
                <li
                  key={issue.id ?? index}
                  className="space-y-4 rounded-xl bg-background p-4 sm:p-5"
                >
                  <div className="space-y-2">
                    <p className="text-base font-semibold leading-6 text-primary">
                      {judgment?.label ?? '판단 결과 미기록'}
                    </p>
                    {judgment && (
                      <p className="text-xs leading-5 text-muted">{judgment.description}</p>
                    )}
                  </div>
                  <div className="space-y-2 border-t border-border pt-3">
                    <h4 className="text-sm font-medium text-text">판단 근거 및 분석 시 주의사항</h4>
                    <p className="text-sm leading-7 whitespace-pre-wrap wrap-anywhere text-text">
                      {issue.notes || '작성된 판단 근거가 없습니다.'}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-lg bg-background p-4 text-sm leading-6 text-muted">
            제출 당시 저장된 품질 판단 결과가 없습니다.
          </p>
        )}
      </section>
      <section className={artifactSectionClass}>
        <header className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold leading-6">데이터 특성 분류</h3>
          <span className="text-xs text-muted">{dataset.columns.length}개 컬럼</span>
        </header>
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
                  <th scope="row" className={`${tableCell} text-left font-medium break-words`}>
                    {column}
                  </th>
                  <td className={`${tableCell} text-muted break-words`}>
                    {typeLabels[profile?.type] ?? profile?.type ?? '—'}
                  </td>
                  <td className={`${tableCell} font-medium break-words`}>
                    {category?.label ?? '미분류'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      {governance?.decision && (
        <section className={artifactSectionClass}>
          <h3 className="text-base font-semibold leading-6">보안 및 거버넌스 판단</h3>
          <p className="text-sm text-muted">원본 데이터의 민감도와 활용 범위</p>
          <div className="divide-y divide-border rounded-xl bg-background px-4 sm:px-5">
            <div className="space-y-2 py-4">
              <h4 className="text-xs font-medium text-muted">판단 결과</h4>
              <p className="text-base font-semibold leading-6 text-primary">
                {governanceSensitivityOptions.find(
                  option => option.value === governance.decision.sensitivity
                )?.label ?? '미등록'}
              </p>
            </div>
            <div className="space-y-2 py-4">
              <h4 className="text-sm font-medium text-text">판단 근거</h4>
              <p className="text-sm leading-7 whitespace-pre-wrap wrap-anywhere text-text">
                {governance.decision.rationale || '등록된 판단 근거가 없습니다.'}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function ExecutionArtifact({ artifacts }) {
  const [selectedRun, setSelectedRun] = useState(null);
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
    <div className="divide-y divide-border">
      <section className={artifactSectionClass}>
        <header className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold leading-6">전처리 작업 내역</h3>
          <span className="text-xs text-muted">{preprocessing.history.length}건</span>
        </header>
        <div
          aria-label="전처리 전후 행 수"
          className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-xl bg-background p-4 text-xs sm:p-5"
        >
          <dl>
            <dt className="text-muted">원본 데이터</dt>
            <dd className="mt-1 text-xl leading-7 font-semibold tabular-nums">
              {count(preprocessing.originalRowCount)}
              <span className="ml-1.5 text-xs font-normal text-muted">행</span>
            </dd>
          </dl>
          <ArrowRight size={14} className="text-muted" aria-hidden="true" />
          <dl>
            <dt className="text-muted">전처리 결과</dt>
            <dd className="mt-1 text-xl leading-7 font-semibold text-primary tabular-nums">
              {count(preprocessing.resultRowCount)}
              <span className="ml-1.5 text-xs font-normal text-muted">행</span>
            </dd>
          </dl>
          {difference > 0 && (
            <dl className="ml-auto text-muted">
              <dt className="sr-only">제거된 행</dt>
              <dd className="text-sm font-medium tabular-nums">{count(difference)}행 제거</dd>
            </dl>
          )}
        </div>
        {preprocessing.history.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left">
              <caption className="sr-only">제출 당시 전처리 작업</caption>
              <thead>
                <tr>
                  {['순서', '작업', '대상 컬럼', '처리 결과'].map(label => (
                    <th key={label} scope="col" className={tableHead}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preprocessing.history.map((item, index) => (
                  <tr key={index}>
                    <td className={`${tableCell} w-16 text-xs text-muted tabular-nums`}>
                      {index + 1}
                    </td>
                    <th scope="row" className={`${tableCell} font-medium break-words`}>
                      <span>{item.label}</span>
                      {item.detail && (
                        <span className="mt-1 block text-xs font-normal leading-5 text-muted">
                          {item.detail}
                        </span>
                      )}
                    </th>
                    <td className={tableCell}>
                      {item.column === '__all__' ? '전체 컬럼' : item.column || '—'}
                    </td>
                    <td className={`${tableCell} font-medium whitespace-nowrap`}>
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
      <section className={artifactSectionClass}>
        <header className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold leading-6">분석 수행 내역</h3>
          <span className="text-xs text-muted">{analysisRuns.length}건</span>
        </header>
        {analysisRuns.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] table-fixed text-left">
              <caption className="sr-only">제출 당시 분석 수행 내역과 결과</caption>
              <thead>
                <tr>
                  <th scope="col" className={`${tableHead} w-[32%]`}>
                    분석 결과명
                  </th>
                  <th scope="col" className={`${tableHead} w-[18%]`}>
                    분석 유형
                  </th>
                  <th scope="col" className={`${tableHead} w-[34%]`}>
                    분석 조건
                  </th>
                  <th scope="col" className={tableHead}>
                    결과
                  </th>
                </tr>
              </thead>
              <tbody>
                {analysisRuns.map(run => {
                  const result = getAnalysisResultTable(run);
                  const Icon = analysisTypeIcons[run.analysisType] ?? analysisTypeIcons.basic;
                  return (
                    <tr key={run.id} className="hover:bg-background">
                      <th scope="row" className={`${tableCell} text-left font-medium break-words`}>
                        {getAnalysisResultName(run)}
                        <span className="mt-1 block text-xs font-normal text-muted tabular-nums">
                          {count(result.rows.length)}행 · {count(result.columns.length)}열
                        </span>
                      </th>
                      <td className={`${tableCell} text-muted`}>
                        <span className="inline-flex items-center gap-2">
                          <Icon size={14} className="shrink-0" aria-hidden="true" />
                          {noCodeAnalysisLabel(run.analysisType)}
                        </span>
                      </td>
                      <td className={`${tableCell} break-words text-muted`}>
                        {getAnalysisConditionSummary(run)}
                      </td>
                      <td className={tableCell}>
                        <button
                          type="button"
                          aria-haspopup="dialog"
                          aria-label={`${getAnalysisResultName(run)} 결과 보기`}
                          onClick={() => setSelectedRun(run)}
                          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap text-primary hover:bg-soft-blue focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          <Eye size={14} aria-hidden="true" />
                          결과 보기
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted">저장된 분석 수행 내역이 없습니다.</p>
        )}
      </section>
      {selectedRun && (
        <SubmissionAnalysisResultDialog run={selectedRun} onClose={() => setSelectedRun(null)} />
      )}
    </div>
  );
}

function ReportArtifact({ submission, mission }) {
  const report = submission.report ?? {};
  const artifacts = submission.artifacts;
  return (
    <div className="space-y-6">
      <header className="space-y-3 border-b border-border pb-6">
        <h3 className="text-xl font-semibold leading-8 text-text">
          {getSubmissionTitle(submission) || mission?.title}
        </h3>
        <p className="text-xs text-muted">
          {artifacts?.student.name || '작성자 미기록'} ·{' '}
          {artifacts?.dataset.name || '데이터셋 미기록'}
        </p>
      </header>
      <ol className="divide-y divide-border">
        {[
          ['분석 결과 해석', report.interpretation],
          ['주요 시사점', report.implications],
          ['분석 결과의 공유 및 반출 가능 여부', null],
        ].map(([label, text], index) => (
          <li key={label} className="py-6 first:pt-0 last:pb-0">
            <h4 className="mb-3 text-base leading-6 font-semibold text-text">{label}</h4>
            {index < 2 ? (
              <p className="text-sm leading-7 whitespace-pre-wrap wrap-anywhere text-text">
                {text || '작성된 내용이 없습니다.'}
              </p>
            ) : (
              <div className="divide-y divide-border rounded-xl bg-background px-4 sm:px-5">
                <div className="space-y-2 py-4">
                  <p className="text-xs font-medium text-muted">판단 결과</p>
                  <p className="text-base font-semibold leading-6 text-primary">
                    {reportSharingOptions.find(option => option.value === report.sharingDecision)
                      ?.label ?? '미등록'}
                  </p>
                </div>
                <div className="space-y-2 py-4">
                  <h5 className="text-sm font-medium text-text">판단 근거</h5>
                  <p className="text-sm leading-7 whitespace-pre-wrap wrap-anywhere text-text">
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

export default function SubmissionArtifactContent({ section, submission, mission }) {
  const label = submissionArtifactSections.find(item => item.id === section)?.label;
  return (
    <section aria-label={label} className="min-w-0">
      <h2 className="sr-only">{label}</h2>
      {section === 'quality' ? (
        <QualityArtifact artifacts={submission.artifacts} />
      ) : section === 'execution' ? (
        <ExecutionArtifact artifacts={submission.artifacts} />
      ) : section === 'report' ? (
        <ReportArtifact submission={submission} mission={mission} />
      ) : !submission.savedDashboard?.dashboard ? (
        <MissingArtifact>제출 당시 저장된 대시보드가 없습니다.</MissingArtifact>
      ) : (
        <div className="rounded-xl bg-background p-3 sm:p-4">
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
