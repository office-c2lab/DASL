import { useStudentDatasetShape } from '../../../../hooks/useStudentMissionApi';

export default function MissionSourceShape({ datasetId }) {
  const query = useStudentDatasetShape(datasetId);
  return <MissionSourceShapeContent query={query} />;
}

export function MissionSourceShapeContent({ query }) {
  if (query.isPending) return <p>행·열 개수를 불러오고 있습니다.</p>;
  if (query.isError)
    return (
      <p>
        행·열 개수를 불러오지 못했습니다.
        <button
          type="button"
          onClick={() => query.refetch()}
          disabled={query.isFetching}
          aria-label="데이터셋 행·열 개수 다시 조회"
          className="ml-2 cursor-pointer text-primary underline underline-offset-2 disabled:cursor-wait"
        >
          다시 시도
        </button>
      </p>
    );
  return (
    <p>
      전체 {query.data.row_count.toLocaleString('ko-KR')}행 ·{' '}
      {query.data.column_count.toLocaleString('ko-KR')}열
    </p>
  );
}
