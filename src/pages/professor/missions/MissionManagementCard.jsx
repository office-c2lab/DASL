import { Link } from 'react-router-dom';
import { Circle } from 'lucide-react';
import { primaryButtonClass, secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import {
  getProfessorMissionPath,
  getProfessorMissionAssignmentPath,
} from '../../../routes/professorMissionNavigation';
import { missionVisibility } from './missionManagementData';
import MissionActionsMenu from './MissionActionsMenu';

export default function MissionManagementCard({
  mission,
  description,
  datasetCount,
  assignedCount,
  listState,
  onRemember,
}) {
  const visibility = missionVisibility[mission.visibility];
  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-4">
      <header className="mb-2 flex items-center justify-between gap-3">
        <p className="min-w-0 text-xs font-medium text-primary">{mission.category}</p>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${mission.visibility === 'public' ? 'text-success' : 'text-muted'}`}
          >
            <Circle size={8} fill="currentColor" aria-hidden="true" />
            {visibility?.label ?? '미등록'}
          </span>
          <MissionActionsMenu mission={mission} listState={listState} onOpen={onRemember} />
        </div>
      </header>
      <h2 className="text-base font-semibold leading-6 break-words text-text">
        <Link
          to={getProfessorMissionPath(mission.id)}
          state={listState}
          onClick={onRemember}
          className="rounded-sm hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          {mission.title}
        </Link>
      </h2>
      <p className="mt-1 mb-3 text-sm leading-6 break-words text-muted line-clamp-2">
        {description || '등록된 미션 소개가 없습니다.'}
      </p>
      <dl className="mt-auto space-y-2 border-t border-border pt-3 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">활용 데이터셋</dt>
          <dd className="font-medium text-text tabular-nums">
            {datasetCount.toLocaleString('ko-KR')}개
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">배정 학생</dt>
          <dd
            className={`font-medium tabular-nums ${assignedCount ? 'text-primary' : 'text-muted'}`}
          >
            {assignedCount.toLocaleString('ko-KR')}명
          </dd>
        </div>
      </dl>
      <footer className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
        <Link
          to={getProfessorMissionPath(mission.id)}
          state={listState}
          onClick={onRemember}
          aria-label={`${mission.title} 상세 보기`}
          className={secondaryButtonClass}
        >
          상세 보기
        </Link>
        <Link
          to={getProfessorMissionAssignmentPath(mission.id)}
          state={listState}
          onClick={onRemember}
          aria-label={`${mission.title} 학생 배정`}
          className={`${primaryButtonClass} transition-colors`}
        >
          학생 배정
        </Link>
      </footer>
    </article>
  );
}
