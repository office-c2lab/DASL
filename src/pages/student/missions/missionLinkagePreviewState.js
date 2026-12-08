import { getLinkageKeyErrors, validateLinkageConfig } from './missionLinkageEngine.js';

export function previewLinkageConditions(inputs, config) {
  try {
    validateLinkageConfig(inputs, config, { inspectRows: false });
    return { valid: true, error: '' };
  } catch (error) {
    return { valid: false, error: error.message };
  }
}

export function getLinkagePreviewState(inputs, config, preview) {
  if (preview.valid || preview.result)
    return {
      state: 'ready',
      label: '미리보기 준비 완료',
      message:
        '연결·집계 조건의 구성을 확인하는 미리보기입니다. 행 수와 집계값은 연계 실행 후 결과에서 확인해 주세요.',
    };
  const keyErrors = getLinkageKeyErrors(inputs, config);
  const invalidKey = config.keys.some(
    (key, index) =>
      keyErrors[index] &&
      inputs.every(input =>
        Boolean(input.id === config.baseDatasetId ? key.baseColumn : key.targets?.[input.id])
      )
  );
  const incomplete =
    !config.keys.length ||
    config.keys.some(key =>
      inputs.some(
        input => !(input.id === config.baseDatasetId ? key.baseColumn : key.targets?.[input.id])
      )
    ) ||
    inputs.some(
      input =>
        !config.aggregations[input.id]?.length ||
        config.aggregations[input.id].some(
          metric => !metric.column || !metric.fn || !metric.alias?.trim()
        )
    );
  if (invalidKey || !incomplete)
    return {
      state: 'invalid',
      label: '조건 확인 필요',
      message: preview.error || '연결 기준과 집계 조건을 확인해 주세요.',
    };
  return {
    state: 'pending',
    label: '설정 미완료',
    message: '연결 기준과 집계 조건을 모두 입력하면 미리보기를 확인할 수 있습니다.',
  };
}
