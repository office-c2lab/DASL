import { Fragment } from 'react';
import { ArrowRight, Plus, Shield } from 'lucide-react';
import { getLinkageFunctionSql, linkageJoinOptions } from './missionLinkageEngine';
import { MINIMUM_LINKAGE_GROUP_SIZE } from './missionLinkagePrivacy';
import { getLinkagePreviewState } from './missionLinkagePreviewState';

export default function MissionLinkageConditionPreview({ inputs, config, preview }) {
  const { result } = preview;
  const status = getLinkagePreviewState(inputs, config, preview);
  const base = inputs.find(input => input.id === config.baseDatasetId) ?? inputs[0];
  const sources = [base, ...inputs.filter(input => input.id !== base.id)].map(input => ({
    id: input.id,
    name: input.name,
    keyColumns: config.keys.map(
      key => (input.id === base.id ? key.baseColumn : key.targets?.[input.id]) || '컬럼 선택'
    ),
    aggregations: config.aggregations[input.id] ?? [],
  }));
  return (
    <section aria-label="연계 조건 미리보기" className="space-y-4 py-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-text">연계 조건 미리보기</h2>
        <span
          className={`rounded-md px-2 py-1 text-xs ${status.state === 'ready' ? 'bg-soft-blue text-primary' : 'bg-background text-muted'}`}
        >
          {status.label}
        </span>
      </div>
      <p role="status" className="text-xs leading-5 text-muted">
        {status.message}
      </p>
      <div className="max-h-64 min-w-0 shrink-0 overflow-auto overscroll-contain pb-1">
        <div aria-label="연계 데이터 흐름" className="flex items-stretch gap-2">
          {sources.map((source, index) => (
            <Fragment key={source.id}>
              {index > 0 && (
                <Plus size={16} aria-hidden="true" className="shrink-0 self-center text-disabled" />
              )}
              <div className="min-w-48 flex-1 rounded-xl border border-border p-3">
                <p className="text-sm text-muted">
                  {index === 0 ? '기준 데이터셋' : '연계 대상'} · {String.fromCharCode(65 + index)}
                </p>
                <p className="mt-1 text-sm font-medium text-text">{source.name}</p>
                <p className="mt-1 text-sm text-muted">
                  {source.keyColumns.length &&
                  source.keyColumns.every(column => column !== '컬럼 선택')
                    ? `${source.keyColumns.join(' · ')}별 집계`
                    : '연결 기준 선택'}
                </p>
                <p className="mt-1 text-xs leading-5 break-words text-primary">
                  {source.aggregations.filter(metric => metric.fn && metric.column).length
                    ? source.aggregations
                        .filter(metric => metric.fn && metric.column)
                        .map(
                          metric =>
                            `${getLinkageFunctionSql(metric.fn)}(${metric.column === '__rows__' ? '전체 행' : metric.column})`
                        )
                        .join(', ')
                    : '집계 조건 선택'}
                </p>
              </div>
            </Fragment>
          ))}
          <ArrowRight size={16} aria-hidden="true" className="shrink-0 self-center text-disabled" />
          <div
            aria-label="연계 결과 미리보기"
            data-preview-state={status.state}
            className={`min-w-48 flex-1 rounded-xl p-3 ${status.state === 'ready' ? 'bg-soft-blue' : 'bg-background'}`}
          >
            <p className="text-sm text-muted">
              연계 결과 · {String.fromCharCode(65 + sources.length)}
            </p>
            <p
              className={`mt-1 text-sm font-medium ${status.state === 'ready' ? 'text-primary' : 'text-muted'}`}
            >
              {status.state === 'ready'
                ? sources.length === 1
                  ? '집계 분석 결과'
                  : '집계 연계 결과'
                : status.label}
            </p>
            <p className="mt-1 text-sm text-muted">
              {config.keys
                .map((_, index) => sources.map(source => source.keyColumns[index]).join(' = '))
                .join(' · ')}
            </p>
            <p className="mt-1 text-xs leading-5 text-primary">
              {sources.length === 1
                ? '단일 데이터셋 집계'
                : linkageJoinOptions.find(option => option.value === config.joinType)?.sql}
            </p>
          </div>
        </div>
      </div>
      <p className="mt-3 flex shrink-0 items-center gap-2 text-xs text-muted">
        <Shield size={14} aria-hidden="true" className="shrink-0" />
        최소 집계 기준 {MINIMUM_LINKAGE_GROUP_SIZE}건 ·{' '}
        {result
          ? `${result.suppressedCells.toLocaleString()}개 셀 표시 제한`
          : `${MINIMUM_LINKAGE_GROUP_SIZE}건 미만 집계 및 관련 셀 표시 제한`}
      </p>
    </section>
  );
}
