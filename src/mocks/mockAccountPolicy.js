// Mock equivalent of the server-managed initial credential. Never accept a reset password from UI.
export const initialMockCredential = Object.freeze({
  algorithm: 'PBKDF2',
  iterations: 100000,
  salt: 'dasl-mock-seed-v1',
  digest: 'd2d333daf28be5e7dba0386f88acb6640cf830ee5f435340966795d4980793bc',
});
