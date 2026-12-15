import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../../../../stores/useMissionAssignmentsStore';
import PageActionBar from '../../../../layout/PageActionBar';
import {
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import { getMissionAssignmentContext } from './missionAssignments';
import StudentAssignmentPanel from './StudentAssignmentPanel';

import {
  professorMissionListPath as listPath,
  getMissionListNavigationState,
} from '../../../../routes/professorMissionNavigation';

function AssignmentEditor({ context, listState, embedded }) {
  const navigate = useNavigate();
  const saveAssignments = useMissionAssignmentsStore(state => state.saveAssignments);
  const [initialIds, setInitialIds] = useState(context.assignedIds);
  const [draftIds, setDraftIds] = useState(context.assignedIds);
  const [leftSelected, setLeftSelected] = useState([]);
  const [rightSelected, setRightSelected] = useState([]);
  const eligibleIds = new Set(context.students.map(student => student.id));
  const assignedIds = draftIds.filter(id => eligibleIds.has(id));
  const students = [...context.students].sort((a, b) =>
    String(a.name ?? '').localeCompare(String(b.name ?? ''), 'ko', {
      numeric: true,
    })
  );
  const assigned = students.filter(student => assignedIds.includes(student.id));
  const unassigned = students.filter(student => !assignedIds.includes(student.id));
  const selectedLeft = leftSelected.filter(id => unassigned.some(student => student.id === id));
  const selectedRight = rightSelected.filter(id => assignedIds.includes(id));
  const dirty = JSON.stringify([...assignedIds].sort()) !== JSON.stringify([...initialIds].sort());
  const { mission } = context;
  function move(assign) {
    setDraftIds(
      assign
        ? [...new Set([...assignedIds, ...selectedLeft])]
        : assignedIds.filter(id => !selectedRight.includes(id))
    );
    setLeftSelected([]);
    setRightSelected([]);
  }
  function save() {
    try {
      saveAssignments(mission.id, assignedIds, initialIds);
      toast.success('학생 배정이 저장되었습니다.');
      if (embedded) {
        setInitialIds([...assignedIds]);
        setLeftSelected([]);
        setRightSelected([]);
      } else navigate(listPath, { state: listState });
    } catch (error) {
      toast.error(error.message || '학생 배정을 저장할 수 없습니다.');
    }
  }
  return (
    <section
      aria-labelledby={embedded ? 'student-assignment-title' : 'assignment-title'}
      className={
        embedded
          ? 'flex min-h-[32rem] flex-col gap-5 lg:h-[calc(100dvh-15rem)] lg:min-h-0'
          : 'space-y-8 md:flex md:h-[calc(100dvh-5rem)] md:min-h-0 md:flex-col md:gap-6 md:space-y-0'
      }
    >
      {!embedded && (
        <header className="flex shrink-0 items-center gap-3 border-b border-border pb-6">
          <Link
            to={listPath}
            state={listState}
            aria-label="미션 관리 목록으로 돌아가기"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </Link>
          <h1 id="assignment-title" className="min-w-0 break-words text-xl font-semibold">
            {mission.title}
          </h1>
        </header>
      )}
      <section
        aria-labelledby="student-assignment-title"
        className="space-y-5 md:flex md:min-h-0 md:flex-1 md:flex-col md:gap-5 md:space-y-0"
      >
        <div className="shrink-0 space-y-2">
          <h2 id="student-assignment-title" className="text-base font-semibold">
            학생 배정
          </h2>
          <p className="text-sm text-muted">
            담당 학생 또는 직접 등록한 학생 중 미션을 수행할 학생을 선택합니다.
          </p>
        </div>
        <div className="grid items-center gap-4 md:min-h-0 md:flex-1 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-stretch">
          <StudentAssignmentPanel
            title="미배정 학생"
            students={unassigned}
            selectedIds={selectedLeft}
            onSelectionChange={setLeftSelected}
          />
          <div className="flex justify-center gap-3 md:flex-col md:self-center">
            {[
              { assign: true, label: '배정', Icon: ArrowRight, disabled: !selectedLeft.length },
              { assign: false, label: '해제', Icon: ArrowLeft, disabled: !selectedRight.length },
            ].map(({ assign, label, Icon, disabled }) => (
              <button
                key={label}
                type="button"
                disabled={disabled}
                onClick={() => move(assign)}
                aria-label={`선택 학생 ${label}`}
                className="group flex cursor-pointer flex-col items-center gap-2 text-xs text-muted hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span
                  className={`flex size-10 items-center justify-center rounded-full border ${assign ? 'border-primary bg-primary text-surface group-hover:border-deep-blue group-hover:bg-deep-blue' : 'border-border bg-surface'}`}
                >
                  <Icon size={18} aria-hidden="true" />
                </span>
                {label}
              </button>
            ))}
          </div>
          <StudentAssignmentPanel
            title="배정 학생"
            students={assigned}
            selectedIds={selectedRight}
            onSelectionChange={setRightSelected}
          />
        </div>
      </section>
      <PageActionBar label="학생 배정 작업" reserveClassName="h-16 shrink-0">
        {embedded ? (
          <button
            type="button"
            disabled={!dirty}
            onClick={() => {
              setDraftIds([...initialIds]);
              setLeftSelected([]);
              setRightSelected([]);
            }}
            className={`${secondaryButtonClass} mr-auto disabled:cursor-not-allowed disabled:text-disabled`}
          >
            수정 취소
          </button>
        ) : (
          <Link to={listPath} state={listState} className={`${secondaryButtonClass} mr-auto`}>
            취소
          </Link>
        )}
        <button type="button" disabled={!dirty} onClick={save} className={primaryButtonClass}>
          저장
        </button>
      </PageActionBar>
    </section>
  );
}

export default function MissionAssignmentPage({ embedded = false }) {
  const { missionId } = useParams();
  const location = useLocation();
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const data = useMissionAssignmentsStore(state => state.data);
  const actor = { role, account };
  const context = getMissionAssignmentContext(data, actor, missionId);
  const listState = getMissionListNavigationState(location.state);
  if (!context)
    return (
      <section className="space-y-4 py-12 text-center">
        <p className="text-sm text-muted">미션을 찾을 수 없거나 배정 권한이 없습니다.</p>
        <Link to={listPath} state={listState} className={secondaryButtonClass}>
          목록으로 돌아가기
        </Link>
      </section>
    );
  return (
    <AssignmentEditor
      key={`${account}:${missionId}`}
      context={context}
      listState={listState}
      embedded={embedded}
    />
  );
}
