export const PAGE_SIZE = 10;

export function getFrequentUniversities(users, current = '') {
  const counts = new Map();
  for (const user of users) {
    const name = user.university?.trim();
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const selected = current.trim();
  if (selected && !counts.has(selected)) counts.set(selected, 0);
  return [...counts]
    .sort(([nameA, countA], [nameB, countB]) => countB - countA || nameA.localeCompare(nameB, 'ko'))
    .map(([name]) => name);
}

export function isUsernameTaken(users, username, excludedId) {
  const normalized = username.trim().toLowerCase();
  return users.some(
    user => user.id !== excludedId && user.username?.trim().toLowerCase() === normalized
  );
}

export function filterUsers(users, { role, query = '', status = '' }) {
  const keyword = query.trim().toLocaleLowerCase('ko-KR');
  return users.filter(
    user =>
      user.role === role &&
      (!status || user.status === status) &&
      (!keyword ||
        [user.name, user.username, user.university].some(value =>
          String(value ?? '')
            .toLocaleLowerCase('ko-KR')
            .includes(keyword)
        ))
  );
}

export function paginateUsers(users, requestedPage, pageSize = PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(users.length / pageSize));
  const currentPage = Math.max(1, Math.min(requestedPage, totalPages));
  return {
    totalPages,
    currentPage,
    rows: users.slice((currentPage - 1) * pageSize, currentPage * pageSize),
  };
}

export function formatCreatedAt(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}
