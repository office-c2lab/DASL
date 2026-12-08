import { useState } from 'react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { SUPPRESSED_LINKAGE_CELL } from './missionLinkagePrivacy';
import { compareLinkageMetrics } from './missionLinkageEngine';

const format = value =>
  typeof value === 'number'
    ? value.toLocaleString('ko-KR', { maximumFractionDigits: 4 })
    : (value ?? '—');
export default function MissionLinkageComparison({ run }) {
  const { result } = run;
  const metrics = result.columns.filter(
    column =>
      !run.config.keys.some(key => key.baseColumn === column) &&
      ['integer', 'real'].includes(result.columnTypes[column])
  );
  const [first, setFirst] = useState(metrics[0] ?? '');
  const [second, setSecond] = useState(metrics[1] ?? '');
  if (metrics.length < 2)
    return (
      <p className="py-4 text-sm text-muted">
        두 개 이상의 집계 지표를 설정하면 기준별 차이와 비율을 비교할 수 있습니다.
      </p>
    );
  const options = metrics.map(column => ({ value: column, label: column }));
  const rows = compareLinkageMetrics(result, run.config.keys.length, first, second);
  return (
    <section className="space-y-3 pb-6" aria-label="집계 지표 비교 분석">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <p className="text-xs text-muted">비교 지표 A</p>
          <CustomDropdown
            ariaLabel="비교 지표 A"
            value={first}
            options={options}
            onChange={value => {
              setFirst(value);
              if (value === second) setSecond(metrics.find(column => column !== value));
            }}
          />
        </div>
        <div className="space-y-2">
          <p className="text-xs text-muted">비교 지표 B</p>
          <CustomDropdown
            ariaLabel="비교 지표 B"
            value={second}
            options={options.map(option => ({ ...option, disabled: option.value === first }))}
            onChange={setSecond}
          />
        </div>
      </div>
      <p className="text-xs leading-5 text-muted">
        연결 기준별 집계 지표의 차이(B − A)와 비율(B ÷ A)을 비교합니다. 단위가 다른 지표는 비율의
        의미를 확인하세요. 표시 제한 셀은 비교 계산에서 제외합니다.
      </p>
      <table className="w-max min-w-full text-left text-xs">
        <caption className="sr-only">집계 지표별 차이와 비율</caption>
        <thead className="bg-background">
          <tr>
            {['연결 기준', first, second, '차이 (B − A)', '비율 (B ÷ A)'].map((label, index) => (
              <th
                key={index}
                className="border-b border-border px-3 py-3 font-medium whitespace-nowrap text-muted"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, index) => (
            <tr key={index}>
              {[row.key, row.first, row.second, row.difference, row.ratio].map(
                (value, position) => (
                  <td
                    key={position}
                    className={`px-3 py-3 whitespace-nowrap tabular-nums ${value === SUPPRESSED_LINKAGE_CELL ? 'text-muted' : 'text-text'}`}
                  >
                    {format(value)}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
