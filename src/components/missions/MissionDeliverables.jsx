import { ShieldCheck, History, LayoutDashboard, FileText } from 'lucide-react';
import { missionDeliverables } from '../../pages/student/missions/shared/missionDeliverables';

const icons = [ShieldCheck, History, LayoutDashboard, FileText];

export default function MissionDeliverables() {
  return (
    <ul aria-label="최종 제출 결과물" className="divide-y divide-border">
      {missionDeliverables.map((item, index) => {
        const Icon = icons[index] ?? FileText;
        return (
          <li key={item.title} className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-soft-blue text-primary">
              <Icon size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <p className="text-sm font-medium leading-6 text-text">{item.title}</p>
              <p className="mt-1 text-sm leading-6 text-muted">{item.description}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
