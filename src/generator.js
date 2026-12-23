// JULHAS VAULT — Password & Passphrase Generator
// Uses crypto.getRandomValues() — NEVER Math.random().
//
// ⚠️ SECURITY:
// - All randomness comes from Web Crypto API (CSPRNG).
// - Rejection sampling avoids modulo bias.

(function (global) {
  'use strict';

  const LOWER = 'abcdefghijklmnopqrstuvwxyz';
  const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const DIGITS = '0123456789';
  const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.<>?';

  // Compact wordlist (256 words) for passphrases.
  // 5 words -> ~10^12 combinations. Adequate for master password.
  const WORDS = [
    'apple','anchor','arrow','artist','autumn','banana','basket','battle','beacon','beauty',
    'bicycle','biscuit','blanket','blossom','bridge','brother','bubble','bucket','butter','button',
    'cactus','camera','candle','canyon','carpet','castle','celery','candle','cherry','chicken',
    'church','circle','clever','cloud','coffee','copper','corner','cotton','country','crystal',
    'danger','dragon','dream','drizzle','eagle','earth','echo','engine','evening','falcon',
    'fabric','family','famous','feather','field','finger','finish','flower','forest','freedom',
    'garden','giant','ginger','glacier','goblin','golden','guitar','hammer','harbor','harvest',
    'helmet','hidden','honey','horizon','hotel','hunter','island','jacket','jasmine','jelly',
    'jigsaw','journey','jungle','kettle','kitten','knight','ladder','lantern','laughter','legend',
    'lemon','letter','liberty','library','lizard','lobster','locket','lonely','lucky','lunar',
    'magnet','mango','marble','market','master','meadow','melody','memory','mermaid','midnight',
    'mirror','monkey','moonlight','morning','mountain','music','napkin','nature','needle','neon',
    'noodle','north','notebook','november','nutmeg','oasis','ocean','office','olive','orange',
    'orchard','orchid','origin','otter','paddle','palace','paper','parrot','pasture','peanut',
    'pebble','pelican','pencil','penguin','pepper','pirate','planet','plaza','pocket','polar',
    'potion','powder','prairie','prince','prism','pumpkin','puppet','purple','puzzle','python',
    'quartz','quill','rabbit','rainbow','ranger','record','ribbon','river','rocket','rosemary',
    'saddle','sailor','salad','salmon','sapphire','saturn','scarlet','school','science','scissors',
    'shadow','shelter','sheriff','shield','shuttle','signal','silver','simple','singer','sister',
    'sketch','slipper','smooth','snowman','socket','soldier','sonnet','south','sparkle','spider',
    'spiral','spirit','spring','squirrel','stable','stadium','stairs','statue','steam','stellar',
    'stomach','storm','stream','string','strong','student','studio','summer','sunset','super',
    'surfing','swallow','sweater','symbol','syrup','table','tiger','timber','tomato','tooth',
    'torch','tornado','tortoise','total','tower','tractor','travel','treasure','triangle','trophy',
    'tropic','trumpet','tunnel','turtle','twilight','umbrella','unicorn','universe','upper','valley',
    'velvet','vendor','village','violet','vision','visit','voice','voyage','waffle','wagon',
    'walnut','walrus','wander','warmth','watch','water','welcome','whale','wheat','whisper',
    'window','winter','wisdom','wizard','wonder','wooden','world','yellow','yogurt','zebra',
    'zephyr','zigzag','zipper','zombie'
  ];

  // ---------- CSPRNG helpers ----------

  function randomInt(max) {
    // Uniform random integer in [0, max) using rejection sampling.
    if (max <= 0 || max > 0xFFFFFFFF) throw new Error('max out of range');
    const limit = Math.floor(0xFFFFFFFF / max) * max;
    const buf = new Uint32Array(1);
    while (true) {
      global.crypto.getRandomValues(buf);
      if (buf[0] < limit) return buf[0] % max;
    }
  }

  function pick(str) {
    return str[randomInt(str.length)];
  }

  function shuffle(str) {
    const arr = str.split('');
    for (let i = arr.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.join('');
  }

  // ---------- Password generation ----------

  function generatePassword(opts) {
    const o = Object.assign({
      length: 20,
      lowercase: true,
      uppercase: true,
      digits: true,
      symbols: true,
    }, opts || {});

    if (o.length < 8 || o.length > 256) {
      throw new Error('Password length must be between 8 and 256');
    }

    let pool = '';
    let required = [];

    if (o.lowercase) { pool += LOWER; required.push(pick(LOWER)); }
    if (o.uppercase) { pool += UPPER; required.push(pick(UPPER)); }
    if (o.digits)    { pool += DIGITS; required.push(pick(DIGITS)); }
    if (o.symbols)   { pool += SYMBOLS; required.push(pick(SYMBOLS)); }

    if (pool.length === 0) {
      throw new Error('At least one character set must be enabled');
    }
    if (o.length < required.length) {
      throw new Error('Length too short for required character sets');
    }

    // Start with the required characters (one per enabled type)
    let pwd = required.join('');
    // Fill the rest randomly
    while (pwd.length < o.length) {
      pwd += pick(pool);
    }
    // Shuffle to avoid predictable positions
    return shuffle(pwd);
  }

  // ---------- Passphrase generation ----------

  function generatePassphrase(opts) {
    const o = Object.assign({
      words: 5,
      separator: '-',
      includeNumber: true,
      capitalize: false,
    }, opts || {});

    if (o.words < 3 || o.words > 12) {
      throw new Error('Passphrase must have 3-12 words');
    }

    const parts = [];
    for (let i = 0; i < o.words; i++) {
      let w = WORDS[randomInt(WORDS.length)];
      if (o.capitalize) w = w.charAt(0).toUpperCase() + w.slice(1);
      parts.push(w);
    }
    let phrase = parts.join(o.separator);
    if (o.includeNumber) {
      phrase += o.separator + String(randomInt(100)).padStart(2, '0');
    }
    return phrase;
  }

  // ---------- Strength estimate (rough) ----------

  function estimateStrength(password) {
    if (!password || typeof password !== 'string') return { score: 0, label: 'empty' };

    let pool = 0;
    if (/[a-z]/.test(password)) pool += 26;
    if (/[A-Z]/.test(password)) pool += 26;
    if (/[0-9]/.test(password)) pool += 10;
    if (/[^A-Za-z0-9]/.test(password)) pool += 33;

    const entropyBits = password.length * Math.log2(pool || 1);

    let label;
    if (entropyBits < 40) label = 'weak';
    else if (entropyBits < 60) label = 'fair';
    else if (entropyBits < 80) label = 'strong';
    else label = 'very strong';

    return {
      score: Math.round(entropyBits),
      label: label,
      entropyBits: Math.round(entropyBits),
    };
  }

  // ---------- Exports ----------

  const api = {
    generatePassword,
    generatePassphrase,
    estimateStrength,
    _WORDS_COUNT: WORDS.length,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    global.JulhasGenerator = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
