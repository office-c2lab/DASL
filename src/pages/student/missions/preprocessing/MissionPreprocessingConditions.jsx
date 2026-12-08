import { useState } from 'react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';

export default function MissionPreprocessingConditions({ conditions, disabled, onLoad }) {
  const [selected, setSelected] = useState('0');
  if (!conditions.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-3">
      <div className="min-w-48 flex-1">
        <CustomDropdown
          ariaLabel="이전 전처리 조건"
          value={selected}
          options={conditions.map((item, index) => {
            let version;
            try {
              version = JSON.parse(item.sourceId)[0];
            } catch {
              version = '이전 데이터';
            }
            return {
              value: String(index),
              label: `${version} · ${item.operations.length}개 작업 조건${item.savedAt ? ` · ${new Date(item.savedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}` : ''}`,
            };
          })}
          onChange={setSelected}
          disabled={disabled}
        />
      </div>
      <button
        type="button"
        disabled={disabled}
        className={`${secondaryButtonClass} disabled:cursor-not-allowed disabled:text-disabled`}
        onClick={() => onLoad(conditions[Number(selected)] ?? conditions[0])}
      >
        조건 불러오기
      </button>
    </div>
  );
}
