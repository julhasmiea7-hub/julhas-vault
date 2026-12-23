// JULHAS VAULT — Crypto Module Tests
// Run: node test-crypto.js
// ⚠️ This is a DEVELOPMENT test file. Do NOT put real secrets here.

const hw = require('hash-wasm');
globalThis.hashwasm = hw;

const C = require('./src/crypto.js');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log('  ✅ ' + message);
    passed++;
  } else {
    console.error('  ❌ ' + message);
    failed++;
  }
}

async function assertThrows(fn, message) {
  try {
    await fn();
    console.error('  ❌ ' + message + ' (expected throw, but succeeded)');
    failed++;
  } catch (e) {
    console.log('  ✅ ' + message + ' (threw: ' + (e.message || 'error').slice(0, 60) + ')');
    passed++;
  }
}

async function main() {
  console.log('=== JULHAS VAULT Crypto Tests ===\n');

  // Test 1: generateSalt
  console.log('[1] generateSalt');
  const s1 = C.generateSalt();
  const s2 = C.generateSalt();
  assert(s1 instanceof Uint8Array && s1.length === 32, 'salt is 32 bytes');
  assert(C.toHex(s1) !== C.toHex(s2), 'two salts are different (random)');

  // Test 2: generateIV
  console.log('\n[2] generateIV');
  const iv1 = C.generateIV();
  const iv2 = C.generateIV();
  assert(iv1 instanceof Uint8Array && iv1.length === 12, 'IV is 12 bytes');
  assert(C.toHex(iv1) !== C.toHex(iv2), 'two IVs are different (random)');

  // Test 3: deriveKey (Argon2id — slow, only once or twice)
  console.log('\n[3] deriveKey (Argon2id — this takes a few seconds)');
  const password = 'correct-horse-battery-staple-2024';
  const salt = C.generateSalt();
  const t0 = Date.now();
  const key1 = await C.deriveKey(password, salt);
  const elapsed = Date.now() - t0;
  assert(key1 !== null && typeof key1 === 'object', 'key derived');
  console.log('     (Argon2id took ' + elapsed + ' ms with ' + C.ARGON2_PARAMS.memorySize + ' KB memory)');

  // Same password + same salt → same key (deterministic)
  const key1b = await C.deriveKey(password, salt);
  const ct1 = await C.encrypt(key1, 'test');
  const ct2 = await C.encrypt(key1b, 'test');
  // Decrypt with the other key to check they match
  const dec2 = await C.decrypt(key1, ct2);
  assert(dec2 === 'test', 'same password + salt → compatible key');

  // Different password → different key (decrypt fails)
  const keyWrong = await C.deriveKey(password + 'X', salt);
  await assertThrows(
    async () => C.decrypt(keyWrong, ct1),
    'wrong password cannot decrypt'
  );

  // Test 4: encrypt / decrypt round-trip
  console.log('\n[4] encrypt / decrypt round-trip');
  const samples = [
    'simple text',
    'বাংলা টেক্সট — unicode test 🎉',
    JSON.stringify({ user: 'julhas', pass: 'p@ss', notes: 'multi\nline' }),
    'x'.repeat(1000),
  ];
  for (const sample of samples) {
    const enc = await C.encrypt(key1, sample);
    const dec = await C.decrypt(key1, enc);
    assert(dec === sample, 'round-trip: ' + (sample.length > 30 ? sample.slice(0, 30) + '…' : sample));
  }

  // Test 5: AAD mismatch
  console.log('\n[5] AAD mismatch');
  const encWithAAD = await C.encrypt(key1, 'secret', 'item-123');
  const decOk = await C.decrypt(key1, encWithAAD, 'item-123');
  assert(decOk === 'secret', 'correct AAD → decrypt succeeds');
  await assertThrows(
    async () => C.decrypt(key1, encWithAAD, 'item-999'),
    'wrong AAD → decrypt fails'
  );
  await assertThrows(
    async () => C.decrypt(key1, encWithAAD),
    'missing AAD → decrypt fails'
  );

  // Test 6: tampered ciphertext
  console.log('\n[6] tampered ciphertext');
  const enc = await C.encrypt(key1, 'original message');
  const ctBytes = C.base64Decode(enc.ct);
  ctBytes[0] ^= 0xFF; // flip first byte
  const tampered = { ...enc, ct: C.base64Encode(ctBytes) };
  await assertThrows(
    async () => C.decrypt(key1, tampered),
    'tampered ciphertext → decrypt fails'
  );

  // Test 7: fresh IV per encryption
  console.log('\n[7] fresh IV per encryption');
  const e1 = await C.encrypt(key1, 'same text');
  const e2 = await C.encrypt(key1, 'same text');
  assert(e1.iv !== e2.iv, 'two encryptions use different IVs');
  assert(e1.ct !== e2.ct, 'two encryptions produce different ciphertexts');

  // Summary
  console.log('\n=== Summary ===');
  console.log('Passed: ' + passed);
  console.log('Failed: ' + failed);

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch(err => {
  console.error('FATAL:', err);
  process.exit(1);
});
