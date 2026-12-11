import { useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Eye } from 'lucide-react';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../../../../stores/useMissionAssignmentsStore';
import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import { useStudentAnalysisStore } from '../../../../stores/useStudentAnalysisStore';
import { useStudentDashboardStore } from '../../../../stores/useStudentDashboardStore';
import { useStudentSubmissionStore } from '../../../../stores/useStudentSubmissionStore';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import {
  studentMissionStepDestinations,
  studentMissionNavigation,
} from '../../../../routes/studentMissionNavigation';
import { getPracticeListPath } from '../../../../routes/professorPracticeNavigation';
import { getPracticeInspection } from './practiceInspection';
import PracticeInspectionStages from './PracticeInspectionStages';
import PracticeProgressBar from './PracticeProgressBar';
import { missionStatuses } from '../../../student/missions/shared/studentMissionData';

export default function PracticeInspectionPage() {
  const { studentId, missionId } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const role = useAuthStore(state => state.role);
  const listPath = getPracticeListPath(role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const data = useMissionAssignmentsStore(state => state.data);
  const missionState = useStudentMissionStore();
  const analysisState = useStudentAnalysisStore();
  const dashboardState = useStudentDashboardStore();
  const submissionState = useStudentSubmissionStore();
  const [datasetId, setDatasetId] = useState('');
  const inspection = getPracticeInspection(data, { role, account }, studentId, missionId, {
    missionState,
    analysisState,
    dashboardState,
    submissionState,
  });
  const requestedStep = searchParams.get('step');
  const step = studentMissionStepDestinations.includes(requestedStep) ? requestedStep : 'profiling';
  const listState = { practiceListState: location.state?.practiceListState };
  if (!inspection)
    return (
      <section className="space-y-4 py-12 text-center">
        <p className="text-sm text-muted">실습을 찾을 수 없거나 조회 권한이 없습니다.</p>
        <Link to={listPath} state={listState} className={secondaryButtonClass}>
          실습 현황
        </Link>
      </section>
    );
  const { row, datasets } = inspection;
  const entry = datasets.find(item => item.id === datasetId) ?? datasets[0];
  return (
    <section aria-label="학생 실습 조회" className="space-y-6">
      <header className="flex items-start gap-3 border-b border-border pb-6">
        <Link
          to={listPath}
          state={listState}
          aria-label="실습 현황으로 돌아가기"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1 space-y-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <h1 className="min-w-0 break-words text-xl font-semibold">{row.mission.title}</h1>
            <p className="shrink-0 text-sm whitespace-nowrap text-muted">
              <span className="font-medium text-text">{row.student.name}</span>
              <span className="ml-3">{row.student.username}</span>
            </p>
          </div>
          <dl className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
            <div className="flex items-center gap-3">
              <dt className="text-muted">진행률</dt>
              <dd className="w-40">
                <PracticeProgressBar
                  percent={row.percent}
                  status={row.status}
                  label={`${row.student.name} 실습 진행률`}
                />
              </dd>
            </div>
            <div className="flex items-center gap-3">
              <dt className="text-muted">상태</dt>
              <dd className={`font-medium ${missionStatuses[row.status].className}`}>
                {missionStatuses[row.status].label}
              </dd>
            </div>
          </dl>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-soft-blue px-3 py-1.5 text-xs font-medium text-primary">
          <Eye size={14} aria-hidden="true" />
          조회 전용
        </span>
      </header>
      {inspection.savedAt && (
        <p className="text-xs text-muted">
          마지막 저장{' '}
          {new Date(inspection.savedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}
        </p>
      )}
      <nav aria-label="실습 단계" className="overflow-x-auto border-b border-border">
        <div className="flex min-w-max gap-6">
          {studentMissionStepDestinations.map(destination => (
            <Link
              key={destination}
              to={`?step=${destination}`}
              state={listState}
              aria-current={step === destination ? 'page' : undefined}
              className={`border-b-2 px-1 pb-3 text-sm font-medium ${step === destination ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-primary'}`}
            >
              {studentMissionNavigation[destination].label}
            </Link>
          ))}
        </div>
      </nav>
      {['profiling', 'governance', 'preprocessing'].includes(step) && datasets.length > 0 && (
        <CustomDropdown
          ariaLabel="조회할 데이터셋"
          value={entry.id}
          onChange={setDatasetId}
          options={datasets.map(item => ({ value: item.id, label: item.name }))}
          className="w-full sm:w-96"
        />
      )}
      <div className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-6">
        <h2 className="mb-5 text-base font-semibold">{studentMissionNavigation[step].label}</h2>
        <PracticeInspectionStages
          key={`${studentId}:${missionId}:${step}`}
          step={step}
          entry={entry}
          inspection={inspection}
        />
      </div>
    </section>
  );
}
