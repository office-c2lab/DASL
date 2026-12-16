import { NavLink } from 'react-router-dom';
import { professorMissionListPath } from '../routes/professorMissionNavigation';
import { getDatasetListPath } from '../routes/datasetNavigation';

const tabs = [
  { to: professorMissionListPath, label: '미션' },
  { to: getDatasetListPath('professor'), label: '데이터셋' },
];

export default function ProfessorMissionManagementLayout({ children }) {
  return (
    <div className="space-y-6">
      <nav aria-label="미션 관리 메뉴" className="flex gap-7 border-b border-border">
        {tabs.map(tab => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end
            className={({ isActive }) =>
              `inline-flex min-h-12 items-center justify-center border-b-2 px-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary ${isActive ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-primary'}`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
      {children}
    </div>
  );
}
