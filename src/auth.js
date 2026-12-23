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

  let _activeKey = null;
  let _activeEmail = null;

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

    const existing = await S.fetchBlob(token);
    if (existing.exists) {
      throw new Error('Vault already exists. Use login instead.');
    }

    const salt = C.generateSalt();
    const key = await C.deriveKey(password, salt);

    const vault = {
      owner_email: email.trim(),
      items: [],
      categories: ['gmail', 'facebook', 'finance', 'other'],
      settings: {
        auto_lock_minutes: 5,
        recycle_retention_days: 7,
      },
    };

    const payload = await C.encrypt(key, JSON.stringify(vault), 'julhas-vault-payload-v1');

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
        app_version: '0.2.0',
      },
    };

    await S.saveBlob(token, blob, 'Create vault: initial blob');

    _activeKey = key;
    _activeEmail = normEmail;

    return { key, vault, blob };
  }

  // ---------- Login ----------

  async function login(email, password, token) {
    const normEmail = normalizeEmail(email);
    if (!normEmail) throw new Error('Email is required');
    if (!password) throw new Error('Master password is required');

    const { exists, blob } = await S.fetchBlob(token);
    if (!exists || !blob) {
      throw new Error('No vault found for this account');
    }
    if (blob.format !== 'julhas-vault-blob' || blob.version !== 1) {
      throw new Error('Unsupported vault format');
    }

    const enteredEmailHash = await S.sha256Hex(normEmail);
    if (enteredEmailHash !== blob.owner.email_hash) {
      throw new Error('Invalid email or master password');
    }

    const salt = C.base64Decode(blob.owner.salt);
    if (salt.length !== C.SALT_LENGTH) {
      throw new Error('Corrupt vault: invalid salt length');
    }

    const p = blob.owner.argon2;
    if (p.memorySize !== C.ARGON2_PARAMS.memorySize ||
        p.iterations !== C.ARGON2_PARAMS.iterations ||
        p.parallelism !== C.ARGON2_PARAMS.parallelism ||
        p.hashLength !== C.ARGON2_PARAMS.hashLength) {
      throw new Error('Vault uses different Argon2 parameters — migration needed');
    }

    const key = await C.deriveKey(password, salt);

    let vault;
    try {
      const pt = await C.decrypt(key, blob.payload, 'julhas-vault-payload-v1');
      vault = JSON.parse(pt);
    } catch (e) {
      throw new Error('Invalid email or master password');
    }

    if (normalizeEmail(vault.owner_email) !== normEmail) {
      throw new Error('Invalid email or master password');
    }

    // Backfill defaults for old vaults (migration on read)
    if (!vault.settings) vault.settings = {};
    if (typeof vault.settings.recycle_retention_days !== 'number') {
      vault.settings.recycle_retention_days = 7;
    }
    if (typeof vault.settings.auto_lock_minutes !== 'number') {
      vault.settings.auto_lock_minutes = 5;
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

  function isUnlocked() { return _activeKey !== null; }
  function getActiveKey() { return _activeKey; }
  function getActiveEmail() { return _activeEmail; }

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
