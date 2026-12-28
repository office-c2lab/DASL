import { ChartNoAxesCombined } from 'lucide-react';
import VirtualDataTable from '../../../../components/table/VirtualDataTable';

const number = value =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('ko-KR', { maximumFractionDigits: 2 });

export default function MissionProfilingResults({ result, stale, selectedColumn, onSelectColumn }) {
  if (!result)
    return (
      <div className="flex min-h-64 flex-1 flex-col items-center justify-center gap-2 px-3 py-10 text-center text-sm lg:min-h-0">
        <ChartNoAxesCombined size={28} className="mb-1 text-disabled" aria-hidden="true" />
        <p className="font-medium text-text">프로파일링을 실행해 주세요.</p>
        <p className="text-xs text-muted">선택한 컬럼과 점검 항목의 결과가 표시됩니다.</p>
      </div>
    );
  const metrics = [
    ...(result.checks.includes('missing') ? [{ key: 'missing', label: '결측값' }] : []),
    ...(result.checks.includes('duplicates') ? [{ key: 'duplicates', label: '중복값' }] : []),
    ...(result.checks.includes('unique') ? [{ key: 'unique', label: '고유값' }] : []),
  ];
  const fields = [
    { label: '컬럼명', text: profile => profile.name },
    { label: '유형', text: profile => profile.typeLabel ?? profile.type ?? '' },
    ...metrics.map(({ key, label }) => ({ label, text: profile => number(profile[key]) })),
    ...(result.checks.includes('statistics')
      ? [
          ['min', '최솟값'],
          ['max', '최댓값'],
          ['mean', '평균'],
        ].map(([key, label]) => ({ label, text: profile => number(profile.statistics?.[key]) }))
      : []),
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {stale && (
        <p role="status" className="shrink-0 rounded-lg bg-soft-blue p-3 text-xs text-primary">
          점검 조건이 변경되었습니다. 현재 조건으로 다시 실행해 주세요.
        </p>
      )}
      <VirtualDataTable
        caption="전체 데이터 프로파일링 결과"
        ariaLabel="프로파일링 결과 스크롤 영역"
        className="min-h-0 overscroll-contain"
        columns={fields.map(field => field.label)}
        rows={result.profiles}
        rowHeaderColumn={0}
        getCellText={(profile, index) => fields[index].text(profile)}
        getRowKey={profile => profile.name}
        getRowProps={profile =>
          onSelectColumn && {
            onClick: event => {
              if (!event.target.closest('button')) onSelectColumn(profile.name);
            },
            className: `cursor-pointer transition-colors ${selectedColumn === profile.name ? 'bg-soft-blue' : 'hover:bg-background'}`,
          }
        }
        renderCell={(profile, index, text) => {
          if (index === 0 && onSelectColumn)
            return (
              <button
                type="button"
                onClick={() => onSelectColumn(profile.name)}
                aria-label={`${profile.name} 품질 검토`}
                aria-pressed={selectedColumn === profile.name}
                className="max-w-full cursor-pointer truncate text-left align-bottom hover:text-primary"
              >
                {text}
              </button>
            );
          if (index === 1) return <span className="text-xs text-muted">{text}</span>;
          return index ? <span className="tabular-nums">{text}</span> : text;
        }}
      />
    </div>
  );
}
