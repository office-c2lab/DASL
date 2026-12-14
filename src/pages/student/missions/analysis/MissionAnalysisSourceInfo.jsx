export default function MissionAnalysisSourceInfo({ run }) {
  const source = run.sourceSnapshot;
  return (
    <div
      aria-label="분석에 사용한 데이터 정보"
      className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-5 text-muted"
    >
      {source && (
        <span>
          전처리 데이터 {source.preparedRowCount.toLocaleString()}행 · {source.columns.length}열
        </span>
      )}
      {source?.preprocessingOperations?.length > 0 && (
        <span>전처리 조건 {source.preprocessingOperations.length}개</span>
      )}
      {source?.fileName && <span>{source.fileName}</span>}
      {run.savedAt && (
        <time dateTime={run.savedAt}>
          {new Date(run.savedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })} 실행
        </time>
      )}
    </div>
  );
}
