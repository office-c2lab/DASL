import MissionAssistantWorkspace from '../../../../layout/MissionAssistantWorkspace';
import { getMissionAssistantDatasetsFromRuns } from '../../../../services/missionAiAssistantMock';
import { useContext, useRef, useState } from 'react';
import { MissionToolsContext } from '../../../../components/assistant/missionToolsContext';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import ReviewPanel from '../../../../layout/ReviewPanel';
import ReviewTriggerButton from '../../../../components/review/ReviewTriggerButton';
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
import { emptyReport, getSubmissionError } from './missionSubmission';
import MissionReportContent from './MissionReportContent';
import MissionSubmissionPreview from './MissionSubmissionPreview';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';
import { getStudentResultRoundsPath } from '../../../../routes/studentResultNavigation';
import useMissionSubmissionAccess from '../../../../hooks/useMissionSubmissionAccess';
import { dashboardUsesDataset } from '../visualization/missionDashboard';
import {
  submitAndFinishStudentPracticeRound,
  finishStudentPracticeRound,
} from '../../../../services/studentPracticeCheckpoint';

function SubmissionWorkspace({ mission, studentId, datasetId }) {
  const tools = useContext(MissionToolsContext);
  const navigate = useNavigate();
  const key = JSON.stringify([studentId, mission.id]);
  const savedDashboard = useStudentDashboardStore(state => state.saved[key]);
  const dashboard = dashboardUsesDataset(savedDashboard, datasetId) ? savedDashboard : null;
  const submissionState = useStudentSubmissionStore();
  const data = useMissionAssignmentsStore(state => state.data);
  const missionState = useStudentMissionStore();
  const analysisState = useStudentAnalysisStore();
  const [standalonePanelOpen, setStandalonePanelOpen] = useState(true);
  const reportPanelOpen = tools ? tools.active === 'stage' : standalonePanelOpen;
  function setReportPanelOpen(open) {
    if (tools) tools.setActive(open ? 'stage' : null);
    else setStandalonePanelOpen(open);
  }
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
  const [confirmation, setConfirmation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const canModify = ['notStarted', 'inProgress'].includes(mission.status);
  const readOnly = !canModify || (Boolean(submitted) && !edit && !revision);
  const activeDashboard =
    edit?.savedDashboard ?? revision?.savedDashboard ?? submitted?.savedDashboard ?? dashboard;
  const reason = getSubmissionError(report, activeDashboard);
  const canSubmit = canModify && !edit && (!submitted || Boolean(revision));
  const canFinishExisting = Boolean(submitted) && !edit && !revision && !mission.readOnlyRound;
  async function submitReport() {
    if ((!canSubmit && !canFinishExisting) || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const expectedNumber = data.studentPracticeRounds?.[key]?.currentNumber ?? 1;
      if (canFinishExisting) {
        finishStudentPracticeRound(mission.id, expectedNumber);
      } else {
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
        submitAndFinishStudentPracticeRound(mission.id, expectedNumber, {
          savedDashboard: activeDashboard,
          artifacts,
        });
      }
      setConfirmation(false);
      toast.success('결과물을 제출하고 실습을 종료했습니다.');
      navigate(getStudentMissionDestination(mission.id, 'list').to);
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
            <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <h1 className="text-base font-semibold text-text">최종 결과물 미리보기</h1>
              <ReviewTriggerButton
                panelId="mission-report-panel"
                expanded={reportPanelOpen}
                completed={false}
                readOnly={readOnly}
                onClick={() => setReportPanelOpen(true)}
              >
                최종 분석 보고서 {readOnly ? '확인' : '작성'}
              </ReviewTriggerButton>
            </header>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-1">
              <MissionSubmissionPreview
                mission={mission}
                student={
                  data.users.find(user => user.id === studentId) ?? {
                    id: studentId,
                    name: useAuthStore.getState().name,
                  }
                }
                professorName={mission.professor}
                dataset={data.datasets.find(item => item.id === datasetId)}
                missionState={missionState}
                analysisState={analysisState}
                savedDashboard={activeDashboard}
                report={report}
              />
            </div>
          </div>
          {reportPanelOpen && (
            <ReviewPanel
              id="mission-report-panel"
              title={readOnly ? '최종 분석 보고서' : '최종 분석 보고서 작성'}
              onClose={() => setReportPanelOpen(false)}
              footer={
                <footer
                  aria-label="보고서 작성 작업"
                  className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-border bg-surface px-5 py-4"
                >
                  {reason && !canFinishExisting && (
                    <p role="status" className="w-full text-xs leading-5 text-muted">
                      {reason}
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
                        onClick={() => submissionState.saveEdit(key)}
                        className={primaryButtonClass}
                      >
                        수정 사항 저장
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setReportPanelOpen(false)}
                      className={`${primaryButtonClass} flex-1`}
                    >
                      작성 완료
                    </button>
                  )}
                </footer>
              }
            >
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
          {(canSubmit || canFinishExisting) && (
            <button
              type="button"
              disabled={(!canFinishExisting && Boolean(reason)) || submitting}
              onClick={() => setConfirmation(true)}
              className={primaryButtonClass}
            >
              {submitting ? '제출 중' : '제출 및 실습 종료'}
            </button>
          )}
        </StudentMissionActionBar>
        {confirmation && (
          <ConfirmDialog
            size="lg"
            title="결과물을 제출하고 실습을 종료할까요?"
            description={
              <div className="space-y-4 leading-7">
                <p>
                  현재 보고서와 대시보드를 제출하고
                  <br />
                  이번 회차의 실습을 종료합니다.
                </p>
                <p>
                  제출 결과와 교수자 피드백은
                  <br />
                  <span className="font-medium text-text">나의 실습 결과</span>에서 확인할 수
                  있습니다.
                </p>
              </div>
            }
            confirmLabel={submitting ? '결과물 저장 중' : '제출 및 실습 종료'}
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
  const [params] = useSearchParams();
  const access = useMissionSubmissionAccess(missionId);
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const mission = useStudentMissionDefinition(missionId);
  if (['result', 'feedback'].includes(params.get('view')) || mission?.readOnlyRound)
    return <Navigate to={getStudentResultRoundsPath(missionId)} replace />;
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
