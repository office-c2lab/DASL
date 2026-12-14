import MissionAnalysisFilters from './MissionAnalysisFilters';
import MissionNoCodeSettings from './MissionNoCodeSettings';

export default function MissionAnalysisSettings({
  target,
  columns,
  allowedColumns,
  analysisType,
  dimension,
  onType,
  onDimension,
  onColumns,
  disabled,
  groupBy,
  aggregations,
  filters,
  onGroupBy,
  onAggregations,
  onFilters,
  outlierSettings,
  onOutlierSettings,
}) {
  return (
    <div
      aria-label="분석 설정 스크롤 영역"
      className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-3 py-5 sm:px-4"
    >
      <div className="mission-no-code-settings mx-auto w-full max-w-4xl space-y-6">
        <MissionNoCodeSettings
          outlierSettings={outlierSettings}
          onOutlierSettings={onOutlierSettings}
          groupBy={groupBy}
          aggregations={aggregations}
          onGroupBy={onGroupBy}
          onAggregations={onAggregations}
          target={target}
          type={analysisType}
          columns={columns}
          dimension={dimension}
          allowedColumns={allowedColumns}
          onType={onType}
          onColumns={onColumns}
          onDimension={onDimension}
          disabled={disabled}
        />
        <MissionAnalysisFilters
          target={target}
          filters={filters}
          onChange={onFilters}
          disabled={disabled}
        />
      </div>
    </div>
  );
}
