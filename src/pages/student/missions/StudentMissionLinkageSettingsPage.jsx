import MissionLinkageSourceData from './MissionLinkageSourceData';
import { useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import useMissionLinkageAccess from '../../../hooks/useMissionLinkageAccess';
import useMissionLinkageTables from '../../../hooks/useMissionLinkageTables';
import { useStudentMissionStore } from '../../../stores/useStudentMissionStore';
import StudentMissionActionBar from '../../../layout/StudentMissionActionBar';
import { getStudentMissionDestination } from '../../../routes/studentMissionNavigation';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { studentMissions } from './studentMissionData';
import { createLinkageConfig, runMissionLinkage } from './missionLinkageEngine';
import { getMissionLinkageKey, getCurrentLinkageRun } from './missionLinkageState';
import MissionLinkageSettings from './MissionLinkageSettings';
import MissionLinkageResults from './MissionLinkageResults';
import MissionLinkageHistory from './MissionLinkageHistory';
import MissionSourceData from './MissionSourceData';

const emptyHistory = [];
function LoadedLinkageWorkspace({ mission, studentId, inputs, sourceId }) {
  const state = useStudentMissionStore();
  const key = getMissionLinkageKey(studentId, mission.id);
  const workspace = state.linkageWorkspaces[key];
  const history = state.linkageRuns[key] ?? emptyHistory;
  const defaults = useMemo(() => createLinkageConfig(inputs), [inputs]);
  const config = workspace?.sourceId === sourceId && workspace.config ? workspace.config : defaults;
  const run = history.find(item => item.id === workspace?.activeRunId);
  const currentRun = getCurrentLinkageRun(state, key, sourceId);
  const tab =
    workspace?.sourceId === sourceId
      ? (workspace.tab ?? (run ? 'result' : 'settings'))
      : 'settings';
  const [error, setError] = useState('');
  const [sourceDatasetId, setSourceDatasetId] = useState(inputs[0].id);
  const readOnly = !['notStarted', 'inProgress'].includes(mission.status);
  const preview = useMemo(() => {
    try {
      return { result: runMissionLinkage(inputs, config), error: '' };
    } catch (cause) {
      return { result: null, error: cause.message };
    }
  }, [inputs, config]);
  function change(next) {
    if (readOnly) return;
    state.saveLinkageDraft(key, sourceId, next);
    setError('');
  }
  function setTab(next) {
    if (workspace?.sourceId !== sourceId) state.saveLinkageDraft(key, sourceId, config);
    state.setLinkageTab(key, next);
    setError('');
  }
  function execute(nextConfig = config) {
    if (readOnly) return;
    const record = {
      id: crypto.randomUUID(),
      savedAt: new Date().toISOString(),
      sourceId,
      config: structuredClone(nextConfig),
      sources: inputs.map(input => ({
        id: input.id,
        name: input.name,
        versionId: input.versionId,
        fileAssetId: input.fileAssetId,
        fingerprint: input.fingerprint,
        columns: input.columns,
        processedRowCount: input.rows.length,
        preprocessingOperations: structuredClone(input.preprocessingOperations),
      })),
    };
    try {
      const result = runMissionLinkage(inputs, nextConfig);
      state.saveLinkageRun(key, { ...record, result, status: 'success', error: '' });
      setError('');
      toast.info('데이터 연계를 완료했습니다.');
    } catch (cause) {
      state.saveLinkageRun(key, { ...record, result: null, status: 'error', error: cause.message });
      setError(cause.message);
    }
  }
  return (
    <section
      aria-label="데이터 연계 작업"
      className="flex h-[calc(100dvh-6rem)] min-h-0 flex-col sm:h-[calc(100dvh-7.25rem)]"
    >
      <h1 className="sr-only">데이터 연계 설정 및 결과</h1>
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div
          aria-label="데이터 연계 보기"
          className="flex shrink-0 gap-3 overflow-x-auto border-b border-border whitespace-nowrap sm:gap-5"
        >
          {[
            ['source', '원본 데이터'],
            ['settings', '연계 설정'],
            ['result', '연계 결과'],
            ['history', '작업 이력'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
              className={`shrink-0 cursor-pointer border-b-2 pb-3 text-xs font-medium sm:text-sm ${tab === value ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'}`}
            >
              {label}
            </button>
          ))}
        </div>
        {tab === 'source' ? (
          <MissionLinkageSourceData
            inputs={inputs}
            datasetId={sourceDatasetId}
            onDatasetChange={setSourceDatasetId}
          />
        ) : tab === 'settings' ? (
          <div
            tabIndex={0}
            aria-label="연계 설정 스크롤 영역"
            className="min-h-0 flex-1 overflow-auto overscroll-contain pr-1"
          >
            <MissionLinkageSettings
              missionId={mission.id}
              inputs={inputs}
              config={config}
              onChange={change}
              disabled={readOnly}
              preview={preview}
            />
          </div>
        ) : tab === 'result' ? (
          <MissionLinkageResults run={run} current={Boolean(currentRun)} />
        ) : (
          <MissionLinkageHistory
            history={history}
            disabled={readOnly}
            onLoad={selected => {
              if (
                selected.config.datasetIds.length !== inputs.length ||
                inputs.some(input => !selected.config.datasetIds.includes(input.id))
              ) {
                setError('이 작업의 데이터셋을 다시 선택한 후 조건을 불러와 주세요.');
                return;
              }
              change(selected.config);
              setTab('settings');
            }}
            onRun={execute}
            onReset={() => {
              change(defaults);
              setTab('settings');
            }}
          />
        )}
        {(tab === 'settings' || tab === 'result' || error) && (
          <footer className="mt-4 flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
            {(error || (tab === 'settings' && preview.error)) && (
              <p
                role="alert"
                className="mr-auto max-h-20 overflow-y-auto text-xs leading-5 text-primary"
              >
                {error || preview.error}
              </p>
            )}
            {tab === 'settings' ? (
              <button
                type="button"
                disabled={readOnly}
                onClick={() => execute()}
                className="min-h-9 cursor-pointer rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:bg-border disabled:text-muted"
              >
                연계 실행
              </button>
            ) : tab === 'result' && !readOnly ? (
              <button
                type="button"
                onClick={() => setTab('settings')}
                className={secondaryButtonClass}
              >
                조건 수정
              </button>
            ) : null}
          </footer>
        )}
      </section>
      <StudentMissionActionBar
        missionId={mission.id}
        current="linkageSettings"
        previous="linkage"
        reserveClassName="h-0"
      />
    </section>
  );
}

function LinkageWorkspace({ mission, access }) {
  const tables = useMissionLinkageTables(access.selected, access.studentId, mission.id);
  if (tables.loading || tables.error)
    return (
      <section className="flex h-[calc(100dvh-6rem)] min-h-0 flex-col sm:h-[calc(100dvh-7.25rem)]">
        <div className="flex min-h-0 flex-1 rounded-2xl border border-border bg-surface p-5">
          <MissionSourceData
            datasetName="연계 데이터셋"
            source={{ loading: tables.loading, error: tables.error, retry: tables.retry }}
          />
        </div>
        <StudentMissionActionBar
          missionId={mission.id}
          current="linkageSettings"
          previous="linkage"
          reserveClassName="h-0"
        />
      </section>
    );
  return (
    <LoadedLinkageWorkspace
      mission={mission}
      studentId={access.studentId}
      inputs={tables.inputs}
      sourceId={tables.sourceId}
    />
  );
}

export default function StudentMissionLinkageSettingsPage() {
  const { missionId } = useParams();
  const access = useMissionLinkageAccess(missionId);
  const mission = studentMissions.find(item => item.id === missionId);
  if (!access.canConfigure || !mission)
    return <Navigate to={getStudentMissionDestination(missionId, 'linkage').to} replace />;
  return (
    <LinkageWorkspace key={`${access.studentId}-${missionId}`} mission={mission} access={access} />
  );
}
