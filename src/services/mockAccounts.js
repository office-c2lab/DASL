import { getMockDomain } from './mockDataRepository';
import { verifyMockCredential } from './mockCredentials';

export async function authenticateMockAccount(role, username, password) {
  // Empty credentials enter an existing active account for the role in this mock app.
  if (!username.trim() && !password) {
    const accounts = getMockDomain().users.filter(
      item => item.role === role && item.status === 'active'
    );
    const preview = accounts.find(item => item.username === `${role}01`) ?? accounts[0];
    if (!preview) throw new Error('로그인할 수 있는 계정이 없습니다.');
    return preview;
  }
  const user = getMockDomain().users.find(
    item => item.role === role && item.username.toLowerCase() === username.trim().toLowerCase()
  );
  if (!user || !(await verifyMockCredential(password, user.credential)))
    throw new Error(`${role === 'student' ? '학번' : '아이디'} 또는 비밀번호가 일치하지 않습니다.`);
  const current = getMockDomain().users.find(item => item.id === user.id);
  if (!current || current.credential.digest !== user.credential.digest)
    throw new Error('계정 정보가 변경되었습니다. 다시 로그인해 주세요.');
  if (current.status !== 'active') throw new Error('비활성 계정입니다. 관리자에게 문의해 주세요.');
  return current;
}
