import { isAnalysisReviewTarget } from './missionReviewScope.js';
export const qualityJudgments = [
  {
    value: 'none',
    label: '문제 없음',
    description: '분석에 영향을 주는 품질 문제가 없음',
    className: 'text-muted',
    selectedBorder: 'border-primary',
  },
  {
    value: 'needs_check',
    label: '추가 확인 필요',
    description: '추가적인 데이터 확인이 필요함',
    className: 'text-warning',
    selectedBorder: 'border-warning',
  },
  {
    value: 'issue',
    label: '문제 있음',
    description: '분석 결과에 영향을 줄 수 있는 문제가 있음',
    className: 'text-error',
    selectedBorder: 'border-error',
  },
];

export function getQualityReference(result, column, check) {
  if (isAnalysisReviewTarget(column, check))
    return [
      { label: '전체 행', value: result?.rowCount ?? null, unit: '행' },
      { label: '대상 컬럼', value: result?.columns.length ?? null, unit: '개' },
      { label: '점검 항목', value: result?.checks.length ?? null, unit: '개' },
    ];
  const profile = result?.profiles.find(item => item.name === column);
  if (check === 'distribution')
    return [
      { label: '전체 행', value: result?.rowCount ?? null, unit: '행' },
      {
        label: '고유값',
        value: profile?.distribution?.distinctCount ?? null,
        unit: '개',
        highlight: true,
      },
      { label: '결측값', value: profile?.distribution?.missingCount ?? null, unit: '개' },
    ];
  if (check === 'statistics')
    return [
      { label: '최솟값', value: profile?.statistics?.min ?? null },
      { label: '최댓값', value: profile?.statistics?.max ?? null, highlight: true },
      { label: '평균', value: profile?.statistics?.mean ?? null },
    ];
  const labels = { missing: '결측값', duplicates: '중복값', unique: '고유값' };
  const count = profile?.[check];
  return [
    { label: '전체 행', value: result?.rowCount ?? null, unit: '행' },
    { label: labels[check] ?? '점검 값', value: count ?? null, unit: '개', highlight: true },
    {
      label: '비율',
      value:
        typeof count === 'number' && result?.rowCount > 0 ? (count / result.rowCount) * 100 : null,
      unit: '%',
    },
  ];
}

// Saved with each judgment so later runs cannot change its evidence.
export function getQualityReferenceDetail(result, column, check) {
  if (result && isAnalysisReviewTarget(column, check))
    return {
      kind: 'analysis',
      rowCount: result.rowCount,
      columns: [...result.columns],
      checks: [...result.checks],
      profiles: structuredClone(result.profiles),
    };
  const profile = result?.profiles.find(item => item.name === column);
  if (check !== 'distribution' || !profile?.distribution) return null;
  const distribution = profile.distribution;
  return {
    kind: distribution.kind,
    typeLabel: profile.typeLabel ?? profile.type,
    validCount: distribution.validCount,
    discrete: Boolean(distribution.discrete),
    mode: distribution.mode ? { ...distribution.mode } : null,
    data: distribution.data.map(item => ({ ...item })),
  };
}
