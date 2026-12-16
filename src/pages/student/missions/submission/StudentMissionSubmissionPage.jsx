import { Check, Circle } from 'lucide-react';
import MissionAssistantWorkspace from '../../../../layout/MissionAssistantWorkspace';
import { getMissionAssistantDatasetsFromRuns } from '../../../../services/missionAiAssistantMock';
import { useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import ReviewTriggerButton from '../../../../components/review/ReviewTriggerButton';
import ReviewPanel from '../../../../layout/ReviewPanel';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import ConfirmDialog from '../../../../components/dialogs/ConfirmDialog';
import {
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useStudentDashboardStore } from '../../../../stores/useStudentDashboardStore';
import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import { useStudentAnalysisStore } from '../../../../stores/useStudentAnalysisStore';
import { loadDatasetTable } from '../../../../services/loadDatasetTable';
import { createSubmissionArtifacts, getSubmittedArtifactSnapshot } from './submissionArtifacts';
import { useStudentSubmissionStore } from '../../../../stores/useStudentSubmissionStore';
import { useMissionAssignmentsStore } from '../../../../stores/useMissionAssignmentsStore';
import useStudentMissionDefinition from '../../../../hooks/useStudentMissionDefinition';
import { emptyReport, getSubmissionError, getSubmissionReviewState } from './missionSubmission';
import { getSavedPracticeFeedback } from '../../../professor/students/progress/practiceFeedback';
import MissionReportContent from './MissionReportContent';
import MissionSubmissionResult from './MissionSubmissionResult';
import MissionSubmissionFeedback from './MissionSubmissionFeedback';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';
import useMissionSubmissionAccess from '../../../../hooks/useMissionSubmissionAccess';
import { dashboardUsesDataset } from '../visualization/missionDashboard';
import {
  saveStudentPracticeCheckpoint,
  savePracticeBeforeNavigation,
} from '../../../../services/studentPracticeCheckpoint';

const tabs = [
  ['write', '보고서 작성'],
  ['preview', '최종 제출 결과 조회'],
  ['feedback', '교수자 피드백 확인'],
];

function SubmissionWorkspace({ mission, studentId, datasetId }) {
  const [searchParams] = useSearchParams();
  const key = JSON.stringify([studentId, mission.id]);
  const savedDashboard = useStudentDashboardStore(state => state.saved[key]);
  const dashboard = dashboardUsesDataset(savedDashboard, datasetId) ? savedDashboard : null;
  const submissionState = useStudentSubmissionStore();
  const data = useMissionAssignmentsStore(state => state.data);
  const history = (submissionState.submissions[key] ?? []).filter(item =>
    dashboardUsesDataset(item.savedDashboard, datasetId)
  );
  const submitted = getSubmittedArtifactSnapshot(history[0], data.studentPracticeSnapshots?.[key]);
  const savedEdit = submissionState.edits[key];
  const edit = dashboardUsesDataset(savedEdit?.savedDashboard, datasetId) ? savedEdit : null;
  const savedRevision = submissionState.revisions[key];
  const revision = dashboardUsesDataset(savedRevision?.savedDashboard, datasetId)
    ? savedRevision
    : null;
  const report =
    edit?.report ??
    revision?.report ??
    submitted?.report ??
    (submissionState.drafts[key]?.datasetId === datasetId ? submissionState.drafts[key] : null) ??
    emptyReport;
  const [tab, setTab] = useState(() =>
    searchParams.get('view') === 'feedback'
      ? 'feedback'
      : searchParams.get('view') === 'result'
        ? 'preview'
        : 'write'
  );
  const [reportPanelOpen, setReportPanelOpen] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const canModify = ['notStarted', 'inProgress'].includes(mission.status);
  const readOnly = !canModify || (Boolean(submitted) && !edit);
  const activeDashboard =
    edit?.savedDashboard ?? revision?.savedDashboard ?? submitted?.savedDashboard ?? dashboard;
  const reason = getSubmissionError(report, activeDashboard);
  const reportStarted = Object.keys(emptyReport).some(field => report[field]?.trim());
  const canSubmit = canModify && !edit && (!submitted || Boolean(revision));
  const feedback = submitted
    ? getSavedPracticeFeedback(data, studentId, mission.id, submitted.submittedAt)
    : null;
  const reviewState = getSubmissionReviewState(submitted, feedback);
  const professorName =
    data.users.find(
      user => user.role === 'professor' && user.username === feedback?.professorAccount
    )?.name ?? mission.professor;
  function modifyReport() {
    if (!canModify) return;
    if (!submitted || edit || submissionState.beginEdit(key, dashboard)) {
      setTab('write');
      setReportPanelOpen(true);
    }
  }
  async function submitReport() {
    if (!canSubmit || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const source = activeDashboard.runs?.[0]?.sourceSnapshot;
      const dataset = data.datasets.find(item => item.id === datasetId);
      if (!dataset) throw new Error('제출할 데이터셋의 정보를 찾을 수 없습니다.');
      const originalDataset = {
        ...dataset,
        currentVersionId: source?.versionId ?? dataset.currentVersionId,
      };
      let sourceTable = null;
      try {
        sourceTable = await loadDatasetTable(originalDataset);
      } catch {
        /* Older files can be unavailable; only recorded facts are exported. */
      }
      const professorAccount = data.professorMissions?.find(
        item => item.id === mission.id
      )?.ownerAccount;
      const artifacts = createSubmissionArtifacts({
        mission,
        dataset: originalDataset,
        sourceTable,
        student: data.users.find(user => user.id === studentId) ?? {
          id: studentId,
          name: useAuthStore.getState().name,
        },
        professorName:
          data.users.find(user => user.username === professorAccount)?.name ?? mission.professor,
        missionState: useStudentMissionStore.getState(),
        analysisState: useStudentAnalysisStore.getState(),
        savedDashboard: activeDashboard,
      });
      if (!submissionState.submit(key, activeDashboard, { artifacts }))
        throw new Error('보고서의 필수 항목과 제출 상태를 확인해 주세요.');
      setTab('preview');
      try {
        saveStudentPracticeCheckpoint(mission.id, 'submission');
        toast.info('결과물을 제출했습니다.');
      } catch {
        toast.error('공용 저장소에 제출 결과를 저장하지 못했습니다. 실습 종료 시 다시 저장합니다.');
      }
      setConfirmation(false);
    } catch (error) {
      toast.error(error.message || '결과물을 제출하지 못했습니다. 다시 시도해 주세요.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }
  return (
    <MissionAssistantWorkspace
      context={{
        studentId,
        missionId: mission.id,
        stage: 'submission',
        report,
        datasets: getMissionAssistantDatasetsFromRuns(activeDashboard?.runs),
      }}
    >
      <section
        aria-label="결과 작성 및 제출"
        className="flex h-[calc(100dvh-6rem)] min-h-0 flex-col sm:h-[calc(100dvh-7.25rem)]"
      >
        <div className={`grid min-h-0 min-w-0 flex-1 items-stretch gap-5 grid-cols-1`}>
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border">
              <nav
                aria-label="보고서 탭"
                className="flex min-w-0 gap-6 overflow-x-auto whitespace-nowrap"
              >
                {tabs.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={tab === value}
                    onClick={() => setTab(value)}
                    className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center border-b-2 pb-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary ${tab === value ? 'border-primary font-semibold text-primary' : 'border-surface font-medium text-muted hover:text-primary'}`}
                  >
                    {label}
                  </button>
                ))}
              </nav>
            </div>
            <div
              className={`flex min-h-0 flex-1 flex-col px-1 ${tab === 'write' ? 'overflow-y-auto overscroll-contain' : 'overflow-hidden'}`}
            >
              {tab === 'write' ? (
                <MissionReportContent savedDashboard={activeDashboard} view="dashboard" />
              ) : tab === 'preview' ? (
                <MissionSubmissionResult mission={mission} submission={submitted} />
              ) : (
                <MissionSubmissionFeedback
                  submission={submitted}
                  feedback={feedback}
                  professorName={professorName}
                  reviewState={reviewState}
                  onViewResult={() => setTab('preview')}
                />
              )}
            </div>
            {tab === 'write' && (
              <ReviewTriggerButton
                panelId="mission-report-panel"
                expanded={reportPanelOpen}
                completed={Boolean(submitted) && !edit && !revision}
                readOnly={readOnly}
                onClick={() => setReportPanelOpen(open => !open)}
              >
                {readOnly ? '보고서 확인' : reportStarted ? '이어서 작성하기' : '보고서 작성하기'}
              </ReviewTriggerButton>
            )}
          </div>
          {tab === 'write' && reportPanelOpen && (
            <ReviewPanel
              id="mission-report-panel"
              title={readOnly ? '분석 보고서' : '분석 보고서 작성'}
              onClose={() => setReportPanelOpen(false)}
              footer={
                <footer
                  aria-label="보고서 작성 작업"
                  className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-border bg-surface px-5 py-4"
                >
                  {canModify && (edit || canSubmit) && (
                    <p role="status" className="w-full text-xs leading-5 text-muted">
                      {reason ||
                        (revision && !edit ? '수정한 보고서는 아직 다시 제출하지 않았습니다.' : '')}
                    </p>
                  )}
                  {edit ? (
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
                            toast.info('수정 사항을 저장했습니다. 최종 제출해 주세요.');
                        }}
                        className={`${primaryButtonClass} flex-1`}
                      >
                        수정 사항 저장
                      </button>
                    </>
                  ) : (
                    <>
                      {submitted && canModify && (
                        <button
                          type="button"
                          onClick={modifyReport}
                          className={secondaryButtonClass}
                        >
                          보고서 수정
                        </button>
                      )}
                      {canSubmit && (
                        <button
                          type="button"
                          disabled={Boolean(reason) || submitting}
                          onClick={() => setConfirmation(true)}
                          className={`${primaryButtonClass} flex-1`}
                        >
                          {submitted ? '다시 제출' : '최종 제출'}
                        </button>
                      )}
                      {submitted && !canSubmit && (
                        <button
                          type="button"
                          onClick={() => setTab('preview')}
                          className={`${primaryButtonClass} flex-1`}
                        >
                          최종 제출 결과 조회
                        </button>
                      )}
                    </>
                  )}
                </footer>
              }
            >
              <section
                aria-label="제출 요건 확인"
                className="mb-5 rounded-xl border border-border bg-background p-4"
              >
                <h3 className="mb-3 text-sm font-semibold">제출 요건 확인</h3>
                <ul className="space-y-2">
                  {[
                    ['대시보드 저장', Boolean(activeDashboard?.dashboard?.widgets?.length)],
                    ['분석 결과 해석', Boolean(report.interpretation?.trim())],
                    ['주요 시사점', Boolean(report.implications?.trim())],
                    ['공유 및 반출 범위', Boolean(report.sharingDecision)],
                    ['공유 및 반출 판단 근거', Boolean(report.sharingReason?.trim())],
                  ].map(([label, complete]) => {
                    const Icon = complete ? Check : Circle;
                    return (
                      <li key={label} className="flex items-center gap-2 text-xs text-muted">
                        <Icon
                          size={14}
                          aria-hidden="true"
                          className={complete ? 'text-primary' : 'text-disabled'}
                        />
                        <span>{label}</span>
                        <span className="ml-auto">{complete ? '완료' : '필요'}</span>
                      </li>
                    );
                  })}
                </ul>
              </section>
              <MissionReportContent
                savedDashboard={activeDashboard}
                report={report}
                readOnly={readOnly}
                view="report"
                panel
                onChange={patch =>
                  !readOnly && submissionState.updateDraft(key, { ...patch, datasetId })
                }
              />
            </ReviewPanel>
          )}
        </div>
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
        {confirmation && (
          <ConfirmDialog
            title="결과물을 제출할까요?"
            description="현재 보고서와 대시보드를 함께 제출합니다. 이전 제출 내역은 유지됩니다."
            confirmLabel={submitting ? '결과물 저장 중' : submitted ? '다시 제출' : '최종 제출'}
            disabled={submitting}
            onCancel={() => {
              if (!submittingRef.current) setConfirmation(false);
            }}
            onConfirm={submitReport}
          />
        )}
      </section>
    </MissionAssistantWorkspace>
  );
}

export default function StudentMissionSubmissionPage() {
  const { missionId } = useParams();
  const access = useMissionSubmissionAccess(missionId);
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const mission = useStudentMissionDefinition(missionId);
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
