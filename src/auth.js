// JULHAS VAULT — Auth Module
// Handles login (verify email + master password) and first-time vault creation.
//
// ⚠️ SECURITY:
// - Master password never leaves this module.
// - Key is derived client-side via Argon2id.
// - A failed login does NOT reveal which field was wrong (generic error).
// - Call lockVault() when user leaves or after idle timeout.

(function (global) {
  'use strict';

  const C = (typeof module !== 'undefined' && module.exports)
    ? require('./crypto.js')
    : global.JulhasCrypto;

  const S = (typeof module !== 'undefined' && module.exports)
    ? require('./storage.js')
    : global.JulhasStorage;

  // In-memory state (never persisted)
  let _activeKey = null;   // CryptoKey for AES-GCM
  let _activeEmail = null; // lowercased email

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  // ---------- First-time vault creation ----------

  async function createVault(email, password, token) {
    const normEmail = normalizeEmail(email);
    if (!normEmail) throw new Error('Email is required');
    if (!password || password.length < 16) {
      throw new Error('Master password must be at least 16 characters');
    }

    // Check blob doesn't exist
    const existing = await S.fetchBlob(token);
    if (existing.exists) {
      throw new Error('Vault already exists. Use login instead.');
    }

    // Generate salt + derive key
    const salt = C.generateSalt();
    const key = await C.deriveKey(password, salt);

    // Empty vault
    const vault = {
      owner_email: email.trim(),
      items: [],
      categories: ['gmail', 'facebook', 'finance', 'other'],
      settings: { auto_lock_minutes: 5 },
    };

    // Encrypt vault payload
    const payload = await C.encrypt(key, JSON.stringify(vault), 'julhas-vault-payload-v1');

    // Build blob
    const emailHash = await S.sha256Hex(normEmail);
    const now = new Date().toISOString();
    const blob = {
      format: 'julhas-vault-blob',
      version: 1,
      owner: {
        email_hash: emailHash,
        salt: C.base64Encode(salt),
        argon2: {
          memorySize: C.ARGON2_PARAMS.memorySize,
          iterations: C.ARGON2_PARAMS.iterations,
          parallelism: C.ARGON2_PARAMS.parallelism,
          hashLength: C.ARGON2_PARAMS.hashLength,
        },
      },
      payload: payload,
      meta: {
        created_at: now,
        updated_at: now,
        app_version: '0.1.0',
      },
    };

    // Save
    await S.saveBlob(token, blob, 'Create vault: initial blob');

    // Keep key in memory
    _activeKey = key;
    _activeEmail = normEmail;

    return { key, vault, blob };
  }

  // ---------- Login ----------

  async function login(email, password, token) {
    const normEmail = normalizeEmail(email);
    if (!normEmail) throw new Error('Email is required');
    if (!password) throw new Error('Master password is required');

    // Fetch blob
    const { exists, blob } = await S.fetchBlob(token);
    if (!exists || !blob) {
      throw new Error('No vault found for this account');
    }
    if (blob.format !== 'julhas-vault-blob' || blob.version !== 1) {
      throw new Error('Unsupported vault format');
    }

    // Check email hash first (fast fail before expensive Argon2id)
    const enteredEmailHash = await S.sha256Hex(normEmail);
    if (enteredEmailHash !== blob.owner.email_hash) {
      // Generic error — do not reveal whether email or password was wrong
      throw new Error('Invalid email or master password');
    }

    // Derive key using stored salt and argon2 params
    const salt = C.base64Decode(blob.owner.salt);
    if (salt.length !== C.SALT_LENGTH) {
      throw new Error('Corrupt vault: invalid salt length');
    }

    // Note: We use current C.ARGON2_PARAMS. If blob has different params,
    // we must respect blob's params for future migration. For v1 they match.
    const p = blob.owner.argon2;
    if (p.memorySize !== C.ARGON2_PARAMS.memorySize ||
        p.iterations !== C.ARGON2_PARAMS.iterations ||
        p.parallelism !== C.ARGON2_PARAMS.parallelism ||
        p.hashLength !== C.ARGON2_PARAMS.hashLength) {
      throw new Error('Vault uses different Argon2 parameters — migration needed');
    }

    const key = await C.deriveKey(password, salt);

    // Try decrypt
    let vault;
    try {
      const pt = await C.decrypt(key, blob.payload, 'julhas-vault-payload-v1');
      vault = JSON.parse(pt);
    } catch (e) {
      throw new Error('Invalid email or master password');
    }

    // Extra defense: check owner_email inside decrypted payload
    if (normalizeEmail(vault.owner_email) !== normEmail) {
      throw new Error('Invalid email or master password');
    }

    _activeKey = key;
    _activeEmail = normEmail;

    return { key, vault, blob };
  }

  // ---------- Lock ----------

  function lockVault() {
    _activeKey = null;
    _activeEmail = null;
  }

  function isUnlocked() {
    return _activeKey !== null;
  }

  function getActiveKey() {
    return _activeKey;
  }

  function getActiveEmail() {
    return _activeEmail;
  }

  // ---------- Exports ----------

  const api = {
    createVault,
    login,
    lockVault,
    isUnlocked,
    getActiveKey,
    getActiveEmail,
    normalizeEmail,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    global.JulhasAuth = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
