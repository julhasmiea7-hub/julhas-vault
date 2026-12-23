// JULHAS VAULT — Application Logic v3
// Part A: state, icons, utilities, login, render
//
// ⚠️ Token is NEVER persisted. Refresh = re-login.

(function () {
  'use strict';

  // ---------- State ----------

  const state = {
    vault: null,
    key: null,
    token: null,
    blob: null,
    activeCategory: 'all',
    searchQuery: '',
    view: 'vault',       // 'vault' | 'recycle'
  };

  // ---------- SVG Icons (Lucide-style, outlined, modern) ----------

  const SVG = {
    copy: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    edit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>',
    trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>',
    lock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    eye: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    key: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    recycle: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>',
    settings: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
    restore: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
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
    settingsBtn: $('settings-btn'),
    recycleBtn: $('recycle-btn'),
    backBtn: $('back-btn'),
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
    settingsModal: $('settings-modal'),
    settingsClose: $('settings-close'),
    retentionSelect: $('retention-select'),
    settingsSave: $('settings-save'),
    toast: $('toast'),
  };

  // ---------- Utility ----------

  function showLoading(text) {
    const t = document.querySelector('.loading-text');
    if (t) t.textContent = text || 'Working…';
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
      const tv = await JulhasStorage.verifyToken(token);
      if (!tv.ok) {
        throw new Error(tv.error || 'Token invalid');
      }

      showLoading('Deriving key (Argon2id)…');

      let result;
      try {
        result = await JulhasAuth.login(email, password, token);
      } catch (e) {
        if (e.message && e.message.indexOf('No vault found') !== -1) {
          showLoading('Creating new vault…');
          result = await JulhasAuth.createVault(email, password, token);
          showToast('Vault created successfully', 'success');
        } else {
          throw e;
        }
      }

      state.vault = result.vault;
      state.key = result.key;
      state.token = token;
      state.blob = result.blob;
      state.view = 'vault';

      // Auto-purge expired recycle items
      await window.__JV.autoPurgeRecycled();

      hideLoading();
      els.loginView.classList.add('hidden');
      els.vaultView.classList.remove('hidden');
      renderAll();

      // Setup back button guard (mobile)
      window.__JV.setupBackGuard();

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
    state.view = 'vault';
    els.loginPassword.value = '';
    els.loginToken.value = '';
    els.loginBtn.disabled = false;
    els.vaultView.classList.add('hidden');
    els.loginView.classList.remove('hidden');
    els.loginError.classList.add('hidden');
  }

  // ---------- Render ----------

  function renderAll() {
    if (state.view === 'recycle') {
      renderRecycleBin();
    } else {
      renderCategories();
      renderItems();
    }
    updateTopbarButtons();
  }

  function updateTopbarButtons() {
    if (els.backBtn) {
      els.backBtn.classList.toggle('hidden', state.view === 'vault');
    }
    if (els.recycleBtn) {
      els.recycleBtn.classList.toggle('hidden', state.view === 'recycle');
    }
    if (els.searchInput) {
      els.searchInput.parentElement.parentElement.style.display =
        (state.view === 'recycle') ? 'none' : '';
    }
    if (els.addBtn) {
      els.addBtn.style.display = (state.view === 'recycle') ? 'none' : '';
    }
  }

  function renderCategories() {
    const categories = ['all'].concat(state.vault.categories || []);
    els.categoryTabs.innerHTML = '';
    els.categoryTabs.style.display = '';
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
      if (it.status === 'recycled') return false;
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

    items.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'item-card';
      card.style.animationDelay = (idx * 40) + 'ms';

      const passwordDisplay = item.password
        ? `<div class="item-password-row">
             <span class="item-password-value masked" data-id="${escapeHtml(item.id)}">••••••••</span>
             <button class="btn-icon btn-action copy-pw" data-id="${escapeHtml(item.id)}" title="Copy password">${SVG.copy}</button>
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
          <button class="btn-icon btn-action btn-edit edit-item" data-id="${escapeHtml(item.id)}" title="Edit">${SVG.edit}</button>
          <button class="btn-icon btn-action btn-delete delete-item" data-id="${escapeHtml(item.id)}" title="Delete">${SVG.trash}</button>
        </div>
      `;
      els.itemsList.appendChild(card);
    });

    wireItemButtons();
  }

  function wireItemButtons() {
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
      btn.addEventListener('click', () => window.__JV.window.__JV.confirmDeleteItem(btn.dataset.id));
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

  // Expose to Part B / C
  window.__JV = {
    state, SVG, els, showLoading, hideLoading, showToast, escapeHtml, uuid,
    copyToClipboard, findItem, renderAll, wireItemButtons, updateTopbarButtons,
    lockVault, setupBackGuard, autoPurgeRecycled,
    // placeholder to be filled in Part B
    renderRecycleBin: null,
    openItemModal: null,
    openSettingsModal: null,
    confirmDeleteItem: null,
  };

  // These are declared in Part B; stub them so calls from Part A don't error
  function autoPurgeRecycled() { return Promise.resolve(); }
  function setupBackGuard() {}
  function openItemModal(id) { if (window.__JV.openItemModal) window.__JV.openItemModal(id); }
  function confirmDeleteItem(id) { if (window.__JV.confirmDeleteItem) window.__JV.confirmDeleteItem(id); }
  function renderRecycleBin() { if (window.__JV.renderRecycleBin) window.__JV.renderRecycleBin(); }

  // ---------- Event wiring (Part A) ----------

  els.loginForm.addEventListener('submit', handleLogin);
  if (els.lockBtn) {
    els.lockBtn.addEventListener('click', lockVault);
    els.lockBtn.innerHTML = SVG.lock;
  }
  if (els.addBtn) {
    els.addBtn.innerHTML = SVG.plus + ' Add';
    els.addBtn.addEventListener('click', () => window.__JV.window.__JV.openItemModal(null));
  }
  if (els.searchInput) {
    els.searchInput.addEventListener('input', () => {
      state.searchQuery = els.searchInput.value;
      renderItems();
    });
  }
  const searchIconEl = document.querySelector('.search-icon');
  if (searchIconEl) searchIconEl.innerHTML = SVG.search;

  document.querySelectorAll('.toggle-vis').forEach(btn => {
    btn.innerHTML = SVG.eye;
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.target;
      const el = $(targetId);
      if (!el) return;
      if (el.type === 'password') {
        el.type = 'text';
        btn.innerHTML = SVG.eyeOff;
      } else {
        el.type = 'password';
        btn.innerHTML = SVG.eye;
      }
    });
  });

  window.addEventListener('load', () => {
    if (els.loginEmail) els.loginEmail.focus();
  });

})();

// ============================================
// JULHAS VAULT — Part B: Modals, Recycle Bin, Settings
// ============================================
(function () {
  'use strict';

  // Wait for Part A to be ready
  function whenReady(cb) {
    if (window.__JV) cb(window.__JV);
    else setTimeout(() => whenReady(cb), 10);
  }

  whenReady(function (JV) {
    const { state, SVG, els, showLoading, hideLoading, showToast, escapeHtml, uuid,
            copyToClipboard, findItem, renderAll, wireItemButtons, updateTopbarButtons } = JV;

    // ---------- Modal: open / close ----------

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

    // ---------- Persist ----------

    async function persistVault(commitMsg) {
      if (!state.vault || !state.key || !state.token) return;
      showLoading('Saving to GitHub…');
      try {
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

    // ---------- Soft Delete (to Recycle Bin) ----------

    function confirmDeleteItem(id) {
      const item = findItem(id);
      if (!item) return;
      const days = (state.vault.settings && state.vault.settings.recycle_retention_days) || 7;
      els.confirmTitle.textContent = 'Move to Recycle Bin';
      els.confirmMessage.textContent =
        'Move "' + (item.name || 'Untitled') + '" to Recycle Bin? It will be kept for ' + days + ' days.';
      els.confirmModal.classList.remove('hidden');

      const yes = async () => {
        els.confirmModal.classList.add('hidden');
        await softDeleteItem(id);
        els.confirmYes.removeEventListener('click', yes);
      };
      const no = () => {
        els.confirmModal.classList.add('hidden');
        els.confirmNo.removeEventListener('click', no);
      };
      els.confirmYes.addEventListener('click', yes, { once: true });
      els.confirmNo.addEventListener('click', no, { once: true });
    }

    async function softDeleteItem(id) {
      const item = findItem(id);
      if (!item) return;
      item.status = 'recycled';
      item.deleted_at = new Date().toISOString();
      await persistVault('Recycle item: ' + (item.name || 'Untitled'));
      renderAll();
      showToast('Moved to Recycle Bin', 'success');
    }

    // ---------- Recycle Bin render ----------

    function renderRecycleBin() {
      const items = (state.vault.items || []).filter(i => i.status === 'recycled');
      const retentionDays = (state.vault.settings && state.vault.settings.recycle_retention_days) || 7;

      els.categoryTabs.style.display = 'none';
      els.itemsList.innerHTML = '';

      if (items.length === 0) {
        els.emptyState.classList.remove('hidden');
        els.emptyState.querySelector('.empty-icon').textContent = '♻️';
        els.emptyState.querySelector('p').textContent = 'Recycle Bin is empty';
        els.emptyState.querySelector('.empty-hint').textContent =
          'Deleted items will appear here for ' + retentionDays + ' days';
        return;
      }

      els.emptyState.classList.add('hidden');

      const header = document.createElement('div');
      header.className = 'recycle-header';
      header.innerHTML = `
        <span class="recycle-title">♻️ Recycle Bin</span>
        <span class="recycle-hint">Items kept for ${retentionDays} days</span>
      `;
      els.itemsList.appendChild(header);

      items.forEach((item, idx) => {
        const daysLeft = computeDaysLeft(item.deleted_at, retentionDays);
        const card = document.createElement('div');
        card.className = 'item-card recycle-card';
        card.style.animationDelay = (idx * 40) + 'ms';

        card.innerHTML = `
          <div class="item-header">
            <div class="item-name">${escapeHtml(item.name || 'Untitled')}</div>
            <div class="item-category-badge">${escapeHtml(item.category || 'other')}</div>
          </div>
          <div class="item-email">${escapeHtml(item.email || '')}</div>
          <div class="recycle-countdown">
            <span class="countdown-badge ${daysLeft <= 1 ? 'urgent' : ''}">
              ${daysLeft <= 0 ? 'Expiring now' : daysLeft + ' day' + (daysLeft !== 1 ? 's' : '') + ' left'}
            </span>
          </div>
          <div class="item-actions">
            <button class="btn btn-small btn-restore restore-item" data-id="${escapeHtml(item.id)}" title="Restore">
              ${SVG.restore} Restore
            </button>
            <button class="btn-icon btn-action btn-delete permanent-delete" data-id="${escapeHtml(item.id)}" title="Delete Permanently">
              ${SVG.trash}
            </button>
          </div>
        `;
        els.itemsList.appendChild(card);
      });

      // Wire up restore / permanent delete
      els.itemsList.querySelectorAll('.restore-item').forEach(btn => {
        btn.addEventListener('click', () => restoreItem(btn.dataset.id));
      });
      els.itemsList.querySelectorAll('.permanent-delete').forEach(btn => {
        btn.addEventListener('click', () => confirmPermanentDelete(btn.dataset.id));
      });
    }

    function computeDaysLeft(deletedAt, retentionDays) {
      if (!deletedAt) return retentionDays;
      const deleted = new Date(deletedAt).getTime();
      const expiry = deleted + retentionDays * 24 * 60 * 60 * 1000;
      const msLeft = expiry - Date.now();
      if (msLeft <= 0) return 0;
      return Math.ceil(msLeft / (24 * 60 * 60 * 1000));
    }

    async function restoreItem(id) {
      const item = findItem(id);
      if (!item) return;
      item.status = 'active';
      delete item.deleted_at;
      await persistVault('Restore item: ' + (item.name || 'Untitled'));
      renderAll();
      showToast('Restored', 'success');
    }

    function confirmPermanentDelete(id) {
      const item = findItem(id);
      if (!item) return;
      els.confirmTitle.textContent = 'Delete Permanently';
      els.confirmMessage.textContent =
        'Permanently delete "' + (item.name || 'Untitled') + '"? This cannot be undone.';
      els.confirmModal.classList.remove('hidden');

      const yes = async () => {
        els.confirmModal.classList.add('hidden');
        await permanentDeleteItem(id);
        els.confirmYes.removeEventListener('click', yes);
      };
      const no = () => {
        els.confirmModal.classList.add('hidden');
        els.confirmNo.removeEventListener('click', no);
      };
      els.confirmYes.addEventListener('click', yes, { once: true });
      els.confirmNo.addEventListener('click', no, { once: true });
    }

    async function permanentDeleteItem(id) {
      state.vault.items = state.vault.items.filter(i => i.id !== id);
      await persistVault('Permanently delete item');
      renderAll();
      showToast('Permanently deleted', 'success');
    }

    // ---------- Auto-purge expired recycled items ----------

    async function autoPurgeRecycled() {
      if (!state.vault) return;
      const retentionDays = (state.vault.settings && state.vault.settings.recycle_retention_days) || 7;
      const before = (state.vault.items || []).length;
      state.vault.items = (state.vault.items || []).filter(i => {
        if (i.status !== 'recycled') return true;
        const daysLeft = computeDaysLeft(i.deleted_at, retentionDays);
        return daysLeft > 0;
      });
      const after = state.vault.items.length;
      if (after < before) {
        await persistVault('Auto-purge expired recycle items');
      }
    }

    // ---------- Settings modal ----------

    function openSettingsModal() {
      const days = (state.vault.settings && state.vault.settings.recycle_retention_days) || 7;
      els.retentionSelect.value = String(days);
      els.settingsModal.classList.remove('hidden');
    }

    function closeSettingsModal() {
      els.settingsModal.classList.add('hidden');
    }

    async function saveSettings() {
      const days = parseInt(els.retentionSelect.value, 10);
      if (!state.vault.settings) state.vault.settings = {};
      state.vault.settings.recycle_retention_days = days;
      closeSettingsModal();
      await persistVault('Update settings: retention=' + days + ' days');
      renderAll();
      showToast('Settings saved', 'success');
    }

    // ---------- Recycle Bin view toggle ----------

    function openRecycleBin() {
      state.view = 'recycle';
      els.emptyState.querySelector('.empty-icon').textContent = '📭';
      renderAll();
    }

    function backToVault() {
      state.view = 'vault';
      els.emptyState.querySelector('.empty-icon').textContent = '📭';
      els.emptyState.querySelector('p').textContent = 'No accounts yet';
      els.emptyState.querySelector('.empty-hint').textContent =
        'Tap "+ Add" to add your first account';
      renderAll();
    }

    // ---------- Expose (replace Part A stubs) ----------

    JV.openItemModal = openItemModal;
    JV.confirmDeleteItem = confirmDeleteItem;
    JV.renderRecycleBin = renderRecycleBin;
    JV.autoPurgeRecycled = autoPurgeRecycled;
    JV.openSettingsModal = openSettingsModal;

    // ---------- Event wiring (Part B) ----------

    if (els.modalClose) els.modalClose.innerHTML = SVG.close;
    els.modalClose.addEventListener('click', closeItemModal);
    els.itemCancel.addEventListener('click', closeItemModal);
    els.itemForm.addEventListener('submit', handleItemSubmit);

    els.genPasswordBtn.addEventListener('click', generateNewPassword);
    els.genPasswordBtn.innerHTML = SVG.key + ' Generate';
    els.itemPassword.addEventListener('input', updateStrengthIndicator);

    els.itemModal.addEventListener('click', (e) => {
      if (e.target === els.itemModal) closeItemModal();
    });
    els.confirmModal.addEventListener('click', (e) => {
      if (e.target === els.confirmModal) els.confirmModal.classList.add('hidden');
    });

    // Recycle button
    if (els.recycleBtn) {
      els.recycleBtn.innerHTML = SVG.recycle;
      els.recycleBtn.addEventListener('click', openRecycleBin);
    }

    // Back button
    if (els.backBtn) {
      els.backBtn.innerHTML = SVG.back;
      els.backBtn.addEventListener('click', backToVault);
    }

    // Settings button
    if (els.settingsBtn) {
      els.settingsBtn.innerHTML = SVG.settings;
      els.settingsBtn.addEventListener('click', openSettingsModal);
    }

    // Settings modal
    if (els.settingsClose) {
      els.settingsClose.innerHTML = SVG.close;
      els.settingsClose.addEventListener('click', closeSettingsModal);
    }
    if (els.settingsSave) {
      els.settingsSave.addEventListener('click', saveSettings);
    }
    if (els.settingsModal) {
      els.settingsModal.addEventListener('click', (e) => {
        if (e.target === els.settingsModal) closeSettingsModal();
      });
    }

    // Esc to close modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (els.itemModal && !els.itemModal.classList.contains('hidden')) closeItemModal();
        if (els.confirmModal && !els.confirmModal.classList.contains('hidden')) els.confirmModal.classList.add('hidden');
        if (els.settingsModal && !els.settingsModal.classList.contains('hidden')) closeSettingsModal();
      }
    });
  });

})();

// ============================================
// JULHAS VAULT — Part C: History API (Mobile Back), Auto-lock
// ============================================
(function () {
  'use strict';

  function whenReady(cb) {
    if (window.__JV) cb(window.__JV);
    else setTimeout(() => whenReady(cb), 10);
  }

  whenReady(function (JV) {
    const { state, els, lockVault, renderAll, showToast } = JV;

    // ---------- Mobile back button handling ----------
    // When user logs in, we push a dummy history entry so that the first
    // back press keeps them inside the vault. A second back press goes
    // back to the previous page (which locks the vault).

    let backGuardActive = false;
    let ignoreNextPopstate = false;

    function pushGuard() {
      if (backGuardActive) return;
      history.pushState({ jv: 'vault' }, '', location.href);
      backGuardActive = true;
    }

    function setupBackGuard() {
      // Called after successful login
      pushGuard();
    }

    window.addEventListener('popstate', function (ev) {
      if (ignoreNextPopstate) {
        ignoreNextPopstate = false;
        return;
      }

      // If we're inside the vault (logged in) and user pressed back:
      if (JulhasAuth && JulhasAuth.isUnlocked()) {
        // If a modal is open, close it first (handled by Part B's Esc listener)
        // Otherwise, keep them inside the vault by pushing guard again.
        if (backGuardActive) {
          // Second back: lock and go to login (don't re-push)
          backGuardActive = false;
          lockVault();
          // We don't call history.back() because we're already navigating away
        } else {
          // First back: stay in vault
          pushGuard();
        }
      }
    });

    // ---------- Auto-lock on app switch (not on mobile back) ----------

    const AUTO_LOCK_MS = 5 * 60 * 1000; // 5 minutes
    let hiddenAt = null;

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        hiddenAt = Date.now();
      } else {
        if (hiddenAt && (Date.now() - hiddenAt) > AUTO_LOCK_MS) {
          if (JulhasAuth && JulhasAuth.isUnlocked()) {
            lockVault();
            showToast('Vault locked due to inactivity', 'success');
          }
        }
        hiddenAt = null;
      }
    });

    // ---------- Cleanup on lock (called from Part A's lockVault via override) ----------

    // Wrap lockVault so that history guard is removed when locking manually
    const originalLockVault = lockVault;
    // Note: we can't easily reassign lockVault in Part A closure,
    // but we can patch the lock button behavior here.

    if (els.lockBtn) {
      els.lockBtn.addEventListener('click', () => {
        backGuardActive = false;
        // The original listener (Part A) already calls lockVault.
      }, { capture: true });
    }

    // Also patch: when a successful login happens, ensure guard is active.
    // Part A calls setupBackGuard() after login — that's already wired.

  });

})();
