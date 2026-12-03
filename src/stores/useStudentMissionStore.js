import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export function getSelectedDatasetIds(selection) {
  return Array.isArray(selection) ? selection : typeof selection === 'string' ? [selection] : [];
}

export const useStudentMissionStore = create(
  persist(
    (set, get) => ({
      datasetSelections: {},
      setDatasetSelected: (studentId, missionId, datasetId, checked) =>
        get().setDatasetsSelected(studentId, missionId, [datasetId], checked),
      setDatasetsSelected: (studentId, missionId, datasetIds, checked) =>
        set(state => {
          const selected = getSelectedDatasetIds(state.datasetSelections[studentId]?.[missionId]);
          const nextSelection = checked
            ? [...new Set([...selected, ...datasetIds])]
            : selected.filter(id => !datasetIds.includes(id));
          return {
            datasetSelections: {
              ...state.datasetSelections,
              [studentId]: { ...state.datasetSelections[studentId], [missionId]: nextSelection },
            },
          };
        }),
    }),
    { name: 'dasl.studentMissionSelections', storage: createJSONStorage(() => sessionStorage) }
  )
);
