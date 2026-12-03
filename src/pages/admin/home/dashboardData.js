export function createAccessHistory(days = 7, accounts = {}, now = new Date()) {
  const count = (total = 0, rate) => Math.max(0, Math.min(total, Math.round(total * rate)));
  return Array.from({ length: days }, (_, index) => {
    const offset = days - index - 1;
    const date = new Date(now.getTime() - offset * 86400000);
    const day = 29 - offset;
    return {
      date: new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul',
        month: '2-digit',
        day: '2-digit',
      })
        .format(date)
        .replace('/', '.'),
      students: count(accounts.students, 0.35 + day * 0.012 + Math.sin(day * 1.4) * 0.1),
      professors: count(accounts.professors, 0.25 + day * 0.009 + Math.sin(day * 1.7) * 0.1),
    };
  });
}

const sectorColors = ['primary', 'light-blue', 'deep-blue', 'disabled', 'muted', 'border'];

export function datasetSectors(datasets) {
  const counts = new Map();
  for (const dataset of datasets) {
    const category = dataset.category || '기타';
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([name, value], index) => ({
      name,
      value,
      color: `var(--color-${sectorColors[index % sectorColors.length]})`,
    }));
}
