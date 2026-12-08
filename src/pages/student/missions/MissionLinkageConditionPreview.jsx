import { ChevronRight, Database, Shield } from 'lucide-react';
import { MINIMUM_LINKAGE_GROUP_SIZE } from './missionLinkagePrivacy';
import { getLinkagePreviewState, previewLinkageConditions } from './missionLinkagePreviewState';

export default function MissionLinkageConditionPreview({ inputs, config, preview }) {
  const status = getLinkagePreviewState(inputs, config, preview);
  const ready = status.state === 'ready';
  const base = inputs.find(input => input.id === config.baseDatasetId) ?? inputs[0];
  const sources = [base, ...inputs.filter(input => input.id !== base.id)].map(input => {
    const metrics = config.aggregations[input.id] ?? [];
    const sourceConfig = {
      ...config,
      datasetIds: [input.id],
      baseDatasetId: input.id,
      keys: config.keys.map(key => ({
        ...key,
        baseColumn: input.id === base.id ? key.baseColumn : key.targets?.[input.id],
        targets: {},
      })),
      aggregations: { [input.id]: metrics },
    };
    return {
      id: input.id,
      name: input.name,
      count: metrics.filter(metric => metric.column && metric.fn && metric.alias?.trim()).length,
      complete: previewLinkageConditions([input], sourceConfig).valid,
    };
  });
  const columnCount = config.keys.length + sources.reduce((sum, source) => sum + source.count, 0);
  const lineClass = ready ? 'border-primary' : 'border-disabled border-dashed';
  return (
    <section aria-label="연계 조건 미리보기" className="space-y-4 py-5">
      <h2 className="text-sm font-semibold text-text">연계 조건 미리보기</h2>
      <div className="max-h-80 min-w-0 overflow-auto overscroll-contain pb-1">
        <div
          aria-label="연계 데이터 흐름"
          className="grid min-w-[32rem] grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,0.9fr)] items-stretch"
        >
          <div className="grid auto-rows-fr gap-2">
            {sources.map((source, index) => (
              <div
                key={source.id}
                role="group"
                aria-label={`데이터셋 ${String.fromCharCode(65 + index)} 미리보기`}
                className="flex min-h-16 min-w-0 flex-col justify-center gap-1 rounded-lg border border-border bg-surface px-3 py-2"
              >
                <p className="text-sm text-text">
                  {String.fromCharCode(65 + index)} · {source.name}
                </p>
                <p className="text-xs text-muted">
                  {source.complete
                    ? ready
                      ? '설정 완료'
                      : `집계 지표 ${source.count}개`
                    : '설정 필요'}
                </p>
              </div>
            ))}
          </div>
          <div aria-hidden="true" className="relative">
            {sources.map((source, index) => {
              const position = `calc((100% - ${(sources.length - 1) * 8}px) * ${(index + 0.5) / sources.length} + ${index * 8}px)`;
              const above = index < (sources.length - 1) / 2;
              const below = index > (sources.length - 1) / 2;
              return (
                <div key={source.id}>
                  <div
                    className={`absolute left-0 w-1/2 ${above ? 'rounded-tr-xl border-t border-r' : below ? 'rounded-br-xl border-r border-b' : 'border-t'} ${lineClass}`}
                    style={{
                      top: above ? position : '50%',
                      bottom: below ? `calc(100% - ${position})` : above ? '50%' : undefined,
                    }}
                  />
                  <div
                    className={`absolute left-0 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full ${ready ? 'bg-primary' : 'bg-disabled'}`}
                    style={{ top: position }}
                  />
                </div>
              );
            })}
            <div
              className={`absolute top-1/2 right-1 w-[calc(50%-0.25rem)] border-t ${lineClass}`}
            />
            <div
              className={`absolute top-1/2 left-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${ready ? 'bg-primary' : 'bg-disabled'}`}
            />
            <ChevronRight
              size={12}
              strokeWidth={1.5}
              className={`absolute top-1/2 right-0 -translate-y-1/2 ${ready ? 'text-primary' : 'text-disabled'}`}
            />
          </div>
          <div
            aria-label="연계 결과 미리보기"
            data-preview-state={status.state}
            role="status"
            className={`flex min-h-28 min-w-0 flex-col items-center justify-center gap-2 self-center rounded-xl border px-4 py-5 text-center ${ready ? 'border-light-blue bg-soft-blue' : 'border-border bg-background'}`}
          >
            <Database
              size={20}
              aria-hidden="true"
              className={ready ? 'text-primary' : 'text-disabled'}
            />
            <p className={`text-sm ${ready ? 'text-primary' : 'text-muted'}`}>
              {ready
                ? `연계 데이터셋 ${String.fromCharCode(65 + sources.length)}`
                : '생성 예정 데이터셋'}
            </p>
            <p className="text-xs text-muted">
              {ready
                ? `${columnCount}개 컬럼 생성 예정`
                : status.state === 'invalid'
                  ? '연계 조건을 확인해 주세요.'
                  : '연계 설정을 완료해 주세요.'}
            </p>
          </div>
        </div>
      </div>
      <p className="flex items-center gap-2 text-xs text-muted">
        <Shield size={14} aria-hidden="true" className="shrink-0" />
        최소 집계 기준 {MINIMUM_LINKAGE_GROUP_SIZE}건 · {MINIMUM_LINKAGE_GROUP_SIZE}건 미만 집계 및
        관련 셀 표시 제한 · 셀 수는 실행 후 확인
      </p>
    </section>
  );
}
