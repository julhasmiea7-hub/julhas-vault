# JULHAS VAULT
cd ~/julhas-vault && cat > README.md << 'README_EOF'
# 🔐 JULHAS VAULT

**A personal, client-side encrypted password manager.**

Owner: **JULHAS MIEA**
Live app: **https://julhasmiea7-hub.github.io/julhas-vault/**

---

## 📖 What is this?

JULHAS VAULT is a personal password manager built as a static web app and hosted on GitHub Pages. All encryption happens **in your browser**. Your master password never leaves your device, and the encrypted vault blob is stored in this public repository — safe because it is encrypted with **AES-256-GCM** using a key derived from your master password via **Argon2id**.

> ⚠️ **This is a personal project.** It is not a commercial product. Use at your own risk, and always keep an offline backup of your master password.

---

## ✨ Features

- 🔒 **Client-side encryption** — AES-256-GCM
- 🔑 **Argon2id key derivation** — 64 MB memory, 3 iterations
- 📧 **Email + Master Password login** — both must match
- ☁️ **Encrypted cloud backup** — stored in this GitHub repo
- 📱 **Android-first responsive UI** — dark glassmorphism theme
- 🗂️ **Categories** — Gmail, Facebook, Finance, Other
- 🔍 **Search & filter**
- 📋 **Copy to clipboard**
- 👁️ **Password visibility toggle**
- 🎲 **Password generator** (random + passphrase)
- 📊 **Strength estimator**
- ♻️ **Recycle Bin** — soft delete with 7/14 day retention
- 🔐 **Auto-lock** — after 5 minutes of app switch
- ↩️ **Mobile back-button handling** — doesn't lock you out accidentally
- 🧩 **Lucide-style SVG icons**
- 🚫 **No Google OAuth, no email reset, no public registration**

---

## 🛡️ Security Model

| Layer | Implementation |
|---|---|
| Key derivation | Argon2id (memorySize=65536, iterations=3, parallelism=1) |
| Encryption | AES-256-GCM (Web Crypto API) |
| Randomness | `crypto.getRandomValues()` — never `Math.random()` |
| IV | Fresh 12-byte IV per encryption |
| Salt | 32-byte random salt per vault |
| Auth check | Email hash + master password verification |
| Token handling | Never persisted (Option B) — required each session |

**What is stored in this repo:**
- Source code (HTML, CSS, JS)
- `vault/blob.json` — **encrypted** vault data (ciphertext only)

**What is NOT stored anywhere:**
- Master password (only in your head / on paper)
- GitHub token (only in your head / on paper)
- Plaintext credentials

**What an attacker can do:**
- Read the encrypted blob (useless without master password)
- Attempt offline brute-force (infeasible with a strong 16+ char master password)

**What an attacker cannot do:**
- Decrypt the vault without the master password
- Forge a valid blob (GCM authentication tag prevents tampering)
- Recover the master password (Argon2id is one-way)

---

## 🚀 How to Use

### 1. Open the app
