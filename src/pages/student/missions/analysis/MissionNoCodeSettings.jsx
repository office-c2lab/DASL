import { analysisTypeIcons } from './missionAnalysisIcons';
import { useState } from 'react';
import { CircleHelp } from 'lucide-react';
import MissionAnalysisTypeGuideDialog from './MissionAnalysisTypeGuideDialog';
import MissionBasicAggregationSettings from './MissionBasicAggregationSettings';
import MissionAnalysisColumnPicker from './MissionAnalysisColumnPicker';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { noCodeAnalysisTypes, noCodeColumns } from './missionNoCodeAnalysis';
import { analysisPeriodColumns } from './missionAnalysisConditions';
import './MissionNoCodeSettings.css';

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
    <div className="mission-no-code-settings min-w-0 space-y-5">
      <section aria-label="분석 유형 선택" className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-text">분석 유형</h3>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs text-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
          >
            유형 안내 <CircleHelp size={13} aria-hidden="true" />
          </button>
        </div>
        <div role="group" aria-label="분석 유형" className="grid grid-cols-2 gap-2">
          {noCodeAnalysisTypes.map(item => {
            const Icon = analysisTypeIcons[item.id];
            const active = type === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                disabled={disabled}
                onClick={() => {
                  if (!active) onType(item.id);
                }}
                className={`flex min-h-16 min-w-0 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border px-2 py-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 ${active ? 'border-primary bg-soft-blue text-primary' : 'border-border bg-surface text-text hover:border-light-blue hover:bg-background'}`}
              >
                <Icon size={18} aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs leading-5 text-muted">
          {noCodeAnalysisTypes.find(item => item.id === type)?.description}
        </p>
      </section>
      {guideOpen && (
        <MissionAnalysisTypeGuideDialog initialType={type} onClose={() => setGuideOpen(false)} />
      )}
      <section className="min-w-0 border-t border-border pt-5" aria-label="분석 조건">
        {type === 'query' ? (
          <MissionAnalysisColumnPicker
            label="조회할 컬럼"
            options={all}
            value={columns}
            onChange={onColumns}
            disabled={disabled}
          />
        ) : ['basic', 'trend'].includes(type) ? (
          <MissionBasicAggregationSettings
            target={target}
            groupBy={type === 'basic' ? groupBy : dimension}
            aggregations={aggregations}
            onGroupBy={type === 'basic' ? onGroupBy : onDimension}
            onAggregations={onAggregations}
            basisLabel={type === 'trend' ? '기간 기준' : '그룹 기준 (선택)'}
            basisOptions={type === 'trend' ? periods : undefined}
            disabled={disabled}
          />
        ) : (
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-text">분포 확인 컬럼</h3>
            <CustomDropdown
              ariaLabel="분포 확인 컬럼"
              value={columns[0] ?? ''}
              options={all}
              onChange={value => onColumns([value])}
              disabled={disabled}
              placeholder="분포를 확인할 컬럼 선택"
              className="w-full min-w-0"
            />
          </div>
        )}
      </section>
    </div>
  );
}
