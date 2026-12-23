// JULHAS VAULT — Crypto Module
// AES-256-GCM + Argon2id (via hash-wasm)
// Version: 1
//
// ⚠️ SECURITY NOTES:
// - This module is the heart of the vault. Any bug here = all data at risk.
// - Master password NEVER leaves this module unencrypted.
// - Do not modify crypto parameters without version bump + migration plan.

(function (global) {
  'use strict';

  // ---------- Constants ----------
  const CRYPTO_VERSION = 1;

  // Argon2id parameters (OWASP-ish, tuned for mobile)
  // If device is too slow, lower memorySize to 32768, but NOT below.
  const ARGON2_PARAMS = {
    memorySize: 65536,   // 64 MB
    iterations: 3,
    parallelism: 1,
    hashLength: 32,      // 32 bytes = AES-256 key
  };

  const SALT_LENGTH = 32;  // bytes
  const IV_LENGTH = 12;    // bytes (96-bit, standard for AES-GCM)

  // ---------- Utilities ----------

  function ensureCrypto() {
    if (!global.crypto || !global.crypto.subtle) {
      throw new Error('Web Crypto API not available. Use HTTPS or localhost.');
    }
  }

  function randomBytes(len) {
    ensureCrypto();
    const buf = new Uint8Array(len);
    global.crypto.getRandomValues(buf);
    return buf;
  }

  function toHex(bytes) {
    return Array.from(bytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  function fromHex(hex) {
    if (hex.length % 2 !== 0) throw new Error('Invalid hex length');
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(hex.substr(i * 2, 2), 16);
    }
    return out;
  }

  function base64Encode(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }

  function base64Decode(str) {
    const s = atob(str);
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  // ---------- Salt & IV ----------

  function generateSalt() {
    return randomBytes(SALT_LENGTH);
  }

  function generateIV() {
    return randomBytes(IV_LENGTH);
  }

  // ---------- Key Derivation (Argon2id) ----------

  async function deriveKey(masterPassword, salt) {
    if (typeof masterPassword !== 'string' || masterPassword.length < 1) {
      throw new Error('Master password must be a non-empty string.');
    }
    if (!(salt instanceof Uint8Array) || salt.length !== SALT_LENGTH) {
      throw new Error('Salt must be a Uint8Array of length ' + SALT_LENGTH);
    }

    // hash-wasm exposes argon2id via global or module depending on load method
    const hw = global.hashwasm || global.hashWasm;
    if (!hw || typeof hw.argon2id !== 'function') {
      throw new Error('hash-wasm (argon2) not loaded. Include argon2.umd.min.js before this module.');
    }

    // hash-wasm's argon2id returns a hex string; we want raw bytes.
    // Passing outputType: 'binary' gives Uint8Array.
    const rawHex = await hw.argon2id({
      password: masterPassword,
      salt: salt,
      parallelism: ARGON2_PARAMS.parallelism,
      iterations: ARGON2_PARAMS.iterations,
      memorySize: ARGON2_PARAMS.memorySize,
      hashLength: ARGON2_PARAMS.hashLength,
      outputType: 'hex',
    });

    const keyBytes = fromHex(rawHex);

    // Import as AES-GCM key
    const key = await global.crypto.subtle.importKey(
      'raw',
      keyBytes,
      { name: 'AES-GCM' },
      false,        // not extractable
      ['encrypt', 'decrypt']
    );

    // Best-effort wipe of raw bytes
    secureWipe(keyBytes);
    return key;
  }

  // ---------- AES-256-GCM ----------

  async function encrypt(key, plaintext, aad) {
    if (!key) throw new Error('Key required');
    if (plaintext === undefined || plaintext === null) throw new Error('Plaintext required');

    const iv = generateIV();
    const encoder = new TextEncoder();
    const ptBytes = typeof plaintext === 'string'
      ? encoder.encode(plaintext)
      : plaintext;

    const aadBytes = aad !== undefined && aad !== null
      ? encoder.encode(String(aad))
      : new Uint8Array(0);

    const ciphertext = await global.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv, additionalData: aadBytes, tagLength: 128 },
      key,
      ptBytes
    );

    return {
      v: CRYPTO_VERSION,
      iv: base64Encode(iv),
      ct: base64Encode(new Uint8Array(ciphertext)),
    };
  }

  async function decrypt(key, payload, aad) {
    if (!key) throw new Error('Key required');
    if (!payload || typeof payload.iv !== 'string' || typeof payload.ct !== 'string') {
      throw new Error('Invalid payload shape');
    }
    if (payload.v !== CRYPTO_VERSION) {
      throw new Error('Unsupported crypto version: ' + payload.v);
    }

    const iv = base64Decode(payload.iv);
    const ct = base64Decode(payload.ct);
    const encoder = new TextEncoder();
    const aadBytes = aad !== undefined && aad !== null
      ? encoder.encode(String(aad))
      : new Uint8Array(0);

    const ptBuf = await global.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv, additionalData: aadBytes, tagLength: 128 },
      key,
      ct
    );

    return new TextDecoder().decode(ptBuf);
  }

  // ---------- Wipe (best-effort) ----------

  function secureWipe(bytes) {
    if (bytes instanceof Uint8Array) {
      for (let i = 0; i < bytes.length; i++) bytes[i] = 0;
    }
  }

  // ---------- Exports ----------

  const api = {
    CRYPTO_VERSION,
    ARGON2_PARAMS,
    SALT_LENGTH,
    IV_LENGTH,
    generateSalt,
    generateIV,
    deriveKey,
    encrypt,
    decrypt,
    secureWipe,
    toHex,
    fromHex,
    base64Encode,
    base64Decode,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api; // Node.js
  } else {
    global.JulhasCrypto = api; // Browser
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
