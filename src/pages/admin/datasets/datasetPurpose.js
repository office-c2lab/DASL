export const datasetPurposes = {
  practice: '실습용 데이터셋',
  linkage: '연계용 데이터셋',
};

export function getDatasetPurpose(dataset) {
  return dataset?.purpose ?? 'practice';
}

export function assertDatasetPurpose(purpose) {
  if (!Object.hasOwn(datasetPurposes, purpose)) throw new Error('데이터셋 용도를 선택해 주세요.');
}
