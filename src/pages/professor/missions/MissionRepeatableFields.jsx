import { v4 as uuidv4 } from 'uuid';
import { Plus, Trash2 } from 'lucide-react';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import MissionFormField from './MissionFormField';

export default function MissionRepeatableFields({
  label,
  rows,
  onChange,
  single = false,
  disabled,
}) {
  function update(id, key, value) {
    onChange(rows.map(row => (row.id === id ? { ...row, [key]: value } : row)));
  }
  return (
    <div className="space-y-3">
      {rows.map((row, index) => (
        <div key={row.id} className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-3 flex size-6 shrink-0 items-center justify-center rounded-lg bg-soft-blue text-xs font-medium text-primary"
          >
            {String(index + 1).padStart(2, '0')}
          </span>
          <div className={`min-w-0 flex-1 ${single ? '' : 'space-y-3'}`}>
            <MissionFormField
              label={`${label} ${index + 1}${single ? '' : ' 제목'}`}
              value={single ? row.value : row.title}
              onChange={value => update(row.id, single ? 'value' : 'title', value)}
              placeholder={single ? '학생이 달성할 목표를 입력해 주세요.' : '제목을 입력해 주세요.'}
              disabled={disabled}
              hideLabel
            />
            {!single && (
              <MissionFormField
                label={`${label} ${index + 1} 설명`}
                value={row.description}
                onChange={value => update(row.id, 'description', value)}
                multiline
                rows={2}
                placeholder="목표를 수행할 방법과 확인할 내용을 입력해 주세요."
                disabled={disabled}
                hideLabel
              />
            )}
          </div>
          <button
            type="button"
            aria-label={`${label} ${index + 1} 삭제`}
            disabled={disabled || rows.length === 1}
            onClick={() => onChange(rows.filter(item => item.id !== row.id))}
            className="mt-1 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-error hover:bg-error/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 size={18} aria-hidden="true" />
          </button>
        </div>
      ))}
      <div className='flex justify-end'>
      <button
        type="button"
        disabled={disabled}
        className={`${secondaryButtonClass} gap-2`}
        onClick={() =>
          onChange([
            ...rows,
            {
              id: uuidv4(),
              ...(single ? { value: '' } : { title: '', description: '' }),
            },
          ])
        }
      >
        <Plus size={16} aria-hidden="true" />
        {label} 추가
      </button>

      </div>
      
    </div>
  );
}
