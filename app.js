(function () {
'use strict';
const WORDS = window.WORDS, SOUNDS = window.SOUNDS, LETTERS = window.LETTERS;
const app = document.getElementById('app');
const byWord = Object.fromEntries(WORDS.map(w => [w.w, w]));
const DAY = 864e5;
const REST_DAYS = [0, 1, 2, 4, 7, 14];           // days before a word comes back, by growth stage
const STAGES = ['Not planted yet', 'Sprout', 'Leaves', 'Bud', 'Flower', 'Full bloom'];
const DEFAULTS = { font: 'andika', size: 'normal', space: 'normal', tint: 'cream', voice: true, effects: true,
  buzz: true, move: true, round: 'full', visit: 3, speed: 0.8,
  pup: true, shadows: 'new', path: 'normal', cheer: true };

// Inside a preview frame the browser blocks printing, the microphone and sharing, so those buttons are hidden.
const FRAMED = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

/* ---------- small helpers ---------- */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const k in props || {}) {
    const v = props[k];
    if (v === false || v == null) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}
function s(tag, attrs, ...kids) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attrs || {}) el.setAttribute(k, attrs[k]);
  el.append(...kids);
  return el;
}
const ICON = {
  ear: 'M11 5 6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12', home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z',
  next: 'M5 12h14M13 6l6 6-6 6', cog: 'M4 7h9M17 7h3M4 17h3M11 17h9M13 4v6M9 14v6', people: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2 20c0-4 2-6 6-6s6 2 6 6M16 11a3 3 0 1 0 0-6M17 14c3 0 5 2 5 6',
  mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3M6 11a6 6 0 0 0 12 0M12 17v4', back: 'M19 12H5M11 6l-6 6 6 6', print: 'M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z', play: 'M7 4l12 8-12 8z', bin: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13'
};
const icon = n => s('svg', { class: 'ic', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: ICON[n] }));
const btn = (label, onclick, cls, ic) => h('button', { class: 'btn ' + (cls || ''), type: 'button', onclick }, ic && icon(ic), label);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- saved data (this device only) ---------- */
let data = { players: [], now: null };
try { data = JSON.parse(localStorage.getItem('word-garden')) || data; } catch (e) {}
const save = () => { try { localStorage.setItem('word-garden', JSON.stringify(data)); } catch (e) {} };
const player = () => data.players.find(p => p.id === data.now);
const set = () => { const o = Object.assign({}, DEFAULTS, player() && player().set); if (o.speed > 0.8) o.speed = 0.8; return o; };
function addPlayer(name) {
  const p = { id: Date.now().toString(36), name, set: {}, words: {} };
  data.players.push(p); data.now = p.id; save();
}
const grown = w => (player().words[w] || {}).stage || 0;
function applyLook() {
  const o = set(), d = document.documentElement.dataset;
  d.font = o.font; d.size = o.size; d.space = o.space; d.tint = o.tint; d.move = o.move ? 'on' : 'off';
}

/* ---------- recordings made by a grown-up (IndexedDB, this device only) ---------- */
const clips = new Map();
const db = new Promise(ok => {
  try {
    const r = indexedDB.open('word-garden', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('clips');
    r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
  } catch (e) { ok(null); }
});
const clipsReady = db.then(d => d && new Promise(ok => {
  const c = d.transaction('clips').objectStore('clips').openCursor();
  c.onsuccess = () => { const x = c.result; if (!x) return ok(); clips.set(x.key, x.value); x.continue(); };
  c.onerror = () => ok();
}));
async function keepClip(key, blob) {
  if (blob) clips.set(key, blob); else clips.delete(key);
  const d = await db; if (!d) return false;
  return new Promise(ok => {
    const t = d.transaction('clips', 'readwrite'), st = t.objectStore('clips');
    if (blob) st.put(blob, key); else st.delete(key);
    t.oncomplete = () => ok(true); t.onerror = t.onabort = () => ok(false);
  });
}

/* ---------- sound: only ever one thing at a time ---------- */
// voice/voice.mp3 holds every spoken clip end to end; window.VOICE says where each one is.
let playing = null, turn = 0, ac = null;
const packed = fetch('voice/voice.mp3').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
const decoded = new Map();
function audio() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
  return ac;
}
// Tablets only allow sound after a touch, so wake it on every tap.
['pointerdown', 'pointerup', 'keydown'].forEach(n => window.addEventListener(n, () => { try { audio(); } catch (e) {} }, true));
function hush() {
  turn++;
  if (playing) { const stop = playing; playing = null; stop(); }
  if (window.speechSynthesis) speechSynthesis.cancel();
}
function playBuffer(buf) {
  return new Promise(ok => {
    const n = audio().createBufferSource(); n.buffer = buf; n.connect(ac.destination);
    const t = setTimeout(end, buf.duration * 1000 + 800); let over = false;
    function end() { if (over) return; over = true; clearTimeout(t); try { n.stop(); } catch (e) {} ok(true); }
    n.onended = end; playing = end; n.start();
  });
}
function playBlob(blob) {
  return new Promise(ok => {
    const url = URL.createObjectURL(blob), a = new Audio(url);
    const end = () => { a.pause(); URL.revokeObjectURL(url); ok(); };
    playing = end; a.onended = a.onerror = end; a.play().catch(end);
  });
}
async function clipBuffer(key) {
  const at = (set().speed < 0.8 && window.VOICE[key + '~']) || window.VOICE[key];
  if (!at) return null;
  if (!decoded.has(at)) {
    const all = await packed; if (!all) return null;
    try { decoded.set(at, await audio().decodeAudioData(all.slice(at[0], at[0] + at[1]))); } catch (e) { return null; }
  }
  return decoded.get(at);
}
function bestVoice() {
  const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
  const has = l => vs.find(v => v.lang.replace('_', '-').toLowerCase().startsWith(l));
  return has('en-au') || has('en-nz') || has('en-gb') || has('en');
}
function speak(text) {
  return new Promise(ok => {
    if (!window.speechSynthesis) return ok();
    const u = new SpeechSynthesisUtterance(text), v = bestVoice();
    if (v) u.voice = v;
    u.lang = v ? v.lang : 'en-AU'; u.rate = set().speed;
    const t = setTimeout(ok, 1500 + text.length * 160);
    u.onend = u.onerror = () => { clearTimeout(t); ok(); };
    speechSynthesis.speak(u);
  });
}
// Order: a grown-up's recording, then the built-in voice, then the device's voice.
async function hear(...items) {
  hush(); const mine = turn;
  if (!set().voice) return;
  await wait(60);
  for (const it of items.filter(Boolean)) {
    if (mine !== turn) return;
    if (it.pause) { await wait(it.pause); continue; }
    if (clips.has(it.clip)) await playBlob(clips.get(it.clip));
    else {
      const buf = await clipBuffer(it.clip); if (mine !== turn) return;
      if (buf) await playBuffer(buf); else await speak(it.text);
    }
    if (mine === turn) await wait(250);
  }
}
const aWord = w => ({ clip: 'word:' + w.w, text: w.speak || w.w });
const aSound = id => ({ clip: 'sound:' + id, text: 'like in the word ' + SOUNDS[id].key });
const aSentence = w => ({ clip: 'sent:' + w.w, text: w.sentence.replace(/[\[\]]/g, '') });
const aSay = id => ({ clip: 'say:' + id, text: window.PHRASES[id] });
// Kind words about what the child did. Turned off with "Cheering on".
let cheers = 0;
const praise = (...ids) => { const id = ids[cheers++ % ids.length]; return { text: window.PHRASES[id], say: set().cheer && [{ pause: 450 }, aSay(id)] || [] }; };
function tone(freqs, len) {
  if (!set().effects) return;
  try {
    audio();
    freqs.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.13;
      o.type = 'sine'; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.05);
    });
  } catch (e) {}
}
const chime = () => tone([392, 523], 0.45);
const buzz = ms => { if (set().buzz && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} };

/* ---------- screens ---------- */
let cleanup = null;
function show(...kids) {
  hush(); if (cleanup) { cleanup(); cleanup = null; }
  app.replaceChildren(...kids.flat().filter(Boolean)); window.scrollTo(0, 0);
  const t = app.querySelector('[tabindex="-1"]'); if (t) t.focus({ preventScroll: true });
}
const title = t => h('h1', { tabindex: '-1' }, t);

function plant(i, stage) {
  const hue = ['#d8643f', '#8a5cc0', '#d99a1c', '#c74a78', '#3f7fc0'][i % 5], stem = '#3f7d4e', g = s('g');
  const add = (t, a) => g.append(s(t, a));
  add('ellipse', { cx: 50, cy: 97, rx: 36, ry: 9, fill: '#7c5a3c' });
  if (stage === 0) add('ellipse', { cx: 50, cy: 91, rx: 5, ry: 3.5, fill: '#e6cf9f' });
  const top = [0, 72, 56, 42, 34, 30][stage];
  if (stage) {
    add('path', { d: `M50 94 Q${i % 2 ? 46 : 54} ${(94 + top) / 2} 50 ${top}`, stroke: stem, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' });
    const leaf = (y, d, z) => add('path', { d: `M50 ${y} q${12 * d * z} ${-13 * z} ${24 * d * z} ${-5 * z} q${-9 * d * z} ${13 * z} ${-24 * d * z} ${5 * z}`, fill: stem });
    if (stage === 1) { leaf(top + 2, 1, .7); leaf(top + 2, -1, .7); }
    if (stage > 1) { leaf(82, 1, 1); leaf(76, -1, 1); }
    if (stage > 2) leaf(64, 1, .8);
    if (stage === 2) leaf(top + 3, 1, .6), leaf(top + 3, -1, .6);
    if (stage === 3) add('ellipse', { cx: 50, cy: top - 4, rx: 7, ry: 10, fill: hue });
    if (stage > 3) {
      const n = 5 + i % 4, r = stage === 5 ? 13 : 10;
      for (let k = 0; k < n; k++) add('ellipse', { cx: 50, cy: top - r, rx: r * .62, ry: r, fill: hue, transform: `rotate(${360 / n * k} 50 ${top})` });
      add('circle', { cx: 50, cy: top, r: r * .5, fill: '#f6d873' });
    }
    if (stage === 5) {
      add('ellipse', { cx: 83, cy: 18, rx: 6, ry: 4.4, fill: '#e2b32f' });
      add('path', { d: 'M82 14v8M85.500 14.500v7', stroke: '#33291c', 'stroke-width': 1.7 });
      add('ellipse', { cx: 82, cy: 12, rx: 3, ry: 4.4, fill: '#ffffff', stroke: '#8a9490', 'stroke-width': .8 });
    }
  }
  return s('svg', { viewBox: '0 0 100 106', 'aria-hidden': 'true' }, g);
}

function home() {
  applyLook();
  if (!player()) return players();
  const p = player(), count = WORDS.filter(w => grown(w.w) > 0).length, beds = [];
  for (let b = 0; b < WORDS.length; b += 5) {
    beds.push(h('div', { class: 'bed' }, WORDS.slice(b, b + 5).map((w, i) =>
      h('button', { class: 'plot', type: 'button', 'aria-label': `${w.w}. ${STAGES[grown(w.w)]}`, onclick: () => wordPage(w) },
        plant(b + i, grown(w.w)), h('span', {}, w.w)))));
  }
  show(
    h('div', { class: 'top' }, btn(p.name, players, 'quiet', 'people'),
      h('div', { class: 'row' }, btn('My settings', settings, 'quiet', 'cog'), btn('Grown-ups', gate, 'quiet'))),
    h('div', { class: 'hello' }, h('div', {}, title(p.name + '’s word garden'),
      h('p', {}, count ? `${count} of ${WORDS.length} words are growing.` : 'Learn a word to grow a plant.')),
      h('div', { class: 'row' }, set().pup && window.pupSvg(), btn('Play', startVisit, 'go', 'play'))),
    beds);
}

function players() {
  const input = h('input', { type: 'text', id: 'nick', maxlength: 14, autocomplete: 'off', 'aria-describedby': 'nickerr' });
  const err = h('p', { id: 'nickerr', 'aria-live': 'polite' });
  const form = h('form', { onsubmit: e => {
    e.preventDefault(); const n = input.value.trim();
    if (!n) { err.textContent = 'Type a nickname first.'; input.focus(); return; }
    addPlayer(n); home(); hear(aSay('hello'));
  } }, h('label', { for: 'nick' }, h('b', {}, data.players.length ? 'New garden' : 'What is your nickname?')),
    h('div', { class: 'row' }, input, h('button', { class: 'btn go', type: 'submit' }, 'Start')), err,
    h('p', { class: 'note' }, 'Use a nickname, not a full name. It stays on this device.'));
  show(h('div', { class: 'top' }), title('Word Garden'),
    h('div', { class: 'panel' }, data.players.length > 0 && h('div', {}, h('p', {}, 'Who is playing?'), h('div', { class: 'row' },
      data.players.map(p => btn(p.name, () => { data.now = p.id; save(); home(); hear(aSay('hello')); }, '', 'people')))), form));
}

/* ---------- choosing words ---------- */
function pickWord(used) {
  const now = Date.now(), st = player().words, free = WORDS.filter(w => !used.includes(w.w));
  const due = free.filter(w => st[w.w] && st[w.w].due <= now).sort((a, b) => st[a.w].stage - st[b.w].stage || st[a.w].due - st[b.w].due);
  const fresh = free.filter(w => !st[w.w]);
  const learning = WORDS.filter(w => st[w.w] && st[w.w].stage < 3).length;
  const freshNow = used.filter(w => st[w] && st[w].first && now - st[w].first < DAY / 2).length;
  if (due.length && (due.length > 2 || learning >= 5 || freshNow || !fresh.length)) return due[0];
  if (fresh.length && learning < 5) return fresh[0];
  if (due.length) return due[0];
  // Nothing due and enough new words on the go: practise the one coming up soonest.
  return free.filter(w => st[w.w]).sort((a, b) => st[a.w].due - st[b.w].due)[0] || fresh[0];
}
const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function finishWord(w, misses, skipped) {
  const st = player().words, now = Date.now(), r = st[w.w] || { stage: 0, first: now };
  const early = r.stage > 0 && r.due > now;
  r.seen = (r.seen || 0) + 1; r.missed = misses; r.skip = skipped;
  const p = player(), today = dayKey(now); p.days = p.days || {}; p.days[today] = (p.days[today] || 0) + 1;
  if (!r.stage) r.stage = 1;
  else if (!misses && !skipped && !early) r.stage = Math.min(5, r.stage + 1);
  // Missed words come back straight away. Growing plants never shrink.
  if (misses || skipped) r.due = now; else if (!early) r.due = now + REST_DAYS[r.stage] * DAY - 4 * 36e5;
  st[w.w] = r; save();
}

/* ---------- the round ---------- */
const STEPS = { meet: ['Meet', meet], trace: ['Trace', trace], build: ['Build', build], find: ['Find', find], use: ['Use', use] };
let visit = null;
function startVisit() { visit = { used: [], total: set().visit }; nextWord(); }
function nextWord() { const w = pickWord(visit.used); visit.used.push(w.w); playWord(w); }
function playWord(w) {
  const names = set().round === 'short' ? ['meet', 'build', 'find'] : Object.keys(STEPS);
  const g = { w, names, at: 0, misses: 0, skipped: 0 };
  step(g);
}
function step(g) {
  if (g.at >= g.names.length) return wordDone(g);
  const [, run] = STEPS[g.names[g.at]];
  const stage = h('div', { class: 'stage' }), say = h('p', { class: 'say', 'aria-live': 'polite' });
  const next = btn('Next', () => { g.at++; step(g); }, 'go', 'next');
  const skip = btn('Skip', () => { g.skipped++; g.at++; step(g); }, 'quiet');
  next.hidden = true; next.style.display = 'none';
  const ctx = { g, w: g.w, stage, tell: t => { say.textContent = t; },
    done: t => { say.textContent = t || ''; next.hidden = false; next.style.display = ''; skip.style.visibility = 'hidden'; next.focus({ preventScroll: true }); },
    miss: () => { g.misses++; const p = praise('again1', 'again2'); say.textContent = p.text; hear(...p.say.slice(1), aWord(g.w)); } };
  show(h('div', { class: 'top' }, btn('Garden', home, 'quiet', 'home'),
      visit && h('span', {}, `Word ${visit.used.length} of ${visit.total}`)),
    h('ol', { class: 'strip', 'aria-label': 'Steps' }, g.names.map((n, i) =>
      h('li', { class: i < g.at ? 'done' : i === g.at ? 'now' : '', 'aria-current': i === g.at && 'step' }, STEPS[n][0]))),
    stage, say, h('div', { class: 'foot' }, skip, next));
  run(ctx);
}
const ask = (text, ...more) => h('h2', { class: 'ask', tabindex: '-1' }, text, ...more);
const replay = (w, label) => btn(label || 'Hear it', () => hear(aWord(w)), '', 'ear');
const put = (ctx, ...kids) => { ctx.stage.append(...kids); const t = ctx.stage.querySelector('[tabindex="-1"]'); if (t) t.focus({ preventScroll: true }); };

function keyWord(id) {
  const k = SOUNDS[id], i = k.key.indexOf(k.mark);
  return h('span', {}, 'like in ', k.key.slice(0, i), h('b', {}, k.mark), k.key.slice(i + k.mark.length));
}
function colourWord(w) { return w.parts.map(([g, , odd]) => odd ? h('span', { class: 'odd' }, g) : g); }

function meet(ctx) {
  const { w } = ctx, tip = h('p', { class: 'ask', 'aria-live': 'polite' }), tapped = new Set(); let cheered = false;
  tip.append(w.parts.length > 1 ? 'Tap each piece.' : 'Tap the piece.');
  const pieces = h('div', { class: 'row mid' }, w.parts.map(([g, id, odd], i) => h('div', { class: 'piece' },
    h('button', { class: 'tile' + (odd ? ' oddt' : ''), type: 'button', 'aria-label': `${g}, like in ${SOUNDS[id].key}${odd ? ', tricky part' : ''}`, onclick: () => {
      tip.replaceChildren(h('b', {}, g), keyWord(id)); hear(aSound(id));
      tapped.add(i); if (tapped.size === w.parts.length && !cheered) { cheered = true; const p = praise('meet1', 'meet2'); ctx.done(p.text); hear(aSound(id), aWord(w), ...p.say); }
    } }, g), h('small', {}, odd ? 'tricky' : ''))));
  put(ctx, h('h2', { class: 'big', tabindex: '-1' }, colourWord(w)),
    h('div', { class: 'row mid' }, replay(w), btn('Sentence', () => hear(aSentence(w)), '', 'ear')), pieces, tip);
  hear(aSay('meet'), aWord(w), { pause: 300 }, aSay('tap'));
}

/* tracing */
function wordSvg(text, cls) {
  let x = 14; const strokes = [], svg = s('svg', { class: cls, role: 'img', 'aria-label': 'The word ' + text + ' to trace' });
  for (const ch of text) {
    const L = LETTERS[ch], g = s('g', { transform: `translate(${x} 0)` });
    L.s.forEach(d => { g.append(s('path', { d, class: 'bed-line' }), s('path', { d, class: 'dots' })); strokes.push({ d, x, g }); });
    svg.append(g); x += L.w + 14;
  }
  const W = Math.max(x, 190), off = (W - x) / 2;
  svg.setAttribute('viewBox', `${-off} -6 ${W} 158`);
  return { svg, strokes };
}
function trace(ctx) {
  const { w } = ctx, { svg, strokes } = wordSvg(w.w, 'trace');
  const dot = s('g', { class: 'start' }, s('circle', { r: 8 }), s('path', { d: 'M-2.500 -4L3.500 0L-2.500 4' }));
  svg.classList.toggle('wide', set().path === 'wide'); let n = 0, at = 0, ink, last = null, auto = false;
  svg.append(dot);
  put(ctx, ask('Trace the word.', replay(w)), svg, btn('Trace it for me', async e => {
    if (auto || n >= strokes.length) return;
    auto = true; e.target.disabled = true;
    while (n < strokes.length && svg.isConnected) {
      if (set().move) { while (at < ink.len && svg.isConnected) { at = Math.min(ink.len, at + 4); draw(); await wait(16); } }
      if (svg.isConnected) endStroke();
    }
  }, 'quiet'));
  function begin() {
    const st = strokes[n], p = s('path', { d: st.d, class: 'ink' });
    st.g.append(p); const len = p.getTotalLength(); ink = { p, len, x: st.x }; at = 0;
    p.style.strokeDasharray = `0 ${len + 40}`; if (len > 3) p.style.opacity = 0; draw();
  }
  function draw() {
    const q = ink.p.getPointAtLength(at); const a = Math.min(at, Math.max(0, ink.len - 6)), q1 = ink.p.getPointAtLength(a), q2 = ink.p.getPointAtLength(Math.min(ink.len, a + 6));
    dot.setAttribute('transform', `translate(${q.x + ink.x} ${q.y}) rotate(${Math.atan2(q2.y - q1.y, q2.x - q1.x) * 180 / Math.PI})`);
    if (at > 0) { ink.p.style.opacity = 1; ink.p.style.strokeDasharray = `${at} ${ink.len + 40}`; } else ink.p.style.opacity = 0;
  }
  function endStroke() {
    ink.p.style.opacity = 1; ink.p.style.strokeDasharray = 'none'; buzz(25); n++;
    if (n < strokes.length) return begin();
    dot.remove(); chime(); const p = auto ? { text: window.PHRASES.trace0, say: [{ pause: 450 }, aSay('trace0')] } : praise('trace1', 'trace2'); ctx.done(p.text); hear(...p.say, aWord(w));
  }
  function reach(pt) {
    const m = svg.getScreenCTM(), tol = set().path === 'wide' ? Math.max(24, 38 / m.a) : Math.max(17, 27 / m.a); let best = -1;
    for (let l = at; l <= Math.min(ink.len, at + 26); l += 2) {
      const q = ink.p.getPointAtLength(l);
      if (Math.hypot(q.x + ink.x - pt.x, q.y - pt.y) < tol) best = l;
    }
    if (best < 0) return;
    if (best > at) { at = best; draw(); }
    if (ink.len - at < 7) { endStroke(); last = null; return true; }
  }
  const spot = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  let down = false;
  svg.addEventListener('pointerdown', e => { if (auto || n >= strokes.length) return; down = true; try { svg.setPointerCapture(e.pointerId); } catch (x) {} last = spot(e); if (reach(last)) down = false; });
  svg.addEventListener('pointermove', e => {
    if (!down || auto || n >= strokes.length) return;
    const p = spot(e), from = last || p, k = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / 5));
    last = p;
    for (let i = 1; i <= k; i++) if (reach({ x: from.x + (p.x - from.x) * i / k, y: from.y + (p.y - from.y) * i / k })) { down = false; break; }
  });
  ['pointerup', 'pointercancel'].forEach(t => svg.addEventListener(t, () => { down = false; }));
  begin(); ctx.tell('Start at the purple dot. You can lift your finger.'); hear(aSay('trace'), aWord(w));
}

function build(ctx) {
  const { w } = ctx; let n = 0;
  const o = set().shadows, shadow = o === 'on' || (o === 'new' && grown(w.w) < 2);
  const ghost = g => h('span', { class: 'ghost', 'aria-hidden': 'true' }, g);
  const slots = w.parts.map(([g]) => h('span', { class: 'slot', role: 'img', 'aria-label': 'empty space' }, shadow && ghost(g)));
  let tiles = w.parts.map(([g, id]) => ({ g, id }));
  if (tiles.length === 1) {
    const others = shuffle(['o', 'my', 'th', 'is'].filter(x => x !== w.w)).slice(0, 2);
    tiles = tiles.concat(others.map(g => ({ g })));
  }
  let order = shuffle(tiles);
  if (order.length > 1 && w.parts.length > 1) while (order.every((t, i) => t === tiles[i])) order = shuffle(tiles);
  const tray = h('div', { class: 'row mid' }), slotRow = h('div', { class: 'row mid' }, slots);
  function choose(t, el) {
    if (n >= w.parts.length) return;
    if (t.g !== w.parts[n][0]) {
      ctx.miss();
      const right = [...tray.children].find(x => x.textContent === w.parts[n][0]);
      if (right) right.classList.add('hint');
      if (o !== 'off' && !slots[n].firstChild) slots[n].append(ghost(w.parts[n][0]));
      return;
    }
    slots[n].textContent = t.g; slots[n].classList.add('full'); slots[n].setAttribute('aria-label', t.g);
    el.remove(); buzz(15); const id = w.parts[n][1]; n++;
    [...tray.children].forEach(x => x.classList.remove('hint'));
    if (n === w.parts.length) { tray.replaceChildren(); chime(); const p = praise('build1', 'build2'); ctx.done(p.text); hear({ pause: 450 }, aSound(id), aWord(w), ...p.say); }
    else { ctx.tell(''); hear(aSound(id)); const f = tray.querySelector('button'); if (f) f.focus({ preventScroll: true }); }
  }
  order.forEach(t => {
    const el = h('button', { class: 'tile', type: 'button' }, t.g); let sx, sy, moved = false, held = false;
    el.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; held = true; moved = false; el.classList.remove('back'); el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => {
      if (!held) return; const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 12) return;
      moved = true; el.classList.add('drag'); el.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    const drop = e => {
      if (!held) return; held = false; if (!moved) return;
      el.classList.add('back'); el.style.transform = ''; el.classList.remove('drag');
      const r = slotRow.getBoundingClientRect(), pad = 30;
      if (e.type === 'pointerup' && e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad) choose(t, el);
    };
    el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
    el.addEventListener('click', e => { if (moved && e.detail) { moved = false; return; } choose(t, el); });
    tray.append(el);
  });
  put(ctx, ask('Build the word.', replay(w)), slotRow, tray);
  hear(aSay('build'), aWord(w));
}

function lookalikes(w) {
  const like = o => [...o].filter(c => w.w.includes(c)).length / Math.max(o.length, w.w.length);
  const rest = shuffle(WORDS.filter(o => o !== w).map(o => o.w)).sort((a, b) => like(b) - like(a));
  // First meeting: very different words. Later on: words that look alike.
  const pool = grown(w.w) < 2 ? rest.slice(-10) : rest.slice(0, 5);
  return shuffle(pool).slice(0, 2);
}
function choices(ctx, list, right) {
  let over = false;
  const row = h('div', { class: 'row mid' }, shuffle(list).map(x => h('button', { class: 'choice', type: 'button', onclick: e => {
    if (over) return;
    if (x !== ctx.w.w) { ctx.miss(); e.currentTarget.classList.add('gone'); const f = [...row.children].find(b => !b.classList.contains('gone')); f.focus({ preventScroll: true }); return; }
    over = true; [...row.children].forEach(b => { if (b !== e.currentTarget) b.classList.add('gone'); });
    e.currentTarget.classList.add('yes'); buzz(15); chime(); right();
  } }, x)));
  return row;
}
function find(ctx) {
  const { w } = ctx;
  put(ctx, ask('Listen. Find the word.', replay(w, 'Hear it again')),
    !set().voice && h('p', {}, 'Find: ', h('b', {}, w.w)) || '',
    choices(ctx, [w.w, ...lookalikes(w)], () => { const p = praise('find1', 'find2'); ctx.done(p.text); hear(...p.say, aWord(w)); }));
  hear(aSay('find'), aWord(w));
}
function use(ctx) {
  const { w } = ctx, m = w.sentence.match(/^(.*)\[(.+)\](.*)$/), gap = h('span', { class: 'gap', 'aria-label': 'missing word' }, '\u00a0');
  put(ctx, h('div', { class: 'pic', 'aria-hidden': 'true' }, w.pic), h('h2', { class: 'sent', tabindex: '-1' }, m[1], gap, m[3]),
    btn('Hear it', () => hear(aSentence(w)), '', 'ear'),
    choices(ctx, [w.w, w.not], () => { gap.textContent = w.w; gap.classList.add('full'); gap.removeAttribute('aria-label'); const p = praise('use1', 'use2'); ctx.done(p.text); hear(...p.say, aSentence(w)); }));
  ctx.tell('Which word fits?'); hear(aSay('use'), aSentence(w));
}

function wordDone(g) {
  const w = g.w, i = WORDS.indexOf(w), before = grown(w.w);
  finishWord(w, g.misses, g.skipped);
  const now = grown(w.w), p = plant(i, now); p.setAttribute('class', 'done-plant' + (now > before ? ' grow' : ''));
  const more = visit && visit.used.length < visit.total;
  const p2 = now > before ? praise('grew1', 'grew2') : g.misses ? praise('kept') : praise('practised');
  const trick = set().pup && window.TRICKS[(player().words[w.w].seen + i) % window.TRICKS.length];
  show(h('div', { class: 'top' }), h('div', { class: 'stage' }, h('div', { class: 'row mid' }, p, trick && window.pupSvg(trick.id)), title(now > before ? `Your “${w.w}” plant grew.` : `You practised “${w.w}”.`),
    h('p', {}, p2.text), trick && h('p', {}, set().move ? trick.text : 'Ollie is proud of you!'),
    h('div', { class: 'row mid' }, more ? btn('Next word', nextWord, 'go', 'next') : btn('Finish', home, 'go', 'home')),
    h('p', {}, more ? `${visit.total - visit.used.length} more to go.` : 'All done for now.'),
    h('div', { class: 'row mid' }, extras(w), more && btn('Stop here', home, 'quiet', 'home'))));
  hear(...p2.say, !more && visit && set().cheer && aSay('finish'));
}

/* ---------- extra ways to practise ---------- */
function extras(w) {
  return [!FRAMED && btn('Say it', () => sayIt(w)), btn('Beat it', () => beatIt(w)), btn('Move it', () => moveIt(w))];
}
function wordPage(w) {
  const i = WORDS.indexOf(w), p = plant(i, grown(w.w)); p.style.width = '130px';
  visit = null;
  show(h('div', { class: 'top' }, btn('Garden', home, 'quiet', 'home')), h('div', { class: 'stage' }, p,
    h('h1', { class: 'big', tabindex: '-1' }, w.w), h('p', {}, STAGES[grown(w.w)]),
    h('div', { class: 'row mid' }, replay(w), btn('Play this word', () => playWord(w), 'go', 'play')),
    h('div', { class: 'row mid' }, extras(w), !FRAMED && btn('Make it', () => printCards([w]), '', 'print'))));
}
function extraScreen(w, name, ...kids) {
  // Coming from a visit, go back to it; otherwise back to the word.
  const back = visit ? () => (visit.used.length < visit.total ? nextWord() : home()) : () => wordPage(w);
  show(h('div', { class: 'top' }, btn('Garden', home, 'quiet', 'home')), h('div', { class: 'stage' }, title(name), kids),
    h('div', { class: 'foot' }, h('span'), btn('Done', back, 'go', 'next')));
}
function beatIt(w) {
  let n = 0; const beats = w.parts.map(([g]) => h('span', { 'data-g': g }));
  const msg = h('p', { class: 'say', 'aria-live': 'polite' }, 'Hit the drum once for each sound.');
  extraScreen(w, w.w, replay(w), h('div', { class: 'beats' }, beats), h('button', { class: 'drum', type: 'button', onclick: () => {
    if (n >= beats.length) { n = 0; beats.forEach(b => { b.className = ''; b.textContent = ''; }); }
    tone([150], 0.3); buzz(30); beats[n].textContent = beats[n].dataset.g; beats[n].className = 'on'; n++;
    msg.textContent = n === beats.length ? `${n} ${n === 1 ? 'sound' : 'sounds'}. Hit again to start over.` : 'Next sound.';
  } }, 'Tap'), msg);
}
function moveIt(w) {
  const list = Object.keys(window.PHRASES).filter(k => k.startsWith('move'));
  let i = Math.random() * list.length | 0; const p = h('p', { class: 'sent', 'aria-live': 'polite' }, window.PHRASES[list[i]]);
  const show1 = () => hear(aSay(list[i]), aWord(w));
  extraScreen(w, w.w, p, h('div', { class: 'row mid' }, btn('Hear it', show1, '', 'ear'), btn('A different one', () => { i = (i + 1) % list.length; p.textContent = window.PHRASES[list[i]]; show1(); })));
}

/* recording: the student's own voice is never saved */
async function record(ms) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const r = new MediaRecorder(stream), bits = [];
  r.ondataavailable = e => bits.push(e.data);
  const out = new Promise(ok => { r.onstop = () => { stream.getTracks().forEach(t => t.stop()); ok(new Blob(bits, { type: r.mimeType })); }; });
  r.start(); const t = setTimeout(() => r.state !== 'inactive' && r.stop(), ms);
  return { stop: () => { clearTimeout(t); if (r.state !== 'inactive') r.stop(); }, out };
}
const canRecord = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
const NO_MIC = 'The microphone is not available. Check that this page is allowed to use it.';
function sayIt(w) {
  let mine = null, live = null, busy = false; const msg = h('p', { class: 'say', 'aria-live': 'polite' }, 'Only if you want to. Nobody marks this.');
  const again = btn('Hear me', () => { if (mine) { hush(); playBlob(mine); } }, '', 'play'); again.style.visibility = 'hidden';
  const b = btn('Record me', async () => {
    if (live) return live.stop(); if (busy) return;
    if (!canRecord()) { msg.textContent = NO_MIC; return; }
    busy = true; hush();
    try {
      live = await record(6000); b.lastChild.textContent = 'Stop'; msg.textContent = 'Listening.';
      const blob = await live.out; if (!b.isConnected) return;
      mine = blob; again.style.visibility = 'visible'; msg.textContent = 'Hear the word, then hear you.';
    } catch (e) { msg.textContent = NO_MIC; }
    live = null; busy = false; b.lastChild.textContent = 'Record me';
  }, '', 'mic');
  extraScreen(w, w.w, replay(w), h('div', { class: 'row mid' }, b, again), msg);
  cleanup = () => { if (live) live.stop(); mine = null; };
}

/* ---------- settings ---------- */
function pick(name, key, opts, after) {
  const row = h('div', { class: 'row' });
  opts.forEach(([v, label]) => row.append(h('button', { class: 'opt', type: 'button', 'aria-pressed': String(set()[key] === v), onclick: e => {
    player().set[key] = v; save(); applyLook();
    [...row.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); if (after) after(v);
  } }, label)));
  return h('fieldset', {}, h('legend', {}, name), row);
}
const onoff = [[true, 'On'], [false, 'Off']];
function settings() {
  show(h('div', { class: 'top' }, btn('Garden', home, 'quiet', 'home')), title('My settings'), h('div', { class: 'panel' },
    h('p', { class: 'sent' }, 'I like jam and toast.'),
    pick('Letters', 'font', [['andika', 'School'], ['lexend', 'Wide'], ['dyslexic', 'Heavy bottom']]),
    pick('Size', 'size', [['normal', 'Normal'], ['big', 'Big'], ['huge', 'Very big']]),
    pick('Space between letters', 'space', [['normal', 'Normal'], ['wide', 'Wide']]),
    pick('Colour', 'tint', [['cream', 'Cream'], ['white', 'White'], ['blue', 'Blue'], ['green', 'Green'], ['pink', 'Pink'], ['dark', 'Dark']]),
    pick('Talking', 'voice', onoff, v => v && hear(aSay('ready'))),
    pick('Cheering on', 'cheer', onoff, v => v && hear(aSay('find1'))),
    pick('Talking speed', 'speed', [[0.6, 'Slow'], [0.8, 'Normal']], () => hear(aSentence(byWord.and))),
    pick('Chimes and drum', 'effects', onoff, v => v && chime()),
    pick('Ollie the pup', 'pup', onoff),
    pick('Letter shadows when building', 'shadows', [['new', 'New words'], ['on', 'Always'], ['off', 'Off']]),
    pick('Tracing path', 'path', [['normal', 'Normal'], ['wide', 'Extra wide']]),
    pick('Buzzing', 'buzz', onoff, v => v && buzz(40)),
    pick('Movement', 'move', onoff),
    pick('Steps for each word', 'round', [['full', 'All five'], ['short', 'Three']]),
    pick('Words each time', 'visit', [[1, '1'], [3, '3'], [5, '5']])));
}

/* ---------- grown-ups ---------- */
function gate() {
  const a = 6 + (Math.random() * 4 | 0), b = 6 + (Math.random() * 4 | 0), input = h('input', { type: 'text', id: 'sum', inputmode: 'numeric', autocomplete: 'off', 'aria-describedby': 'sumerr' }), err = h('p', { id: 'sumerr', 'aria-live': 'polite' });
  show(h('div', { class: 'top' }, btn('Garden', home, 'quiet', 'home')), title('For grown-ups'), h('form', { class: 'panel', onsubmit: e => {
    e.preventDefault(); if (+input.value === a * b) grownups(); else { err.textContent = 'That is not the answer. Try again.'; input.select(); }
  } }, h('label', { for: 'sum' }, `What is ${a} × ${b}?`), h('div', { class: 'row' }, input, h('button', { class: 'btn go', type: 'submit' }, 'Open')), err));
}
/* what to tell a parent, teacher or therapist */
const sounds = w => w.parts.filter(x => x[2]).map(([g, id]) => `“${g}” sounds like in “${SOUNDS[id].key}”`).join(', and ');
function report(p) {
  const seen = WORDS.filter(w => p.words[w.w]), paws = seen.filter(w => p.words[w.w].missed || p.words[w.w].skip);
  const week = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { d, n: (p.days || {})[dayKey(d)] || 0 }; });
  return { seen, paws, good: seen.filter(w => !paws.includes(w)), week };
}
function reportText(p) {
  const { seen, paws, good, week } = report(p), total = week.reduce((a, x) => a + x.n, 0), days = week.filter(x => x.n).length;
  return [`Word Garden summary for ${p.name}, ${new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}`, '',
    `Last 7 days: ${total} word ${total === 1 ? 'round' : 'rounds'} on ${days} ${days === 1 ? 'day' : 'days'}.`,
    `Words started: ${seen.length} of ${WORDS.length}.`, '',
    `Going well: ${good.map(w => w.w).join(', ') || 'none yet'}`, '',
    'Needing extra paws:', ...(paws.length ? paws.map(w => `- ${w.w}${sounds(w) ? ': ' + sounds(w) : ''}`) : ['none right now']), '',
    'A word needs extra paws if it had a wrong tap or a skipped step last time. This is practice information, not a reading assessment.'].join('\n');
}
function reportSection(p) {
  const { seen, paws, good, week } = report(p), msg = h('p', { 'aria-live': 'polite' });
  const list = a => a.map(w => h('span', { class: 'chip' }, w.w));
  const copy = btn('Copy summary', async () => {
    try { await navigator.clipboard.writeText(reportText(p)); msg.textContent = 'Copied. Paste it into an email or message.'; }
    catch (e) { const a = h('textarea', { rows: 12, readonly: true, 'aria-label': 'Summary' }); a.value = reportText(p); msg.replaceChildren('Select this text and copy it.', a); a.focus(); a.select(); }
  });
  const share = !FRAMED && navigator.share && btn('Share summary', () => navigator.share({ title: 'Word Garden summary', text: reportText(p) }).catch(() => {}));
  return h('section', { class: 'report' }, h('h2', {}, 'How ' + p.name + ' is going'),
    h('h3', {}, 'Going well'), good.length ? h('div', { class: 'row' }, list(good)) : h('p', { class: 'note' }, 'Words show here after the first round.'),
    h('h3', {}, 'Words needing extra paws'), paws.length ? h('ul', {}, paws.map(w => h('li', {}, h('b', {}, w.w), sounds(w) && ': ' + sounds(w)))) : h('p', { class: 'note' }, seen.length ? 'None right now.' : 'None yet.'),
    h('h3', {}, 'Words practised, last 7 days'), h('div', { class: 'week' }, week.map(x => h('div', { class: x.n ? 'on' : '' }, h('b', {}, String(x.n)), h('small', {}, x.d.toLocaleDateString('en-AU', { weekday: 'short' }))))),
    h('div', { class: 'row' }, copy, share), msg);
}
function grownups() {
  const p = player();
  let sure = false; const wipe = btn(`Delete ${p.name}’s garden`, () => {
    if (!sure) { sure = true; wipe.lastChild.textContent = 'Press again to delete. This can’t be undone.'; return; }
    data.players = data.players.filter(x => x !== p); data.now = null; save(); home();
  }, '', 'bin');
  const date = t => new Date(t).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
  show(h('div', { class: 'top' }, btn('Garden', home, 'quiet', 'home')), title('For grown-ups'), h('div', { class: 'panel' }, reportSection(p),
    FRAMED && h('p', { class: 'note' }, 'Recording and printing are off in this preview. They work when the game runs from its own web address.'),
    h('section', {}, h('h2', {}, 'Voice'), h('p', { class: 'note' }, 'The game has its own built-in voice. It is computer-made, so have a listen before a child uses it.'),
      h('p', { class: 'note' }, 'It says “like in the word sun” instead of the single sound. You can record the sounds and words in your own voice, and the game will use yours.'),
      !FRAMED && h('div', { class: 'row' }, btn('Record sounds', () => recorder('sounds'), '', 'mic'), btn('Record words', () => recorder('words'), '', 'mic'))),
    !FRAMED && h('section', {}, h('h2', {}, 'Cards to touch and make'), h('p', { class: 'note' }, 'Print tracing cards for sand, playdough or magnetic letters.'), btn('Print all 25 cards', () => printCards(WORDS), '', 'print')),
    h('section', {}, h('h2', {}, 'Every word'), h('p', { class: 'note' }, 'A word grows a stage when it’s finished with no wrong taps or skipped steps on or after its next date. Tracing isn’t marked.'),
      h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Every word' }, h('table', {}, h('thead', {}, h('tr', {}, ['Word', 'Stage', 'Wrong taps last time', 'Next'].map(x => h('th', {}, x)))),
        h('tbody', {}, WORDS.map(w => { const r = p.words[w.w]; return h('tr', {}, h('td', {}, h('b', {}, w.w)), h('td', {}, STAGES[grown(w.w)]), h('td', {}, r ? String(r.missed) : '–'), h('td', {}, r ? (r.due <= Date.now() ? 'Now' : date(r.due)) : '–')); }))))),
    h('section', {}, h('h2', {}, 'Privacy'), h('p', { class: 'note' }, 'Nicknames, progress and your recordings stay in this browser. Clearing the browser’s data deletes them. Student recordings are never saved.'), wipe)));
}
function recorder(kind) {
  let live = null; const msg = h('p', { 'aria-live': 'polite' }, canRecord() ? '' : NO_MIC);
  const items = kind === 'sounds' ? Object.keys(SOUNDS).map(id => ['sound:' + id, keyWord(id)]) : WORDS.map(w => ['word:' + w.w, h('b', {}, w.w)]);
  const row = ([key, label]) => {
    const hearB = btn('', () => { hush(); playBlob(clips.get(key)); }, '', 'play'), binB = btn('', async () => { await keepClip(key, null); paint(); }, 'quiet', 'bin');
    hearB.setAttribute('aria-label', 'Play'); binB.setAttribute('aria-label', 'Delete');
    const recB = btn('Record', async () => {
      if (live) { const same = live.key === key; live.stop(); if (same) return; await live.out; }
      if (!canRecord()) { msg.textContent = NO_MIC; return; }
      try {
        hush(); const r = await record(5000); live = Object.assign(r, { key }); recB.classList.add('on'); recB.lastChild.textContent = 'Stop'; msg.textContent = '';
        const blob = await r.out; if (live === r) live = null;
        if (!(await keepClip(key, blob))) msg.textContent = 'That recording works now but couldn’t be saved on this device.';
      } catch (e) { live = null; msg.textContent = NO_MIC; }
      recB.classList.remove('on'); recB.lastChild.textContent = 'Record'; paint();
    }, '', 'mic');
    const paint = () => { hearB.style.display = binB.style.display = clips.has(key) ? '' : 'none'; };
    paint(); return h('div', {}, h('span', {}, label), h('span', { class: 'row' }, hearB, binB, recB));
  };
  show(h('div', { class: 'top' }, btn('Back', grownups, 'quiet', 'back')), title(kind === 'sounds' ? 'Record sounds' : 'Record words'),
    h('p', { class: 'note' }, kind === 'sounds' ? 'Say only the sound in bold, short and clean: “sss”, not “suh”.' : 'Say each word clearly, once.'), msg, h('div', { class: 'rec' }, items.map(row)));
  cleanup = () => { if (live) live.stop(); };
}
function printCards(list) {
  document.getElementById('print').replaceChildren(...list.map(w => {
    const { svg, strokes } = wordSvg(w.w, ''); strokes.forEach(t => { const m = t.d.match(/^M(\S+) (\S+)/); t.g.append(s('circle', { cx: m[1], cy: m[2], r: 4 })); });
    return h('div', { class: 'card' }, h('p', {}, w.w), svg, h('small', {}, w.sentence.replace(/[\[\]]/g, '')));
  }));
  window.print();
}

/* ---------- start ---------- */
if (window.speechSynthesis) speechSynthesis.getVoices();
window.addEventListener('pagehide', hush);
clipsReady.then(home, home);
if (!FRAMED && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
