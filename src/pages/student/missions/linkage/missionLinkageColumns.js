import {
  getPreprocessingColumnType,
  getPreprocessingTypeLabel,
} from '../preprocessing/missionPreprocessing.js';
import { getLinkageColumnRestriction } from './missionLinkagePrivacy.js';

const family = type =>
  ['integer', 'real'].includes(type)
    ? 'numeric'
    : ['text', 'identifier'].includes(type)
      ? 'text'
      : type;

export function areLinkageTypesCompatible(types) {
  return (
    !types.includes('mixed') &&
    new Set(types.filter(type => type !== 'empty').map(family)).size <= 1
  );
}

const columnFor = (key, baseId, inputId) =>
  inputId === baseId ? key.baseColumn : key.targets?.[inputId];
const normalizeName = name =>
  name
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[\s_\-().]/g, '');

export function getLinkageColumnOptions(inputs, config, keyIndex, inputId) {
  const input = inputs.find(item => item.id === inputId);
  const base = inputs.find(item => item.id === config.baseDatasetId);
  const key = config.keys[keyIndex];
  if (!input || !base || !key) return [];
  const isBase = input.id === base.id;
  const referenceName = isBase ? '' : key.baseColumn;
  const referenceType = base.columns.includes(referenceName)
    ? getPreprocessingColumnType(base, referenceName)
    : 'empty';
  // A concrete base type determines compatibility. For an empty base, selected
  // targets must still agree with one another, as required by the join engine.
  const peerTypes =
    !isBase && referenceType === 'empty'
      ? inputs
          .filter(peer => peer.id !== inputId && peer.id !== base.id)
          .flatMap(peer => {
            const name = columnFor(key, base.id, peer.id);
            return peer.columns.includes(name) ? [getPreprocessingColumnType(peer, name)] : [];
          })
      : [];
  return input.columns
    .map(name => {
      const type = getPreprocessingColumnType(input, name);
      const duplicate = config.keys.some(
        (other, index) => index !== keyIndex && columnFor(other, base.id, input.id) === name
      );
      const compatible = areLinkageTypesCompatible(
        isBase ? [type] : [referenceType, ...peerTypes, type]
      );
      const restriction = getLinkageColumnRestriction(input, name);
      const reason =
        restriction ||
        (duplicate
          ? '다른 연결 기준에서 사용 중'
          : type === 'mixed'
            ? '유형 정리 필요'
            : !compatible
              ? '유형 불일치'
              : '');
      const recommended =
        !reason && Boolean(referenceName) && normalizeName(name) === normalizeName(referenceName);
      return {
        value: name,
        label: `${name} · ${getPreprocessingTypeLabel(type)}${reason ? ` · ${reason}` : ''}`,
        disabled: Boolean(reason),
        recommended,
      };
    })
    .sort(
      (a, b) =>
        Number(a.disabled) - Number(b.disabled) || Number(b.recommended) - Number(a.recommended)
    );
}

export function updateLinkageKeyColumn(inputs, config, keyIndex, inputId, column) {
  const options = getLinkageColumnOptions(inputs, config, keyIndex, inputId);
  if (!options.some(option => option.value === column && !option.disabled)) return config;
  const baseId = config.baseDatasetId;
  const keys = config.keys.map((key, index) =>
    index !== keyIndex
      ? key
      : {
          ...key,
          ...(inputId === baseId ? { baseColumn: column } : {}),
          targets: { ...key.targets, ...(inputId !== baseId ? { [inputId]: column } : {}) },
        }
  );
  const next = { ...config, keys };
  // Changing the base is allowed even when the previous target has another type.
  // Clear only invalid targets; recommendations remain an explicit user choice.
  if (inputId === baseId) {
    for (const input of inputs.filter(item => item.id !== baseId)) {
      const selected = keys[keyIndex].targets[input.id];
      if (
        !getLinkageColumnOptions(inputs, next, keyIndex, input.id).some(
          option => option.value === selected && !option.disabled
        )
      ) {
        keys[keyIndex].targets[input.id] = '';
      }
    }
  }
  return next;
}
