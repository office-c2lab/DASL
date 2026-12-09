import {
  Trash2,
  Settings2,
  Database,
  ChartColumn,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import SelectionCheckbox from '../../../../components/forms/SelectionCheckbox';
import {
  getAnalysisNumericColumns,
  getAnalysisResultTable,
} from '../analysis/missionAnalysisResultData';
import {
  createDashboardWidget,
  dashboardColors,
  dashboardWidgetTypes,
  getDashboardRunTitle,
  isDashboardComponent,
} from './missionDashboard';

export const dashboardInputClass =
  'w-full min-w-0 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text focus:outline-2 focus:outline-primary disabled:bg-background disabled:text-muted';
function SettingsSection({ title, icon: Icon, children }) {
  return (
    <details open className="group border-b border-border pb-4 last:border-b-0">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg bg-soft-blue px-2 py-1.5 text-sm font-semibold text-text [&::-webkit-details-marker]:hidden">
        <Icon size={15} aria-hidden="true" className="text-primary" />
        {title}
        <ChevronDown
          size={14}
          aria-hidden="true"
          className="ml-auto text-primary transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="space-y-4 px-1 pt-3">{children}</div>
    </details>
  );
}
export default function MissionDashboardSettings({ widget, runs, disabled, onChange, onDelete }) {
  if (!widget)
    return (
      <p className="text-sm leading-6 text-muted">
        편집할 위젯을 선택하거나 새 위젯을 추가해 주세요.
      </p>
    );
  const run = runs.find(item => item.id === widget.runId);
  const table = getAnalysisResultTable(run);
  const numeric = getAnalysisNumericColumns(table);
  const field = (label, control) => (
    <div className="space-y-2">
      <p className="text-xs text-muted">{label}</p>
      {control}
    </div>
  );
  const select = (label, value, options, change) =>
    field(
      label,
      <CustomDropdown
        ariaLabel={label}
        value={value}
        options={options}
        onChange={change}
        disabled={disabled}
      />
    );
  const component = isDashboardComponent(widget.type);
  const chart = !component && !['table', 'stat'].includes(widget.type);
  return (
    <div className="space-y-4">
      <SettingsSection title="기본 설정" icon={Settings2}>
        <label className="block space-y-2">
          <span className="text-xs text-muted">위젯 제목</span>
          <input
            value={widget.title}
            onChange={event => onChange({ title: event.target.value })}
            disabled={disabled}
            className={dashboardInputClass}
            maxLength={100}
          />
        </label>
        {widget.type === 'heading' && (
          <label className="block space-y-2">
            <span className="text-xs text-muted">제목 내용</span>
            <input
              value={widget.text}
              onChange={event => onChange({ text: event.target.value })}
              disabled={disabled}
              className={dashboardInputClass}
              maxLength={200}
            />
          </label>
        )}
        {widget.type === 'text' && (
          <label className="block space-y-2">
            <span className="text-xs text-muted">내용</span>
            <textarea
              aria-label="내용"
              value={widget.text}
              onChange={event => onChange({ text: event.target.value })}
              disabled={disabled}
              placeholder="분석 결과에 대한 설명을 작성해 주세요."
              rows={7}
              maxLength={3000}
              className={dashboardInputClass}
            />
          </label>
        )}
      </SettingsSection>
      {!component && (
        <>
          <SettingsSection title="데이터" icon={Database}>
            {select(
              '분석 결과',
              widget.runId,
              runs.map((item, index) => ({
                value: item.id,
                label: `${getDashboardRunTitle(item)} · ${item.targetName} (${index + 1})`,
              })),
              value => {
                const next = runs.find(item => item.id === value);
                const defaults = createDashboardWidget(widget.type, next);
                onChange({ runId: value, xColumn: defaults.xColumn, yColumn: defaults.yColumn });
              }
            )}
          </SettingsSection>
          <SettingsSection title={widget.type === 'stat' ? '통계 지표' : '차트'} icon={ChartColumn}>
            {select(
              '차트 유형',
              widget.type,
              dashboardWidgetTypes.filter(item => item.value !== 'text'),
              value => onChange({ type: value })
            )}
            {widget.type === 'stat' && (
              <>
                {select(
                  '계산 방법',
                  widget.statistic,
                  [
                    { value: 'sum', label: '합계' },
                    { value: 'avg', label: '평균' },
                    { value: 'min', label: '최솟값' },
                    { value: 'max', label: '최댓값' },
                    { value: 'rows', label: '결과 행 수' },
                  ],
                  value => onChange({ statistic: value })
                )}
                {widget.statistic !== 'rows' &&
                  select('분석 지표', widget.yColumn, numeric, value =>
                    onChange({ yColumn: value })
                  )}
                <p className="text-xs leading-5 text-muted">
                  저장된 분석 결과의 값을 기준으로 계산합니다. 합계와 비율의 중복 집계에 유의해
                  주세요.
                </p>
              </>
            )}
            {chart && (
              <>
                {select(
                  'X축',
                  widget.xColumn,
                  [
                    { value: 'row', label: '행 순서' },
                    ...table.columns.map((column, index) => ({
                      value: String(index),
                      label: column,
                      disabled:
                        widget.type === 'scatter' &&
                        !numeric.some(item => item.value === String(index)),
                    })),
                  ],
                  value => onChange({ xColumn: value })
                )}
                {select('Y축', widget.yColumn, numeric, value => onChange({ yColumn: value }))}
                {field(
                  '차트 색상',
                  <div className="flex flex-wrap gap-2">
                    {dashboardColors.map((color, index) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`차트 색상 ${['파랑', '짙은 파랑', '밝은 파랑', '회색', '남색'][index]}`}
                        aria-pressed={widget.color === color}
                        disabled={disabled}
                        onClick={() => onChange({ color })}
                        className={`size-6 cursor-pointer rounded-full border-2 border-surface outline-offset-2 disabled:cursor-not-allowed ${widget.color === color ? 'outline-2 outline-primary' : ''}`}
                        style={{ backgroundColor: `var(--color-${color})` }}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </SettingsSection>
        </>
      )}
      {chart && (
        <SettingsSection title="표시 옵션" icon={SlidersHorizontal}>
          {[
            ['legend', '범례 표시'],
            ['axis', '축 표시'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-2 text-sm text-text">
              {label}
              <SelectionCheckbox
                checked={widget[key]}
                onChange={event => onChange({ [key]: event.target.checked })}
                disabled={disabled}
              />
            </label>
          ))}
        </SettingsSection>
      )}
      <button
        type="button"
        onClick={onDelete}
        disabled={disabled}
        className="inline-flex cursor-pointer items-center gap-1 rounded-lg p-2 text-sm text-error hover:bg-error/10 disabled:cursor-not-allowed disabled:text-disabled"
      >
        <Trash2 size={15} aria-hidden="true" />
        위젯 삭제
      </button>
    </div>
  );
}
