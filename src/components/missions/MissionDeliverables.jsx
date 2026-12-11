import { LockKeyhole } from 'lucide-react';
import { missionDeliverables } from '../../pages/student/missions/shared/missionDeliverables';

export default function MissionDeliverables() {
  return (
    <ul aria-label="기본 제출 결과물 (고정)" className="divide-y divide-border">
      {missionDeliverables.map(item => (
        <li key={item.title} className="flex items-center gap-3 py-3 text-sm first:pt-0 last:pb-0">
          <LockKeyhole size={15} className="shrink-0 text-muted" aria-hidden="true" />
          <span className="min-w-0 flex-1 text-text">{item.title}</span>
          <span className="shrink-0 text-xs text-muted">고정</span>
        </li>
      ))}
    </ul>
  );
}
