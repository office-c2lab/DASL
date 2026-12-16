import { Outlet, useMatch } from 'react-router-dom';
import { useStudentPracticeView } from '../stores/studentPracticeViewContext';
import {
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
        <p className="mt-2 text-sm leading-6 text-muted">제출 당시 저장된 실습 기록입니다.</p>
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
  const match = useMatch('/student/missions/:missionId/:stage');
  const legacyStage =
    view &&
    !view.archive.work &&
    ['dataset', ...studentMissionStepDestinations].includes(match?.params.stage);
  return (
    <>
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
