import { Link } from 'react-router-dom';
import { formatVersion } from '../../admin/datasets/datasetData';
import { getDatasetPurpose } from '../../admin/datasets/datasetPurpose';
import { getDatasetListPath } from '../../../routes/datasetNavigation';

export default function MissionDetailDatasets({ datasets, label }) {
  return (
    <div className="max-h-72 overflow-auto rounded-xl border border-border bg-surface">
      <table className="w-full min-w-100 text-left text-sm">
        <caption className="sr-only">{label} 및 사용 버전</caption>
        <thead className="sticky top-0 bg-background text-muted">
          <tr>
            {['데이터셋 이름', '분야', '사용 버전'].map(label => (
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
                <td colSpan={3} className="px-4 py-4 text-muted">
                  삭제되었거나 접근할 수 없는 데이터셋입니다.
                </td>
              ) : (
                <>
                  <td className="px-4 py-4 font-medium text-text">
                    {item.reference ? (
                      item.dataset.name
                    ) : (
                      <Link
                        to={`${getDatasetListPath('professor', getDatasetPurpose(item.dataset))}/${encodeURIComponent(item.id)}`}
                        className="hover:text-primary"
                      >
                        {item.dataset.name}
                      </Link>
                    )}
                  </td>
                  <td className="px-4 py-4 text-muted">{item.dataset.category}</td>
                  <td className="px-4 py-4 text-muted">
                    {item.version ? formatVersion(item.version) : '사용 버전을 찾을 수 없습니다.'}
                  </td>
                </>
              )}
            </tr>
          ))}
          {!datasets.length && (
            <tr>
              <td colSpan={3} className="px-4 py-10 text-center text-muted">
                연결된 데이터셋이 없습니다.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
