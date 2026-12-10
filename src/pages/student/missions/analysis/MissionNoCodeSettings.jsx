import { getRegionalColumnOptions } from './missionRegionalAnalysis';
import { useState } from 'react';
import MissionAnalysisTypeGuideDialog from './MissionAnalysisTypeGuideDialog';
import MissionOutlierSettings from './MissionOutlierSettings';
import MissionBasicAggregationSettings from './MissionBasicAggregationSettings';
import MissionAnalysisColumnPicker from './MissionAnalysisColumnPicker';
import {
  ChartColumn,
  ChartNoAxesColumn,
  ChartLine,
  ListTree,
  ChartScatter,
  ScanSearch,
  Check,
  CircleHelp,
  Table2,
} from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { noCodeAnalysisTypes, noCodeColumns } from './missionNoCodeAnalysis';
import { analysisPeriodColumns } from './missionAnalysisConditions';
import './MissionNoCodeSettings.css';

const icons = {
  basic: ChartColumn,
  distribution: ChartNoAxesColumn,
  trend: ChartLine,
  regional: ListTree,
  correlation: ChartScatter,
  outlier: ScanSearch,
  query: Table2,
};
export default function MissionNoCodeSettings({
  target,
  type,
  columns,
  dimension,
  allowedColumns,
  groupBy,
  aggregations,
  onGroupBy,
  onAggregations,
  onType,
  onColumns,
  onDimension,
  disabled,
  outlierSettings,
  onOutlierSettings,
}) {
  const [guideOpen, setGuideOpen] = useState(false);
  const all = noCodeColumns(target);
  const periods = analysisPeriodColumns(target);
  const select = ({ label, value, options, onChange, placeholder = '컬럼 선택' }) => (
    <div className="min-w-0 space-y-2">
      <p className="text-sm text-muted">{label}</p>
      <CustomDropdown
        ariaLabel={label}
        value={value}
        options={options}
        onChange={onChange}
        disabled={disabled}
        placeholder={placeholder}
        floating
      />
    </div>
  );
  return (
    <div className="mission-no-code-settings space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-text">분석 유형</h2>
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="inline-flex cursor-pointer items-center gap-1 text-xs text-muted hover:text-primary"
        >
          분석 유형 안내 <CircleHelp size={13} aria-hidden="true" />
        </button>
      </div>
      {guideOpen && (
        <MissionAnalysisTypeGuideDialog initialType={type} onClose={() => setGuideOpen(false)} />
      )}
      <fieldset className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <legend className="sr-only">분석 유형 선택</legend>
        {noCodeAnalysisTypes.map(item => {
          const Icon = icons[item.id];
          const active = type === item.id;
          return (
            <label
              key={item.id}
              className={`relative flex min-h-26 min-w-0 cursor-pointer flex-col justify-between gap-2 rounded-xl border p-3 ${active ? 'border-primary bg-soft-blue' : 'border-border bg-surface'} ${disabled ? 'cursor-not-allowed' : ''}`}
            >
              <input
                type="radio"
                name="analysis-type"
                aria-label={item.label}
                checked={active}
                disabled={disabled}
                onChange={() => onType(item.id)}
                className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
              />
              <span
                className={`flex items-center justify-between ${active ? 'text-primary' : 'text-muted'}`}
              >
                <Icon size={16} aria-hidden="true" />
                {active && <Check size={13} aria-hidden="true" />}
              </span>
              <span className={`text-sm font-medium ${active ? 'text-primary' : 'text-text'}`}>
                {item.label}
              </span>
              <span className="text-sm leading-5 text-muted">{item.description}</span>
            </label>
          );
        })}
      </fieldset>
      <section className="space-y-4 border-t border-border pt-6" aria-label="노코드 분석 설정">
        <h2 className="text-sm font-semibold text-text">분석 설정</h2>
        {type === 'query' ? (
          <div className="space-y-3">
            <div className="">
              <MissionAnalysisColumnPicker
                label="조회할 컬럼"
                options={all}
                value={columns}
                onChange={onColumns}
                disabled={disabled}
                emptyHint="조회할 컬럼을 하나 이상 선택해 주세요."
              />
            </div>
            <p className="text-sm leading-6 text-muted">
              선택한 컬럼을 집계 없이 조회합니다. 최대 1,000행까지 표시하며, 필터 조건으로 조회
              범위를 좁힐 수 있습니다.
            </p>
          </div>
        ) : ['basic', 'trend', 'regional'].includes(type) ? (
          <MissionBasicAggregationSettings
            target={target}
            groupBy={type === 'basic' ? groupBy : dimension}
            aggregations={aggregations}
            onGroupBy={type === 'basic' ? onGroupBy : onDimension}
            additionalGroups={type === 'basic' ? undefined : groupBy}
            onAdditionalGroups={onGroupBy}
            onAggregations={onAggregations}
            basisLabel={
              type === 'trend' ? '기간 기준' : type === 'regional' ? '지역 기준' : '분석 기준'
            }
            basisOptions={
              type === 'basic'
                ? undefined
                : type === 'trend'
                  ? periods
                  : getRegionalColumnOptions(target)
            }
            disabled={disabled}
          />
        ) : type === 'correlation' ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {select({
                label: '첫 번째 지표',
                value: columns[0] ?? '',
                options: allowedColumns.map(column => ({
                  value: column,
                  label: column,
                  disabled: column === columns[1],
                })),
                onChange: value => onColumns([value, columns[1] ?? '']),
              })}
              {select({
                label: '두 번째 지표',
                value: columns[1] ?? '',
                options: allowedColumns.map(column => ({
                  value: column,
                  label: column,
                  disabled: column === columns[0],
                })),
                onChange: value => onColumns([columns[0] ?? '', value]),
              })}
            </div>
            <p className="text-xs leading-5 text-muted">두 수치형 지표 사이의 관계를 분석합니다.</p>
          </>
        ) : type === 'outlier' ? (
          <MissionOutlierSettings
            columns={columns}
            allowedColumns={allowedColumns}
            onColumns={onColumns}
            settings={outlierSettings}
            onChange={onOutlierSettings}
            disabled={disabled}
          />
        ) : (
          <>
            <div className="sm:w-1/2">
              {select({
                label: '분석 대상 컬럼',
                value: columns[0] ?? '',
                options: all,
                onChange: value => onColumns([value]),
              })}
            </div>
            <p className="text-xs leading-5 text-muted">
              데이터 유형에 맞게 분포를 자동 계산합니다.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
