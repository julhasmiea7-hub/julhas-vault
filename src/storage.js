// JULHAS VAULT — GitHub Storage Module
// Reads/writes the encrypted vault blob via GitHub Contents API.
//
// ⚠️ SECURITY:
// - Token is NEVER logged or stored in this module.
// - Token is passed in as a parameter on every call.
// - Blob content is already encrypted by crypto.js before reaching here.

(function (global) {
  'use strict';

  const OWNER = 'julhasmiea7-hub';
  const REPO = 'julhas-vault';
  const BLOB_PATH = 'vault/blob.json';
  const API_BASE = 'https://api.github.com';

  // ---------- Helpers ----------

  function b64EncodeUtf8(str) {
    // btoa fails on non-Latin1; encode via TextEncoder + manual base64
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function b64DecodeUtf8(b64) {
    const bin = atob(b64.replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  async function sha256Hex(text) {
    const data = new TextEncoder().encode(text);
    const hashBuf = await global.crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(hashBuf);
    let hex = '';
    for (let i = 0; i < bytes.length; i++) {
      hex += bytes[i].toString(16).padStart(2, '0');
    }
    return hex;
  }

  function authHeaders(token) {
    return {
      'Authorization': 'Bearer ' + token,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
  }

  function apiUrl(path) {
    return API_BASE + '/repos/' + OWNER + '/' + REPO + '/contents/' + path;
  }

  // ---------- Token verification ----------

  async function verifyToken(token) {
    if (!token || typeof token !== 'string') {
      return { ok: false, error: 'Token is empty' };
    }
    try {
      const res = await fetch(apiUrl(BLOB_PATH), {
        method: 'GET',
        headers: authHeaders(token),
      });
      if (res.status === 401) return { ok: false, error: 'Token invalid or expired' };
      if (res.status === 403) return { ok: false, error: 'Token lacks permission (need Contents: Read and write)' };
      if (res.status === 404) return { ok: true, blobExists: false }; // valid token, just no blob yet
      if (!res.ok) return { ok: false, error: 'GitHub API error: ' + res.status };
      return { ok: true, blobExists: true };
    } catch (e) {
      return { ok: false, error: 'Network error: ' + (e.message || 'unknown') };
    }
  }

  // ---------- Read blob ----------

  async function fetchBlob(token) {
    const res = await fetch(apiUrl(BLOB_PATH), {
      method: 'GET',
      headers: authHeaders(token),
    });

    if (res.status === 404) {
      return { exists: false, blob: null, sha: null };
    }
    if (!res.ok) {
      throw new Error('GitHub fetch failed: ' + res.status);
    }

    const json = await res.json();
    // Contents API returns base64-encoded content for files
    const decoded = b64DecodeUtf8(json.content);
    const blob = JSON.parse(decoded);
    return { exists: true, blob: blob, sha: json.sha };
  }

  // ---------- Write blob ----------

  async function saveBlob(token, blob, commitMessage) {
    if (!blob || typeof blob !== 'object') {
      throw new Error('Blob must be an object');
    }

    // 1. Get current SHA (required for update; omit if creating new file)
    let currentSha = null;
    const checkRes = await fetch(apiUrl(BLOB_PATH), {
      method: 'GET',
      headers: authHeaders(token),
    });
    if (checkRes.ok) {
      const j = await checkRes.json();
      currentSha = j.sha;
    } else if (checkRes.status !== 404) {
      throw new Error('Could not check existing blob: ' + checkRes.status);
    }

    // 2. Encode blob to base64
    const contentB64 = b64EncodeUtf8(JSON.stringify(blob, null, 2));

    // 3. PUT new content
    const body = {
      message: commitMessage || 'Update vault blob',
      content: contentB64,
    };
    if (currentSha) body.sha = currentSha;

    const putRes = await fetch(apiUrl(BLOB_PATH), {
      method: 'PUT',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!putRes.ok) {
      const errText = await putRes.text();
      throw new Error('GitHub save failed: ' + putRes.status + ' ' + errText.slice(0, 200));
    }

    const result = await putRes.json();
    return {
      ok: true,
      commitSha: result.commit && result.commit.sha,
      contentSha: result.content && result.content.sha,
    };
  }

  // ---------- Exports ----------

  const api = {
    OWNER,
    REPO,
    BLOB_PATH,
    sha256Hex,
    verifyToken,
    fetchBlob,
    saveBlob,
    _b64EncodeUtf8: b64EncodeUtf8,
    _b64DecodeUtf8: b64DecodeUtf8,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    global.JulhasStorage = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
