import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';

export default function MissionRoundsHeader({ mission }) {
  return (
    <header className="space-y-3 border-b border-border pb-5">
      <div className="flex items-start gap-3">
        <Link
          to={getStudentMissionDestination(mission.id, 'overview').to}
          aria-label="미션 개요로 돌아가기"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <h1 className="min-w-0 pt-1 text-xl font-semibold break-words text-text">
          {mission.title}
        </h1>
      </div>
      <p className="flex items-center gap-2 text-sm">
        <span className="text-muted">담당 교수자</span>
        <span className="font-medium text-text">{mission.professor || '미등록'}</span>
      </p>
    </header>
  );
}
