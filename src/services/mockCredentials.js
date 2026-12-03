const encoder = new TextEncoder();
const hex = bytes =>
  [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');

async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  return hex(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations },
      key,
      256
    )
  );
}

export async function createMockCredential(password) {
  if (typeof password !== 'string' || !password.trim())
    throw new Error('비밀번호를 입력해 주세요.');
  const salt = crypto.randomUUID();
  return {
    algorithm: 'PBKDF2',
    iterations: 100000,
    salt,
    digest: await derive(password, salt, 100000),
  };
}

export async function verifyMockCredential(password, credential) {
  if (typeof password !== 'string' || !credential || credential.algorithm !== 'PBKDF2')
    return false;
  const actual = await derive(password, credential.salt, credential.iterations);
  return actual === credential.digest;
}
