import { useState } from 'react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { cleanInstitutionName, resolveInstitutionName } from '../datasetInstitutions';

export default function DatasetInstitutionField({ initialValue = '', institutions, disabled }) {
  const [selection, setSelection] = useState(
    initialValue ? `institution:${initialValue}` : institutions.length ? '' : 'new'
  );
  const [newName, setNewName] = useState('');
  const isNew = selection === 'new';
  const source = isNew ? newName : selection.replace(/^institution:/u, '');
  const resolved = resolveInstitutionName(
    source,
    institutions.map(name => ({ source: name }))
  );
  const matchesExisting = isNew && institutions.includes(resolved);

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium" aria-hidden="true">
        출처 기관 <span className="text-primary">*</span>
      </p>
      <CustomDropdown
        ariaLabel="출처 기관"
        required
        disabled={disabled}
        value={selection}
        onChange={setSelection}
        options={[
          { value: '', label: '기관 선택', disabled: true },
          ...institutions.map(name => ({ value: `institution:${name}`, label: name })),
          { value: 'new', label: '새 기관 직접 입력' },
        ]}
      />
      {isNew ? (
        <input
          id="dataset-source"
          aria-label="새 출처 기관명"
          aria-describedby="dataset-source-help"
          name="source"
          required
          value={newName}
          onChange={event => setNewName(event.target.value)}
          onBlur={() => setNewName(resolved || cleanInstitutionName(newName))}
          placeholder="기관의 공식 명칭을 입력해 주세요."
          className="h-12 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-2 focus:outline-primary"
        />
      ) : (
        <input type="hidden" name="source" value={source} />
      )}
      <p id="dataset-source-help" className="text-xs text-muted">
        {matchesExisting
          ? `기존 기관 ‘${resolved}’으로 저장됩니다.`
          : '기존 기관을 우선 선택하고, 없는 기관만 약칭 대신 공식 명칭으로 입력해 주세요.'}
      </p>
    </div>
  );
}
