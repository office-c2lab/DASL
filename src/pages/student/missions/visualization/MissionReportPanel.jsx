import { useContext } from 'react';
import {
  MissionToolsContext,
  useMissionToolTrigger,
} from '../../../../components/assistant/missionToolsContext';
import {
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import ReviewPanel from '../../../../layout/ReviewPanel';
import { useStudentDashboardStore } from '../../../../stores/useStudentDashboardStore';
import { useStudentSubmissionStore } from '../../../../stores/useStudentSubmissionStore';
import MissionReportContent from '../submission/MissionReportContent';
import {
  getMissionReportState,
  getSubmissionError,
  hasReportContent,
  isReportOutdated,
} from '../submission/missionSubmission';
import { dashboardUsesDataset } from './missionDashboard';

export default function MissionReportPanel({ storageKey, datasetId, canModify }) {
  const tools = useContext(MissionToolsContext);
  const saved = useStudentDashboardStore(state => state.saved[storageKey]);
  const submissionState = useStudentSubmissionStore();
  const { edit, revision, submitted, report } = getMissionReportState(
    submissionState,
    storageKey,
    datasetId
  );
  const savedDashboard =
    edit?.savedDashboard ??
    revision?.savedDashboard ??
    submitted?.savedDashboard ??
    (dashboardUsesDataset(saved, datasetId) ? saved : null);
  const readOnly = !canModify || (Boolean(submitted) && !edit && !revision);
  useMissionToolTrigger({
    tool: 'report',
    expanded: true,
    disabled: !savedDashboard,
    disabledReason: savedDashboard ? undefined : '대시보드를 먼저 저장해 주세요.',
  });
  if (tools?.active !== 'report') return null;

  const close = () => tools.setActive(null);
  const reason = getSubmissionError(report, savedDashboard);
  const outdated = !readOnly && isReportOutdated(report, savedDashboard);
  function update(patch) {
    if (readOnly || !savedDashboard) return;
    submissionState.updateDraft(storageKey, {
      dashboardSavedAt:
        (hasReportContent(report) && report.dashboardSavedAt) || savedDashboard.savedAt,
      ...patch,
      datasetId,
    });
  }
  return (
    <ReviewPanel
      id="mission-report-panel"
      tool="report"
      title={readOnly ? '최종 분석 보고서' : '최종 분석 보고서 작성'}
      onClose={close}
      footer={
        savedDashboard &&
        !readOnly && (
          <footer
            aria-label="보고서 작성 작업"
            className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-border bg-surface px-5 py-4"
          >
            <p role="status" className="w-full text-xs leading-5 text-muted">
              {reason || '필수 항목을 모두 작성했습니다.'}
              {!edit && <span className="block">작성 내용은 자동으로 임시 저장됩니다.</span>}
            </p>
            {edit ? (
              <>
                <button
                  type="button"
                  onClick={() => submissionState.cancelEdit(storageKey)}
                  className={secondaryButtonClass}
                >
                  수정 취소
                </button>
                <button
                  type="button"
                  disabled={Boolean(reason)}
                  onClick={() => submissionState.saveEdit(storageKey)}
                  className={primaryButtonClass}
                >
                  수정 사항 저장
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={Boolean(reason)}
                onClick={close}
                className={`${primaryButtonClass} flex-1`}
              >
                작성 완료
              </button>
            )}
          </footer>
        )
      }
    >
      {savedDashboard ? (
        <div className="space-y-5">
          {outdated && (
            <div role="status" className="space-y-3 rounded-lg bg-soft-blue p-3">
              <p className="text-xs leading-5 text-text">
                보고서를 작성한 뒤 대시보드가 변경되었습니다. 해석과 시사점이 현재 대시보드와 맞는지
                확인해 주세요.
              </p>
              <button
                type="button"
                onClick={() => update({ dashboardSavedAt: savedDashboard.savedAt })}
                className={secondaryButtonClass}
              >
                확인했습니다
              </button>
            </div>
          )}
          <MissionReportContent
            report={report}
            readOnly={readOnly}
            view="report"
            panel
            onChange={update}
          />
        </div>
      ) : (
        <p role="status" className="text-sm leading-6 text-muted">
          대시보드를 먼저 저장해 주세요.
        </p>
      )}
    </ReviewPanel>
  );
}
