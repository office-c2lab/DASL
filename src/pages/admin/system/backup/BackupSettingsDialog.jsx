import { useState } from 'react';
import { toast } from 'sonner';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import StatusToggle from '../../../../components/forms/StatusToggle';
import BackupDialog from './BackupDialog';
import { backupCycles, weekdays } from './backupData';

const timeOptions = (count, unit) =>
  Array.from({ length: count }, (_, index) => {
    const value = String(index).padStart(2, '0');
    return { value, label: `${value}${unit}` };
  });
const hourOptions = timeOptions(24, '시');
const minuteOptions = timeOptions(60, '분');

export default function BackupSettingsDialog({ settings, onSave, onClose }) {
  const [values, setValues] = useState({ ...settings });
  const [hour, minute] = values.time.split(':');
  const change = (key, value) => setValues(previous => ({ ...previous, [key]: value }));
  function save() {
    try {
      onSave(values);
      toast.success('자동 백업 설정이 저장되었습니다.');
      onClose();
    } catch (error) {
      toast.error(error.message);
    }
  }
  return (
    <BackupDialog title="자동 백업 설정" onClose={onClose} onSubmit={save} actionLabel="저장">
      <div className="flex items-center justify-between gap-4">
        <span className="font-medium">자동 백업 사용</span>
        <StatusToggle
          label="자동 백업 사용"
          checked={values.enabled}
          onChange={value => change('enabled', value)}
          showState={false}
        />
      </div>
      <fieldset disabled={!values.enabled} className="space-y-4 disabled:opacity-60">
        <div>
          <p className="mb-2 font-medium" aria-hidden="true">
            백업 주기
          </p>
          <CustomDropdown
            ariaLabel="백업 주기"
            floating
            options={backupCycles}
            value={values.cycle}
            onChange={value => change('cycle', value)}
            disabled={!values.enabled}
          />
        </div>
        {values.cycle === 'weekly' && (
          <div>
            <p className="mb-2 font-medium" aria-hidden="true">
              백업 요일
            </p>
            <CustomDropdown
              ariaLabel="백업 요일"
              floating
              options={weekdays.map((label, index) => ({ value: String(index), label }))}
              value={values.weekday}
              onChange={value => change('weekday', value)}
              disabled={!values.enabled}
            />
          </div>
        )}
        {values.cycle === 'monthly' && (
          <div>
            <p className="mb-2 font-medium" aria-hidden="true">
              백업 날짜
            </p>
            <CustomDropdown
              ariaLabel="백업 날짜"
              floating
              options={Array.from({ length: 28 }, (_, index) => ({
                value: String(index + 1),
                label: `${index + 1}일`,
              }))}
              value={values.monthDay}
              onChange={value => change('monthDay', value)}
              disabled={!values.enabled}
            />
            <p className="mt-2 text-xs text-muted">매월 실행할 수 있도록 1~28일 중 선택합니다.</p>
          </div>
        )}
        <div role="group" aria-label="백업 시간">
          <p className="mb-2 font-medium" aria-hidden="true">
            백업 시간
          </p>
          <div className="flex items-center gap-3">
            <CustomDropdown
              ariaLabel="백업 시"
              floating
              value={hour}
              options={hourOptions}
              onChange={value => change('time', `${value}:${minute}`)}
              disabled={!values.enabled}
              required
              className="min-w-0 flex-1"
            />
            <span className="font-semibold text-muted" aria-hidden="true">
              :
            </span>
            <CustomDropdown
              ariaLabel="백업 분"
              floating
              value={minute}
              options={minuteOptions}
              onChange={value => change('time', `${hour}:${value}`)}
              disabled={!values.enabled}
              required
              className="min-w-0 flex-1"
            />
          </div>
          <p className="mt-2 text-xs text-muted">24시간제 · 한국 표준시(KST) 기준</p>
        </div>
      </fieldset>
      <div>
        <p className="mb-2 font-medium" aria-hidden="true">
          보관 기간
        </p>
        <CustomDropdown
          ariaLabel="보관 기간"
          floating
          value={values.retention}
          onChange={value => change('retention', value)}
          options={['7', '30', '90'].map(value => ({ value, label: `${value}일` }))}
        />
      </div>
    </BackupDialog>
  );
}
