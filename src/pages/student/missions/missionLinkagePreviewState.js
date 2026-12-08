import { getLinkageKeyErrors } from './missionLinkageEngine.js';

export function getLinkagePreviewState(inputs, config, preview) {
  if (preview.result)
    return {
      state: 'ready',
      label: '미리보기 준비 완료',
      message: '현재 조건으로 계산한 예상 결과입니다. 연계를 실행한 후 결과를 확정해 주세요.',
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
