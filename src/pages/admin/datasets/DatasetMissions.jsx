import { formatVersion } from './datasetData';

export default function DatasetMissions({ dataset }) {
  if (!dataset.missions.length)
    return <p className="py-8 text-center text-sm text-muted">연결된 미션 정보가 없습니다.</p>;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">이 데이터셋을 사용하는 미션 {dataset.missions.length}개</p>
      <ul className="divide-y divide-border">
        {dataset.missions.map(mission => (
          <li key={mission.id} className="py-4">
            <p className="font-medium text-text">{mission.name}</p>
            <p className="mt-1 text-sm text-muted">
              {mission.professor || '담당자 미등록'}
              {mission.versionNumber
                ? ` · 사용 버전 ${formatVersion({ number: mission.versionNumber })}`
                : ''}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
