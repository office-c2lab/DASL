import { initialMockCredential } from '../mocks/mockAccountPolicy.js';

export function resetMockUserPassword(data, userId) {
  if (!data.users.some(user => user.id === userId)) throw new Error('사용자를 찾을 수 없습니다.');
  return {
    ...data,
    users: data.users.map(user =>
      user.id === userId ? { ...user, credential: { ...initialMockCredential } } : user
    ),
  };
}
