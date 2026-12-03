import { create } from 'zustand';
import { useAuthStore } from './useAuthStore';
import {
  getMockDomain,
  mutateMockDomain,
  subscribeMockDomain,
} from '../services/mockDataRepository';
import {
  downloadOptions,
  resultOptions,
  normalizeSecurityPolicy,
} from '../pages/admin/system/security-policy/securityPolicyData';

export const useSecurityPolicyStore = create(() => ({
  policy: normalizeSecurityPolicy(getMockDomain().auxiliary.securityPolicy),
  savePolicy: (changes, expectedRevision) => {
    const auth = useAuthStore.getState();
    if (!auth.isLoggedIn || auth.role !== 'admin')
      throw new Error('관리자만 데이터 보안 정책을 변경할 수 있습니다.');
    if (!Number.isSafeInteger(changes.minAggregationCount) || changes.minAggregationCount < 2)
      throw new Error('최소 집계 건수는 2 이상의 정수로 입력해 주세요.');
    if (
      !downloadOptions.some(option => option.value === changes.studentRawDownload) ||
      !resultOptions.some(option => option.value === changes.resultSharing) ||
      !resultOptions.some(option => option.value === changes.resultFileExport)
    )
      throw new Error('공유 및 반출 정책을 확인해 주세요.');
    mutateMockDomain(data => {
      const current = normalizeSecurityPolicy(data.auxiliary.securityPolicy);
      if (current.revision !== expectedRevision)
        throw new Error(
          '다른 화면에서 정책이 변경되었습니다. 변경 취소 후 최신 정책을 확인해 주세요.'
        );
      const policy = normalizeSecurityPolicy({
        ...current,
        minAggregationCount: changes.minAggregationCount,
        studentRawDownload: changes.studentRawDownload,
        resultSharing: changes.resultSharing,
        resultFileExport: changes.resultFileExport,
        revision: current.revision + 1,
        updatedAt: new Date().toISOString(),
        updatedBy: auth.name,
        updatedAccount: auth.profile.username,
      });
      return { ...data, auxiliary: { ...data.auxiliary, securityPolicy: policy } };
    });
  },
}));

subscribeMockDomain(data =>
  useSecurityPolicyStore.setState({
    policy: normalizeSecurityPolicy(data.auxiliary.securityPolicy),
  })
);
