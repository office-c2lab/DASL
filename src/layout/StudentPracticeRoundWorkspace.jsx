import { Outlet, useMatch, useNavigate } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import { useStudentPracticeView } from '../stores/studentPracticeViewContext';
import { useStudentRoundSelectionStore } from '../stores/useStudentRoundSelectionStore';
import {
  getStudentMissionDestination,
  studentMissionNavigation,
  studentMissionStepDestinations,
} from '../routes/studentMissionNavigation';
import StudentMissionActionBar from './StudentMissionActionBar';
import SubmissionArtifactContent from '../pages/student/missions/submission/SubmissionArtifactContent';
import MissionSubmissionResult from '../pages/student/missions/submission/MissionSubmissionResult';

function LegacyRoundStage({ view, stage }) {
  const section = {
    profiling: 'quality',
    governance: 'quality',
    preprocessing: 'execution',
    analysis: 'execution',
    visualization: 'dashboard',
  }[stage];
  const steps = ['overview', 'dataset', ...studentMissionStepDestinations];
  const index = steps.indexOf(stage);
  const artifactDataset = view.archive.submission.artifacts?.dataset;
  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-xl font-semibold text-text">{studentMissionNavigation[stage].label}</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          이 회차는 제출 당시 저장된 기록으로 표시됩니다.
        </p>
      </header>
      <div className="min-w-0 rounded-xl border border-border bg-surface p-5">
        {stage === 'dataset' ? (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-text">선택한 데이터셋</h2>
            <p className="text-sm text-muted">
              {artifactDataset?.name ??
                view.datasets[0]?.name ??
                '저장된 데이터셋 정보가 없습니다.'}
            </p>
          </div>
        ) : stage === 'submission' ? (
          <div className="flex h-[calc(100dvh-19rem)] min-h-96 flex-col">
            <MissionSubmissionResult
              mission={view.archive.mission}
              submission={view.archive.submission}
            />
          </div>
        ) : (
          <SubmissionArtifactContent
            section={section}
            submission={view.archive.submission}
            mission={view.archive.mission}
          />
        )}
      </div>
      <StudentMissionActionBar
        missionId={view.missionId}
        current={stage}
        previous={steps[index - 1]}
        next={steps[index + 1]}
      />
    </section>
  );
}

export default function StudentPracticeRoundWorkspace() {
  const view = useStudentPracticeView();
  const navigate = useNavigate();
  const match = useMatch('/student/missions/:missionId/:stage');
  const selectRound = useStudentRoundSelectionStore(state => state.selectRound);
  const legacyStage =
    view &&
    !view.archive.work &&
    ['dataset', ...studentMissionStepDestinations].includes(match?.params.stage);
  return (
    <>
      {view && (
        <div
          role="status"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-soft-blue px-4 py-3 text-sm text-primary"
        >
          <p className="flex items-center gap-2">
            <LockKeyhole size={16} aria-hidden="true" />
            <span className="font-semibold">{view.archive.number}회차</span>
            <span>읽기 전용</span>
          </p>
          <button
            type="button"
            onClick={() => {
              selectRound(view.studentId, view.missionId, view.currentNumber);
              navigate(getStudentMissionDestination(view.missionId, 'overview').to);
            }}
            className="cursor-pointer rounded-lg bg-surface px-3 py-2 text-sm font-medium text-primary hover:bg-background"
          >
            현재 {view.currentNumber}회차로 돌아가기
          </button>
        </div>
      )}
      {legacyStage ? (
        <LegacyRoundStage
          key={`${view.archive.number}:${match.params.stage}`}
          view={view}
          stage={match.params.stage}
        />
      ) : (
        <Outlet key={view ? `archive:${view.missionId}:${view.archive.number}` : 'current'} />
      )}
    </>
  );
}
