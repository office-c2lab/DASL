import { useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Upload } from 'lucide-react';
import StatusToggle from '../../../components/forms/StatusToggle';
import { primaryButtonClass, secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import PageActionBar from '../../../layout/PageActionBar';
import { useActiveMissionDatasets } from '../../../hooks/useMissions';
import { getApiErrorMessage } from '../../../api/getApiErrorMessage';
import MissionFormField from './MissionFormField';
import MissionFormSection from './MissionFormSection';
import MissionRepeatableFields from './MissionRepeatableFields';
import MissionDatasetPicker from './MissionDatasetPicker';
import {
  createApiMissionDraft,
  validateApiMissionDraft,
  missionRequestValues,
} from './missionApiForm';
import MissionQueryState from './MissionQueryState';
import DatasetRegistrationDialog from '../datasets/DatasetRegistrationDialog';

export default function MissionForm({ detail, onSave, onSuccess, onCancel }) {
  const formId = useId();
  const datasetQuery = useActiveMissionDatasets();
  const [draft, setDraft] = useState(() => createApiMissionDraft(detail));
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const [datasetDialogOpen, setDatasetDialogOpen] = useState(false);
  const errorRef = useRef(null);
  const submittingRef = useRef(false);
  const datasets = datasetQuery.data ?? [];
  const practiceDatasets = [
    ...datasets,
    ...(detail?.datasets ?? [])
      .filter(item => !datasets.some(dataset => dataset.id === item.id))
      .map(item => item.dataset),
  ];
  function change(key, value) {
    setDraft(previous => ({ ...previous, [key]: value }));
    setErrors([]);
  }
  function changeObjectives(rows) {
    setDraft(previous => ({ ...previous, objectives: rows }));
    setErrors([]);
  }
  function showErrors(messages) {
    setErrors(messages);
    requestAnimationFrame(() => errorRef.current?.focus());
  }
  async function submit(event) {
    event.preventDefault();
    if (submittingRef.current) return;
    if (!datasetQuery.isSuccess)
      return showErrors(['데이터셋 목록을 불러온 뒤 다시 시도해 주세요.']);
    const validation = validateApiMissionDraft(draft, practiceDatasets);
    if (validation.length) return showErrors(validation);
    submittingRef.current = true;
    setSaving(true);
    try {
      const result = await onSave(missionRequestValues(draft));
      toast.success(detail ? '미션이 수정되었습니다.' : '미션이 등록되었습니다.');
      onSuccess(result);
    } catch (error) {
      showErrors([getApiErrorMessage(error, '미션을 저장할 수 없습니다.')]);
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
            <MissionFormField
              label="미션명"
              value={draft.title}
              onChange={value => change('title', value)}
              placeholder="미션명을 입력해 주세요."
              labelAction={
                <div className="ml-auto flex items-center gap-2 text-xs text-muted">
                  <span>공개 상태</span>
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
              }
            />
          </MissionFormSection>
          <MissionFormSection title="실습 내용">
            <MissionFormField
              label="실습 배경 및 역할"
              value={draft.background}
              onChange={value => change('background', value)}
              multiline
              rows={3}
              placeholder="실습 상황과 분석이 필요한 배경"
            />
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-text">
                실습 수행 목표{' '}
                <span className="text-primary" aria-hidden="true">
                  *
                </span>
              </h3>
              <MissionRepeatableFields
                label="실습 수행 목표"
                rows={draft.objectives}
                onChange={changeObjectives}
                disabled={saving}
              />
            </div>
          </MissionFormSection>
          <MissionFormSection title="활용 데이터셋">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-medium text-text">
                  데이터셋{' '}
                  <span className="text-primary" aria-hidden="true">
                    *
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => setDatasetDialogOpen(true)}
                  disabled={saving}
                  aria-haspopup="dialog"
                  className={`${primaryButtonClass} gap-2`}
                >
                  <Upload size={16} aria-hidden="true" />
                  데이터셋 등록
                </button>
              </div>
              {datasetQuery.isPending || datasetQuery.isError ? (
                <MissionQueryState query={datasetQuery} label="활성 데이터셋 목록" />
              ) : (
                <MissionDatasetPicker
                  label="데이터셋"
                  datasets={practiceDatasets}
                  selectedIds={draft.datasetIds}
                  onChange={value => change('datasetIds', value)}
                  disabled={saving}
                />
              )}
            </div>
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
          <button
            type="submit"
            form={formId}
            disabled={saving || !datasetQuery.isSuccess || datasetDialogOpen}
            className={primaryButtonClass}
          >
            {saving ? '저장 중' : detail ? '저장' : '등록'}
          </button>
        </div>
      </PageActionBar>
      {datasetDialogOpen && (
        <DatasetRegistrationDialog
          onClose={() => setDatasetDialogOpen(false)}
          onRegistered={dataset => {
            if (dataset.is_active) {
              setDraft(previous => ({
                ...previous,
                datasetIds: [...new Set([...previous.datasetIds, dataset.id])],
              }));
            } else {
              toast.info('등록된 데이터셋을 활성화한 뒤 선택해 주세요.');
            }
            setErrors([]);
            setDatasetDialogOpen(false);
          }}
        />
      )}
    </>
  );
}
