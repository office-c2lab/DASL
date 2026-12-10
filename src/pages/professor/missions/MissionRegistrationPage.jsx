import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import StatusToggle from '../../../components/forms/StatusToggle';
import { primaryButtonClass, secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import PageActionBar from '../../../layout/PageActionBar';
import { useAuthStore } from '../../../stores/useAuthStore';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import { useProfessorMissionsStore } from '../../../stores/useProfessorMissionsStore';
import { missionSteps } from '../../student/missions/shared/studentMissionData';
import { getMissionOverview } from '../../student/missions/overview/studentMissionOverviewData';
import MissionFormField from './MissionFormField';
import MissionRepeatableFields from './MissionRepeatableFields';
import MissionDatasetPicker from './MissionDatasetPicker';
import {
  getMissionRegistrationDatasets,
  missionCategories,
  validateMissionRegistration,
} from './missionRegistration';

function createDraft() {
  return {
    title: '',
    category: '',
    description: '',
    background: '',
    institution: '',
    department: '',
    role: '',
    visibility: 'private',
    datasetIds: [],
    linkageDatasetIds: [],
    goals: [{ id: crypto.randomUUID(), value: '' }],
    instructions: [{ id: crypto.randomUUID(), title: '', description: '' }],
    deliverables: getMissionOverview({ id: '', description: '' }).deliverables.map(row => ({
      ...row,
      id: crypto.randomUUID(),
    })),
  };
}

function FormSection({ title, description, children }) {
  return (
    <section
      aria-label={title}
      className="space-y-5 border-b border-border pb-8 last:border-0 last:pb-0"
    >
      <div>
        <h2 className="text-base font-semibold text-text">{title}</h2>
        {description && <p className="mt-1.5 text-sm leading-6 text-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export default function MissionRegistrationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const professor = useAuthStore(state => state.name);
  const datasets = useDatasetsStore(state => state.datasets);
  const addMission = useProfessorMissionsStore(state => state.addMission);
  const [draft, setDraft] = useState(createDraft);
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const errorRef = useRef(null);
  const submittingRef = useRef(false);
  const actor = { role, account };
  const practiceDatasets = getMissionRegistrationDatasets(datasets, actor, 'practice');
  const linkageDatasets = getMissionRegistrationDatasets(datasets, actor, 'linkage');
  const listState = { missionListState: location.state?.missionListState };
  function change(key, value) {
    setDraft(previous => ({ ...previous, [key]: value }));
    setErrors([]);
  }
  function showErrors(messages) {
    setErrors(messages);
    requestAnimationFrame(() => errorRef.current?.focus());
  }
  function submit(event) {
    event.preventDefault();
    if (submittingRef.current) return;
    const validation = validateMissionRegistration(draft, datasets, actor);
    if (validation.length) {
      showErrors(validation);
      return;
    }
    submittingRef.current = true;
    setSaving(true);
    try {
      addMission(draft);
      toast.success('미션이 등록되었습니다.');
      navigate('/professor/missions', { replace: true });
    } catch (error) {
      showErrors([error.message || '미션을 등록할 수 없습니다.']);
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="mission-registration-title" className="space-y-8">
      <header className="flex items-center gap-3">
        <Link
          to="/professor/missions"
          state={listState}
          aria-label="미션 목록으로 돌아가기"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <h1 id="mission-registration-title" className="text-xl font-semibold text-text">
          미션 등록
        </h1>
      </header>
      <form id="mission-registration-form" onSubmit={submit} noValidate>
        <fieldset disabled={saving} className="min-w-0 space-y-8">
          <FormSection
            title="기본 정보"
            description="학생에게 안내할 미션의 이름과 소개를 작성해 주세요. 별표(*) 항목은 필수입니다."
          >
            <div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <MissionFormField
                label="미션명"
                value={draft.title}
                onChange={value => change('title', value)}
                placeholder="예: 춘천시 인구 변화 및 지역 격차 분석"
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
              placeholder="미션 목록과 개요에 표시할 소개를 입력해 주세요."
            />
            <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
              <p className="text-muted">
                담당 교수자 <span className="ml-3 font-medium text-text">{professor}</span>
              </p>
              <div className="flex items-center gap-3">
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
            </div>
          </FormSection>
          <FormSection title="실습 배경 및 역할">
            <MissionFormField
              label="실습 배경"
              value={draft.background}
              onChange={value => change('background', value)}
              multiline
              rows={4}
              placeholder="실습 상황과 데이터 분석이 필요한 배경을 입력해 주세요."
            />
            <div className="grid gap-5 sm:grid-cols-3">
              {[
                ['institution', '소속 기관', '예: 춘천시청'],
                ['department', '담당 부서', '예: 데이터정책과'],
                ['role', '수행 역할', '예: 데이터 분석 담당자'],
              ].map(([key, label, placeholder]) => (
                <MissionFormField
                  key={key}
                  label={label}
                  value={draft[key]}
                  onChange={value => change(key, value)}
                  placeholder={placeholder}
                />
              ))}
            </div>
          </FormSection>
          <FormSection
            title="실습 수행 목표"
            description="미션을 통해 학생이 달성해야 할 목표를 작성해 주세요."
          >
            <MissionRepeatableFields
              label="수행 목표"
              rows={draft.goals}
              single
              onChange={value => change('goals', value)}
              disabled={saving}
            />
          </FormSection>
          <FormSection
            title="세부 수행 안내"
            description="학생이 따라갈 순서대로 수행 내용과 분석 범위를 설명해 주세요."
          >
            <MissionRepeatableFields
              label="수행 안내"
              rows={draft.instructions}
              onChange={value => change('instructions', value)}
              disabled={saving}
            />
          </FormSection>
          <FormSection
            title="실습용 데이터셋"
            description="프로파일링·보안 검토·전처리를 직접 수행할 데이터셋을 한 개 이상 선택해 주세요."
          >
            <MissionDatasetPicker
              label="실습용 데이터셋"
              datasets={practiceDatasets.filter(
                dataset => !draft.linkageDatasetIds.includes(dataset.id)
              )}
              selectedIds={draft.datasetIds}
              onChange={value => change('datasetIds', value)}
              disabled={saving}
            />
          </FormSection>
          <FormSection
            title="연계용 데이터셋"
            description="데이터셋 관리에서 연계용으로 등록한 자료를 선택해 주세요. 연계 단계에서 실습 결과와 결합하며, 선택 사항입니다."
          >
            <MissionDatasetPicker
              label="연계용 데이터셋"
              datasets={linkageDatasets.filter(dataset => !draft.datasetIds.includes(dataset.id))}
              selectedIds={draft.linkageDatasetIds}
              onChange={value => change('linkageDatasetIds', value)}
              disabled={saving}
            />
          </FormSection>
          <FormSection
            title="최종 제출 결과물"
            description="기본 제출 항목을 확인하고 미션에 맞게 수정해 주세요."
          >
            <MissionRepeatableFields
              label="제출 결과물"
              rows={draft.deliverables}
              onChange={value => change('deliverables', value)}
              disabled={saving}
            />
          </FormSection>
          <FormSection title="실습 단계">
            <ol className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {missionSteps.map((step, index) => (
                <li key={step} className="flex items-center gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-soft-blue text-xs font-semibold text-primary">
                    {index + 1}
                  </span>
                  <span className="text-muted">{step}</span>
                </li>
              ))}
            </ol>
          </FormSection>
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
      <PageActionBar label="미션 등록 작업">
        <div className="flex w-full items-center justify-between gap-2">
          <button
            type="button"
            disabled={saving}
            className={secondaryButtonClass}
            onClick={() => navigate('/professor/missions', { state: listState })}
          >
            취소
          </button>
          <button
            type="submit"
            form="mission-registration-form"
            disabled={saving}
            className={primaryButtonClass}
          >
            {saving ? '등록 중' : '등록'}
          </button>
        </div>
      </PageActionBar>
    </section>
  );
}
