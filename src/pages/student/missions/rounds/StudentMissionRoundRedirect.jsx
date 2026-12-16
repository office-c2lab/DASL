import { useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../../../../stores/useMissionAssignmentsStore';
import { useStudentRoundSelectionStore } from '../../../../stores/useStudentRoundSelectionStore';
import { getPracticeRoundState } from './missionRounds';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';

export default function StudentMissionRoundRedirect() {
  const { missionId, roundNumber } = useParams();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const data = useMissionAssignmentsStore(state => state.data);
  const round = getPracticeRoundState(data, studentId, missionId);
  const number = roundNumber === undefined ? round.currentNumber : Number(roundNumber);
  const selectRound = useStudentRoundSelectionStore(state => state.selectRound);
  const valid =
    number === round.currentNumber || round.history.some(item => item.number === number);
  const destination = params.get('view') === 'feedback' ? 'feedback' : 'overview';
  useEffect(() => {
    if (!valid) return;
    selectRound(studentId, missionId, number);
    navigate(getStudentMissionDestination(missionId, destination).to, { replace: true });
  }, [valid, studentId, missionId, number, selectRound, navigate, destination]);
  if (valid) return null;
  return (
    <div className="space-y-4 py-12 text-center text-sm text-muted">
      <p>해당 실습 기록을 찾을 수 없습니다.</p>
      <Link to={getStudentMissionDestination(missionId, 'overview').to} className="text-primary">
        미션 개요
      </Link>
    </div>
  );
}
