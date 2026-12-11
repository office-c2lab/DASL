import { create } from 'zustand';
import { useAuthStore } from './useAuthStore';
import { createMockCredential } from '../services/mockCredentials';
import { setStudentProfessors } from '../pages/admin/users/student/studentProfessors';
import { canManageUser } from '../pages/admin/users/userAccess';
import {
  getMockDomain,
  mutateMockDomain,
  subscribeMockDomain,
} from '../services/mockDataRepository';

function assertCanManageUser(user, options) {
  const auth = useAuthStore.getState();
  if (
    auth.isLoggedIn &&
    canManageUser(
      getMockDomain(),
      { role: auth.role, account: auth.profile?.username },
      user,
      options
    )
  )
    return;
  throw new Error('사용자를 관리할 권한이 없습니다.');
}
function uniqueUsername(users, username, id) {
  if (users.some(user => user.id !== id && user.username.toLowerCase() === username.toLowerCase()))
    throw new Error('이미 사용 중인 아이디입니다.');
}

function applyStudentProfessors(data, user, professorIds) {
  if (professorIds === undefined) return data;
  if (useAuthStore.getState().role !== 'admin' || user.role !== 'student')
    throw new Error('관리자만 담당 교수를 지정할 수 있습니다.');
  return setStudentProfessors(data, user.id, professorIds);
}

export const useUsersStore = create(() => ({
  users: getMockDomain().users,
  professorStudents: getMockDomain().professorStudents ?? {},
  addUser: async (user, password) => {
    assertCanManageUser(user, { creating: true });
    const credential = await createMockCredential(password);
    mutateMockDomain(data => {
      assertCanManageUser(user, { creating: true });
      uniqueUsername(data.users, user.username, user.id);
      const { professorIds, ...account } = user;
      const auth = useAuthStore.getState();
      const creator = data.users.find(
        item => item.role === auth.role && item.username === auth.profile?.username
      );
      return applyStudentProfessors(
        {
          ...data,
          users: [{ ...account, createdByUserId: creator?.id ?? null, credential }, ...data.users],
        },
        account,
        professorIds
      );
    });
  },
  updateUser: (id, changes) => {
    mutateMockDomain(data => {
      const user = data.users.find(item => item.id === id);
      assertCanManageUser(user);
      if (!user) throw new Error('사용자를 찾을 수 없습니다.');
      uniqueUsername(data.users, changes.username, id);
      const renamed = user.username !== changes.username;
      const auxiliary = structuredClone(data.auxiliary);
      auxiliary.missions = auxiliary.missions.map(mission =>
        mission.professorAccount === user.username
          ? { ...mission, professorAccount: changes.username, professor: changes.name }
          : mission
      );
      auxiliary.feedback = auxiliary.feedback.map(item =>
        item.professorAccount === user.username
          ? { ...item, professorAccount: changes.username }
          : item
      );
      return applyStudentProfessors(
        {
          ...data,
          auxiliary,
          users: data.users.map(item =>
            item.id === id
              ? {
                  ...item,
                  name: changes.name,
                  username: changes.username,
                  status: changes.status,
                }
              : item
          ),
          datasets: data.datasets.map(dataset => ({
            ...dataset,
            ownerAccount:
              renamed && dataset.ownerAccount === user.username
                ? changes.username
                : dataset.ownerAccount,
            registeredAccount:
              renamed && dataset.registeredAccount === user.username
                ? changes.username
                : dataset.registeredAccount,
            registeredBy:
              dataset.registeredAccount === user.username ? changes.name : dataset.registeredBy,
            missions: dataset.missions.map(mission =>
              mission.professorAccount === user.username
                ? { ...mission, professorAccount: changes.username, professor: changes.name }
                : mission
            ),
          })),
        },
        user,
        changes.professorIds
      );
    });
  },
  deleteUser: id => {
    mutateMockDomain(data => {
      const user = data.users.find(item => item.id === id);
      assertCanManageUser(user);
      if (!user) throw new Error('사용자를 찾을 수 없습니다.');
      if (user.role === 'admin') throw new Error('관리자 계정은 삭제할 수 없습니다.');
      if (
        data.datasets.some(dataset => dataset.ownerAccount === user.username) ||
        data.auxiliary.missions.some(mission => mission.professorAccount === user.username)
      )
        throw new Error('연결된 데이터셋 또는 미션을 정리한 후 사용자를 삭제해 주세요.');
      const results = data.auxiliary.results.filter(result => result.studentId !== id);
      const resultIds = new Set(results.map(result => result.id));
      return {
        ...data,
        users: data.users.filter(item => item.id !== id),
        auxiliary: {
          ...data.auxiliary,
          results,
          feedback: data.auxiliary.feedback.filter(item => resultIds.has(item.resultId)),
          reports: data.auxiliary.reports.filter(item => resultIds.has(item.resultId)),
        },
      };
    });
  },
  updateUserStatus: (id, status) => {
    mutateMockDomain(data => {
      assertCanManageUser(data.users.find(user => user.id === id));
      return {
        ...data,
        users: data.users.map(user => (user.id === id ? { ...user, status } : user)),
      };
    });
  },
  resetPassword: async (id, password) => {
    assertCanManageUser(getMockDomain().users.find(user => user.id === id));
    const credential = await createMockCredential(password);
    mutateMockDomain(data => {
      assertCanManageUser(data.users.find(user => user.id === id));
      if (!data.users.some(user => user.id === id)) throw new Error('사용자를 찾을 수 없습니다.');
      return {
        ...data,
        users: data.users.map(user => (user.id === id ? { ...user, credential } : user)),
      };
    });
  },
}));

subscribeMockDomain(data =>
  useUsersStore.setState({ users: data.users, professorStudents: data.professorStudents ?? {} })
);
