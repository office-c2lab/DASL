import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import useDatasetTable from '../../../hooks/useDatasetTable';
import useMissionPreprocessingAccess from '../../../hooks/useMissionPreprocessingAccess';
import { useStudentMissionStore } from '../../../stores/useStudentMissionStore';
import StudentMissionActionBar from '../../../layout/StudentMissionActionBar';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { getStudentMissionDestination } from '../../../routes/studentMissionNavigation';
import { studentMissions } from './studentMissionData';
import { getMissionDatasetKey } from './missionProfiling';
import {
  applyPreprocessingOperation,
  getPreprocessingSourceId,
  replayPreprocessing,
  createPreprocessingSettings,
} from './missionPreprocessing';
import MissionSourceData from './MissionSourceData';
import MissionPreprocessingSettings from './MissionPreprocessingSettings';
import MissionPreprocessingPreview from './MissionPreprocessingPreview';

const emptyOperations = [];
function DatasetPreprocessing({ mission, dataset, studentId }) {
  const source = useDatasetTable(dataset);
  const store = useStudentMissionStore();
  const key = getMissionDatasetKey(studentId, mission.id, dataset.id);
  const sourceId = getPreprocessingSourceId(dataset, key, store);
  const saved = store.preprocessingSessions[key];
  const session = saved?.sourceId === sourceId ? saved : null;
  const operations = session?.operations ?? emptyOperations;
  const [settings, setSettings] = useState(() =>
    createPreprocessingSettings(
      'role',
      dataset.versions.find(item => item.id === dataset.currentVersionId)?.columns[0]
    )
  );
  const [tab, setTab] = useState('result');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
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
  function save(nextOperations, complete = false) {
    store.savePreprocessingSession(key, {
      sourceId,
      operations: nextOperations,
      completed: complete,
    });
    setError('');
  }
  function apply() {
    if (unavailable || completed || replay.error) return;
    try {
      const next = applyPreprocessingOperation(replay.result, settings);
      save([...operations, { ...settings }]);
      setTab('result');
      const last = next.history.at(-1);
      toast.message(`${last.label} 적용 · ${last.affected}개 처리·확인`);
    } catch (cause) {
      setError(cause.message);
    }
  }
  return (
    <div className="flex h-[calc(100dvh-6rem)] min-h-0 flex-col sm:h-[calc(100dvh-7.25rem)]">
      {saved && !session && (
        <p
          role="status"
          className="mb-4 max-h-24 shrink-0 overflow-y-auto rounded-lg bg-soft-blue p-3 text-xs leading-5 text-primary"
        >
          원본 또는 검토 결과가 변경되어 현재 데이터를 기준으로 전처리를 다시 진행합니다.
        </p>
      )}
      <div className="grid min-h-0 flex-1 items-stretch gap-5 overflow-y-auto overscroll-contain lg:grid-cols-[16rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-visible">
        <MissionPreprocessingSettings
          columns={source.columns}
          settings={settings}
          onChange={value => {
            setSettings(value);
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
            tab={tab}
            onTabChange={setTab}
            completed={completed}
            disabled={unavailable}
            hasOperations={operations.length > 0}
            onComplete={() => {
              if (unavailable || replay.error || !replay.result.rows.length) return;
              save(operations, true);
              setEditing(false);
              toast.message('전처리 결과를 저장했습니다.');
            }}
            onEdit={() => setEditing(true)}
            onReset={() => {
              if (
                !unavailable &&
                !completed &&
                window.confirm('모든 전처리 작업을 취소하고 원본으로 초기화할까요?')
              ) {
                save([]);
                setTab('result');
              }
            }}
            onUndo={() => {
              if (!unavailable && !completed) save(operations.slice(0, -1));
            }}
          />
        )}
      </div>
      <StudentMissionActionBar
        missionId={mission.id}
        current="preprocessing"
        previous="governance"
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
