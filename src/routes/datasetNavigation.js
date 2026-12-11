import { datasetPurposes } from '../pages/admin/datasets/datasetPurpose.js';

export const datasetPurposeKeys = Object.keys(datasetPurposes);

export const getDatasetListPath = (role, purpose = 'practice') =>
  `/${role}/datasets/${datasetPurposeKeys.includes(purpose) ? purpose : 'practice'}`;

export const getDatasetNavigation = role =>
  datasetPurposeKeys.map(purpose => ({
    to: getDatasetListPath(role, purpose),
    label: datasetPurposes[purpose],
    end: false,
  }));
