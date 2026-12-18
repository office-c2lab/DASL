import { useStudentDatasetPreview } from '../../../../hooks/useStudentMissionApi';
import StudentMissionQueryState from '../shared/StudentMissionQueryState';
import MissionSourceData from '../shared/MissionSourceData';

export default function StudentDatasetApiPreview({ dataset }) {
  const query = useStudentDatasetPreview(dataset.id);
  if (query.isPending || query.isError)
    return (
      <StudentMissionQueryState
        query={query}
        loadingMessage="데이터 미리보기를 불러오고 있습니다."
      />
    );
  return <StudentDatasetPreviewContent dataset={dataset} preview={query.data} />;
}

export function StudentDatasetPreviewContent({ dataset, preview }) {
  if (!preview.columns.length || !preview.rows.length)
    return <p className="py-12 text-center text-sm text-muted">미리보기할 데이터가 없습니다.</p>;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <p className="text-xs leading-5 text-muted">
        미리보기는 최대 50개 행까지 제공되며, 긴 셀 값은 500자까지만 표시됩니다.
      </p>
      <MissionSourceData
        datasetName={dataset.name}
        dataLabel="미리보기"
        source={{ ...preview, loading: false, error: '' }}
      />
    </div>
  );
}
