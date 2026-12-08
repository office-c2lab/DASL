import { Link } from 'react-router-dom';
import { ArrowLeft, Table2 } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';
import { changeLinkageBase } from './missionLinkageEngine';

export default function MissionLinkageDatasets({
  missionId,
  inputs,
  config,
  onChange,
  disabled,
  datasetChoices,
  onTargetChange,
}) {
  const base = inputs.find(input => input.id === config.baseDatasetId) ?? inputs[0];
  const targets = inputs.filter(input => input.id !== base.id);
  const ordered = [base, ...targets];
  const choices = datasetChoices ?? inputs.map(dataset => ({ dataset, allowed: true }));
  return (
    <section aria-label="연계 데이터셋" className="space-y-4 border-b border-border py-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-text">연계 데이터셋</h2>
        <Link
          to={getStudentMissionDestination(missionId, 'linkage').to}
          className="text-xs text-primary hover:text-deep-blue"
        >
          데이터셋 변경
        </Link>
      </div>
      <div
        aria-label="연계 데이터셋 배치 스크롤 영역"
        tabIndex={0}
        className="-mx-1.5 min-w-0 overflow-x-auto overscroll-contain p-1.5"
      >
        <div
          className={`grid gap-3 ${targets.length ? '' : 'max-w-sm'}`}
          style={{
            gridTemplateColumns: targets.length
              ? `minmax(12rem, 1fr) 2.5rem repeat(${targets.length}, minmax(12rem, 1fr))`
              : 'minmax(12rem, 1fr)',
            minWidth: targets.length
              ? `calc(${inputs.length} * 12rem + 2.5rem + ${inputs.length} * 0.75rem)`
              : '12rem',
          }}
        >
          <h3 className="col-start-1 row-start-1 text-sm font-medium text-text">기준 데이터셋</h3>
          <div
            data-dataset-card="A"
            className="col-start-1 row-start-2 grid min-h-36 grid-rows-[auto_1fr_auto] gap-2 rounded-xl border border-light-blue/50 bg-surface p-3"
          >
            <div className="flex items-center justify-between gap-3 text-primary">
              <p className="text-xs">데이터셋 A</p>
              <Table2 size={12} aria-hidden="true" className="shrink-0" />
            </div>
            <div className="flex min-w-0 items-center">
              <CustomDropdown
                ariaLabel="기준 데이터셋"
                value={base.id}
                options={inputs.map(input => ({ value: input.id, label: input.name }))}
                onChange={id => onChange(changeLinkageBase(config, id))}
                disabled={disabled}
                className="w-full [&>button]:h-10 [&>button]:rounded-full [&>button]:bg-surface [&>button]:font-medium"
                floating
              />
            </div>
            <p className="text-xs text-muted tabular-nums">
              {base.rows.length.toLocaleString()}행 · {base.columns.length}열
            </p>
          </div>
          {targets.length > 0 && (
            <>
              <div
                aria-hidden="true"
                className="col-start-2 row-start-2 flex flex-col items-center justify-center text-muted"
              >
                <ArrowLeft size={36} strokeWidth={1} className="text-disabled" />
                <span className="text-xs">연계</span>
              </div>
              <div
                className="row-start-1 flex items-center justify-between gap-3"
                style={{ gridColumn: `3 / span ${targets.length}` }}
              >
                <h3 className="text-sm font-medium text-text">연계 대상 데이터셋</h3>
                <p aria-live="polite" className="text-xs text-muted tabular-nums">
                  {targets.length}개
                </p>
              </div>
              <div role="list" aria-label="연계 대상 데이터셋 목록" className="contents">
                {targets.map((input, index) => (
                  <div
                    role="listitem"
                    key={input.id}
                    data-dataset-card={String.fromCharCode(66 + index)}
                    style={{ gridColumn: index + 3, gridRow: 2 }}
                    className="grid min-h-36 min-w-0 grid-rows-[auto_1fr_auto] gap-2 rounded-xl border border-border bg-surface p-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs text-muted">
                        데이터셋 {String.fromCharCode(66 + index)}
                      </p>
                      <Table2 size={12} aria-hidden="true" className="shrink-0 text-disabled" />
                    </div>
                    <div title={input.name} className="flex min-w-0 items-center">
                      <CustomDropdown
                        ariaLabel={`연계 대상 데이터셋 ${String.fromCharCode(66 + index)}`}
                        value={input.id}
                        options={choices.map(({ dataset, allowed }) => {
                          const occupied = ordered.findIndex(
                            item => item.id === dataset.id && item.id !== input.id
                          );
                          const reason =
                            occupied >= 0
                              ? `데이터셋 ${String.fromCharCode(65 + occupied)}에서 선택 중`
                              : !allowed
                                ? '전처리 미완료'
                                : '';
                          return {
                            value: dataset.id,
                            label: `${dataset.name}${reason ? ` · ${reason}` : ''}`,
                            disabled: Boolean(reason),
                          };
                        })}
                        onChange={id => {
                          if (id !== input.id) onTargetChange?.(input.id, id);
                        }}
                        disabled={disabled}
                        className="w-full [&>button]:h-10 [&>button]:rounded-full [&>button]:bg-surface [&>button]:font-medium"
                        floating
                      />
                    </div>
                    <p className="text-xs text-muted tabular-nums">
                      {input.rows.length.toLocaleString()}행 · {input.columns.length}열
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      <p className="text-xs leading-5 text-muted">
        {targets.length
          ? `${base.name} 기준으로 나머지 ${targets.length}개 데이터셋의 정보를 연결합니다.`
          : `${base.name} 데이터셋의 연결 기준별 집계 결과를 분석합니다.`}
      </p>
    </section>
  );
}
