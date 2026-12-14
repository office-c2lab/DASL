import { sha256, sha384, sha512 } from '@noble/hashes/sha2.js';
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';

const algorithms = {
  'SHA-256': sha256,
  'SHA-384': sha384,
  'SHA-512': sha512,
};

function getHash(algorithm) {
  const name = typeof algorithm === 'string'
    ? algorithm
    : algorithm.name;

  const hash = algorithms[name.toUpperCase()];

  if (!hash) {
    throw new Error(`Unsupported algorithm: ${name}`);
  }

  return hash;
}

function toBytes(data) {
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(
      data.buffer,
      data.byteOffset,
      data.byteLength
    );
  }

  return new Uint8Array(data);
}

const fallback = {
  async digest(algorithm, data) {
    return getHash(algorithm)(toBytes(data)).buffer;
  },

  async importKey(format, keyData, algorithm) {
    if (format !== 'raw' || 
        (typeof algorithm === 'string'
          ? algorithm
          : algorithm.name) !== 'PBKDF2') {
      throw new Error('Unsupported key format or algorithm');
    }

    return toBytes(keyData).slice();
  },

  async deriveBits(algorithm, key, length) {
    const result = await pbkdf2Async(
      getHash(algorithm.hash),
      key,
      toBytes(algorithm.salt),
      {
        c: algorithm.iterations,
        dkLen: length / 8,
      }
    );

    return result.buffer;
  },
};

export const subtle = globalThis.crypto?.subtle ?? fallback;
