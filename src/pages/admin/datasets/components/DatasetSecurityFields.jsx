import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { datasetSecurityOptions } from '../datasetSecurity';

export default function DatasetSecurityFields({ value, onChange, policy, disabled }) {
  const fields = [
    {
      key: 'rawDownloadPolicy',
      label: '학생 원본 다운로드',
      restricted: policy.studentRawDownload === 'restricted',
    },
    {
      key: 'resultUsePolicy',
      label: '분석 결과 공유 및 반출',
      restricted: policy.resultSharing === 'restricted' || policy.resultFileExport === 'restricted',
    },
  ];
  return (
    <section aria-label="활용 및 보안 정보" className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(field => (
          <div key={field.key}>
            <p className="mb-2 text-sm font-medium" aria-hidden="true">
              {field.label}
            </p>
            <CustomDropdown
              ariaLabel={field.label}
              floating
              value={value[field.key]}
              options={datasetSecurityOptions.map(option => ({
                ...option,
                disabled: option.value === 'conditional' && field.restricted,
              }))}
              onChange={selected => onChange({ ...value, [field.key]: selected })}
              disabled={disabled}
            />
          </div>
        ))}
      </div>
      <p className="text-xs leading-5 text-muted">
        전역 보안 정책보다 완화할 수 없으며, 실제 접근 범위는 교수자가 미션에서 지정합니다.
      </p>
      <div>
        <label htmlFor="dataset-usage-restrictions" className="mb-2 block text-sm font-medium">
          활용 및 반출 제한 조건 <span className="text-muted">(선택)</span>
        </label>
        <textarea
          id="dataset-usage-restrictions"
          value={value.usageRestrictions}
          onChange={event => onChange({ ...value, usageRestrictions: event.target.value })}
          disabled={disabled}
          rows={2}
          placeholder="데이터 활용 시 준수해야 할 추가 조건"
          className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-2 focus:outline-primary"
        />
      </div>
    </section>
  );
}
