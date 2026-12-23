{
const $app = document.getElementById('app'), $net = document.getElementById('net');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const rid = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

// ---- Messages. Free public relays pass encrypted messages between the host
// and the phones. All are used at once, so any one of them can fail.
const testRelay = local && new URLSearchParams(location.search).get('relay');
const RELAYS = testRelay ? [testRelay] : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081'];
async function connect(room, keyHex, hear, say, got) {
  const key = await crypto.subtle.importKey('raw', Uint8Array.from(keyHex.match(/../g), h => parseInt(h, 16)), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const base = 'xmasquiz/' + room + '/', up = new Set();
  const show = () => { $net.textContent = up.size ? '' : 'Connecting… check this device is online'; };
  show();
  const clients = RELAYS.map(url => {
    const c = mqtt.connect(url, { clientId: 'xq' + rid(8), reconnectPeriod: 2500, connectTimeout: 8000, keepalive: 25, queueQoSZero: false });
    c.on('connect', () => { up.add(c); show(); c.subscribe(base + hear); });
    c.on('close', () => { up.delete(c); show(); });
    c.on('error', () => {});
    c.on('message', async (_, m) => {
      try {
        const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: m.slice(0, 12) }, key, m.slice(12));
        got(JSON.parse(new TextDecoder().decode(buf)));
      } catch (e) { if (e.name !== 'OperationError') console.error(e); }
    });
    return c;
  });
  return async msg => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(msg))));
    const out = new Uint8Array(12 + body.length); out.set(iv); out.set(body, 12);
    for (const c of clients) if (c.connected) c.publish(base + say, out);
  };
}

// ---- Sound (host only)
let ac, playing = [];
function stopSound() { for (const o of playing) try { o.stop(); } catch {} playing = []; }
function note(f, at, len, vol = .25) {
  for (const [m, v] of [[1, vol], [2, vol * .35], [3, vol * .12]]) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = f * m; o.connect(g).connect(ac.destination);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .01); g.gain.exponentialRampToValueAtTime(.001, at + len);
    o.start(at); o.stop(at + len); playing.push(o);
  }
}
function wake() { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); }
function playTune(q) {
  wake(); stopSound();
  const semi = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  let t = ac.currentTime + .15;
  for (const w of q.tune.split(' ')) {
    const [, o, n, b] = w.match(/^([+-]?)([A-G])([\d.]+)$/), d = b * 60 / q.bpm;
    note(523.25 * 2 ** ((semi[n] + (o === '+' ? 12 : o === '-' ? -12 : 0)) / 12), t, Math.max(.35, d * 1.25)); t += d;
  }
}
function ding() { wake(); stopSound(); const t = ac.currentTime + .02; [659, 784, 1047].forEach((f, i) => note(f, t + i * .11, .6, .15)); }

const optHTML = (o, i, cls = '', extra = '') => `<b>${String.fromCharCode(65 + i)}</b><span>${esc(o)}</span>${extra}`;

// ================= HOST =================
function host() {
  let cfg = load('xq-cfg', { off: [], family: '', photos: [], qs: [] });
  let S = load('xq-host', null), send = null, tick = null;
  const persist = () => save('xq-host', S);

  function setup() {
    $app.className = '';
    const rounds = QUIZ.filter(r => !['photos', 'family'].includes(r.id));
    $app.innerHTML = `<div class="row sp"><h1>The Family Christmas Quiz</h1><button id="go">Open the quiz</button></div>
    <p class="note">Open this on the big screen. Everyone else joins by scanning a code. The extras below are optional.</p>
    ${S ? '<div class="row panel"><p>A quiz is already under way on this device.</p><button id="resume">Carry on with it</button></div>' : ''}
    <div class="cols">
    <section class="panel"><h3>Rounds</h3>${rounds.map(r => `<label class="check"><input type="checkbox" data-r="${r.id}" ${cfg.off.includes(r.id) ? '' : 'checked'}>${esc(r.name)}</label>`).join('')}
      <label>Family names, separated by commas<input id="fam" value="${esc(cfg.family)}" placeholder="Mum, Grandad, Sophie"></label>
      <p>Used as the choices for votes and baby photos. Left blank, the names people join with are used.</p></section>
    <section class="panel"><h3>Baby photos</h3><p>Photos stay on this device.</p>
      <label>Who is it?<input id="pn"></label><label>Photo<input id="pf" type="file" accept="image/*"></label><button id="pa">Add photo</button>
      ${cfg.photos.map((p, i) => `<div class="item"><img src="${esc(p.img)}" alt=""><span>${esc(p.name)}</span><button class="alt" data-dp="${i}">Remove</button></div>`).join('')}</section>
    <section class="panel"><h3>Your own family questions</h3><label>Question<input id="qq" placeholder="What was Grandad’s first car?"></label>
      <label>Right answer<input id="q0"></label><label>Wrong answers<input id="q1"></label><input id="q2" aria-label="Second wrong answer"><input id="q3" aria-label="Third wrong answer"><button id="qa">Add question</button>
      ${cfg.qs.map((p, i) => `<div class="item"><span>${esc(p.q)}</span><button class="alt" data-dq="${i}">Remove</button></div>`).join('')}</section></div><p id="msg" role="status"></p>`;
    const g = id => document.getElementById(id), msg = t => { g('msg').textContent = t; };
    const keep = () => { const ok = save('xq-cfg', cfg); return ok; };
    $app.querySelectorAll('[data-r]').forEach(c => c.onchange = () => { cfg.off = cfg.off.filter(x => x !== c.dataset.r); if (!c.checked) cfg.off.push(c.dataset.r); keep(); });
    g('fam').oninput = e => { cfg.family = e.target.value; keep(); };
    $app.querySelectorAll('[data-dp]').forEach(b => b.onclick = () => { cfg.photos.splice(b.dataset.dp, 1); keep(); setup(); });
    $app.querySelectorAll('[data-dq]').forEach(b => b.onclick = () => { cfg.qs.splice(b.dataset.dq, 1); keep(); setup(); });
    g('qa').onclick = () => {
      const o = [0, 1, 2, 3].map(i => g('q' + i).value.trim()).filter(Boolean), q = g('qq').value.trim();
      if (!q || !g('q0').value.trim() || o.length < 2) return msg('Add a question, the right answer and at least one wrong one.');
      cfg.qs.push({ q, o }); keep(); setup();
    };
    g('pa').onclick = async () => {
      const f = g('pf').files[0], name = g('pn').value.trim();
      if (!f || !name) return msg('Choose a photo and say who it is.');
      try {
        const bmp = await createImageBitmap(f), k = Math.min(1, 800 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
        c.width = bmp.width * k; c.height = bmp.height * k; c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        cfg.photos.push({ name, img: c.toDataURL('image/jpeg', .75) });
        if (!keep()) { cfg.photos.pop(); return msg('There’s no room for more photos on this device.'); }
        setup();
      } catch { msg('That photo couldn’t be read. Try a JPEG or a screenshot of it.'); }
    };
    g('go').onclick = () => { if (S && !confirm('Start a new quiz? The one under way will be lost.')) return; fresh(); wake(); start(); };
    if (S) g('resume').onclick = () => { wake(); start(); };
  }

  function fresh() {
    S = { room: rid(6), key: rid(16), seq: 0, i: -1, phase: 'lobby', players: {}, kicked: [], ans: {}, steps: [] };
    persist();
  }
  const people = () => [...new Set((cfg.family.trim() ? cfg.family.split(',') : Object.values(S.players).map(p => p.name)).map(s => s.trim()).filter(Boolean))];

  function build() {
    const steps = [];
    let rn = 0;
    for (const r of QUIZ) {
      if (cfg.off.includes(r.id)) continue;
      let qs = r.qs;
      if (r.id === 'family') qs = cfg.qs;
      if (r.id === 'photos') qs = shuffle(cfg.photos.map((p, i) => {
        const others = [...new Set([...people(), ...cfg.photos.map(x => x.name)])].filter(n => n.toLowerCase() !== p.name.toLowerCase());
        return { q: 'Who is this?', photo: i, o: [p.name, ...shuffle(others).slice(0, 3)] };
      })).filter(q => q.o.length > 1);
      if (r.kind === 'vote' && people().length < 2) continue;
      if (!qs.length) continue;
      const base = { rid: r.id, rname: r.name, kind: r.kind, secs: r.secs, rn: ++rn };
      steps.push({ ...base, t: 'intro', blurb: r.blurb });
      if (r.id === 'final') steps.push({ ...base, t: 'q', kind: 'wager', secs: 45, q: 'How many points will you bet?' });
      qs.forEach((q, n) => {
        const s = { ...base, t: 'q', ...q, n: n + 1, of: qs.length, info: q.n };
        if (r.kind === 'choice') { s.o = shuffle(q.o); s.a = s.o.indexOf(q.o[0]); }
        if (r.kind === 'vote') s.o = people();
        steps.push(s);
      });
      if (r.id !== 'final') steps.push({ ...base, t: 'board' });
    }
    steps.push({ t: 'end' });
    S.steps = steps;
  }

  const cur = () => S.steps[S.i];
  const ranked = () => Object.entries(S.players).map(([id, p]) => ({ id, ...p })).sort((a, b) => b.score - a.score);
  const left = () => Math.max(0, S.ends - Date.now());

  function publicState() {
    const s = cur(), m = { seq: ++S.seq, phase: S.phase, i: S.i, kicked: S.kicked, players: {} };
    const rk = ranked();
    for (const p of rk) m.players[p.id] = { n: p.name, e: p.emoji, s: p.score, r: 1 + rk.filter(x => x.score > p.score).length, g: p.gain, j: p.joker ?? 0 };
    if (s) {
      Object.assign(m, { t: s.t, rn: s.rn, rname: s.rname, blurb: s.blurb, kind: s.kind, rid: s.rid, q: s.q, d: s.d, big: s.big, o: s.o });
      if (S.phase === 'ask') { m.left = left(); m.done = Object.keys(S.ans); }
      if (S.phase === 'reveal') { m.a = S.result?.a; m.info = s.info; }
    }
    return m;
  }
  const cast = () => { if (!send) return; const m = publicState(); persist(); send(m); };

  function hear(m) {
    if (!m || typeof m.id !== 'string' || S.kicked.includes(m.id)) return;
    let p = Object.hasOwn(S.players, m.id) ? S.players[m.id] : null;
    if (m.t === 'join') {
      const name = String(m.name).trim().slice(0, 18); if (!name) return;
      if (!p && Object.keys(S.players).length >= 40) return;
      if (!p) S.players[m.id] = p = { name, emoji: '', score: 0, gain: null };
      else if (p.name === name && p.emoji === String(m.emoji).slice(0, 8)) return cast();
      p.name = name; p.emoji = String(m.emoji).slice(0, 8);
      cast(); if (S.phase === 'lobby' || S.phase === 'ask') draw(); return;
    }
    if (!p) return cast();
    const s = cur();
    if (m.t === 'joker' && s?.t === 'intro' && m.i === S.i && !p.joker && canJoker(s)) { p.joker = s.rn; cast(); draw(); }
    if (m.t === 'ans' && S.phase === 'ask' && m.i === S.i && !Object.hasOwn(S.ans, m.id) && left() > -1000) {
      const v = Number(m.a); if (!Number.isFinite(v)) return;
      if (s.o && !(Number.isInteger(v) && v >= 0 && v < s.o.length)) return;
      S.ans[m.id] = { a: s.kind === 'wager' ? Math.max(0, Math.min(limit(p), Math.round(v))) : v, left: left() };
      cast();
      if (Object.keys(S.players).every(id => Object.hasOwn(S.ans, id))) reveal(); else count();
    }
  }
  const canJoker = s => !['final', 'challenges'].includes(s.rid);
  const limit = p => Math.max(500, p.score);

  function next() {
    if (S.phase === 'ask') return reveal();
    if (S.phase === 'lobby') build();
    stopSound();
    S.i++; S.ans = {}; S.result = null;
    const s = cur();
    for (const p of Object.values(S.players)) p.gain = null;
    if (s.t === 'q' && s.kind !== 'challenge') { S.phase = 'ask'; S.ends = Date.now() + s.secs * 1000; if (s.tune) playTune(s); }
    else S.phase = s.t === 'q' ? 'challenge' : s.t;
    if (s.t === 'end') ding();
    cast(); draw();
  }

  function reveal() {
    if (S.phase !== 'ask') return;
    const s = cur(), gain = {}, res = {};
    const A = Object.entries(S.ans).filter(([id]) => S.players[id]);
    if (s.kind === 'wager') {
      S.bets = Object.fromEntries(A.map(([id, x]) => [id, x.a]));
      S.phase = 'locked'; next(); return;
    }
    if (s.kind === 'choice') {
      res.a = s.a;
      for (const [id, x] of A) if (x.a === s.a) gain[id] = 500 + Math.round(50 * x.left / (s.secs * 1000)) * 10;
      if (s.rid === 'final') for (const id in S.players) { const b = S.bets?.[id] ?? 0; gain[id] = S.ans[id]?.a === s.a ? b : -b; }
    } else if (s.kind === 'number') {
      res.a = s.a;
      const by = A.map(([id, x]) => ({ id, v: x.a, d: Math.abs(x.a - s.a) })).sort((a, b) => a.d - b.d);
      for (const x of by) { const place = by.filter(y => y.d < x.d).length; if (place < 3) gain[x.id] = [1000, 600, 300][place]; }
      res.by = by.slice(0, 6);
    } else if (s.kind === 'vote') {
      const c = s.o.map((_, i) => A.filter(([, x]) => x.a === i).length), top = Math.max(...c);
      res.counts = c; res.a = top ? c.map((n, i) => n === top ? i : -1).filter(i => i >= 0) : [];
      for (const [id, x] of A) if (res.a.includes(x.a)) gain[id] = 300;
    }
    for (const id in S.players) {
      const p = S.players[id]; let g = gain[id] || 0;
      if (g > 0 && p.joker && p.joker === s.rn) g *= 2;
      p.gain = g; p.score = Math.max(0, p.score + g);
    }
    S.result = res; S.phase = 'reveal'; ding(); cast(); draw();
  }

  const board = () => { const r = ranked(); return `<div class="board ${r.length > 8 ? 'two' : ''}">${r.map(p => `<div><span>${1 + r.filter(x => x.score > p.score).length}</span><span>${esc(p.emoji)} ${esc(p.name)}</span><span></span><span>${p.score}</span></div>`).join('')}</div>`; };
  const bar = (label, info = '', more = '') => `<div class="bar">${info ? `<span id="info">${info}</span>` : ''}${more}<button id="next">${label}</button></div>`;
  function count() { const e = document.getElementById('info'); if (e) e.textContent = `${Object.keys(S.ans).length} of ${Object.keys(S.players).length} answered`; }

  function draw() {
    const s = cur(); let h = ''; $app.className = '';
    if (S.phase === 'lobby') {
      const url = joinURL(), qr = qrcode(0, 'M'); qr.addData(url); qr.make();
      const ps = Object.entries(S.players);
      h = `<div class="lobby"><div class="tag">${qr.createSvgTag({ scalable: true, margin: 2 })}<p>Scan with your phone camera</p></div>
      <div style="display:grid;gap:22px"><h1>The Family Christmas Quiz</h1><p class="note">${ps.length ? `${ps.length} in so far` : 'Scan the code, type your name and you’re in.'}</p>
      <div class="names">${ps.map(([id, p]) => `<button class="chip" data-k="${esc(id)}" title="Remove ${esc(p.name)}">${esc(p.emoji)} ${esc(p.name)}</button>`).join('')}</div>
      ${local && !testRelay ? '<p>This copy is only on this computer, so phones can’t open it. Use the published link.</p>' : ''}</div></div>${bar('Start the quiz')}`;
    } else if (s.t === 'intro') {
      const jk = Object.values(S.players).filter(p => p.joker === s.rn);
      h = `<div class="mid"><p class="note">Round ${s.rn}</p><h1>${esc(s.rname)}</h1><p class="note">${esc(s.blurb)}</p>
      ${canJoker(s) ? `<p>Play your joker on your phone now to double your points this round.</p><div class="names">${jk.map(p => `<span class="chip on">🃏 ${esc(p.name)}</span>`).join('')}</div>` : ''}</div>${bar('Begin the round')}`;
    } else if (s.t === 'board') h = `<div class="mid" style="width:100%"><h1>Scores so far</h1>${board()}</div>${bar('Next round')}`;
    else if (s.t === 'end') {
      const r = ranked(), w = r.filter(p => p.score === r[0].score);
      h = `<div class="mid" style="width:100%"><div class="big">🏆</div><h1>${r.length ? w.map(p => esc(p.name)).join(' and ') + (w.length > 1 ? ' win!' : ' wins!') : 'That’s the quiz!'}</h1>${board()}</div>${bar('Back to setup')}`;
    } else if (S.phase === 'challenge') {
      h = `<div class="mid"><p class="note">${esc(s.rname)} · ${s.n} of ${s.of}</p><h1>${esc(s.q)}</h1><p class="note">${esc(s.d)}</p><p>Tap the winners for 500 points each.</p>
      <div class="names">${Object.entries(S.players).map(([id, p]) => `<button class="chip ${p.gain ? 'on' : ''}" data-w="${esc(id)}">${esc(p.emoji)} ${esc(p.name)}</button>`).join('')}</div></div>${bar('Next')}`;
    } else {
      const rev = S.phase === 'reveal', R = S.result || {}, ok = i => [].concat(R.a ?? []).includes(i);
      h = `<div class="row sp" style="flex-wrap:nowrap"><div><p class="note">${esc(s.rname)}${s.of > 1 ? ` · ${s.n} of ${s.of}` : ''}</p><h2>${esc(s.q)}</h2></div>${rev ? '' : '<div class="clock" id="clock"></div>'}</div><div class="mid" style="width:100%">
      ${s.big ? `<div class="big">${esc(s.big)}</div>` : ''}${s.photo != null && cfg.photos[s.photo] ? `<img class="pic" src="${esc(cfg.photos[s.photo].img)}" alt="Baby photo">` : ''}
      ${s.tune ? '<button class="alt" id="again">Play it again</button>' : ''}
      ${s.o ? `<div class="opts">${s.o.map((o, i) => `<div class="opt ${rev ? ok(i) ? 'right' : 'dim' : ''}">${optHTML(o, i, '', rev ? `<i>${R.counts ? R.counts[i] : Object.values(S.ans).filter(x => x.a === i).length}</i>` : '')}</div>`).join('')}</div>` : ''}
      ${s.kind === 'number' ? rev ? `<h1>${s.a}</h1><div class="board">${R.by.map((x, i) => `<div><span>${i + 1}</span><span>${esc(S.players[x.id]?.name)}</span><span>${x.v}</span><span>+${S.players[x.id]?.gain ?? 0}</span></div>`).join('')}</div>` : '<p class="note">Type your guess on your phone.</p>' : ''}
      ${s.kind === 'wager' ? '<p class="note">Get the last question right and you win your bet. Get it wrong and you lose it.</p>' : ''}
      ${rev && s.info ? `<p class="note">${esc(s.info)}</p>` : ''}</div>${rev ? bar('Next') : bar('Time’s up', '0')}`;
    }
    $app.innerHTML = h; count();
    document.getElementById('next').onclick = () => { if (S.phase === 'end') { if (confirm('Finish and go back to setup? The scores will be cleared.')) { localStorage.removeItem('xq-host'); location.reload(); } } else if (S.phase === 'lobby' && !Object.keys(S.players).length) document.querySelector('.note').textContent = 'Wait for at least one person to join first.'; else next(); };
    const ag = document.getElementById('again'); if (ag) ag.onclick = () => playTune(s);
    $app.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (confirm(b.title + '?')) { S.kicked.push(b.dataset.k); delete S.players[b.dataset.k]; cast(); draw(); } });
    $app.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const p = S.players[b.dataset.w], on = !p.gain; p.gain = on ? 500 : 0; p.score = Math.max(0, p.score + (on ? 500 : -500)); cast(); draw(); });
    clock();
  }
  function clock() { const c = document.getElementById('clock'); if (c) c.textContent = Math.ceil(left() / 1000); }
  const joinURL = () => location.origin + location.pathname + (testRelay ? location.search : '') + '#' + S.room + '.' + S.key;

  async function start() {
    if (S.phase === 'ask') S.ends = Math.max(S.ends, Date.now() + 10000);
    draw();
    send = await connect(S.room, S.key, 'up', 'down', hear);
    try { await navigator.wakeLock?.request('screen'); } catch {}
    setInterval(() => { clock(); if (S.phase === 'ask' && Date.now() > S.ends + 700) reveal(); }, 250);
    setInterval(cast, 2500);
    document.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || (e.key === ' ' && e.target === document.body)) { e.preventDefault(); document.getElementById('next')?.click(); } });
    window.xqJoin = joinURL();
  }
  setup();
}

// ================= PHONE =================
function phone(room, key) {
  const AV = [...'🎅🤶🦌⛄🎄🎁🐧🦃🍪⭐🔔🧦'];
  let me = load('xq-me', null); if (!me) me = { id: rid(8), name: '', emoji: AV[Math.floor(Math.random() * AV.length)] };
  let M = null, send = null, joined = load('xq-room', '') === room, mine = {}, ends = 0, sig = '', heard = 0;
  save('xq-me', me);
  const post = m => send?.({ id: me.id, ...m });
  const join = () => post({ t: 'join', name: me.name, emoji: me.emoji });

  function got(m) {
    if (M && m.seq <= M.seq) return;
    const newQ = !M || m.i !== M.i || m.phase !== M.phase;
    M = m; heard = Date.now();
    if (m.left != null) { const e = Date.now() + m.left; ends = newQ ? e : Math.min(ends, e); }
    if (m.kicked.includes(me.id)) { me.id = rid(8); save('xq-me', me); joined = false; save('xq-room', ''); sig = ''; }
    draw();
  }
  function retry() {
    if (joined && M && !M.players[me.id]) join();
    if (joined && !M) join();
    if (mine.i === M?.i && M?.phase === 'ask' && !M.done.includes(me.id)) post({ t: 'ans', i: mine.i, a: mine.a });
    if (mine.j != null && mine.j === M?.i && M.t === 'intro' && !M.players[me.id]?.j) post({ t: 'joker', i: M.i });
    if (heard && Date.now() - heard > 12000 && !$net.textContent) $net.textContent = 'Waiting for the big screen…';
    else if (heard && Date.now() - heard < 4000 && $net.textContent.startsWith('Waiting')) $net.textContent = '';
  }
  const answer = a => { if (mine.i === M.i) return; mine = { ...mine, i: M.i, a }; post({ t: 'ans', i: M.i, a }); draw(); };

  function draw() {
    const p = M?.players[me.id], answered = M && (mine.i === M.i || M.done?.includes(me.id));
    // Redraw only when something on this phone changes, so typing is never lost.
    const s2 = JSON.stringify([joined, !!M, !!p, M?.i, M?.phase, answered, p?.s, p?.g, p?.r, p?.j, mine.j]);
    if (s2 === sig) return; sig = s2;
    $app.className = 'phone'; let h = '';
    const mid = (a, b = '', c = '') => `<div class="mid">${a}<h2>${b}</h2>${c}</div>`;
    const top = p ? `<div class="row sp"><span class="chip">${esc(p.e)} ${esc(p.n)}</span><span class="chip">${p.s} points</span></div>` : '';
    if (!joined) {
      h = `<h1>Join the Christmas quiz</h1><label>Your name or team name<input id="nm" maxlength="18" autocomplete="off" value="${esc(me.name)}"></label>
      <p>Pick a picture</p><div class="avs">${AV.map(a => `<button data-a="${a}" class="${a === me.emoji ? 'on' : ''}">${a}</button>`).join('')}</div><button id="in">Join in</button>`;
    } else if (!p) h = mid('', 'Getting you in…', '<p>Keep the quiz open on the big screen.</p>');
    else if (M.phase === 'lobby') h = top + mid(`<div class="big">${esc(p.e)}</div>`, `You’re in, ${esc(p.n)}`, '<p>The quiz will start on the big screen soon.</p>');
    else if (M.phase === 'intro') {
      const can = !['final', 'challenges'].includes(M.rid), wait = mine.j === M.i;
      h = top + mid(`<p>Round ${M.rn}</p>`, esc(M.rname), `<p>${esc(M.blurb)}</p>` + (p.j === M.rn || (wait && !p.j) ? '<p class="chip on">🃏 Joker played. Double points this round.</p>' : can && !p.j ? '<button id="jk">🃏 Play my joker: double points</button><p>You only get one.</p>' : ''));
    } else if (M.phase === 'challenge') h = top + mid('', esc(M.q), `<p>${esc(M.d)}</p>${p.g > 0 ? '<p class="chip on">You won 500 points</p>' : ''}`);
    else if (M.phase === 'ask') {
      h = top + `<h2>${esc(M.q)}</h2>${M.big ? `<div class="big">${esc(M.big)}</div>` : ''}`;
      if (answered) h += mid('<div class="big">✅</div>', M.kind === 'wager' ? 'Bet placed' : 'Answer locked in', M.o && mine.i === M.i ? `<p>${esc(M.o[mine.a])}</p>` : mine.i === M.i ? `<p>${esc(mine.a)}</p>` : '');
      else if (M.o) h += `<div class="opts ${M.o.length > 6 ? 'many' : ''}">${M.o.map((o, i) => `<button class="opt" data-o="${i}">${optHTML(o, i)}</button>`).join('')}</div>`;
      else if (M.kind === 'number') h += `<form id="nf" class="panel"><label>Your guess<input class="num" id="nv" type="number" inputmode="numeric" step="any" required></label><button>Lock it in</button></form>`;
      else { const mx = Math.max(500, p.s); h += `<form id="nf" class="panel"><p class="num" id="bv">0</p><input type="range" id="nv" min="0" max="${mx}" step="1" value="0" aria-label="Your bet"><button type="button" class="alt" id="all">Bet the lot: ${mx}</button><button>Place my bet</button></form>`; }
    } else if (M.phase === 'reveal') {
      const g = p.g || 0;
      h = top + mid(`<div class="big">${g > 0 ? '🎉' : g < 0 ? '😱' : '🙈'}</div>`, g > 0 ? `+${g} points` : g < 0 ? `${g} points` : 'No points this time', M.o && M.kind === 'choice' ? `<p>It was ${esc(M.o[M.a])}.</p>` : M.kind === 'number' ? `<p>The answer was ${esc(M.a)}.</p>` : '');
    } else if (M.phase === 'board' || M.phase === 'end') h = top + mid(`<div class="big">${p.r === 1 ? '🏆' : esc(p.e)}</div>`, `${M.phase === 'end' ? 'You finished' : 'You’re'} number ${p.r} of ${Object.keys(M.players).length}`, `<p>${p.s} points</p>`);
    else h = top + mid('', 'Look at the big screen');
    $app.innerHTML = h; scrollTo(0, 0);
    const g = id => document.getElementById(id);
    $app.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { me.emoji = b.dataset.a; $app.querySelectorAll('[data-a]').forEach(x => x.classList.toggle('on', x === b)); });
    $app.querySelectorAll('[data-o]').forEach(b => b.onclick = () => answer(+b.dataset.o));
    if (g('in')) { const go = () => { const n = g('nm').value.trim(); if (!n) return g('nm').focus(); me.name = n; save('xq-me', me); joined = true; save('xq-room', room); join(); draw(); }; g('in').onclick = go; g('nm').onkeydown = e => { if (e.key === 'Enter') go(); }; }
    if (g('jk')) g('jk').onclick = () => { mine = { ...mine, j: M.i }; post({ t: 'joker', i: M.i }); draw(); };
    if (g('nf')) g('nf').onsubmit = e => { e.preventDefault(); if (g('nv').value !== '') answer(Number(g('nv').value)); };
    if (g('all')) { g('nv').oninput = () => { g('bv').textContent = g('nv').value; }; g('all').onclick = () => { g('nv').value = g('nv').max; g('bv').textContent = g('nv').max; }; }
  }
  draw();
  connect(room, key, 'down', 'up', got).then(f => { send = f; setInterval(retry, 1200); });
}

const m = location.hash.match(/^#([0-9a-f]{12})\.([0-9a-f]{32})$/);
addEventListener('hashchange', () => location.reload());
if (!window.isSecureContext) $app.innerHTML = '<h1>Open this page with https</h1><p>The link needs to start with https:// to work.</p>';
else if (m) phone(m[1], m[2]); else host();
}
