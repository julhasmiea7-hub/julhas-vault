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

### 2. Create a GitHub Fine-grained Token

Go to: GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → **Generate new token**

| Setting | Value |
|---|---|
| Token name | `julhas-vault-app` |
| Expiration | 90 days (recommended) |
| Repository access | **Only select repositories** → `julhas-vault` |
| Permissions → Repository permissions → Contents | **Read and write** |
| All other permissions | No access |

**Save the token securely.** It won't be shown again. It is **never saved** by the app — you will type it each session.

### 3. First login

- **Email:** your email
- **Master Password:** 16+ characters (choose a strong passphrase, e.g. `blue-river-mountain-cat-89`)
- **GitHub Token:** the token you created

A new vault will be created automatically if none exists.

### 4. Add accounts

- Tap **+ Add**
- Fill in details (name, category, email, password, recovery info, notes)
- Use **Generate** for strong passwords
- Tap **Save**

### 5. Delete accounts (Recycle Bin)

- Delete moves items to **Recycle Bin** (default 7 days, configurable to 14 in Settings)
- Restore anytime, or **Delete Permanently**
- Expired items are auto-purged on next login

---

## 🧭 Project Structure

---

## 🧪 Development (Termux / Node.js)

### Prerequisites

- Android + Termux
- `git`
- `node` (v18+)
- `npm`

### Install

```bash
pkg install git nodejs -y
git clone git@github.com:julhasmiea7-hub/julhas-vault.git
cd julhas-vault
npm install
