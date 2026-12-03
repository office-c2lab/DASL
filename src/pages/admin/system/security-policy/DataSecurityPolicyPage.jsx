import { useId, useState } from 'react';
import { Check, LockKeyhole } from 'lucide-react';
import { toast } from 'sonner';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import PageActionBar from '../../../../layout/PageActionBar';
import { useSecurityPolicyStore } from '../../../../stores/useSecurityPolicyStore';
import SecurityPolicyConfirmDialog from './SecurityPolicyConfirmDialog';
import {
  downloadOptions,
  resultOptions,
  editablePolicyKeys,
  formatPolicyModifiedAt,
} from './securityPolicyData';

const basicPolicies = [
  '역할별 데이터 접근 제한',
  '미션 기반 데이터 접근 제한',
  '학생별 실습환경 분리',
  '개인 단위 직접 결합 제한',
  '소규모 집계값 표시 제한',
  '민감정보 노출 위험 안내',
];

const policyLabels = {
  minAggregationCount: '최소 집계 건수',
  studentRawDownload: '학생 원본 데이터 다운로드',
  resultSharing: '분석 결과 공유',
  resultFileExport: '분석 결과 파일 출력',
};

function formatPolicyValue(key, value) {
  if (key === 'minAggregationCount') return `${Number(value)}건`;
  const options = key === 'studentRawDownload' ? downloadOptions : resultOptions;
  return options.find(option => option.value === value)?.label ?? value;
}

function PolicyCard({ title, description, children, fixed = false }) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={`rounded-2xl border border-border p-4 sm:p-5 ${fixed ? 'bg-border/60 text-muted' : 'bg-surface'}`}
    >
      <header className="border-b border-border pb-3">
        <div className="flex items-center justify-between gap-4">
          <h2 id={id} className="flex items-center gap-2 text-base font-semibold">
            {fixed && <LockKeyhole size={14} className="text-muted" aria-hidden="true" />}
            {title}
          </h2>
          {fixed && <span className="shrink-0 text-xs text-muted">항상 적용</span>}
        </div>
        <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
      </header>
      <div className="divide-y divide-border">{children}</div>
    </section>
  );
}

function PolicyRow({ title, description, children, inputId }) {
  return (
    <div className="flex flex-col gap-4 py-3 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        {inputId ? (
          <label htmlFor={inputId} className="text-sm font-medium">
            {title}
          </label>
        ) : (
          <p className="text-sm font-medium">{title}</p>
        )}
        <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
      </div>
      <div className="w-full shrink-0 sm:w-48">{children}</div>
    </div>
  );
}

export default function DataSecurityPolicyPage() {
  const { policy, savePolicy } = useSecurityPolicyStore();
  const [editing, setEditing] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const id = useId();
  const formId = `${id}-policy-form`;
  const countId = `${id}-aggregation-count`;
  const draft = editing?.values ?? policy;
  const changed = editablePolicyKeys.some(
    key => (key === 'minAggregationCount' ? Number(draft[key]) : draft[key]) !== policy[key]
  );
  const modified = `마지막 수정: ${formatPolicyModifiedAt(policy.updatedAt)} · ${policy.updatedBy}`;

  function change(key, value) {
    setEditing(previous => ({
      base: previous?.base ?? policy,
      values: { ...(previous?.values ?? policy), [key]: value },
    }));
  }
  function save(event) {
    event.preventDefault();
    if (!changed) return;
    const values = { ...draft, minAggregationCount: Number(draft.minAggregationCount) };
    const changes = editablePolicyKeys
      .filter(key => values[key] !== editing.base[key])
      .map(key => ({
        key,
        label: policyLabels[key],
        before: formatPolicyValue(key, editing.base[key]),
        after: formatPolicyValue(key, values[key]),
      }));
    if (!changes.length) return;
    setConfirmation({ values, revision: editing.base.revision, changes });
  }

  function applyPolicy() {
    try {
      savePolicy(confirmation.values, confirmation.revision);
      setConfirmation(null);
      setEditing(null);
      toast.success('데이터 보안 정책이 저장되었습니다.');
    } catch (error) {
      setConfirmation(null);
      toast.error(error.message);
    }
  }

  return (
    <section aria-label="데이터 보안 정책" className="space-y-4">
      <form id={formId} onSubmit={save} className="space-y-4">
        <PolicyCard
          title="분석 결과 보안 정책"
          description="데이터 분석 과정에서 민감정보가 노출되지 않도록 제한합니다."
        >
          <PolicyRow
            title="최소 집계 건수"
            description="설정된 건수 미만의 집계 결과에 셀 억제를 적용합니다."
            inputId={countId}
          >
            <div className="flex items-center gap-2 sm:justify-end">
              <input
                id={countId}
                type="number"
                required
                min={2}
                step={1}
                value={draft.minAggregationCount}
                onChange={event => change('minAggregationCount', event.target.value)}
                className="h-10 w-20 rounded-lg border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-2 focus:outline-primary"
              />
              <span className="text-sm text-muted">건</span>
            </div>
          </PolicyRow>
        </PolicyCard>
        <PolicyCard
          title="데이터 공유 및 반출 정책"
          description="실습 데이터 및 분석 결과물의 공유와 외부 반출을 관리합니다."
        >
          <PolicyRow
            title="학생 원본 데이터 다운로드"
            description="실습용 원본 데이터 파일의 다운로드를 제한합니다."
          >
            <CustomDropdown
              ariaLabel="학생 원본 데이터 다운로드"
              floating
              value={draft.studentRawDownload}
              options={downloadOptions}
              onChange={value => change('studentRawDownload', value)}
            />
          </PolicyRow>
          <PolicyRow
            title="분석 결과 공유"
            description="보안 정책을 충족한 분석 결과의 공유를 관리합니다."
          >
            <CustomDropdown
              ariaLabel="분석 결과 공유"
              floating
              value={draft.resultSharing}
              options={resultOptions}
              onChange={value => change('resultSharing', value)}
            />
          </PolicyRow>
          <PolicyRow
            title="분석 결과 파일 출력"
            description="보고서 및 분석 결과물의 외부 반출을 관리합니다."
          >
            <CustomDropdown
              ariaLabel="분석 결과 파일 출력"
              floating
              value={draft.resultFileExport}
              options={resultOptions}
              onChange={value => change('resultFileExport', value)}
            />
          </PolicyRow>
        </PolicyCard>
        <PolicyCard
          title="기본 보안 정책"
          description="플랫폼의 안전한 데이터 활용을 위해 기본적으로 적용되는 정책입니다."
          fixed
        >
          <ul className="space-y-3 pt-4">
            {basicPolicies.map(title => (
              <li key={title} className="flex items-center gap-2 text-sm">
                <Check size={14} className="shrink-0 text-muted" aria-hidden="true" />
                {title}
              </li>
            ))}
          </ul>
        </PolicyCard>
      </form>
      <PageActionBar label="데이터 보안 정책 작업">
        <p className="mr-auto min-w-0 truncate text-xs text-muted" title={modified}>
          {modified}
        </p>
        <button
          type="button"
          disabled={!editing}
          onClick={() => setEditing(null)}
          className={`${secondaryButtonClass} disabled:cursor-not-allowed disabled:opacity-60`}
        >
          변경 취소
        </button>
        <button
          type="submit"
          form={formId}
          disabled={!changed}
          className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:opacity-60"
        >
          저장
        </button>
      </PageActionBar>
      {confirmation && (
        <SecurityPolicyConfirmDialog
          changes={confirmation.changes}
          onClose={() => setConfirmation(null)}
          onApply={applyPolicy}
        />
      )}
    </section>
  );
}
