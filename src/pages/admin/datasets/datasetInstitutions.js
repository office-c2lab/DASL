// Keep the first registered spelling. Do not guess that similarly named institutions
// are identical: branches and affiliated organizations may be separate providers.
export function cleanInstitutionName(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\uFEFF]/gu, '')
    .trim()
    .replace(/\s+/gu, ' ');
}

export function institutionKey(value) {
  return cleanInstitutionName(value).replace(/\s/gu, '').toLocaleLowerCase('ko-KR');
}

export function resolveInstitutionName(value, datasets) {
  const name = cleanInstitutionName(value);
  const match = datasets.find(
    item => item.source && institutionKey(item.source) === institutionKey(name)
  );
  return match ? cleanInstitutionName(match.source) : name;
}

export function normalizeDatasetInstitutions(datasets) {
  const names = new Map();
  return datasets.map(dataset => {
    const name = cleanInstitutionName(dataset.source);
    const key = institutionKey(name);
    if (name && !names.has(key)) names.set(key, name);
    return { ...dataset, source: names.get(key) ?? '' };
  });
}

export function getDatasetInstitutions(datasets) {
  return [...new Set(normalizeDatasetInstitutions(datasets).map(item => item.source))]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'ko-KR'));
}
