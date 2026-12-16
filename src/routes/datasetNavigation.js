export const getDatasetListPath = role =>
  role === 'professor' ? '/professor/missions/datasets' : `/${role}/datasets`;
