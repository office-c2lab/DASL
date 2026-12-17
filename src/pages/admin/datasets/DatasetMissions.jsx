import { useDatasetMissions } from '../../../hooks/useDatasets';
import { missionVisibility } from '../../professor/missions/missionManagementData';
import DatasetQueryState from './components/DatasetQueryState';

const missionStatuses = {
  active: { label: '사용 중', className: 'bg-soft-blue text-primary' },
  in_progress: { label: '사용 중', className: 'bg-soft-blue text-primary' },
  completed: { label: '사용 종료', className: 'bg-background text-muted' },
  ended: { label: '사용 종료', className: 'bg-background text-muted' },
};

export function DatasetApiMissions({ datasetId }) {
  const query = useDatasetMissions(datasetId);
  if (query.isPending || query.isError) return <DatasetQueryState query={query} />;
  return <DatasetMissions dataset={{ missions: query.data }} remote />;
}

export default function DatasetMissions({ dataset, remote = false }) {
  return (
    <div className="space-y-4">
      <h2 className="font-semibold text-text">데이터셋 사용 미션</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-120 text-left text-sm">
          <caption className="sr-only">데이터셋 사용 미션</caption>
          <thead className="text-xs text-muted">
            <tr>
              {['미션 이름', remote ? '공개 여부' : '사용 상태'].map(label => (
                <th
                  key={label}
                  scope="col"
                  className="border-b border-border px-3 py-3 font-medium first:pl-0"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {dataset.missions.map((mission, index) => {
              const status = remote
                ? missionVisibility[mission.is_active ? 'public' : 'private']
                : missionStatuses[mission.status];
              return (
                <tr key={mission.id ?? `${mission.name}-${index}`}>
                  <td className="py-3 pr-3">{mission.name}</td>
                  <td className="px-1 py-3">
                    {status ? (
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}
                      >
                        {status.label}
                      </span>
                    ) : (
                      <span className="text-muted">미등록</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {!dataset.missions.length && (
              <tr>
                <td colSpan={2} className="py-10 text-center text-muted">
                  연결된 미션 정보가 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
