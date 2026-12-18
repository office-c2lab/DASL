import { createContext, useContext } from 'react';

export const StudentMissionApiContext = createContext(null);
export const useStudentMissionApiContext = () => useContext(StudentMissionApiContext);
