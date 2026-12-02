export function getDatasetActor(auth) {
  return {
    role: auth.role,
    account:
      auth.profile?.username?.trim() || (auth.role === 'admin' ? auth.name?.trim() : '') || '',
  };
}

export function ownsDataset(dataset, actor) {
  return Boolean(
    dataset &&
    actor.account &&
    dataset.ownerRole === actor.role &&
    dataset.ownerAccount === actor.account
  );
}

export function canViewDataset(dataset, actor) {
  if (!dataset) return false;
  if (actor.role === 'admin') return true;
  return actor.role === 'professor' && (dataset.scope === 'public' || ownsDataset(dataset, actor));
}

export function canManageDataset(dataset, actor) {
  return Boolean(
    dataset &&
    (actor.role === 'admin' || (actor.role === 'professor' && ownsDataset(dataset, actor)))
  );
}
