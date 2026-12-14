import { useState } from 'react';
import MissionAnalysisTypeGuideDialog from './MissionAnalysisTypeGuideDialog';
import MissionBasicAggregationSettings from './MissionBasicAggregationSettings';
import MissionAnalysisColumnPicker from './MissionAnalysisColumnPicker';
import {
  ChartColumn,
  ChartNoAxesColumn,
  ChartLine,
  Plus,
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
  query: Table2,
};
export default function MissionNoCodeSettings({
  target,
  type,
  columns,
  dimension,
  groupBy,
  aggregations,
  onGroupBy,
  onAggregations,
  onType,
  onColumns,
  onDimension,
  disabled,
}) {
  const [guideOpen, setGuideOpen] = useState(false);
  const all = noCodeColumns(target);
  const periods = analysisPeriodColumns(target);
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
      <fieldset className="grid min-w-0 grid-cols-[repeat(4,minmax(9rem,1fr))] gap-2 overflow-x-auto">
        <legend className="sr-only">분석 유형 선택</legend>
        {noCodeAnalysisTypes.map(item => {
          const Icon = icons[item.id];
          const active = type === item.id;
          return (
            <label
              key={item.id}
              className={`relative flex min-h-28 min-w-36 cursor-pointer flex-col justify-between gap-2 rounded-xl border p-3 ${active ? 'border-primary bg-soft-blue' : 'border-border bg-surface'} ${disabled ? 'cursor-not-allowed' : ''}`}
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
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-text">분석 설정</h2>
          {['basic', 'trend'].includes(type) && (
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                onAggregations([
                  ...(aggregations.length
                    ? aggregations
                    : [{ id: 'initial', column: '', fn: '', name: '' }]),
                  { id: crypto.randomUUID(), column: '', fn: '', name: '' },
                ])
              }
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-sm text-xs text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled"
            >
              <Plus size={14} aria-hidden="true" />
              분석 항목 추가
            </button>
          )}
        </div>
        {type === 'query' ? (
          <div className="space-y-3">
            <div className="">
              <MissionAnalysisColumnPicker
                label="조회할 컬럼"
                options={all}
                value={columns}
                onChange={onColumns}
                disabled={disabled}
              />
            </div>
          </div>
        ) : ['basic', 'trend'].includes(type) ? (
          <MissionBasicAggregationSettings
            target={target}
            groupBy={type === 'basic' ? groupBy : dimension}
            aggregations={aggregations}
            onGroupBy={type === 'basic' ? onGroupBy : onDimension}
            onAggregations={onAggregations}
            basisLabel={type === 'trend' ? '기간 기준' : '분석 기준'}
            basisOptions={type === 'trend' ? periods : undefined}
            disabled={disabled}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-sm leading-6 text-text">
            <CustomDropdown
              ariaLabel="분석 대상 컬럼"
              value={columns[0] ?? ''}
              options={all}
              onChange={value => onColumns([value])}
              disabled={disabled}
              placeholder="분석할 컬럼"
              className="w-full min-w-0 sm:w-auto sm:min-w-40 sm:max-w-60"
            />
            <span>의 분포를 확인합니다.</span>
          </div>
        )}
      </section>
    </div>
  );
}
