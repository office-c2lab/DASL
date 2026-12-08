import MissionLinkageTargetData from './MissionLinkageTargetData';
import { LINKAGE_PRIVACY_VERSION } from './missionLinkagePrivacy';
import { getLinkageResultReadiness, getSingleDatasetSkipReadiness } from './missionLinkageQuality';
import { previewLinkageConditions } from './missionLinkagePreviewState';
import { getCurrentLinkageSkip } from './missionLinkageState';
import { useMemo, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import useMissionLinkageAccess from '../../../../hooks/useMissionLinkageAccess';
import useMissionLinkageTables from '../../../../hooks/useMissionLinkageTables';
import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import { studentMissions } from '../shared/studentMissionData';
import {
  createLinkageConfig,
  runMissionLinkage,
  getLinkageKeyErrors,
} from './missionLinkageEngine';
import {
  getMissionLinkageKey,
  getCurrentLinkageRun,
  getLinkageSourceSignature,
} from './missionLinkageState';
import MissionLinkageSettings from './MissionLinkageSettings';
import MissionLinkageResults from './MissionLinkageResults';
import MissionLinkageHistory from './MissionLinkageHistory';
import MissionSourceData from '../shared/MissionSourceData';
import ConfirmDialog from '../../../../components/dialogs/ConfirmDialog';
import {
  secondaryButtonClass,
  primaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import { getConfirmedLinkageRun, getLinkageSourceChanges } from './missionLinkageState';

const emptyHistory = [];
function LoadedLinkageWorkspace({
  mission,
  studentId,
  inputs,
  sourceId,
  datasetChoices,
  availableInputs,
  resource,
  initialTab,
}) {
  const state = useStudentMissionStore();
  const key = getMissionLinkageKey(studentId, mission.id);
  const workspace = state.linkageWorkspaces[key];
  const history = state.linkageRuns[key] ?? emptyHistory;
  const defaults = useMemo(() => createLinkageConfig(inputs), [inputs]);
  const config = workspace?.sourceId === sourceId && workspace.config ? workspace.config : defaults;
  const run = history.find(item => item.id === workspace?.activeRunId);
  const currentRun = getCurrentLinkageRun(state, key, sourceId);
  const confirmed = getConfirmedLinkageRun(state, key, sourceId);
  const skipped = getCurrentLinkageSkip(state, key, sourceId);
  const editing = Boolean(workspace?.editing);
  const [pendingRun, setPendingRun] = useState(null);
  const tab = workspace?.tab ?? (inputs.length ? initialTab : 'source');
  const canConfigure = inputs.length > 0 && !resource.loading && !resource.error;
  const [error, setError] = useState('');
  const sourceDatasetId = workspace?.previewDatasetId ?? '';
  const readOnly = !['notStarted', 'inProgress'].includes(mission.status);
  const preview = useMemo(() => previewLinkageConditions(inputs, config), [inputs, config]);
  const readiness = getLinkageResultReadiness(currentRun?.result, currentRun?.config);
  const canSave = Boolean(currentRun && preview.valid && readiness.canComplete);
  const displayedReadiness = run?.result ? getLinkageResultReadiness(run.result, run.config) : null;
  const footerError =
    !skipped &&
    (error ||
      (tab === 'settings' &&
      preview.error &&
      !getLinkageKeyErrors(inputs, config).includes(preview.error)
        ? preview.error
        : ''));
  const footerMessage =
    footerError ||
    (!skipped && tab === 'result' && displayedReadiness?.message
      ? displayedReadiness.title || displayedReadiness.message
      : editing && tab !== 'source' && !skipped && !canSave && !preview.error
        ? currentRun && !readiness.canComplete
          ? readiness.title
          : '현재 조건으로 연계를 실행한 후 수정 사항을 저장해 주세요.'
        : '');

  const skipReadiness = useMemo(
    () =>
      inputs.length === 1
        ? getSingleDatasetSkipReadiness(inputs[0])
        : { allowed: false, reason: '' },
    [inputs]
  );
  function change(next) {
    if (readOnly || confirmed || skipped) return;
    state.saveLinkageDraft(key, sourceId, next);
    setError('');
  }
  function changeTarget(previousId, nextId) {
    if (readOnly || confirmed || skipped || previousId === nextId) return;
    const selected = datasetChoices.find(item => item.dataset.id === nextId);
    if (!selected?.allowed) return;
    state.saveLinkageDraft(key, sourceId, config);
    if (!state.replaceLinkageTarget(studentId, mission.id, previousId, selected.dataset))
      setError('이미 선택했거나 전처리가 완료되지 않은 데이터셋은 선택할 수 없습니다.');
  }
  function setTab(next) {
    if (next === 'settings' && !canConfigure) return;
    if (next === 'settings' && workspace?.sourceId !== sourceId)
      state.saveLinkageDraft(key, sourceId, config);
    state.setLinkageTab(key, next);
    setError('');
  }
  function execute(nextConfig = config) {
    if (readOnly || confirmed || skipped || !canConfigure) return;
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
      toast.info('연계를 실행했습니다. 결과를 확인한 후 연계 완료를 눌러 주세요.');
    } catch (cause) {
      state.saveLinkageRun(key, { ...record, result: null, status: 'error', error: cause.message });
      setError(cause.message);
    }
  }
  function canUsePrevious(selected) {
    if (
      selected.config.datasetIds.length !== inputs.length ||
      inputs.some(input => !selected.config.datasetIds.includes(input.id))
    ) {
      setError('이 작업의 데이터셋을 다시 선택한 후 조건을 불러와 주세요.');
      return false;
    }
    return true;
  }
  function requestRerun(selected) {
    if (!canUsePrevious(selected)) return;
    if (getLinkageSourceChanges(selected, inputs).length) setPendingRun(selected);
    else execute(selected.config);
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
            ['source', '연계 대상 데이터'],
            ['settings', '연계 설정'],
            ['result', '연계 결과'],
            ['history', '작업 이력'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
              disabled={value === 'settings' && !canConfigure}
              className={`shrink-0 cursor-pointer border-b-2 pb-3 text-xs font-medium sm:text-sm ${tab === value ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'} disabled:cursor-not-allowed disabled:text-disabled`}
            >
              {label}
            </button>
          ))}
        </div>
        {tab === 'source' ? (
          <MissionLinkageTargetData
            entries={datasetChoices}
            inputs={availableInputs}
            previewId={sourceDatasetId}
            onPreview={id => state.setLinkagePreviewDataset(key, id)}
            onToggle={(dataset, selected) => {
              if (readOnly || confirmed || skipped) return;
              state.setLinkageTab(key, 'source');
              state.selectLinkageDataset(studentId, mission.id, dataset, selected);
              setError('');
            }}
            disabled={readOnly || Boolean(confirmed || skipped)}
            loading={resource.loading}
            error={resource.error}
            retry={resource.retry}
          />
        ) : tab === 'settings' && !canConfigure ? (
          <MissionSourceData
            datasetName="연계"
            dataLabel="연계 대상 데이터"
            source={{
              loading: resource.loading,
              error:
                resource.error ||
                (!inputs.length ? '연계 대상 데이터 탭에서 데이터셋을 선택해 주세요.' : ''),
              retry: resource.retry,
            }}
          />
        ) : tab === 'settings' ? (
          <div
            tabIndex={0}
            aria-label="연계 설정 스크롤 영역"
            className="min-h-0 flex-1 overflow-auto overscroll-contain pr-1"
          >
            <div className="mx-auto w-full max-w-4xl">
              {inputs.length === 1 && !skipped && (
                <p className="mt-4 rounded-lg bg-background p-3 text-sm leading-6 text-muted">
                  데이터셋이 1개입니다. 연계가 필요하지 않으면 하단의 ‘연계 생략’을 선택할 수
                  있습니다.
                </p>
              )}
              <MissionLinkageSettings
                missionId={mission.id}
                inputs={inputs}
                config={config}
                onChange={change}
                disabled={readOnly || Boolean(confirmed || skipped)}
                preview={preview}
                datasetChoices={datasetChoices}
                onTargetChange={changeTarget}
                onDatasetSelection={() => setTab('source')}
              />
            </div>
          </div>
        ) : tab === 'result' && skipped ? (
          <div
            role="status"
            className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center"
          >
            <h2 className="text-lg font-semibold text-text">연계 생략</h2>
            <p className="text-sm leading-6 text-muted">
              {inputs[0].name}의 전처리 완료 데이터를 단독 분석에 사용합니다.
            </p>
            <p className="text-xs text-muted">현재 데이터 버전에 대해 연계 단계를 완료했습니다.</p>
          </div>
        ) : tab === 'result' ? (
          <MissionLinkageResults
            run={run}
            current={Boolean(currentRun)}
            datasetName={`${mission.title.replace(/\s*(연계\s*)?분석$/, '')} 연계 데이터`}
          />
        ) : (
          <MissionLinkageHistory
            history={history}
            disabled={readOnly || Boolean(confirmed || skipped)}
            confirmedRunId={
              history.find(item => item.id === workspace?.confirmedRunId)?.sourceId === sourceId &&
              getLinkageResultReadiness(
                history.find(item => item.id === workspace?.confirmedRunId)?.result,
                history.find(item => item.id === workspace?.confirmedRunId)?.config
              ).canComplete
                ? workspace?.confirmedRunId
                : null
            }
            onLoad={selected => {
              if (!canUsePrevious(selected)) return;
              const changes = getLinkageSourceChanges(selected, inputs);
              if (changes.length)
                toast.info(`${changes.join(' · ')}. 현재 데이터에 이전 조건을 적용합니다.`);
              change(selected.config);
              setTab('settings');
            }}
            onRun={requestRerun}
          />
        )}
        <footer className="mt-4 grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-border pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            {tab === 'result' && run?.result?.privacyVersion === LINKAGE_PRIVACY_VERSION && (
              <div
                aria-label="연계 일치 현황"
                className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums"
              >
                <span className="text-primary">
                  일치 {run.result.matchedGroups.toLocaleString()}개
                </span>
                <span className="text-muted">
                  불일치 {run.result.unmatchedGroups.toLocaleString()}개
                </span>
              </div>
            )}
          </div>
          <div className="order-first col-span-2 min-w-0 text-center lg:order-none lg:col-span-1">
            {footerMessage && (
              <p
                role={
                  footerError ||
                  (tab === 'result' && displayedReadiness && !displayedReadiness.canComplete)
                    ? 'alert'
                    : 'status'
                }
                title={tab === 'result' ? displayedReadiness?.message : undefined}
                className={`max-h-20 overflow-y-auto text-xs leading-5 ${footerError ? 'text-primary' : 'text-muted'}`}
              >
                {footerMessage}
              </p>
            )}
          </div>
          <div
            aria-label="연계 작업 버튼"
            className="flex flex-wrap items-center justify-end gap-3"
          >
            {editing && (
              <button
                type="button"
                disabled={readOnly}
                onClick={() => {
                  state.cancelLinkageEdit(key);
                  setError('');
                }}
                className={secondaryButtonClass}
              >
                수정 취소
              </button>
            )}
            {skipped ? (
              <button
                type="button"
                disabled={readOnly}
                className={primaryButtonClass}
                onClick={() => state.resumeSkippedLinkage(key)}
              >
                연계 설정하기
              </button>
            ) : confirmed ? (
              <button
                type="button"
                disabled={readOnly}
                onClick={() => state.beginLinkageEdit(key)}
                className={primaryButtonClass}
              >
                연계 수정
              </button>
            ) : tab === 'source' ? (
              <button
                type="button"
                disabled={!canConfigure}
                onClick={() => setTab('settings')}
                className={primaryButtonClass}
              >
                연계 설정
              </button>
            ) : (
              <>
                {inputs.length === 1 && (
                  <button
                    type="button"
                    disabled={readOnly || !skipReadiness.allowed}
                    title={skipReadiness.reason || '집계 조건 입력 없이 연계 단계를 생략합니다.'}
                    className={secondaryButtonClass}
                    onClick={() => {
                      if (readOnly || !skipReadiness.allowed) return;
                      const dataset = datasetChoices.find(
                        item => item.dataset.id === inputs[0].id
                      )?.dataset;
                      state.saveLinkageDraft(key, sourceId, config);
                      if (dataset && state.skipLinkage(key, dataset, inputs[0])) {
                        setError('');
                        toast.info('단일 데이터셋의 연계를 생략했습니다.');
                      }
                    }}
                  >
                    연계 생략
                  </button>
                )}
                {tab === 'settings' && (
                  <button
                    type="button"
                    disabled={readOnly || Boolean(preview.error)}
                    onClick={() => execute()}
                    className="min-h-9 cursor-pointer rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:bg-border disabled:text-muted"
                  >
                    연계 실행
                  </button>
                )}
                <button
                  type="button"
                  disabled={readOnly || !canSave}
                  title={
                    !canSave
                      ? currentRun && !readiness.canComplete
                        ? `${readiness.title} ${readiness.message}`
                        : '현재 조건과 일치하는 유효한 최신 실행 결과가 있어야 저장할 수 있습니다.'
                      : undefined
                  }
                  onClick={() => {
                    if (readOnly || !canSave) return;
                    if (state.completeLinkage(key, sourceId)) {
                      setError('');
                      toast.info('연계 결과를 확정했습니다.');
                    }
                  }}
                  className={primaryButtonClass}
                >
                  {editing ? '수정 사항 저장' : '연계 완료'}
                </button>
              </>
            )}
          </div>
        </footer>
      </section>
      {pendingRun && (
        <ConfirmDialog
          title="현재 데이터로 재실행"
          description={
            <>
              <p>이전 실행 이후 데이터가 변경되었습니다.</p>
              {getLinkageSourceChanges(pendingRun, inputs).map(message => (
                <p key={message}>{message}</p>
              ))}
              <p className="mt-3">
                이전 조건을 현재 버전의 전처리 데이터에 적용하여 새 작업으로 실행하시겠습니까?
              </p>
            </>
          }
          confirmLabel="현재 데이터로 실행"
          onCancel={() => setPendingRun(null)}
          onConfirm={() => {
            const selected = pendingRun;
            setPendingRun(null);
            execute(selected.config);
          }}
        />
      )}
      <StudentMissionActionBar
        missionId={mission.id}
        current="linkage"
        previous="preprocessing"
        next="analysis"
        nextDisabled={!confirmed && !skipped}
        nextDisabledReason="연계 결과를 확정하거나 단일 데이터셋의 연계를 생략해 주세요."
        reserveClassName="h-0"
      />
    </section>
  );
}

function LinkageWorkspace({ mission, access, initialTab }) {
  const order = useStudentMissionStore(
    state =>
      state.linkageWorkspaces[getMissionLinkageKey(access.studentId, mission.id)]?.config
        ?.datasetIds
  );
  const available = access.entries.filter(entry => entry.allowed).map(entry => entry.dataset);
  const tables = useMissionLinkageTables(available, access.studentId, mission.id);
  const selectedIds = new Set(access.selected.map(dataset => dataset.id));
  const inputs = tables.inputs
    .filter(input => selectedIds.has(input.id))
    .sort((left, right) => {
      const position = id => (order?.includes(id) ? order.indexOf(id) : Number.MAX_SAFE_INTEGER);
      return position(left.id) - position(right.id);
    });
  return (
    <LoadedLinkageWorkspace
      mission={mission}
      studentId={access.studentId}
      inputs={inputs}
      sourceId={getLinkageSourceSignature(inputs)}
      datasetChoices={access.entries}
      availableInputs={tables.inputs}
      resource={tables}
      initialTab={initialTab}
    />
  );
}

export default function StudentMissionLinkageSettingsPage() {
  const { missionId } = useParams();
  const location = useLocation();
  const access = useMissionLinkageAccess(missionId);
  const mission = studentMissions.find(item => item.id === missionId);
  if (!mission) return <p className="text-sm text-muted">해당 실습 미션을 찾을 수 없습니다.</p>;
  return (
    <LinkageWorkspace
      key={`${access.studentId}-${missionId}`}
      mission={mission}
      access={access}
      initialTab={location.pathname.endsWith('/settings') ? 'settings' : 'source'}
    />
  );
}
