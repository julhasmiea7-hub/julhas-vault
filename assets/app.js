// JULHAS VAULT — Application Logic
// Wires together auth, storage, crypto, generator modules.
//
// ⚠️ Token is NEVER persisted. Refresh = re-login.

(function () {
  'use strict';

  // ---------- State ----------

  const state = {
    vault: null,       // decrypted vault JSON
    key: null,         // CryptoKey
    token: null,       // GitHub token (in-memory only)
    blob: null,        // current blob (for updated_at, etc.)
    activeCategory: 'all',
    searchQuery: '',
  };

  // ---------- DOM helpers ----------

  const $ = (id) => document.getElementById(id);

  const els = {
    loading: $('loading'),
    loginView: $('login-view'),
    vaultView: $('vault-view'),
    loginForm: $('login-form'),
    loginEmail: $('login-email'),
    loginPassword: $('login-password'),
    loginToken: $('login-token'),
    loginError: $('login-error'),
    loginBtn: $('login-btn'),
    lockBtn: $('lock-btn'),
    searchInput: $('search-input'),
    addBtn: $('add-btn'),
    categoryTabs: $('category-tabs'),
    itemsList: $('items-list'),
    emptyState: $('empty-state'),
    itemModal: $('item-modal'),
    modalTitle: $('modal-title'),
    modalClose: $('modal-close'),
    itemForm: $('item-form'),
    itemId: $('item-id'),
    itemName: $('item-name'),
    itemCategory: $('item-category'),
    itemEmail: $('item-email'),
    itemUsername: $('item-username'),
    itemPassword: $('item-password'),
    itemRecoveryEmail: $('item-recovery-email'),
    itemRecoveryPhone: $('item-recovery-phone'),
    itemBackupCodes: $('item-backup-codes'),
    itemNotes: $('item-notes'),
    itemCancel: $('item-cancel'),
    genPasswordBtn: $('gen-password-btn'),
    strengthIndicator: $('strength-indicator'),
    confirmModal: $('confirm-modal'),
    confirmTitle: $('confirm-title'),
    confirmMessage: $('confirm-message'),
    confirmYes: $('confirm-yes'),
    confirmNo: $('confirm-no'),
    toast: $('toast'),
  };

  // ---------- Utility ----------

  function showLoading(text) {
    document.querySelector('.loading-text').textContent = text || 'Working…';
    els.loading.classList.remove('hidden');
  }

  function hideLoading() {
    els.loading.classList.add('hidden');
  }

  let toastTimer = null;
  function showToast(message, type) {
    els.toast.textContent = message;
    els.toast.className = 'toast ' + (type || '');
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2500);
  }

  function escapeHtml(s) {
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    // Fallback
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.floor(Math.random() * 16);
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback for older browsers / non-secure contexts
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  // ---------- Login ----------

  async function handleLogin(evt) {
    evt.preventDefault();
    els.loginError.classList.add('hidden');

    const email = els.loginEmail.value.trim();
    const password = els.loginPassword.value;
    const token = els.loginToken.value.trim();

    if (!email || !password || !token) {
      els.loginError.textContent = 'All three fields are required';
      els.loginError.classList.remove('hidden');
      return;
    }

    els.loginBtn.disabled = true;
    showLoading('Verifying token…');

    try {
      // 1. Verify token
      const tv = await JulhasStorage.verifyToken(token);
      if (!tv.ok) {
        throw new Error(tv.error || 'Token invalid');
      }

      showLoading('Deriving key (Argon2id)…');

      // 2. Try login first
      let result;
      try {
        result = await JulhasAuth.login(email, password, token);
      } catch (e) {
        // If no vault exists and first time → create
        if (e.message && e.message.indexOf('No vault found') !== -1) {
          showLoading('Creating new vault…');
          result = await JulhasAuth.createVault(email, password, token);
          showToast('Vault created successfully', 'success');
        } else {
          throw e;
        }
      }

      // 3. Success
      state.vault = result.vault;
      state.key = result.key;
      state.token = token;
      state.blob = result.blob;

      hideLoading();
      els.loginView.classList.add('hidden');
      els.vaultView.classList.remove('hidden');
      renderAll();

    } catch (err) {
      hideLoading();
      els.loginBtn.disabled = false;
      els.loginError.textContent = (err && err.message) ? err.message : 'Login failed';
      els.loginError.classList.remove('hidden');
    }
  }

  function lockVault() {
    JulhasAuth.lockVault();
    state.vault = null;
    state.key = null;
    state.token = null;
    state.blob = null;
    state.activeCategory = 'all';
    state.searchQuery = '';
    els.loginPassword.value = '';
    els.loginToken.value = '';
    els.loginBtn.disabled = false;
    els.vaultView.classList.add('hidden');
    els.loginView.classList.remove('hidden');
    els.loginError.classList.add('hidden');
  }

  // ---------- Render ----------

  function renderAll() {
    renderCategories();
    renderItems();
  }

  function renderCategories() {
    const categories = ['all'].concat(state.vault.categories || []);
    els.categoryTabs.innerHTML = '';
    categories.forEach(cat => {
      const btn = document.createElement('button');
      btn.className = 'category-tab' + (state.activeCategory === cat ? ' active' : '');
      btn.textContent = cat === 'all' ? 'All' : cat;
      btn.dataset.cat = cat;
      btn.addEventListener('click', () => {
        state.activeCategory = cat;
        renderCategories();
        renderItems();
      });
      els.categoryTabs.appendChild(btn);
    });
  }

  function getFilteredItems() {
    const items = state.vault.items || [];
    const q = state.searchQuery.toLowerCase().trim();
    return items.filter(it => {
      if (it.status === 'archived' || it.status === 'recycled') return false;
      if (state.activeCategory !== 'all' && it.category !== state.activeCategory) return false;
      if (q) {
        const hay = [it.name, it.email, it.username, it.notes].filter(Boolean).join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function renderItems() {
    const items = getFilteredItems();
    els.itemsList.innerHTML = '';

    if (items.length === 0) {
      els.emptyState.classList.remove('hidden');
      return;
    }
    els.emptyState.classList.add('hidden');

    items.forEach(item => {
      const card = document.createElement('div');
      card.className = 'item-card';

      const passwordDisplay = item.password
        ? `<div class="item-password-row">
             <span class="item-password-value masked" data-id="${escapeHtml(item.id)}">••••••••</span>
             <button class="btn btn-icon copy-pw" data-id="${escapeHtml(item.id)}" title="Copy password">📋</button>
           </div>`
        : '';

      const emailLine = item.email
        ? `<div class="item-email">${escapeHtml(item.email)}</div>`
        : '';

      card.innerHTML = `
        <div class="item-header">
          <div class="item-name">${escapeHtml(item.name || 'Untitled')}</div>
          <div class="item-category-badge">${escapeHtml(item.category || 'other')}</div>
        </div>
        ${emailLine}
        ${passwordDisplay}
        <div class="item-actions">
          <button class="btn btn-icon edit-item" data-id="${escapeHtml(item.id)}" title="Edit">✏️</button>
          <button class="btn btn-icon delete-item" data-id="${escapeHtml(item.id)}" title="Delete">🗑️</button>
        </div>
      `;
      els.itemsList.appendChild(card);
    });

    // Wire up buttons
    els.itemsList.querySelectorAll('.copy-pw').forEach(btn => {
      btn.addEventListener('click', async () => {
        const item = findItem(btn.dataset.id);
        if (!item || !item.password) return;
        const ok = await copyToClipboard(item.password);
        showToast(ok ? 'Password copied' : 'Copy failed', ok ? 'success' : 'error');
      });
    });

    els.itemsList.querySelectorAll('.edit-item').forEach(btn => {
      btn.addEventListener('click', () => openItemModal(btn.dataset.id));
    });

    els.itemsList.querySelectorAll('.delete-item').forEach(btn => {
      btn.addEventListener('click', () => confirmDeleteItem(btn.dataset.id));
    });

    els.itemsList.querySelectorAll('.item-password-value').forEach(el => {
      el.addEventListener('click', () => {
        const item = findItem(el.dataset.id);
        if (!item) return;
        if (el.classList.contains('masked')) {
          el.textContent = item.password || '';
          el.classList.remove('masked');
        } else {
          el.textContent = '••••••••';
          el.classList.add('masked');
        }
      });
    });
  }

  function findItem(id) {
    return (state.vault.items || []).find(i => i.id === id);
  }

  // ---------- Add / Edit modal ----------

  function openItemModal(id) {
    els.itemForm.reset();
    els.strengthIndicator.textContent = '';
    els.strengthIndicator.className = 'strength-indicator';

    if (id) {
      const item = findItem(id);
      if (!item) return;
      els.modalTitle.textContent = 'Edit Account';
      els.itemId.value = item.id;
      els.itemName.value = item.name || '';
      els.itemCategory.value = item.category || 'other';
      els.itemEmail.value = item.email || '';
      els.itemUsername.value = item.username || '';
      els.itemPassword.value = item.password || '';
      els.itemRecoveryEmail.value = item.recovery_email || '';
      els.itemRecoveryPhone.value = item.recovery_phone || '';
      els.itemBackupCodes.value = (item.backup_codes || []).join('\n');
      els.itemNotes.value = item.notes || '';
      updateStrengthIndicator();
    } else {
      els.modalTitle.textContent = 'Add Account';
      els.itemId.value = '';
    }

    els.itemModal.classList.remove('hidden');
  }

  function closeItemModal() {
    els.itemModal.classList.add('hidden');
  }

  function updateStrengthIndicator() {
    const pwd = els.itemPassword.value;
    if (!pwd) {
      els.strengthIndicator.textContent = '';
      els.strengthIndicator.className = 'strength-indicator';
      return;
    }
    const s = JulhasGenerator.estimateStrength(pwd);
    els.strengthIndicator.textContent = s.label + ' (' + s.entropyBits + ' bits)';
    els.strengthIndicator.className = 'strength-indicator ' + s.label.replace(' ', '-');
  }

  async function handleItemSubmit(evt) {
    evt.preventDefault();
    const id = els.itemId.value;
    const now = new Date().toISOString();

    const data = {
      name: els.itemName.value.trim(),
      category: els.itemCategory.value,
      email: els.itemEmail.value.trim(),
      username: els.itemUsername.value.trim(),
      password: els.itemPassword.value,
      recovery_email: els.itemRecoveryEmail.value.trim(),
      recovery_phone: els.itemRecoveryPhone.value.trim(),
      backup_codes: els.itemBackupCodes.value.split('\n').map(s => s.trim()).filter(Boolean),
      notes: els.itemNotes.value,
    };

    if (!data.name) {
      showToast('Name is required', 'error');
      return;
    }

    if (id) {
      const item = findItem(id);
      if (!item) return;
      Object.assign(item, data);
      item.updated_at = now;
    } else {
      state.vault.items.push(Object.assign({
        id: uuid(),
        status: 'active',
        created_at: now,
        updated_at: now,
      }, data));
    }

    closeItemModal();
    await persistVault('Update item: ' + data.name);
    renderAll();
  }

  // ---------- Delete ----------

  function confirmDeleteItem(id) {
    const item = findItem(id);
    if (!item) return;
    els.confirmTitle.textContent = 'Delete Account';
    els.confirmMessage.textContent = 'Delete "' + (item.name || 'Untitled') + '"? This cannot be undone.';
    els.confirmModal.classList.remove('hidden');

    const yes = () => {
      els.confirmModal.classList.add('hidden');
      deleteItem(id);
      els.confirmYes.removeEventListener('click', yes);
    };
    const no = () => {
      els.confirmModal.classList.add('hidden');
      els.confirmNo.removeEventListener('click', no);
    };
    els.confirmYes.addEventListener('click', yes, { once: true });
    els.confirmNo.addEventListener('click', no, { once: true });
  }

  async function deleteItem(id) {
    state.vault.items = state.vault.items.filter(i => i.id !== id);
    await persistVault('Delete item');
    renderAll();
  }

  // ---------- Persist ----------

  async function persistVault(commitMsg) {
    if (!state.vault || !state.key || !state.token) return;
    showLoading('Saving to GitHub…');
    try {
      // Re-encrypt vault payload with a fresh IV
      const payload = await JulhasCrypto.encrypt(
        state.key,
        JSON.stringify(state.vault),
        'julhas-vault-payload-v1'
      );
      state.blob.payload = payload;
      state.blob.meta.updated_at = new Date().toISOString();

      await JulhasStorage.saveBlob(state.token, state.blob, commitMsg || 'Update vault');
      showToast('Saved', 'success');
    } catch (e) {
      showToast('Save failed: ' + (e.message || 'unknown'), 'error');
    } finally {
      hideLoading();
    }
  }

  // ---------- Password generator ----------

  function generateNewPassword() {
    const pwd = JulhasGenerator.generatePassword({ length: 20 });
    els.itemPassword.value = pwd;
    els.itemPassword.type = 'text';
    updateStrengthIndicator();
    showToast('Password generated', 'success');
  }

  // ---------- Visibility toggles ----------

  function toggleVisibility(targetId) {
    const el = $(targetId);
    if (!el) return;
    if (el.type === 'password') el.type = 'text';
    else el.type = 'password';
  }

  // ---------- Event wiring ----------

  els.loginForm.addEventListener('submit', handleLogin);
  els.lockBtn.addEventListener('click', lockVault);

  els.addBtn.addEventListener('click', () => openItemModal(null));
  els.modalClose.addEventListener('click', closeItemModal);
  els.itemCancel.addEventListener('click', closeItemModal);
  els.itemForm.addEventListener('submit', handleItemSubmit);

  els.genPasswordBtn.addEventListener('click', generateNewPassword);
  els.itemPassword.addEventListener('input', updateStrengthIndicator);

  els.searchInput.addEventListener('input', () => {
    state.searchQuery = els.searchInput.value;
    renderItems();
  });

  document.querySelectorAll('.toggle-vis').forEach(btn => {
    btn.addEventListener('click', () => toggleVisibility(btn.dataset.target));
  });

  // Close modals on background click
  els.itemModal.addEventListener('click', (e) => {
    if (e.target === els.itemModal) closeItemModal();
  });
  els.confirmModal.addEventListener('click', (e) => {
    if (e.target === els.confirmModal) els.confirmModal.classList.add('hidden');
  });

  // Esc to close
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!els.itemModal.classList.contains('hidden')) closeItemModal();
      if (!els.confirmModal.classList.contains('hidden')) els.confirmModal.classList.add('hidden');
    }
  });

  // Auto-lock on tab hidden (optional — 5 minutes)
  let hiddenAt = null;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hiddenAt = Date.now();
    } else if (hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000) {
      if (JulhasAuth.isUnlocked()) lockVault();
    }
    hiddenAt = null;
  });

  // Initial focus
  window.addEventListener('load', () => {
    els.loginEmail.focus();
  });

})();
