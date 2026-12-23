# JULHAS VAULT - Encrypted Blob Structure (v1)

Public repo: julhas-vault
Blob path: vault/blob.json

## Blob JSON
{
  "format": "julhas-vault-blob",
  "version": 1,
  "owner": {
    "email_hash": "sha256-of-lowercased-email",
    "salt": "base64-32-byte-salt",
    "argon2": {"memorySize":65536,"iterations":3,"parallelism":1,"hashLength":32}
  },
  "payload": {"v":1,"iv":"base64-12-byte","ct":"base64-ciphertext"},
  "meta": {"created_at":"ISO-8601","updated_at":"ISO-8601","app_version":"0.1.0"}
}

## Decrypted payload
{
  "owner_email": "julhasff9@gmail.com",
  "items": [{"id":"uuid","category":"gmail","name":"","email":"","username":"","password":"","recovery_email":"","recovery_phone":"","backup_codes":[],"notes":"","status":"active","created_at":"","updated_at":""}],
  "categories": ["gmail","facebook","finance","other"],
  "settings": {"auto_lock_minutes": 5}
}

## Login flow
1. Enter email + master password
2. Fetch vault/blob.json
3. Verify sha256(email) == owner.email_hash
4. Derive key: Argon2id(masterPassword, salt, argon2 params)
5. Decrypt payload. Fail = wrong password
6. Check decrypted owner_email == entered email
7. Render vault

## Security
- Public repo safe: payload.ct is AES-256-GCM ciphertext
- Master password never leaves device
- Argon2id one-way, salt public is normal
- GCM auth tag prevents tampering
- Weak master password = only real risk
