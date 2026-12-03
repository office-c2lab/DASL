export function getMissionDeadline(dueDate, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const date = Object.fromEntries(parts.map(part => [part.type, part.value]));
  const today = Date.UTC(Number(date.year), Number(date.month) - 1, Number(date.day));
  const deadline = Date.parse(`${dueDate}T00:00:00Z`);
  const days = Math.round((deadline - today) / 86_400_000);

  return {
    days,
    label: days === 0 ? 'D-Day' : `D ${days > 0 ? '-' : '+'} ${Math.abs(days)}`,
    description:
      days === 0
        ? '오늘 제출 마감'
        : days > 0
          ? `제출 마감까지 ${days}일 남음`
          : `제출 마감일로부터 ${Math.abs(days)}일 지남`,
  };
}
