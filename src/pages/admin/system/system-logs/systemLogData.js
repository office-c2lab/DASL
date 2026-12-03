export const logCategories = ['보안 정책', '데이터셋', '인증', '사용자 관리', '백업 및 복구'];
export const logRoles = ['관리자', '교수자', '학생', '시스템'];
export const logResults = {
  success: { label: '성공', className: 'text-success' },
  blocked: { label: '차단', className: 'text-warning' },
  failed: { label: '실패', className: 'text-error' },
};

const entries = [
  [
    '10:52:10',
    'admin',
    '시스템 관리자',
    '관리자',
    '보안 정책',
    '보안 정책 변경',
    'success',
    [
      { label: '최소 집계 건수 변경', before: '5건', after: '8건' },
      { label: '분석 결과 파일 출력 정책 변경', before: '정책 충족 시 허용', after: '제한' },
    ],
  ],
  [
    '10:40:25',
    'professor01',
    '김교수',
    '교수자',
    '데이터셋',
    '데이터셋 등록',
    'success',
    [{ label: '등록 데이터셋', text: '지역별 교통량 · v1.0 · CSV' }],
  ],
  [
    '10:35:12',
    'student01',
    '김학생',
    '학생',
    '보안 정책',
    '데이터 접근 요청',
    'blocked',
    [
      { label: '접근 대상', text: '춘천시 인구 현황' },
      { label: '차단 사유', text: '참여 중인 미션에서 허용되지 않은 데이터셋입니다.' },
    ],
  ],
  [
    '10:30:08',
    'student02',
    '이학생',
    '학생',
    '인증',
    '로그인',
    'failed',
    [{ label: '실패 사유', text: '비밀번호가 일치하지 않습니다.' }],
  ],
  [
    '10:25:31',
    'admin',
    '시스템 관리자',
    '관리자',
    '사용자 관리',
    '학생 계정 등록',
    'success',
    [{ label: '등록 계정', text: 'student03 · 박학생 · 학생' }],
  ],
  [
    '10:20:04',
    'admin',
    '시스템 관리자',
    '관리자',
    '백업 및 복구',
    '수동 백업 실행',
    'success',
    [
      { label: '백업 이름', text: 'backup_20261203_1020' },
      { label: '백업 대상', text: '전체 시스템 데이터' },
    ],
  ],
  [
    '03:00:00',
    '시스템',
    '시스템',
    '시스템',
    '백업 및 복구',
    '자동 백업 실행',
    'success',
    [
      { label: '백업 이름', text: 'backup_20261203_0300' },
      { label: '백업 대상', text: '전체 시스템 데이터' },
    ],
  ],
];

export const systemLogs = entries.map(
  ([time, username, name, role, category, action, result, details], index) => ({
    id: `LOG-20261203-${String(7 - index).padStart(4, '0')}`,
    occurredAt: `2026-12-03T${time}+09:00`,
    username,
    name,
    role,
    category,
    action,
    result,
    details,
    ip: role === '시스템' ? '—' : `192.0.2.${10 + index}`,
  })
);

export function formatLogDate(value, full = false) {
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
    .format(new Date(value))
    .replaceAll('-', '.');
  return full ? date : date.slice(5);
}

export function filterSystemLogs(records, filters) {
  const query = filters.query.trim().toLocaleLowerCase();
  const now = Date.now();
  return records.filter(record => {
    const age = now - new Date(record.occurredAt).getTime();
    return (
      (!filters.category || record.category === filters.category) &&
      (!filters.role || record.role === filters.role) &&
      (!filters.result || record.result === filters.result) &&
      (!filters.period || age <= Number(filters.period) * 86400000) &&
      (!query ||
        [record.username, record.name, record.action, record.category].some(value =>
          value.toLocaleLowerCase().includes(query)
        ))
    );
  });
}
