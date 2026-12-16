import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const useStudentRoundSelectionStore = create(
  persist(
    set => ({
      selections: {},
      selectRound: (studentId, missionId, number) => {
        if (!Number.isSafeInteger(number) || number < 1) return;
        set(state => ({
          selections: { ...state.selections, [JSON.stringify([studentId, missionId])]: number },
        }));
      },
    }),
    { name: 'dasl.studentPracticeRoundSelection', storage: createJSONStorage(() => sessionStorage) }
  )
);
