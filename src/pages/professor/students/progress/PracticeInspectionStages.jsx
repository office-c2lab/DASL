import { useMemo, useState } from 'react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import useDatasetTable from '../../../../hooks/useDatasetTable';
import MissionSourceData from '../../../student/missions/shared/MissionSourceData';
import MissionWorkHistoryTable from '../../../student/missions/shared/MissionWorkHistoryTable';
import MissionProfilingResults from '../../../student/missions/profiling/MissionProfilingResults';
import MissionColumnDistribution from '../../../student/missions/profiling/MissionColumnDistribution';
import { qualityJudgments } from '../../../student/missions/profiling/missionQualityReview';
import {
  governanceCategories,
  governanceSensitivityOptions,
  governanceUsageOptions,
  getRegisteredGovernanceReview,
} from '../../../student/missions/governance/missionGovernance';
import { replayPreprocessing } from '../../../student/missions/preprocessing/missionPreprocessing';
import MissionLinkageResults from '../../../student/missions/linkage/MissionLinkageResults';
import MissionAnalysisResults from '../../../student/missions/analysis/MissionAnalysisResults';
import {
  getAnalysisResultName,
  getAnalysisConditionSummary,
} from '../../../student/missions/analysis/missionAnalysisResultsList';
import MissionDashboardCanvas from '../../../student/missions/visualization/MissionDashboardCanvas';
import MissionReportContent from '../../../student/missions/submission/MissionReportContent';
import { getInspectionSource } from './practiceInspection';

export function InspectionEmpty({ children = '이 단계에 저장된 작업이 없습니다.' }) {
  return (
    <p
      role="status"
      className="rounded-xl border border-dashed border-border bg-surface px-5 py-16 text-center text-sm text-muted"
    >
      {children}
    </p>
  );
}

function ReadTable({ caption, columns, rows }) {
  return (
    <div className="max-h-[32rem] overflow-auto">
      <MissionWorkHistoryTable caption={caption} columns={columns.map(label => [label, ''])}>
        {rows.map((row, index) => (
          <tr key={index}>
            {row.map((cell, cellIndex) => (
              <td key={cellIndex} className="px-3 py-3 align-top whitespace-pre-wrap break-words">
                {cell || '미작성'}
              </td>
            ))}
          </tr>
        ))}
      </MissionWorkHistoryTable>
    </div>
  );
}

function SourceInspection({ dataset }) {
  const source = useDatasetTable(dataset);
  return (
    <div className="flex h-96 flex-col">
      <MissionSourceData datasetName={dataset.name} source={source} />
    </div>
  );
}

function ProfilingInspection({ entry }) {
  const [column, setColumn] = useState('');
  const [view, setView] = useState('result');
  const source = useMemo(
    () => getInspectionSource(entry.dataset, null, entry.profiling),
    [entry.dataset, entry.profiling]
  );
  return (
    <div className="space-y-6">
      <CustomDropdown
        ariaLabel="프로파일링 조회 항목"
        value={view}
        onChange={setView}
        options={[
          { value: 'result', label: '프로파일링 결과' },
          { value: 'source', label: '원본 데이터' },
        ]}
        className="w-full sm:w-64"
      />
      {view === 'source' ? (
        source ? (
          <SourceInspection dataset={source} />
        ) : (
          <InspectionEmpty>작업에 사용한 원본 버전을 찾을 수 없습니다.</InspectionEmpty>
        )
      ) : entry.profiling ? (
        <>
          <div className="max-h-[32rem] overflow-auto">
            <MissionProfilingResults result={entry.profiling} />
          </div>
          {entry.profiling.profiles.some(profile => profile.distribution) && (
            <MissionColumnDistribution
              result={entry.profiling}
              column={column}
              onColumnChange={setColumn}
            />
          )}
        </>
      ) : (
        <InspectionEmpty>저장된 프로파일링 실행 결과가 없습니다.</InspectionEmpty>
      )}
      {!!entry.qualityIssues.length && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">등록된 품질 검토</h3>
          <ReadTable
            caption="학생 품질 검토"
            columns={['대상', '판단', '검토 내용']}
            rows={entry.qualityIssues.map(issue => [
              issue.column === '__analysis__' ? '분석 범위 전체' : issue.column,
              qualityJudgments.find(option => option.value === issue.judgment)?.label ??
                issue.judgment,
              issue.notes,
            ])}
          />
        </section>
      )}
      {entry.qualityDraft && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">작성 중 품질 검토</h3>
          <ReadTable
            caption="작성 중 품질 검토"
            columns={['대상', '판단', '검토 내용']}
            rows={[
              [
                entry.qualityDraft.column,
                qualityJudgments.find(option => option.value === entry.qualityDraft.judgment)
                  ?.label,
                entry.qualityDraft.notes,
              ],
            ]}
          />
        </section>
      )}
    </div>
  );
}

function GovernanceRecord({ review, title }) {
  const decision = review.decision;
  return (
    <section className="space-y-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ReadTable
        caption={title}
        columns={['컬럼', '데이터 특성']}
        rows={Object.entries(review.classifications ?? {}).map(([column, value]) => [
          column,
          governanceCategories.find(option => option.value === value)?.label ?? '미분류',
        ])}
      />
      <dl className="space-y-3 text-sm">
        {[
          [
            '민감도',
            governanceSensitivityOptions.find(option => option.value === decision?.sensitivity)
              ?.label ?? '미작성',
          ],
          [
            '활용 가능 범위',
            (decision?.allowedUses ?? [])
              .map(
                value =>
                  governanceUsageOptions.find(option => option.value === value)?.label ?? value
              )
              .join(', ') || '미작성',
          ],
          ['판단 근거', decision?.rationale || '미작성'],
        ].map(([label, value]) => (
          <div key={label} className="grid gap-2 sm:grid-cols-[8rem_minmax(0,1fr)]">
            <dt className="text-muted">{label}</dt>
            <dd className="whitespace-pre-wrap break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function GovernanceInspection({ entry }) {
  const reviews = Object.entries(entry.governance);
  if (!reviews.length)
    return <InspectionEmpty>저장된 보안 및 거버넌스 판단이 없습니다.</InspectionEmpty>;
  return (
    <div className="space-y-8">
      {reviews.map(([versionId, review]) => {
        const registration = getRegisteredGovernanceReview(review);
        return (
          <section key={versionId} className="space-y-6">
            <p className="text-xs text-muted">
              데이터 버전{' '}
              {entry.dataset?.versions.find(version => version.id === versionId)?.version ??
                versionId}
            </p>
            {registration && <GovernanceRecord review={registration} title="등록된 판단 결과" />}
            {(!registration || review.editing) && (
              <GovernanceRecord review={review} title="작성 중 판단" />
            )}
          </section>
        );
      })}
    </div>
  );
}

function PreprocessingData({ dataset, session }) {
  const source = useDatasetTable(dataset);
  const [view, setView] = useState('current');
  const replay = useMemo(() => {
    if (source.loading || source.error) return null;
    const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
    if (
      JSON.stringify(source.columns) !== JSON.stringify(version.columns) ||
      source.rows.length !== version.rowCount
    )
      return { error: '작업 당시의 원본 데이터와 일치하지 않아 결과를 복원할 수 없습니다.' };
    try {
      const operations =
        view === 'registered' ? (session.registered?.operations ?? []) : (session.operations ?? []);
      return { result: replayPreprocessing(source.columns, source.rows, operations) };
    } catch {
      return { error: '저장된 전처리 조건을 복원할 수 없습니다.' };
    }
  }, [source.columns, source.rows, source.loading, source.error, dataset, session, view]);
  return (
    <div className="space-y-5">
      <CustomDropdown
        ariaLabel="전처리 조회 항목"
        value={view}
        onChange={setView}
        options={[
          {
            value: 'current',
            label: session.editing || !session.completed ? '작성 중 작업' : '완료한 작업',
          },
          ...(session.registered && session.editing
            ? [{ value: 'registered', label: '마지막 등록 작업' }]
            : []),
        ]}
        className="w-full sm:w-64"
      />
      {source.loading || source.error ? (
        <div className="flex h-64 flex-col">
          <MissionSourceData datasetName={dataset.name} source={source} />
        </div>
      ) : replay?.error ? (
        <InspectionEmpty>{replay.error}</InspectionEmpty>
      ) : (
        replay?.result && (
          <>
            <p className="text-sm text-muted">
              원본 {source.rows.length}행 · 전처리 결과 {replay.result.rows.length}행
            </p>
            <ReadTable
              caption="학생 전처리 작업 이력"
              columns={['작업', '컬럼', '처리 조건', '처리·확인 수']}
              rows={replay.result.history.map(item => [
                item.label,
                item.column === '__all__' ? '전체 컬럼' : item.column,
                item.detail,
                `${item.affected}개`,
              ])}
            />
            <div className="flex h-96 flex-col">
              <MissionSourceData
                datasetName={dataset.name}
                dataLabel="전처리 결과"
                source={{ columns: source.columns, rows: replay.result.rows }}
              />
            </div>
          </>
        )
      )}
    </div>
  );
}

function PreprocessingInspection({ entry }) {
  const dataset = useMemo(
    () => getInspectionSource(entry.dataset, entry.preprocessing, entry.profiling),
    [entry.dataset, entry.preprocessing, entry.profiling]
  );
  if (!entry.preprocessing)
    return <InspectionEmpty>저장된 전처리 작업이 없습니다.</InspectionEmpty>;
  if (!dataset)
    return <InspectionEmpty>전처리에 사용한 원본 버전을 찾을 수 없습니다.</InspectionEmpty>;
  return <PreprocessingData dataset={dataset} session={entry.preprocessing} />;
}

function LinkageInspection({ inspection }) {
  const [runId, setRunId] = useState('');
  const runs = inspection.linkageRuns;
  const workspace = inspection.linkageWorkspace;
  const run =
    runs.find(item => item.id === runId) ??
    runs.find(item => item.id === workspace?.activeRunId) ??
    runs.at(-1);
  return (
    <div className="space-y-5">
      {workspace?.skipped && (
        <p className="rounded-xl bg-soft-blue p-4 text-sm text-primary">
          연계 없이 진행 · {workspace.skipped.datasetName}
        </p>
      )}
      {runs.length > 0 && (
        <CustomDropdown
          ariaLabel="연계 실행 기록"
          value={run?.id ?? ''}
          onChange={setRunId}
          options={[...runs].reverse().map((item, index) => ({
            value: item.id,
            label: `${runs.length - index}번째 연계 실행${item.id === workspace?.confirmedRunId ? ' · 확정' : ''}`,
          }))}
          className="w-full sm:w-80"
        />
      )}
      {run ? (
        <div className="flex min-h-96 flex-col">
          <MissionLinkageResults run={run} current />
        </div>
      ) : (
        !workspace?.skipped && <InspectionEmpty>저장된 연계 실행 결과가 없습니다.</InspectionEmpty>
      )}
    </div>
  );
}

function AnalysisInspection({ inspection }) {
  const [runId, setRunId] = useState('');
  const runs = inspection.analysisRuns;
  const run = runs.find(item => item.id === runId) ?? runs.at(-1);
  if (!run) return <InspectionEmpty>저장된 분석 실행 내역이 없습니다.</InspectionEmpty>;
  return (
    <div className="space-y-5">
      <CustomDropdown
        ariaLabel="분석 실행 기록"
        value={run.id}
        onChange={setRunId}
        options={[...runs].reverse().map(item => ({
          value: item.id,
          label: `${getAnalysisResultName(item)}${item.id === inspection.analysisCompletion?.runId ? ' · 확정' : ''}`,
        }))}
        className="w-full sm:w-96"
      />
      <p className="text-sm text-muted">{getAnalysisConditionSummary(run)}</p>
      {run.result ? (
        <div className="flex min-h-96 flex-col">
          <MissionAnalysisResults
            run={run}
            confirmed={run.id === inspection.analysisCompletion?.runId}
          />
        </div>
      ) : (
        <InspectionEmpty>{run.error || '이 실행에 저장된 결과가 없습니다.'}</InspectionEmpty>
      )}
    </div>
  );
}

function DashboardInspection({ inspection }) {
  const [view, setView] = useState(inspection.savedDashboard ? 'saved' : 'draft');
  const saved =
    view === 'saved'
      ? inspection.savedDashboard
      : inspection.draftDashboard
        ? { dashboard: inspection.draftDashboard, runs: inspection.analysisRuns }
        : null;
  if (!saved) return <InspectionEmpty>저장된 대시보드가 없습니다.</InspectionEmpty>;
  return (
    <div className="space-y-5">
      <CustomDropdown
        ariaLabel="대시보드 조회 항목"
        value={view}
        onChange={setView}
        options={[
          ...(inspection.savedDashboard ? [{ value: 'saved', label: '저장된 대시보드' }] : []),
          ...(inspection.draftDashboard ? [{ value: 'draft', label: '작성 중 대시보드' }] : []),
        ]}
        className="w-full sm:w-64"
      />
      <MissionDashboardCanvas
        dashboard={saved.dashboard}
        runs={saved.runs ?? []}
        preview
        readOnly
      />
    </div>
  );
}

function ReportInspection({ inspection }) {
  const [viewId, setViewId] = useState(
    inspection.reportDraft ? 'draft' : (inspection.submissions[0]?.id ?? '')
  );
  const selected =
    viewId === 'draft'
      ? inspection.reportDraft
      : inspection.submissions.find(item => item.id === viewId);
  if (!selected)
    return inspection.legacyResult?.report ? (
      <p className="whitespace-pre-wrap text-sm leading-7">{inspection.legacyResult.report}</p>
    ) : (
      <InspectionEmpty>작성 중이거나 제출된 보고서가 없습니다.</InspectionEmpty>
    );
  return (
    <div className="space-y-5">
      <CustomDropdown
        ariaLabel="보고서 조회 항목"
        value={viewId}
        onChange={setViewId}
        options={[
          ...(inspection.reportDraft ? [{ value: 'draft', label: '작성 중 보고서' }] : []),
          ...inspection.submissions.map((item, index) => ({
            value: item.id,
            label: `${inspection.submissions.length - index}번째 제출${item.submittedAt ? ` · ${new Date(item.submittedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}` : ''}`,
          })),
        ]}
        className="w-full sm:w-96"
      />
      <MissionReportContent
        savedDashboard={selected.savedDashboard}
        report={selected.report ?? {}}
        readOnly
      />
      {inspection.row.feedback && (
        <section className="space-y-2 border-t border-border pt-5">
          <h3 className="text-sm font-semibold">교수자 검토 의견</h3>
          <p className="whitespace-pre-wrap text-sm leading-6 text-muted">
            {inspection.row.feedback}
          </p>
        </section>
      )}
    </div>
  );
}

export default function PracticeInspectionStages({ step, entry, inspection }) {
  if (['profiling', 'governance', 'preprocessing'].includes(step) && !entry)
    return <InspectionEmpty>학생이 선택했거나 작업한 데이터셋이 없습니다.</InspectionEmpty>;
  switch (step) {
    case 'profiling':
      return <ProfilingInspection key={entry.id} entry={entry} />;
    case 'governance':
      return <GovernanceInspection entry={entry} />;
    case 'preprocessing':
      return <PreprocessingInspection key={entry.id} entry={entry} />;
    case 'linkage':
      return <LinkageInspection inspection={inspection} />;
    case 'analysis':
      return <AnalysisInspection inspection={inspection} />;
    case 'visualization':
      return <DashboardInspection inspection={inspection} />;
    case 'submission':
      return <ReportInspection inspection={inspection} />;
    default:
      return null;
  }
}
