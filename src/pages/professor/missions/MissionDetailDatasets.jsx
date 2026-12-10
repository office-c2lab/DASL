import { Link } from 'react-router-dom';
import { formatVersion } from '../../admin/datasets/datasetData';

export default function MissionDetailDatasets({ datasets, label }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full min-w-150 text-left text-sm">
        <caption className="sr-only">{label} 및 사용 버전</caption>
        <thead className="bg-background text-muted">
          <tr>
            {['데이터셋 이름', '분야', '출처', '사용 버전'].map(label => (
              <th key={label} scope="col" className="border-b border-border px-4 py-3 font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {datasets.map(item => (
            <tr key={item.id}>
              {item.unavailable ? (
                <td colSpan={4} className="px-4 py-4 text-muted">
                  삭제되었거나 접근할 수 없는 데이터셋입니다.
                </td>
              ) : (
                <>
                  <td className="px-4 py-4 font-medium text-text">
                    {item.reference ? (
                      item.dataset.name
                    ) : (
                      <Link
                        to={`/professor/datasets/${encodeURIComponent(item.id)}`}
                        className="hover:text-primary"
                      >
                        {item.dataset.name}
                      </Link>
                    )}
                  </td>
                  <td className="px-4 py-4 text-muted">{item.dataset.category}</td>
                  <td className="px-4 py-4 text-muted">{item.dataset.source}</td>
                  <td className="px-4 py-4 text-muted">
                    {item.version ? formatVersion(item.version) : '사용 버전을 찾을 수 없습니다.'}
                  </td>
                </>
              )}
            </tr>
          ))}
          {!datasets.length && (
            <tr>
              <td colSpan={4} className="px-4 py-10 text-center text-muted">
                연결된 데이터셋이 없습니다.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
