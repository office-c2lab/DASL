import { formatVersion } from './datasetData';

const missionStatuses = {
  active: { label: '진행 중', className: 'bg-soft-blue text-primary' },
  in_progress: { label: '진행 중', className: 'bg-soft-blue text-primary' },
  completed: { label: '종료', className: 'bg-background text-muted' },
  ended: { label: '종료', className: 'bg-background text-muted' },
};

export default function DatasetMissions({ dataset }) {
  return (
    <div className="space-y-4">
      <h2 className="font-semibold text-text">사용 중인 미션</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-120 text-left text-sm">
          <caption className="sr-only">데이터셋 사용 미션</caption>
          <thead className="text-xs text-muted">
            <tr>
              {['미션 이름', '교수자', '사용 버전', '상태'].map(label => (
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
            {dataset.missions.map(mission => (
              <tr key={mission.id}>
                <td className="py-3 pr-3">{mission.name}</td>
                <td className="px-3 py-3">{mission.professor || '미등록'}</td>
                <td className="px-3 py-3">
                  {mission.versionNumber
                    ? formatVersion({ number: mission.versionNumber })
                    : '미등록'}
                </td>
                <td className="px-3 py-3">
                  {missionStatuses[mission.status] ? (
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${missionStatuses[mission.status].className}`}
                    >
                      {missionStatuses[mission.status].label}
                    </span>
                  ) : (
                    <span className="text-muted">미등록</span>
                  )}
                </td>
              </tr>
            ))}
            {!dataset.missions.length && (
              <tr>
                <td colSpan={4} className="py-10 text-center text-muted">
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
