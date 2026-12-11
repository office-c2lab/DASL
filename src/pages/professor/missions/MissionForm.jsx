import { useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import StatusToggle from '../../../components/forms/StatusToggle';
import { primaryButtonClass, secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import PageActionBar from '../../../layout/PageActionBar';
import { useAuthStore } from '../../../stores/useAuthStore';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import MissionFormField from './MissionFormField';
import MissionFormSection from './MissionFormSection';
import MissionRepeatableFields from './MissionRepeatableFields';
import MissionDatasetPicker from './MissionDatasetPicker';
import { missionCategories, validateMissionRegistration } from './missionRegistration';
import { createMissionDraft, getMissionFormDatasets } from './missionFormData';

export default function MissionForm({ detail, onSave, onSuccess, onCancel }) {
  const formId = useId();
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const datasets = useDatasetsStore(state => state.datasets);
  const [draft, setDraft] = useState(() => createMissionDraft(detail));
  const [linkageOpen, setLinkageOpen] = useState(() =>
    Boolean(detail?.datasets.some(item => item.purpose === 'linkage'))
  );
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const errorRef = useRef(null);
  const submittingRef = useRef(false);
  const actor = { role, account };
  const practiceDatasets = getMissionFormDatasets(datasets, actor, 'practice', detail);
  const linkageDatasets = getMissionFormDatasets(datasets, actor, 'linkage', detail);
  const selectedVersions = Object.fromEntries(
    (detail?.datasets ?? []).map(item => [
      item.id,
      detail.mission.datasetVersions?.[item.id] ?? item.version?.id,
    ])
  );
  function change(key, value) {
    setDraft(previous => ({ ...previous, [key]: value }));
    setErrors([]);
  }
  function showErrors(messages) {
    setErrors(messages);
    requestAnimationFrame(() => errorRef.current?.focus());
  }
  async function submit(event) {
    event.preventDefault();
    if (submittingRef.current) return;
    const validation = validateMissionRegistration(draft, datasets, actor, detail?.datasets);
    if (validation.length) return showErrors(validation);
    submittingRef.current = true;
    setSaving(true);
    try {
      const result = await onSave(draft);
      toast.success(detail ? '미션이 수정되었습니다.' : '미션이 등록되었습니다.');
      onSuccess(result);
    } catch (error) {
      showErrors([error.message || '미션을 저장할 수 없습니다.']);
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  }
  return (
    <>
      <form id={formId} onSubmit={submit} noValidate>
        <fieldset disabled={saving} className="min-w-0 space-y-8">
          <MissionFormSection title="기본 정보">
            <div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <MissionFormField
                label="미션명"
                value={draft.title}
                onChange={value => change('title', value)}
                placeholder="미션명을 입력해 주세요."
              />
              <div>
                <p className="mb-2 text-sm font-medium text-text" aria-hidden="true">
                  분야 <span className="text-primary">*</span>
                </p>
                <CustomDropdown
                  ariaLabel="분야"
                  required
                  value={draft.category}
                  options={[
                    { value: '', label: '분야 선택', disabled: true },
                    ...missionCategories.map(value => ({ value, label: value })),
                  ]}
                  onChange={value => change('category', value)}
                  disabled={saving}
                />
              </div>
            </div>
            <MissionFormField
              label="미션 소개"
              value={draft.description}
              onChange={value => change('description', value)}
              multiline
              rows={2}
              placeholder="목록에 표시할 짧은 소개"
            />
            <div className="flex items-center gap-3 text-sm">
              <span className="font-medium text-text">공개 상태</span>
              <StatusToggle
                label="미션 공개 상태"
                checked={draft.visibility === 'public'}
                onChange={checked => change('visibility', checked ? 'public' : 'private')}
                showState={false}
                disabled={saving}
              />
              <span className={draft.visibility === 'public' ? 'text-primary' : 'text-muted'}>
                {draft.visibility === 'public' ? '공개' : '비공개'}
              </span>
            </div>
          </MissionFormSection>
          <MissionFormSection title="실습 내용">
            <MissionFormField
              label="실습 배경"
              value={draft.background}
              onChange={value => change('background', value)}
              multiline
              rows={3}
              placeholder="실습 상황과 분석이 필요한 배경"
            />
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-text">
                수행 목표{' '}
                <span className="text-primary" aria-hidden="true">
                  *
                </span>
              </h3>
              <MissionRepeatableFields
                label="수행 목표"
                rows={draft.goals}
                single
                onChange={value => change('goals', value)}
                disabled={saving}
              />
            </div>
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-text">
                수행 안내{' '}
                <span className="text-primary" aria-hidden="true">
                  *
                </span>
              </h3>
              <MissionRepeatableFields
                label="수행 안내"
                rows={draft.instructions}
                onChange={value => change('instructions', value)}
                disabled={saving}
              />
            </div>
            <details className="border-t border-border pt-4">
              <summary className="cursor-pointer text-sm font-medium text-muted">
                수행 역할 <span className="font-normal">(선택)</span>
              </summary>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {[
                  ['institution', '소속 기관'],
                  ['department', '담당 부서'],
                  ['role', '수행 역할'],
                ].map(([key, label]) => (
                  <MissionFormField
                    key={key}
                    label={label}
                    value={draft[key]}
                    onChange={value => change(key, value)}
                    required={false}
                  />
                ))}
              </div>
            </details>
          </MissionFormSection>
          <MissionFormSection title="데이터셋">
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-text">
                실습용 데이터셋{' '}
                <span className="text-primary" aria-hidden="true">
                  *
                </span>
              </h3>
              <MissionDatasetPicker
                label="실습용 데이터셋"
                datasets={practiceDatasets}
                selectedIds={draft.datasetIds}
                selectedVersions={selectedVersions}
                onChange={value => change('datasetIds', value)}
                disabled={saving}
              />
            </div>
            <details
              className="border-t border-border pt-4"
              open={linkageOpen}
              onToggle={event => setLinkageOpen(event.currentTarget.open)}
            >
              <summary className="cursor-pointer text-sm font-medium text-muted">
                연계용 데이터셋{' '}
                <span className="font-normal">(선택 · {draft.linkageDatasetIds.length}개)</span>
              </summary>
              <div className="mt-4">
                <MissionDatasetPicker
                  label="연계용 데이터셋"
                  datasets={linkageDatasets}
                  selectedIds={draft.linkageDatasetIds}
                  selectedVersions={selectedVersions}
                  onChange={value => change('linkageDatasetIds', value)}
                  disabled={saving}
                />
              </div>
            </details>
          </MissionFormSection>
          <MissionFormSection title="제출 결과물">
            <details>
              <summary className="cursor-pointer text-sm font-medium text-text">
                제출 항목 {draft.deliverables.length}개{' '}
                <span className="font-normal text-muted">· 설정</span>
              </summary>
              <div className="mt-4">
                <MissionRepeatableFields
                  label="제출 결과물"
                  rows={draft.deliverables}
                  onChange={value => change('deliverables', value)}
                  disabled={saving}
                />
              </div>
            </details>
          </MissionFormSection>
        </fieldset>
        {errors.length > 0 && (
          <div
            ref={errorRef}
            tabIndex={-1}
            role="alert"
            className="mt-6 rounded-xl border border-primary bg-soft-blue p-4 text-sm text-text focus:outline-2 focus:outline-primary"
          >
            <p className="font-semibold">입력 내용을 확인해 주세요.</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {errors.map(message => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        )}
      </form>
      <PageActionBar label={detail ? '미션 수정 작업' : '미션 등록 작업'}>
        <div className="flex w-full items-center justify-between gap-2">
          <button
            type="button"
            disabled={saving}
            className={secondaryButtonClass}
            onClick={onCancel}
          >
            취소
          </button>
          <button type="submit" form={formId} disabled={saving} className={primaryButtonClass}>
            {saving ? '저장 중' : detail ? '저장' : '등록'}
          </button>
        </div>
      </PageActionBar>
    </>
  );
}
