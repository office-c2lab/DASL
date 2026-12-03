import { useState } from 'react';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import { getFrequentUniversities } from './userList';

export default function UserUniversityField({ users, initialValue = '', disabled = false }) {
  const [selection, setSelection] = useState(
    initialValue ? `university:${initialValue.trim()}` : ''
  );
  const [customName, setCustomName] = useState('');
  const universities = getFrequentUniversities(users, initialValue);
  const isCustom = selection === 'custom';
  const value = isCustom ? customName : selection.replace(/^university:/u, '');

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium" aria-hidden="true">
        소속 대학
      </p>
      <CustomDropdown
        ariaLabel="소속 대학"
        floating
        value={selection}
        onChange={setSelection}
        options={[
          { value: '', label: '선택 안 함' },
          ...universities.map(name => ({ value: `university:${name}`, label: name })),
          { value: 'custom', label: '직접 입력' },
        ]}
        disabled={disabled}
        className="[&>button]:h-11"
      />
      {isCustom ? (
        <input
          name="university"
          aria-label="소속 대학 직접 입력"
          autoComplete="organization"
          value={customName}
          onChange={event => setCustomName(event.target.value)}
          onBlur={() => setCustomName(value => value.trim())}
          disabled={disabled}
          placeholder="대학명을 입력해 주세요."
          className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-2 focus:outline-primary"
        />
      ) : (
        <input type="hidden" name="university" value={value} />
      )}
    </div>
  );
}
