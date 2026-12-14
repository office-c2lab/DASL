const withoutPurpose = value =>
  Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'purpose'));

export function stripDatasetPurpose(dataset) {
  return {
    ...withoutPurpose(dataset),
    ...(dataset.missions ? { missions: dataset.missions.map(withoutPurpose) } : {}),
  };
}

export function removeDatasetPurposes(data) {
  if (data.datasetCatalogVersion === 1) return data;
  return {
    ...data,
    datasetCatalogVersion: 1,
    datasets: data.datasets.map(stripDatasetPurpose),
    ...(data.auxiliary
      ? {
          auxiliary: {
            ...data.auxiliary,
            missions: (data.auxiliary.missions ?? []).map(withoutPurpose),
          },
        }
      : {}),
  };
}
