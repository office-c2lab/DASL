import VirtualDataTable from '../../../../components/table/VirtualDataTable';

const statisticLabels = [
  '컬럼',
  '유효 값',
  '결측값',
  '표시 제한',
  '합계',
  '최솟값',
  '최댓값',
  '평균',
];
const statisticKeys = ['column', 'count', 'missing', 'suppressed', 'sum', 'min', 'max', 'mean'];
const format = value =>
  typeof value === 'number'
    ? value.toLocaleString('ko-KR', { maximumFractionDigits: 4 })
    : (value ?? '—');
const getStatisticText = (stat, index) => String(format(stat[statisticKeys[index]]));
const renderStatistic = (_stat, _index, text) => <span className="tabular-nums">{text}</span>;

export default function MissionAnalysisStatistics({ run, showTitle = true }) {
  if (!run)
    return (
      <p
        role="status"
        className="flex min-h-0 flex-1 items-center justify-center px-4 py-12 text-center text-sm text-muted"
      >
        현재 데이터와 조건으로 분석을 실행해 주세요.
      </p>
    );
  return (
    <div className="flex min-h-0 flex-1 flex-col pt-4">
      {showTitle && (
        <h2 className="mb-3 shrink-0 text-sm font-semibold text-text">
          {run.targetName} · 기본 집계
        </h2>
      )}
      <VirtualDataTable
        caption="분석 결과 기초 통계"
        ariaLabel="분석 결과 스크롤 영역"
        density="small"
        columns={statisticLabels}
        rows={run.result}
        getCellText={getStatisticText}
        renderCell={renderStatistic}
      />
    </div>
  );
}
