import MissionToolContent from '../../../../layout/MissionToolContent';
import ConfirmDialog from '../../../../components/dialogs/ConfirmDialog';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import useDatasetTable from '../../../../hooks/useDatasetTable';
import useMissionPreprocessingAccess from '../../../../hooks/useMissionPreprocessingAccess';
import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';
import useStudentMissionDefinition from '../../../../hooks/useStudentMissionDefinition';
import { getMissionDatasetKey } from '../profiling/missionProfiling';
import {
  getCurrentPreprocessingSession,
  revisePreprocessingOperations,
  togglePreprocessingOperation,
  resetPreprocessingOperations,
  getPreprocessingSourceId,
  replayPreprocessing,
  createPreprocessingSettings,
} from './missionPreprocessing';
import MissionSourceData from '../shared/MissionSourceData';
import MissionPreprocessingSettings from './MissionPreprocessingSettings';
import MissionPreprocessingPreview from './MissionPreprocessingPreview';
import MissionPreprocessingActions from './MissionPreprocessingActions';

const emptyOperations = [];
function DatasetPreprocessing({ mission, dataset, studentId }) {
  const source = useDatasetTable(dataset);
  const store = useStudentMissionStore();
  const key = getMissionDatasetKey(studentId, mission.id, dataset.id);
  const saved = store.preprocessingSessions[key];
  const session = getCurrentPreprocessingSession(dataset, key, store);
  const sourceId = session?.sourceId ?? getPreprocessingSourceId(dataset, key, store);
  const operations = session?.operations ?? emptyOperations;
  const [newSettings, setSettings] = useState(() =>
    createPreprocessingSettings(
      'missing',
      dataset.versions.find(item => item.id === dataset.currentVersionId)?.columns[0]
    )
  );
  const [tab, setTab] = useState('source');
  const [error, setError] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const editing = Boolean(session?.editing);
  const editor = session?.editor;
  const settings = editor?.settings ?? newSettings;
  const editingOperation = Number.isInteger(editor?.index);
  const replay = useMemo(() => {
    try {
      return { result: replayPreprocessing(source.columns, source.rows, operations), error: '' };
    } catch (cause) {
      return {
        result: replayPreprocessing(source.columns, source.rows),
        error: `저장된 작업을 복원하지 못했습니다. 원본으로 초기화해 주세요. ${cause.message}`,
      };
    }
  }, [source.columns, source.rows, operations]);
  const settingsTable = useMemo(() => {
    if (!editingOperation) return replay.result;
    try {
      return replayPreprocessing(source.columns, source.rows, operations.slice(0, editor.index));
    } catch {
      return replay.result;
    }
  }, [editingOperation, editor, replay.result, source.columns, source.rows, operations]);
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  const mismatch =
    source.table &&
    (source.columns.length !== version.columns.length ||
      source.columns.some((column, index) => column !== version.columns[index]) ||
      source.rows.length !== version.rowCount);
  const sourceError =
    source.error || (mismatch ? '원본 데이터와 등록된 데이터 정보가 일치하지 않습니다.' : '');
  const readOnly = !['notStarted', 'inProgress'].includes(mission.status);
  const completed = Boolean(session?.completed && !editing && !replay.error);
  const unavailable = readOnly || source.loading || Boolean(sourceError);
  function save(nextOperations, complete = false, archivePrevious = false) {
    store.savePreprocessingSession(key, {
      sourceId,
      operations: nextOperations,
      completed: complete,
      archivePrevious,
    });
    setError('');
  }
  function apply(operation = settings) {
    if (unavailable || completed || replay.error) return false;
    try {
      const nextOperations = editingOperation
        ? revisePreprocessingOperations(source.columns, source.rows, operations, editor.index, {
            ...operation,
          }).operations
        : [...operations, { ...operation }];
      const next = replayPreprocessing(source.columns, source.rows, nextOperations);
      save(nextOperations);
      setTab('result');
      const last = next.history[editingOperation ? editor.index : next.history.length - 1];
      toast.info(
        last.kind === 'duplicate' && last.method === 'check'
          ? `${last.affected}개 중복 행을 확인했습니다. 전처리 결과에서 확인 대상을 표시합니다.`
          : `${last.label} 적용 · ${last.affected}개 처리·확인`
      );
      return true;
    } catch (cause) {
      setError(cause.message);
      return false;
    }
  }
  // Keep absolutely positioned table captions inside the viewport-bound workspace.
  return (
    <div className="relative flex h-[calc(100dvh-6rem)] min-h-0 flex-col overflow-hidden sm:h-[calc(100dvh-7.25rem)]">
      <div className="grid min-h-0 flex-1 items-stretch gap-5 overflow-y-auto overscroll-contain lg:grid-cols-1 lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        <MissionToolContent>
          <MissionPreprocessingSettings
            columns={source.columns}
            settings={settings}
            onChange={value => {
              if (editingOperation)
                store.updatePreprocessingEditor(key, { ...editor, settings: value });
              else setSettings(value);
              setError('');
            }}
            table={settingsTable}
            editingOperation={editingOperation}
            onCancelOperation={() => {
              store.updatePreprocessingEditor(key, null);
              setError('');
            }}
            onApply={apply}
            onReset={() => {
              if (!unavailable && !completed && !editingOperation) setResetOpen(true);
            }}
            resetDisabled={unavailable || completed || editingOperation || !operations.length}
            disabled={unavailable || completed || Boolean(replay.error)}
            completed={completed}
            error={error || replay.error}
            actions={
              <MissionPreprocessingActions
                completed={completed}
                editing={editing}
                disabled={unavailable}
                saveDisabled={
                  unavailable ||
                  Boolean(replay.error) ||
                  editingOperation ||
                  !replay.result.rows.length
                }
                disabledReason={
                  source.loading
                    ? '원본 데이터를 불러오는 중입니다.'
                    : sourceError ||
                      replay.error ||
                      (editingOperation
                        ? '작업 수정을 적용하거나 취소해 주세요.'
                        : !replay.result.rows.length
                          ? '저장할 데이터가 없습니다.'
                          : '')
                }
                onCancelEdit={() => {
                  if (unavailable) return;
                  store.cancelPreprocessingEdit(key);
                  setError('');
                }}
                onComplete={() => {
                  if (unavailable || replay.error || editingOperation || !replay.result.rows.length)
                    return;
                  save(operations, true);
                  toast.info('전처리를 완료했습니다.');
                }}
                onEdit={() => {
                  if (!unavailable) store.beginPreprocessingEdit(key, sourceId);
                }}
              />
            }
          />
        </MissionToolContent>
        {source.loading || sourceError ? (
          <section className="flex min-h-96 min-w-0 rounded-2xl border border-border bg-surface p-5 lg:min-h-0 lg:overflow-hidden">
            <MissionSourceData
              dataset={dataset}
              datasetName={dataset.name}
              source={{ ...source, error: sourceError }}
            />
          </section>
        ) : (
          <MissionPreprocessingPreview
            dataset={dataset}
            columns={source.columns}
            originalRows={source.rows}
            result={replay.result}
            sourceChanged={Boolean(saved && !session)}
            tab={tab}
            onTabChange={setTab}
            historyDisabled={unavailable || completed || editingOperation}
            onToggleOperation={index => {
              if (unavailable || completed || editingOperation) return;
              try {
                const next = togglePreprocessingOperation(
                  source.columns,
                  source.rows,
                  operations,
                  index
                );
                save(next.operations);
                toast.info(
                  `${index + 1}번 작업을 ${operations[index].reverted ? '다시 실행했습니다' : '되돌렸습니다'}.`
                );
              } catch (cause) {
                setError(
                  `${operations[index]?.reverted ? '다시 실행' : '되돌리기'}에 실패했습니다. ${cause.message}`
                );
              }
            }}
          />
        )}
      </div>
      {resetOpen && (
        <ConfirmDialog
          title="원본으로 초기화"
          description="데이터를 원본으로 초기화하시겠습니까? 기존 작업 이력은 유지되며 초기화 작업이 이력에 추가됩니다."
          confirmLabel="초기화"
          disabled={unavailable || completed || editingOperation}
          onCancel={() => setResetOpen(false)}
          onConfirm={() => {
            if (unavailable || completed || editingOperation) return;
            setResetOpen(false);
            try {
              const next = resetPreprocessingOperations(source.columns, source.rows, operations);
              save(next.operations, false, true);
              setTab('source');
              toast.info('원본으로 초기화했습니다. 작업 이력은 유지됩니다.');
            } catch (cause) {
              setError(cause.message);
            }
          }}
        />
      )}
      <StudentMissionActionBar
        missionId={mission.id}
        current="preprocessing"
        previous="profiling"
        next="analysis"
        nextDisabled={!completed || unavailable || Boolean(replay.error)}
        nextDisabledReason={
          source.loading
            ? '원본 데이터를 불러오는 중입니다.'
            : sourceError || replay.error || '전처리 완료를 눌러 주세요.'
        }
        reserveClassName="h-0"
      />
    </div>
  );
}

export default function StudentMissionPreprocessingPage() {
  const { missionId } = useParams();
  const mission = useStudentMissionDefinition(missionId);
  const access = useMissionPreprocessingAccess(missionId);
  const sourceAvailable = access.dataset?.versions.some(
    version => version.id === access.dataset.currentVersionId && version.fileAssetId
  );
  if (!mission)
    return (
      <section className="rounded-2xl border border-border bg-surface p-5">
        <p className="text-sm text-muted">해당 실습 미션을 찾을 수 없습니다.</p>
        <Link to="/student/missions" className={`${secondaryButtonClass} mt-4`}>
          실습 미션 목록
        </Link>
      </section>
    );
  if (!access.allowed || !sourceAvailable)
    return (
      <>
        <section
          role="status"
          className="rounded-2xl border border-border bg-surface px-5 py-16 text-center text-sm text-muted"
        >
          <p>
            {!access.allowed ? access.reason : '선택한 데이터셋에 등록된 원본 파일이 없습니다.'}
          </p>
          <Link
            to={
              getStudentMissionDestination(mission.id, access.dataset ? 'profiling' : 'dataset').to
            }
            className={`${secondaryButtonClass} mt-4`}
          >
            {access.dataset ? '데이터 프로파일링' : '데이터 선택'}
          </Link>
        </section>
        <StudentMissionActionBar
          missionId={mission.id}
          current="preprocessing"
          previous="profiling"
        />
      </>
    );
  return (
    <section aria-label="데이터 전처리">
      <DatasetPreprocessing
        key={`${access.studentId}-${mission.id}-${access.dataset.id}-${access.dataset.currentVersionId}`}
        mission={mission}
        dataset={access.dataset}
        studentId={access.studentId}
      />
    </section>
  );
}
