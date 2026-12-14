import { useCallback, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Download, Eye, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import MissionAssistantWorkspace from '../../../../layout/MissionAssistantWorkspace';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import MissionAiAssistantButton from '../shared/MissionAiAssistantButton';
import ConfirmDialog from '../../../../components/dialogs/ConfirmDialog';
import {
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useStudentDashboardStore } from '../../../../stores/useStudentDashboardStore';
import { useStudentSubmissionStore } from '../../../../stores/useStudentSubmissionStore';
import { studentMissions } from '../shared/studentMissionData';
import { emptyReport, getSubmissionError, getSubmissionTitle } from './missionSubmission';
import MissionReportContent from './MissionReportContent';
import MissionReportPrint from './MissionReportPrint';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';
import useMissionSubmissionAccess from '../../../../hooks/useMissionSubmissionAccess';
import { dashboardUsesDataset } from '../visualization/missionDashboard';
import {
  saveStudentPracticeCheckpoint,
  savePracticeBeforeNavigation,
} from '../../../../services/studentPracticeCheckpoint';

const tabs = [
  ['write', '보고서 작성'],
  ['preview', '결과물 확인'],
  ['history', '제출 내역'],
];
const formatDate = value => new Date(value).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });

function SubmissionWorkspace({ mission, studentId, datasetId }) {
  const [searchParams] = useSearchParams();
  const key = JSON.stringify([studentId, mission.id]);
  const savedDashboard = useStudentDashboardStore(state => state.saved[key]);
  const dashboard = dashboardUsesDataset(savedDashboard, datasetId) ? savedDashboard : null;
  const submissionState = useStudentSubmissionStore();
  const history = (submissionState.submissions[key] ?? []).filter(item =>
    dashboardUsesDataset(item.savedDashboard, datasetId)
  );
  const savedEdit = submissionState.edits[key];
  const edit = dashboardUsesDataset(savedEdit?.savedDashboard, datasetId) ? savedEdit : null;
  const savedRevision = submissionState.revisions[key];
  const revision = dashboardUsesDataset(savedRevision?.savedDashboard, datasetId)
    ? savedRevision
    : null;
  const report =
    edit?.report ??
    revision?.report ??
    history[0]?.report ??
    (submissionState.drafts[key]?.datasetId === datasetId ? submissionState.drafts[key] : null) ??
    emptyReport;
  const [tab, setTab] = useState(() =>
    searchParams.get('view') === 'result' ? 'preview' : 'write'
  );
  const [viewedId, setViewedId] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [printSubmission, setPrintSubmission] = useState(null);
  const closePrint = useCallback(() => setPrintSubmission(null), []);
  const printError = useCallback(() => {
    setPrintSubmission(null);
    toast.info('출력 화면을 열지 못했습니다. 다시 시도해 주세요.');
  }, []);
  const submitted = history[0];
  const viewed = history.find(item => item.id === viewedId);
  const canModify = ['notStarted', 'inProgress'].includes(mission.status);
  const readOnly = !canModify || (Boolean(submitted) && !edit);
  const displayed = viewed ?? (!edit && !revision ? submitted : null);
  const activeDashboard =
    edit?.savedDashboard ?? revision?.savedDashboard ?? submitted?.savedDashboard ?? dashboard;
  const displayedDashboard = displayed?.savedDashboard ?? activeDashboard;
  const displayedReport = displayed?.report ?? report;
  const reason = getSubmissionError(report, activeDashboard);
  const canSubmit = canModify && !edit && (!submitted || Boolean(revision));
  function modifyReport() {
    if (!canModify) return;
    if (!submitted || edit || submissionState.beginEdit(key, dashboard)) {
      setViewedId(null);
      setTab('write');
    }
  }
  const context = {
    studentId,
    missionId: mission.id,
    stage: 'submission',
    dashboardTitle: displayedDashboard?.dashboard.title || '시각화 대시보드',
    report: displayedReport,
    datasets: (displayedDashboard?.runs ?? []).map(run => ({
      id: run.id,
      name: run.resultName || run.targetName || '분석 결과',
      versionId: run.sourceSnapshot?.versionId,
      fingerprint: displayedDashboard.savedAt,
      rowCount: Array.isArray(run.result) ? run.result.length : (run.result?.rows?.length ?? 0),
      columnCount: Array.isArray(run.result) ? 6 : (run.result?.columns?.length ?? 0),
      columns: Array.isArray(run.result) ? [] : (run.result?.columns ?? []),
    })),
  };
  return (
    <section
      aria-label="결과 작성 및 제출"
      className="flex h-[calc(100dvh-6rem)] min-h-0 flex-col sm:h-[calc(100dvh-7.25rem)]"
    >
      <MissionAssistantWorkspace context={context} assistantEnabled={tab === 'write'}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border">
            <div
              aria-label="보고서 탭"
              className="flex min-w-0 gap-4 overflow-x-auto whitespace-nowrap"
            >
              {tabs.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={tab === value}
                  onClick={() => {
                    setTab(value);
                    setViewedId(null);
                  }}
                  className={`shrink-0 cursor-pointer border-b-2 pb-3 text-sm font-medium ${tab === value ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {tab === 'write' && <MissionAiAssistantButton />}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1">
            {tab === 'history' ? (
              <div className="@container py-5">
                <p className="mb-4 text-sm text-text">전체 {history.length}건</p>
                {history.length ? (
                  <table className="w-full table-fixed text-left text-sm">
                    <thead className="bg-background text-xs text-muted">
                      <tr>
                        <th scope="col" className="w-12 px-3 py-3 font-medium">
                          번호
                        </th>
                        <th scope="col" className="px-3 py-3 font-medium">
                          보고서명
                        </th>
                        <th scope="col" className="w-[20%] px-3 py-3 font-medium">
                          제출 일시
                        </th>
                        <th scope="col" className="w-24 px-3 py-3 font-medium">
                          상태
                        </th>
                        <th scope="col" className="w-[34%] px-3 py-3 font-medium @3xl:w-72">
                          관리
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((item, index) => (
                        <tr key={item.id} className="border-b border-border">
                          <td className="px-3 py-4">{history.length - index}</td>
                          <th
                            scope="row"
                            className="px-3 py-4 text-sm font-medium wrap-anywhere text-text"
                            title={getSubmissionTitle(item)}
                          >
                            {getSubmissionTitle(item)}
                          </th>
                          <td className="px-3 py-4">{formatDate(item.submittedAt)}</td>
                          <td
                            className={`px-3 py-4 ${index === 0 ? 'text-primary' : 'text-muted'}`}
                          >
                            {index === 0 ? '제출 완료' : '이전 제출'}
                          </td>
                          <td className="px-3 py-4">
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setViewedId(item.id);
                                  setTab('preview');
                                }}
                                className="inline-flex cursor-pointer items-center gap-1.5 text-xs whitespace-nowrap text-primary hover:text-deep-blue"
                              >
                                <Eye size={15} aria-hidden="true" />
                                결과 보기
                              </button>
                              <button
                                type="button"
                                disabled={!canModify || index !== 0}
                                onClick={modifyReport}
                                className="inline-flex cursor-pointer items-center gap-1.5 text-xs whitespace-nowrap text-primary hover:text-deep-blue disabled:cursor-not-allowed disabled:text-disabled"
                              >
                                <Pencil size={15} aria-hidden="true" />
                                보고서 수정
                              </button>
                              <button
                                type="button"
                                onClick={() => setPrintSubmission(item)}
                                className="inline-flex cursor-pointer items-center gap-1.5 text-xs whitespace-nowrap text-muted hover:text-primary"
                              >
                                <Download size={15} aria-hidden="true" />
                                파일 출력
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="py-12 text-center text-sm text-muted">제출 내역이 없습니다.</p>
                )}
              </div>
            ) : (
              <>
                <MissionReportContent
                  savedDashboard={displayedDashboard}
                  report={displayedReport}
                  readOnly={tab === 'preview' || readOnly}
                  onChange={patch =>
                    !readOnly && submissionState.updateDraft(key, { ...patch, datasetId })
                  }
                />
              </>
            )}
          </div>
          {tab !== 'history' && (
            <footer className="mt-4 flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
              {(displayed || (canModify && !viewed && (edit || canSubmit))) && (
                <div className="mr-auto min-w-0 basis-full space-y-1 text-xs leading-5 text-muted sm:flex-1 sm:basis-auto">
                  {displayed && (
                    <p role="status">{formatDate(displayed.submittedAt)}에 제출한 결과물입니다.</p>
                  )}
                  {canModify && !viewed && (edit || canSubmit) && (
                    <p role="status">
                      {reason ||
                        (revision && !edit ? '수정한 보고서는 아직 다시 제출하지 않았습니다.' : '')}
                    </p>
                  )}
                </div>
              )}
              {edit && !viewed ? (
                <>
                  <button
                    type="button"
                    onClick={() => submissionState.cancelEdit(key)}
                    className={secondaryButtonClass}
                  >
                    수정 취소
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(reason)}
                    onClick={() => {
                      if (submissionState.saveEdit(key))
                        toast.info(
                          '보고서 수정 사항을 저장했습니다. 결과물을 확인한 후 다시 제출해 주세요.'
                        );
                    }}
                    className={primaryButtonClass}
                  >
                    수정 사항 저장
                  </button>
                </>
              ) : tab === 'write' ? (
                <>
                  {submitted && canModify && (
                    <button type="button" onClick={modifyReport} className={primaryButtonClass}>
                      보고서 수정
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setTab('preview')}
                    className={submitted && canModify ? secondaryButtonClass : primaryButtonClass}
                  >
                    결과물 확인
                  </button>
                </>
              ) : (
                <>
                  {canModify && !viewed && (
                    <button type="button" onClick={modifyReport} className={secondaryButtonClass}>
                      보고서 수정
                    </button>
                  )}
                  {canSubmit && !viewed && (
                    <button
                      type="button"
                      disabled={Boolean(reason)}
                      onClick={() => setConfirmation('submit')}
                      className={primaryButtonClass}
                    >
                      {submitted ? '다시 제출' : '제출'}
                    </button>
                  )}
                </>
              )}
            </footer>
          )}
        </div>
      </MissionAssistantWorkspace>
      <StudentMissionActionBar
        missionId={mission.id}
        current="submission"
        previous="visualization"
        reserveClassName="h-0"
      >
        {submitted && !edit && !revision && (
          <Link
            to={getStudentMissionDestination(mission.id, 'list').to}
            onClick={event => savePracticeBeforeNavigation(event, mission.id, 'submission')}
            className={primaryButtonClass}
          >
            실습 종료
          </Link>
        )}
      </StudentMissionActionBar>
      {printSubmission && (
        <MissionReportPrint
          key={printSubmission.id}
          submission={printSubmission}
          onClose={closePrint}
          onError={printError}
        />
      )}
      {confirmation && (
        <ConfirmDialog
          title="결과물을 제출할까요?"
          description="현재 보고서와 대시보드를 함께 제출합니다. 이전 제출 내역은 유지됩니다."
          confirmLabel={submitted ? '다시 제출' : '제출'}
          onCancel={() => setConfirmation(null)}
          onConfirm={() => {
            if (canSubmit && submissionState.submit(key, activeDashboard)) {
              setTab('history');
              try {
                saveStudentPracticeCheckpoint(mission.id, 'submission');
                toast.info('결과물을 제출했습니다.');
              } catch {
                toast.error(
                  '공용 저장소에 제출 결과를 저장하지 못했습니다. 실습 종료 시 다시 저장합니다.'
                );
              }
            }
            setConfirmation(null);
          }}
        />
      )}
    </section>
  );
}

export default function StudentMissionSubmissionPage() {
  const { missionId } = useParams();
  const access = useMissionSubmissionAccess(missionId);
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const mission = studentMissions.find(item => item.id === missionId);
  if (mission && !access.allowed)
    return (
      <>
        <section
          role="status"
          className="rounded-2xl border border-border bg-surface px-5 py-16 text-center"
        >
          <p className="text-sm text-muted">{access.reason}</p>
          <Link
            to={getStudentMissionDestination(missionId, 'visualization').to}
            className={`${secondaryButtonClass} mt-4`}
          >
            시각화 및 대시보드
          </Link>
        </section>
        <StudentMissionActionBar
          missionId={missionId}
          current="submission"
          previous="visualization"
        />
      </>
    );
  return mission ? (
    <SubmissionWorkspace
      key={JSON.stringify([studentId, missionId, access.dataset?.id])}
      datasetId={access.dataset?.id}
      mission={mission}
      studentId={studentId}
    />
  ) : (
    <p className="text-sm text-muted">해당 실습 미션을 찾을 수 없습니다.</p>
  );
}
