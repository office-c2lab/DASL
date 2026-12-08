import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { studentMissions } from '../shared/studentMissionData';
import { getLinkageDatasetReadiness } from '../linkage/missionLinkage';
import { getMissionLinkageCompletion } from '../linkage/missionLinkageState';
import MissionSourceData from '../shared/MissionSourceData';
import MissionWorkHistoryTable from '../shared/MissionWorkHistoryTable';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import {
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import useMissionDatasets from '../../../../hooks/useMissionDatasets';
import useMissionLinkageTables from '../../../../hooks/useMissionLinkageTables';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import { useStudentAnalysisStore } from '../../../../stores/useStudentAnalysisStore';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';
import {
  getMissionAnalysisKey,
  getAnalysisTargets,
  getAnalysisColumns,
  runMissionAnalysis,
} from './missionAnalysis';
import MissionAnalysisTargetData from './MissionAnalysisTargetData';
import MissionAnalysisStatistics from './MissionAnalysisStatistics';
import { isStudentGeneratedDataset } from '../dataset/studentGeneratedDatasets';

function AnalysisWorkspace({ mission }) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const datasets = useMissionDatasets(mission.id);
  const missionState = useStudentMissionStore();
  const prepared = datasets.filter(
    dataset => getLinkageDatasetReadiness(dataset, studentId, mission.id, missionState).allowed
  );
  const tables = useMissionLinkageTables(prepared, studentId, mission.id);
  const completion = getMissionLinkageCompletion(datasets, studentId, mission.id, missionState);
  const targets = getAnalysisTargets(
    mission,
    tables.inputs,
    completion,
    datasets.filter(isStudentGeneratedDataset)
  );
  const analysisState = useStudentAnalysisStore();
  const key = getMissionAnalysisKey(studentId, mission.id);
  const workspace = analysisState.workspaces[key];
  const history = analysisState.runs[key] ?? [];
  const selected =
    targets.find(
      target =>
        target.id === workspace?.selection?.id &&
        target.fingerprint === workspace.selection.fingerprint
    ) ??
    targets.find(target => target.id === `linked:${completion?.id}`) ??
    targets.findLast(target => target.kind === 'linked') ??
    targets[0];
  const matches =
    selected &&
    workspace?.selection?.id === selected.id &&
    workspace.selection.fingerprint === selected.fingerprint;
  const columns = matches ? (workspace.columns ?? []) : [];
  const tab = matches ? (workspace.tab ?? 'source') : 'source';
  const currentRun = history.find(
    run =>
      run.id === workspace?.activeRunId &&
      run.targetId === selected?.id &&
      run.fingerprint === selected.fingerprint &&
      JSON.stringify(run.columns) === JSON.stringify(columns)
  );
  const allowedColumns = getAnalysisColumns(selected);
  const readOnly = !['notStarted', 'inProgress'].includes(mission.status);
  const [error, setError] = useState('');
  function update(patch) {
    if (!selected) return;
    analysisState.updateWorkspace(key, {
      selection: { id: selected.id, fingerprint: selected.fingerprint },
      columns,
      ...patch,
    });
    setError('');
  }
  function select(target) {
    analysisState.updateWorkspace(key, {
      selection: { id: target.id, fingerprint: target.fingerprint },
      columns: [],
      tab: 'source',
      activeRunId: null,
    });
    setError('');
  }
  function execute() {
    if (readOnly || !selected) return;
    try {
      const result = runMissionAnalysis(selected, columns);
      update({});
      analysisState.saveRun(key, {
        id: crypto.randomUUID(),
        savedAt: new Date().toISOString(),
        targetId: selected.id,
        targetName: selected.name,
        fingerprint: selected.fingerprint,
        columns: [...columns],
        result,
      });
      toast.info('분석을 실행했습니다.');
    } catch (cause) {
      setError(cause.message);
    }
  }
  return (
    <section className="flex h-[calc(100dvh-6rem)] min-h-0 flex-col sm:h-[calc(100dvh-7.25rem)]">
      <h1 className="sr-only">데이터 분석</h1>
      <section
        aria-label="데이터 분석 작업 영역"
        className="flex min-h-0 flex-1 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5"
      >
        <div
          aria-label="분석 보기"
          className="flex shrink-0 gap-5 overflow-x-auto border-b border-border"
        >
          {[
            ['source', '분석 대상 데이터'],
            ['settings', '분석 설정'],
            ['result', '분석 결과'],
            ['history', '작업 이력'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => update({ tab: value })}
              disabled={!selected && value !== 'source'}
              className={`shrink-0 cursor-pointer border-b-2 pb-3 text-sm font-medium ${tab === value ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'} disabled:cursor-not-allowed disabled:text-disabled`}
            >
              {label}
            </button>
          ))}
        </div>
        {tables.loading ? (
          <MissionSourceData
            datasetName="분석"
            dataLabel="분석 대상 데이터"
            source={{ loading: true }}
          />
        ) : !selected ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 py-8 text-center text-sm text-muted">
            {tables.error ? (
              <MissionSourceData
                datasetName="분석"
                source={{ error: tables.error, retry: tables.retry }}
              />
            ) : (
              <>
                <p>전처리가 완료된 데이터셋이 없습니다.</p>
                <Link
                  to={getStudentMissionDestination(mission.id, 'dataset').to}
                  className={secondaryButtonClass}
                >
                  데이터 선택
                </Link>
              </>
            )}
          </div>
        ) : tab === 'source' ? (
          <>
            {tables.error && (
              <p role="alert" className="mt-3 text-xs text-primary">
                {tables.error}
              </p>
            )}
            <MissionAnalysisTargetData
              missionId={mission.id}
              targets={targets}
              selected={selected}
              onSelect={select}
              previewId={workspace?.previewTargetId}
              onPreview={id => analysisState.updateWorkspace(key, { previewTargetId: id })}
            />
          </>
        ) : tab === 'settings' ? (
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain py-5">
            <h2 className="text-sm font-semibold text-text">{selected.name}</h2>
            <div className="space-y-2">
              <p className="text-sm font-medium text-text">분석 방법</p>
              <p className="rounded-lg bg-background p-3 text-sm text-text">기초 통계</p>
            </div>
            <fieldset className="space-y-3">
              <legend className="mb-3 text-sm font-medium text-text">분석 컬럼</legend>
              {allowedColumns.map(column => (
                <label key={column} className="flex items-center gap-2 text-sm text-text">
                  <input
                    type="checkbox"
                    checked={columns.includes(column)}
                    disabled={readOnly}
                    onChange={event =>
                      update({
                        columns: event.target.checked
                          ? [...columns, column]
                          : columns.filter(item => item !== column),
                        activeRunId: null,
                      })
                    }
                    className="accent-primary"
                  />
                  {column}
                </label>
              ))}
              {!allowedColumns.length && (
                <p className="text-sm text-muted">분석 가능한 숫자 컬럼이 없습니다.</p>
              )}
            </fieldset>
          </div>
        ) : tab === 'result' ? (
          <MissionAnalysisStatistics run={currentRun} />
        ) : (
          <div
            tabIndex={0}
            aria-label="분석 작업 이력 스크롤 영역"
            className="min-h-0 flex-1 overflow-auto overscroll-contain"
          >
            {!history.length ? (
              <p className="py-12 text-center text-sm text-muted">실행한 분석 작업이 없습니다.</p>
            ) : (
              <MissionWorkHistoryTable
                caption="데이터 분석 실행 이력"
                columns={[
                  ['순서', 'w-12'],
                  ['작업', 'w-28'],
                  ['대상 데이터셋', 'min-w-48'],
                  ['처리 조건', 'min-w-40'],
                  ['처리 결과', 'w-28'],
                  ['관리', 'w-36'],
                ]}
              >
                {history.map((run, index) => (
                  <tr key={run.id} className="align-top hover:bg-background">
                    <td className="px-3 py-4 text-muted">{index + 1}</td>
                    <th scope="row" className="px-3 py-4 font-semibold text-text">
                      기초 통계
                    </th>
                    <td className="px-3 py-4 text-text">{run.targetName}</td>
                    <td className="px-3 py-4 text-muted">{run.columns.join(' · ')}</td>
                    <td className="px-3 py-4 text-primary">{run.result.length}개 컬럼</td>
                    <td className="px-3 py-4">
                      <button
                        type="button"
                        disabled={
                          readOnly ||
                          !targets.some(
                            target =>
                              target.id === run.targetId && target.fingerprint === run.fingerprint
                          )
                        }
                        onClick={() => {
                          const target = targets.find(
                            item => item.id === run.targetId && item.fingerprint === run.fingerprint
                          );
                          analysisState.updateWorkspace(key, {
                            selection: { id: target.id, fingerprint: target.fingerprint },
                            columns: run.columns,
                            activeRunId: run.id,
                            tab: 'settings',
                          });
                          setError('');
                        }}
                        className={secondaryButtonClass}
                      >
                        조건 불러오기
                      </button>
                    </td>
                  </tr>
                ))}
              </MissionWorkHistoryTable>
            )}
          </div>
        )}
        <footer className="mt-4 flex shrink-0 items-center justify-end gap-3 border-t border-border pt-4">
          {error && (
            <p role="alert" className="mr-auto text-xs text-primary">
              {error}
            </p>
          )}
          {tab === 'settings' ? (
            <button
              type="button"
              disabled={readOnly || !columns.length}
              onClick={execute}
              className={primaryButtonClass}
            >
              분석 실행
            </button>
          ) : (
            <button
              type="button"
              disabled={!selected}
              onClick={() => update({ tab: 'settings' })}
              className={primaryButtonClass}
            >
              분석 설정
            </button>
          )}
        </footer>
      </section>
      <StudentMissionActionBar
        missionId={mission.id}
        current="analysis"
        previous="linkageSettings"
        reserveClassName="h-0"
      />
    </section>
  );
}

export default function StudentMissionAnalysisPage() {
  const { missionId } = useParams();
  const mission = studentMissions.find(item => item.id === missionId);
  if (!mission) return <p className="text-sm text-muted">해당 실습 미션을 찾을 수 없습니다.</p>;
  return <AnalysisWorkspace key={mission.id} mission={mission} />;
}
