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
import { studentMissions } from '../shared/studentMissionData';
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
import MissionPreprocessingConditions from './MissionPreprocessingConditions';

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
      'role',
      dataset.versions.find(item => item.id === dataset.currentVersionId)?.columns[0]
    )
  );
  const [tab, setTab] = useState('result');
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
    source.error || (mismatch ? '원본 데이터와 등록된 버전 정보가 일치하지 않습니다.' : '');
  const readOnly = !['notStarted', 'inProgress'].includes(mission.status);
  const completed = Boolean(session?.completed && !editing && !replay.error);
  const unavailable = readOnly || source.loading || Boolean(sourceError);
  const previousConditions = [
    ...(saved && !session ? [saved] : []),
    ...(store.preprocessingConditionHistory[key] ?? []),
  ].filter(
    (item, index, items) =>
      item.operations?.length &&
      items.findIndex(
        other =>
          other.sourceId === item.sourceId &&
          JSON.stringify(other.operations) === JSON.stringify(item.operations)
      ) === index
  );
  function save(nextOperations, complete = false, archivePrevious = false) {
    store.savePreprocessingSession(key, {
      sourceId,
      operations: nextOperations,
      completed: complete,
      archivePrevious,
    });
    setError('');
  }
  function apply() {
    if (unavailable || completed || replay.error) return;
    try {
      const nextOperations = editingOperation
        ? revisePreprocessingOperations(source.columns, source.rows, operations, editor.index, {
            ...settings,
          }).operations
        : [...operations, { ...settings }];
      const next = replayPreprocessing(source.columns, source.rows, nextOperations);
      save(nextOperations);
      setTab('result');
      const last = next.history[editingOperation ? editor.index : next.history.length - 1];
      toast.info(
        last.kind === 'duplicate' && last.method === 'check'
          ? `${last.affected}개 중복 행을 확인했습니다. 전처리 결과에서 확인 대상을 표시합니다.`
          : `${last.label} 적용 · ${last.affected}개 처리·확인`
      );
    } catch (cause) {
      setError(cause.message);
    }
  }
  // Keep absolutely positioned table captions inside the viewport-bound workspace.
  return (
    <div className="relative flex h-[calc(100dvh-6rem)] min-h-0 flex-col overflow-hidden sm:h-[calc(100dvh-7.25rem)]">
      <div className="mb-3 shrink-0">
        <MissionPreprocessingConditions
          conditions={previousConditions}
          disabled={unavailable || completed || editingOperation}
          onLoad={selected => {
            try {
              replayPreprocessing(source.columns, source.rows, selected.operations);
              store.savePreprocessingSession(key, {
                sourceId,
                operations: structuredClone(selected.operations),
                completed: false,
                archivePrevious: true,
              });
              setError('');
              setTab('result');
              toast.info(
                '이전 작업 조건을 현재 데이터에 적용했습니다. 결과를 확인하고 저장해 주세요.'
              );
            } catch (cause) {
              setError(`이전 조건을 적용할 수 없습니다. ${cause.message}`);
            }
          }}
        />
      </div>
      <div className="grid min-h-0 flex-1 items-stretch gap-5 overflow-y-auto overscroll-contain lg:grid-cols-[16rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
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
          disabled={unavailable || completed || Boolean(replay.error)}
          error={error || replay.error}
        />
        {source.loading || sourceError ? (
          <section className="flex min-h-96 min-w-0 rounded-2xl border border-border bg-surface p-5 lg:min-h-0 lg:overflow-hidden">
            <MissionSourceData
              datasetName={dataset.name}
              source={{ ...source, error: sourceError }}
            />
          </section>
        ) : (
          <MissionPreprocessingPreview
            columns={source.columns}
            originalRows={source.rows}
            result={replay.result}
            sourceChanged={Boolean(saved && !session)}
            restorationFailed={Boolean(replay.error)}
            tab={tab}
            onTabChange={setTab}
            completed={completed}
            editing={editing}
            editingOperation={editingOperation}
            onCancelEdit={() => {
              store.cancelPreprocessingEdit(key);
              setError('');
            }}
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
            disabled={unavailable}
            hasOperations={operations.length > 0}
            onComplete={() => {
              if (unavailable || replay.error || editingOperation || !replay.result.rows.length)
                return;
              save(operations, true);
              toast.info('전처리 결과를 저장했습니다.');
            }}
            onEdit={() => store.beginPreprocessingEdit(key, sourceId)}
            onReset={() => {
              if (!unavailable && !completed && !editingOperation) setResetOpen(true);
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
              setTab('result');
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
        previous="governance"
        next="linkage"
        nextDisabled={!completed || unavailable || Boolean(replay.error)}
        nextDisabledReason={
          source.loading
            ? '원본 데이터를 불러오는 중입니다.'
            : sourceError || replay.error || '전처리 결과를 저장해 주세요.'
        }
        reserveClassName="h-0"
      />
    </div>
  );
}

export default function StudentMissionPreprocessingPage() {
  const { missionId } = useParams();
  const mission = studentMissions.find(item => item.id === missionId);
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
              getStudentMissionDestination(mission.id, access.dataset ? 'governance' : 'dataset').to
            }
            className={`${secondaryButtonClass} mt-4`}
          >
            {access.dataset ? '보안 및 거버넌스 판단' : '데이터 선택'}
          </Link>
        </section>
        <StudentMissionActionBar
          missionId={mission.id}
          current="preprocessing"
          previous="governance"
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
