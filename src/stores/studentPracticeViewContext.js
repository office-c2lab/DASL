import { createContext, useContext, useMemo } from 'react';
import { projectReadOnlyPracticeState } from './studentPracticeViewState.js';

export const StudentPracticeViewContext = createContext(null);
export const useStudentPracticeView = () => useContext(StudentPracticeViewContext);

export function createStudentPracticeViewStore(liveStore, domain) {
  function useViewStore(selector = state => state) {
    const view = useStudentPracticeView();
    const live = liveStore();
    const state = useMemo(
      () =>
        view
          ? projectReadOnlyPracticeState(
              live,
              view.work[domain] ?? {},
              view.studentId,
              view.missionId
            )
          : live,
      [live, view]
    );
    return selector(state);
  }
  return Object.assign(useViewStore, liveStore);
}
