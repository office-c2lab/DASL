import { useEffect } from 'react';
import { useMatch } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';
import {
  restoreStudentPracticeCheckpoint,
  restorePendingStudentPracticeResets,
} from '../services/studentPracticeCheckpoint';

export default function StudentPracticeResume() {
  const match = useMatch('/student/missions/:missionId/*');
  const missionId = match?.params.missionId;
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username);
  useEffect(() => {
    if (role === 'student') {
      restorePendingStudentPracticeResets();
      if (missionId) restoreStudentPracticeCheckpoint(missionId);
    }
  }, [role, account, missionId]);
  return null;
}
