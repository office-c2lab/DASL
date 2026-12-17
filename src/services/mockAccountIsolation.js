import { managementMissions } from '../pages/professor/missions/missionManagementData.js';

const accountFields = new Set([
  'ownerAccount',
  'registeredAccount',
  'professorAccount',
  'createdBy',
]);

// A server-verified account may share its login ID with a different-role seed.
// Keep the seed's identity and relations under a distinct local account name.
export function separateConflictingMockAccount(data, role, account) {
  const existing = data.users.find(user => user.username === account && user.role !== role);
  if (!existing) return data;
  const prefix = `local-${existing.role}:${account}`;
  let localAccount = prefix;
  let suffix = 1;
  while (data.users.some(user => user.username.toLowerCase() === localAccount.toLowerCase()))
    localAccount = `${prefix}:${suffix++}`;
  const source =
    existing.role === 'professor' && !data.professorMissions
      ? { ...data, professorMissions: managementMissions }
      : data;
  function rewrite(value) {
    if (Array.isArray(value)) return value.map(rewrite);
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        item === account &&
        (accountFields.has(key) || (key === 'username' && value.id === existing.id))
          ? localAccount
          : rewrite(item),
      ])
    );
  }
  return rewrite(source);
}
