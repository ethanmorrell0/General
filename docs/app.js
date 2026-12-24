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
  // Phones drop the connection when the screen locks. Reconnect on waking.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) for (const c of clients) if (!c.connected) c.reconnect(); });
  return async msg => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(msg))));
    const out = new Uint8Array(12 + body.length); out.set(iv); out.set(body, 12);
    for (const c of clients) if (c.connected) c.publish(base + say, out);
  };
}

const optHTML = (o, i, cls = '', extra = '') => `<b>${String.fromCharCode(65 + i)}</b><span>${esc(o)}</span>${extra}`;

const $ = id => document.getElementById(id);
// A photo file, as a small JPEG. With "square", cropped to the middle.
async function shrink(file, max, square) {
  const url = URL.createObjectURL(file), im = new Image();
  try {
    im.src = url; await im.decode();
    const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'), m = Math.min(w, h), k = Math.min(1, max / Math.max(w, h));
    c.width = square ? max : w * k; c.height = square ? max : h * k;
    const x = c.getContext('2d');
    if (square) x.drawImage(im, (w - m) / 2, (h - m) / 2, m, m, 0, 0, max, max); else x.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .72);
  } finally { URL.revokeObjectURL(url); }
}
// The area for "Where am I?": Dungannon, Donaghmore, Castlecaulfield, Granville.
const AREA = [[54.453, -6.857], [54.566, -6.747]];
// "locked" keeps the map on that area: zoom in freely, but not out or away.
function makeMap(el, locked, world) {
  if (world) return worldMap(el);
  const map = L.map(el, { zoomSnap: .25 }).fitBounds(AREA);
  if (locked) map.setMinZoom(map.getZoom()).setMaxBounds(L.latLngBounds(AREA).pad(.4));
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap contributors' }).addTo(map);
  return map;
}
// Countries and borders only, with no names, so zooming in doesn't give the answer away.
let atlas;
// Russia and Fiji cross the edge of the map. Carry them on past it, or they'd be drawn as lines right across the world.
function tidy(w) {
  for (const { geometry: g } of w.features) for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) for (const ring of poly) {
    const x = ring.map(p => p[0]); if (Math.max(...x) - Math.min(...x) > 300 && !ring.some(p => p[1] < -60)) ring.forEach((p, i) => { if (p[0] < 0) ring[i] = [p[0] + 360, p[1]]; });
  }
  return w;
}
const countries = () => atlas ||= fetch('vendor/world.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(w => tidy(topojson.feature(w, w.objects.countries))).catch(e => { atlas = null; throw e; });
function worldMap(el) {
  const map = L.map(el, { zoomSnap: .25, minZoom: 0, maxZoom: 7, attributionControl: false }).fitBounds([[-56, -168], [74, 180]]);
  map.setMinZoom(map.getZoom()).setMaxBounds([[-85, -200], [85, 200]]); el.classList.add('world');
  map.createPane('land').style.zIndex = 250;
  let gone = false; map.on('unload', () => gone = true);
  const land = () => countries().then(w => gone || L.geoJSON(w, { pane: 'land', renderer: L.canvas({ pane: 'land', padding: .5 }), interactive: false, style: { color: '#5d7a5f', weight: 1, fillColor: '#f0ead6', fillOpacity: 1 } }).addTo(map)).catch(() => gone || setTimeout(land, 1500));
  land(); return map;
}
const dot = (map, at, color) => L.circleMarker(at, { radius: 11, color: '#fff', weight: 4, fillColor: color, fillOpacity: 1 }).addTo(map);
function km([a, b], [c, d]) { const r = Math.PI / 180, h = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); }
const far = d => d < 1 ? Math.round(d * 1000) + ' m' : d < 10 ? d.toFixed(1) + ' km' : Math.round(d).toLocaleString() + ' km';

// ================= SONG CLIPS =================
// Kept in this browser only: { rate, pcm } for each song, starting where the music does.
const CLIP = 2; // seconds kept for each song. It plays one, unless the question has its own "secs".
function clips(mode, fn) {
  return new Promise((yes, no) => {
    const open = indexedDB.open('xmasquiz', 1); open.onerror = () => no(open.error); open.onupgradeneeded = () => open.result.createObjectStore('clips');
    open.onsuccess = () => { const db = open.result, t = db.transaction('clips', mode), q = fn(t.objectStore('clips')); t.oncomplete = () => { db.close(); yes(q.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; };
  });
}
// Clips are held in memory once loaded, so a click can play one straight away.
const held = {};
const getClip = async song => held[song] ||= await clips('readonly', s => s.get(song)).catch(() => null);
// Film stills are kept in the same place, as "film:" and the title.
const getStill = film => getClip('film:' + film);
async function saveStill(film, blob) { const pic = await shrink(blob, 1280); await clips('readwrite', s => s.put(pic, 'film:' + film)); held['film:' + film] = pic; }
// film.bin holds the family's film pictures and song clips, locked. The key is only in the private link, never in here.
const hex = h => Uint8Array.from(h.match(/../g), x => parseInt(x, 16));
const open_ = async (key, iv, data) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data));
const grab = async f => { const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw Error(r.status); return r; };
async function unlock(rawKey) {
  const b = new Uint8Array(await (await grab('film.bin')).arrayBuffer()), key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['decrypt']);
  const { films, songs } = JSON.parse(new TextDecoder().decode(await open_(key, b.slice(0, 12), b.slice(12))));
  const put = async (k, v) => { await clips('readwrite', s => s.put(v, k)); held[k] = v; };
  for (const [t, p] of Object.entries(films)) await put('film:' + t, p);
  for (const [t, c] of Object.entries(songs)) await put(t, { rate: c.rate, pcm: new Int16Array(Uint8Array.from(atob(c.pcm), x => x.charCodeAt(0)).buffer) });
  navigator.storage?.persist?.().catch(() => {});
  return `All ${Object.keys(films).length} film pictures and ${Object.keys(songs).length} songs are in on this device.`;
}
// The password opens the same key. lock.json is no use without it.
async function passKey(words) {
  const l = await (await grab('lock.json')).json(), text = words.toLowerCase().match(/[a-z]+/g)?.join(' ') || '';
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(text), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: hex(l.salt), iterations: 600000 }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return open_(key, hex(l.iv), hex(l.key));
}
async function byLink(keyHex) {
  $app.innerHTML = '<div class="mid"><h1>Adding your pictures and songs</h1><p class="note dots">Just a second</p></div>'; let done;
  try { done = await unlock(hex(keyHex)); } catch { done = 'The pictures and songs didn’t load. Check you have the whole link and open it again.'; }
  history.replaceState(null, '', location.pathname + location.search); host(); $('msg').textContent = done;
}
const tune = new Audio();
const hush = () => tune.pause();
// An ordinary WAV file, cut to exactly the length wanted, with a quick fade at the end.
function wav({ rate, pcm }, secs) {
  const n = Math.min(pcm.length, Math.round(rate * secs)), out = new DataView(new ArrayBuffer(44 + n * 2)), fade = Math.min(n, Math.round(rate * .03));
  const text = (at, t) => [...t].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); text(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); text(36, 'data'); out.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) out.setInt16(44 + i * 2, pcm[i] * Math.min(1, (n - i) / fade), true);
  return new Blob([out], { type: 'audio/wav' });
}
async function playSong(song, secs) {
  const c = held[song] || await getClip(song); if (!c) throw Error('no clip');
  try { navigator.audioSession.type = 'playback'; } catch {}
  hush(); URL.revokeObjectURL(tune.src); tune.src = URL.createObjectURL(wav(c, secs)); tune.volume = 1; tune.muted = false;
  await tune.play();
}
async function saveClip(song, blob, mic) {
  const b = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await blob.arrayBuffer()), hop = Math.round(b.sampleRate / 100), x = new Float32Array(Math.min(b.length, b.sampleRate * 40));
  for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] += d[i] / b.numberOfChannels; }
  const loud = []; for (let i = 0; i + hop * 5 < x.length; i += hop) { let t = 0; for (let k = 0; k < hop * 5; k++) t += x[i + k] ** 2; loud.push(Math.sqrt(t / hop / 5)); }
  const top = loud.reduce((m, v) => Math.max(m, v), 0); if (top < .002) throw Error('silent');
  // On a recording, the first moment is the sound of the room, so start above that.
  const line = mic ? Math.min(top * .15, Math.max(top * .04, 3 * loud.slice(0, 25).reduce((t, v) => t + v, 0) / 25)) : top * .02;
  // It has to stay loud for a moment, so a tap or a bump doesn't count.
  const on = loud.findIndex((v, i) => v > line && loud.slice(i, i + 30).filter(x => x > line).length > 20), hit = on < 0 ? loud.findIndex(v => v > line) : on, from = hit > 0 ? (hit + 3) * hop : 0, // the sound enters at the end of that 50 ms
    cut = x.slice(from, from + b.sampleRate * CLIP), fade = Math.min(cut.length, Math.round(b.sampleRate * .03)), peak = cut.reduce((m, v) => Math.max(m, Math.abs(v)), .001);
  const pcm = new Int16Array(b.sampleRate * CLIP); cut.forEach((v, i) => { pcm[i] = v / peak * 30000 * Math.min(1, (cut.length - i) / fade); });
  const clip = { rate: b.sampleRate, pcm };
  await clips('readwrite', s => s.put(clip, song)); held[song] = clip;
}

// ================= TV =================
// "demo" is the practice run: every real round, with nothing sent or saved.
function host(demo = false) {
  const quiz = demo ? DEMO : QUIZ;
  let cfg = load('xq3-cfg', { off: [], places: [] }), S = demo ? null : load('xq3-host', null), send = null, map = null;
  const persist = () => demo || save('xq3-host', S);
  const qsOf = r => r.kind === 'map' ? [...r.qs, ...cfg.places] : r.qs;

  function fresh(rounds) {
    S = { room: rid(6), key: rid(16), i: -1, players: {}, kicked: [], ans: {}, jokers: {}, rounds: rounds.map(r => ({ id: r.id, name: r.name, blurb: r.blurb, kind: r.kind || 'choice', qs: qsOf(r).map((q, k) => {
      if (r.kind === 'map') return { q: q.q, place: k, name: q.name, at: q.at };
      if (q.kind === 'world') return { q: q.q, kind: 'world', name: q.name, at: q.at };
      if (q.year != null) return { q: q.q, kind: 'year', a: q.year, n: q.n };
      if (q.price != null) return { q: q.q, kind: 'price', a: q.price, n: q.n };
      const right = q.room || q.song, all = right ? [right, ...shuffle((q.room ? ROOMS : SONGS).filter(x => x !== right)).slice(0, 5)] : q.o, o = shuffle(all); return { q: q.q, o, a: o.indexOf(all[0]), n: q.n, img: q.img, song: q.song, secs: q.secs, film: q.film, clue: q.clue };
    }) })) };
  }
  function songPanel() {
    const songs = quiz.flatMap(r => r.qs).map(q => q.song).filter(Boolean), box = $('songs'); if (!box) return;
    box.innerHTML = songs.map((t, i) => `<div class="song" data-s="${i}"><b>${esc(t)}</b><span class="state"></span><div class="row"><button class="rec">Record</button><label class="file">Use a file<input type="file" accept="audio/*,video/mp4"></label><button class="alt hear" hidden>Listen</button></div></div>`).join('');
    let busy = null;
    box.querySelectorAll('.song').forEach((el, i) => {
      const t = songs[i], secs = quiz.flatMap(r => r.qs).find(q => q.song === t).secs || 1, say = m => { el.querySelector('.state').textContent = m; }, rec = el.querySelector('.rec');
      const look = async () => { const c = await getClip(t); say(c ? `✓ Ready, plays ${secs} second${secs > 1 ? 's' : ''}` : 'No clip yet'); el.querySelector('.hear').hidden = !c; rec.textContent = c ? 'Record again' : 'Record'; };
      const keep = async (blob, mic) => { say('Saving…'); try { await saveClip(t, blob, mic); await look(); } catch { await look(); return say(mic ? 'No music heard. Turn it up and try again.' : 'That file couldn’t be read. Try an MP3.'); } listen(); };
      const listen = async () => { try { await playSong(t, secs); say('Playing…'); tune.onended = look; } catch (e) { say(e.name === 'NotAllowedError' ? '✓ Ready. Press Listen to hear it.' : `It wouldn’t play (${e.name}: ${e.message}).`); } };
      look();
      el.querySelector('.hear').onclick = listen;
      el.querySelector('input').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) { keep(f, false); } };
      rec.onclick = async () => {
        if (busy) return busy.el === el && busy.stop();
        hush(); let mic; busy = { el, stop() {} };
        try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch { busy = null; return say('This browser needs permission to use the microphone.'); }
        const r = new MediaRecorder(mic), bits = []; let left = 20; const tick = () => say(`Recording. Play the song now. ${left}`), timer = setInterval(() => { if (--left <= 0) busy?.stop(); else tick(); }, 1000);
        r.ondataavailable = e => bits.push(e.data); r.onstop = () => { mic.getTracks().forEach(x => x.stop()); busy = null; keep(new Blob(bits, { type: r.mimeType }), true); };
        busy.stop = () => { clearInterval(timer); if (r.state !== 'inactive') r.stop(); };
        r.start(); tick(); rec.textContent = 'Stop';
      };
    });
  }
  // Every clip in one WAV, in order, each with its own ten seconds. A missing one is left silent.
  async function saveAll() {
    const songs = quiz.flatMap(r => r.qs).map(q => q.song).filter(Boolean), say = m => { $('saved').textContent = m; }, rate = 22050; let got = 0;
    say('Putting them together…');
    try {
      const o = new OfflineAudioContext(1, rate * CLIP * songs.length, rate);
      for (const [i, t] of songs.entries()) { const c = await getClip(t); if (!c) continue; got++; const b = o.createBuffer(1, c.pcm.length, c.rate), n = o.createBufferSource(); b.copyToChannel(Float32Array.from(c.pcm, v => v / 32768), 0); n.buffer = b; n.connect(o.destination); n.start(i * CLIP); }
      if (!got) return say('There are no clips on this device yet.');
      const pcm = Int16Array.from((await o.startRendering()).getChannelData(0), v => Math.max(-1, Math.min(1, v)) * 32767), file = new File([wav({ rate, pcm }, CLIP * songs.length)], 'quiz-songs.wav', { type: 'audio/wav' });
      let shared = false;
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); shared = true; } catch (e) { if (e.name === 'AbortError') return say(''); }
      if (!shared) { const a = document.createElement('a'), u = URL.createObjectURL(file); a.href = u; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
      say(`Saved ${got} of ${songs.length} songs in quiz-songs.wav.`);
    } catch (e) { say(`That didn’t work (${e.name}). Try again.`); }
  }
  function filmPanel() {
    const films = quiz.flatMap(r => r.qs).filter(q => q.film), box = $('films'); if (!box) return;
    box.innerHTML = films.map((q, i) => `<div class="still"><b>${i + 1}. ${esc(q.film)}</b><span class="state"></span><img alt="" hidden><div class="row"><a class="file" target="_blank" rel="noopener noreferrer" href="https://www.google.com/search?udm=2&amp;q=${encodeURIComponent(`"${q.film.replace('’', "'")}" ${q.n.match(/\d{4}/)} film still`)}">Find pictures</a><button class="paste">Paste</button><label class="file">Use a file<input type="file" accept="image/*"></label><button class="alt bin" hidden>Remove</button></div></div>`).join('');
    box.querySelectorAll('.still').forEach((el, i) => {
      const t = films[i].film, get = x => el.querySelector(x), say = m => { get('.state').textContent = m; };
      const look = async () => { const p = await getStill(t); say(p ? '✓ Ready' : `No picture yet, so it’ll show ${films[i].clue}`); get('img').hidden = get('.bin').hidden = !p; if (p) get('img').src = p; };
      const keep = async b => { say('Saving…'); try { await saveStill(t, b); await look(); } catch { await look(); say('That picture couldn’t be read. Try a screenshot of it.'); } };
      look();
      get('input').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) keep(f); };
      get('.paste').onclick = async () => {
        let b; try { for (const c of await navigator.clipboard.read()) { const k = c.types.find(x => x.startsWith('image/')); if (k) b = await c.getType(k); } } catch { return say('This browser didn’t allow pasting. Save the picture and press Use a file.'); }
        b ? keep(b) : say('No picture copied yet. Right-click one and choose Copy image.');
      };
      get('.bin').onclick = async () => { await clips('readwrite', s => s.delete('film:' + t)); delete held['film:' + t]; look(); };
    });
  }
  function setup() {
    $app.innerHTML = `<div class="row sp"><h1>Christmas Quiz</h1><div class="row">${S ? '<button class="alt" id="resume">Carry on with the last quiz</button>' : ''}<button class="alt" id="prac">Practise as a player</button><button id="go">Open the quiz</button></div></div><p class="note" id="msg" role="status">Set up on the laptop that’s connected to the TV.</p>
    <form class="panel" id="getall" hidden><h3>Get the pictures and songs on this device</h3><label>Password<input id="pw" autocomplete="off" autocapitalize="none" spellcheck="false"></label><button>Get them</button><p id="pwmsg" role="status"></p></form>
    <div class="cols"><section class="panel"><h3>Rounds</h3>${quiz.map(r => { const n = qsOf(r).length; return `<label class="check"><input type="checkbox" data-r="${r.id}" ${n && !cfg.off.includes(r.id) ? 'checked' : ''} ${n ? '' : 'disabled'}><span>${esc(r.name)}<br><small>${n ? `${n} question${n > 1 ? 's' : ''}` : r.kind === 'map' ? 'Add places on this page' : 'No questions yet'}</small></span></label>`; }).join('')}</section>
    <section class="panel"><h3>Where Am I?</h3><p>Your places are already in. You can add more here.</p><label>Street View screenshot<input id="pf" type="file" accept="image/*"></label><label>Name of the place<input id="pn" placeholder="The bridge at Donaghmore"></label><p>Tap the map to mark where it is.</p><div class="map" id="pm"></div><button id="pa">Add this place</button>
    ${cfg.places.map((p, i) => `<div class="item"><img src="${esc(p.img)}" alt=""><span>${esc(p.name)}</span><button class="alt" data-d="${i}">Remove</button></div>`).join('')}</section>
    <section class="panel"><h3>Music</h3><p>Press Record, then play the song from the very start on your phone, held near this laptop. Stop after about 5 seconds. It’s cut to where the music starts. Clips stay in this browser.</p><div id="songs"></div><button id="saveall">Save my clips</button><p id="saved" role="status"></p></section>
    <section class="panel"><h3>Film</h3><p>Press Find pictures, right-click one you like and choose Copy image. Then come back here and press Paste. Pictures stay in this browser.</p><div id="films"></div></section></div>`;
    songPanel(); filmPanel(); $('saveall').onclick = saveAll;
    const need = quiz.flatMap(r => r.qs).flatMap(q => q.film ? 'film:' + q.film : q.song || []);
    Promise.all(need.map(getClip)).then(all => { if ($('getall')) $('getall').hidden = all.every(Boolean); });
    $('getall').onsubmit = async e => {
      e.preventDefault(); const say = t => { $('pwmsg').textContent = t; }; say('Getting them…'); let key;
      try { key = await passKey($('pw').value); } catch (x) { return say(x.name === 'OperationError' ? 'That password isn’t right. Try again.' : 'That didn’t load. Check the internet and try again.'); }
      try { const done = await unlock(key); setup(); $('msg').textContent = done; } catch (x) { say(`They couldn’t be saved on this device (${x.name}). If this is a private tab, use a normal one.`); }
    };
    const msg = t => { $('msg').textContent = t; scrollTo(0, 0); };
    let at = null, mark = null; const m = makeMap($('pm'), true);
    m.on('click', e => { const p = e.latlng.wrap(); at = [p.lat, p.lng]; mark?.remove(); mark = dot(m, at, '#cf2233'); });
    $app.querySelectorAll('[data-r]').forEach(c => c.onchange = () => { cfg.off = cfg.off.filter(x => x !== c.dataset.r); if (!c.checked) cfg.off.push(c.dataset.r); save('xq3-cfg', cfg); });
    $app.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { cfg.places.splice(b.dataset.d, 1); save('xq3-cfg', cfg); setup(); });
    $('pa').onclick = async () => {
      const f = $('pf').files[0], name = $('pn').value.trim();
      if (!f || !name || !at) return msg('Add a screenshot, a name and a mark on the map.');
      try { cfg.places.push({ q: 'Where am I?', name, at, img: await shrink(f, 1100) }); } catch { return msg('That picture couldn’t be read. Try a JPEG or PNG.'); }
      if (!save('xq3-cfg', cfg)) { cfg.places.pop(); return msg('There’s no room for more pictures in this browser.'); }
      setup();
    };
    $('prac').onclick = () => { location.hash = 'practice'; };
    $('go').onclick = () => {
      const rounds = quiz.filter(r => qsOf(r).length && !cfg.off.includes(r.id));
      if (!rounds.length) return msg('Choose at least one round.');
      if (S && !confirm('Start a new quiz? The last one’s players and scores will be cleared.')) return;
      fresh(rounds);
      persist(); start();
    };
    if (S) $('resume').onclick = start;
  }

  // The running order: ask every question, then go back over them, then scores.
  let steps = [];
  const plan = () => { steps = [{ t: 'how' }]; S.rounds.forEach((R, r) => { steps.push({ t: 'intro', r }); R.qs.forEach((_, q) => steps.push({ t: 'ask', r, q })); steps.push({ t: 'over', r }); R.qs.forEach((_, q) => steps.push({ t: 'guesses', r, q }, { t: 'answer', r, q })); steps.push({ t: r === S.rounds.length - 1 ? 'end' : 'board', r }); }); };
  const cur = () => steps[S.i] || { t: 'lobby' };
  const qid = s => s.r + '.' + s.q;
  // A round can mix question types, so a question's own kind comes first.
  const kindOf = (R, Q) => Q?.kind || R?.kind;
  const face = p => `<img class="face" src="${esc(p.pic)}" alt="">`;
  const people = () => Object.entries(S.players);

  function points(r, q) {
    const R = S.rounds[r], Q = R.qs[q], A = Object.entries(S.ans[r + '.' + q] || {}), out = {};
    if (kindOf(R, Q) !== 'choice') { const d = A.map(([id, v]) => [id, Q.at ? km(v, Q.at) : Math.round(Math.abs(v - Q.a) * 100)]); for (const [id, x] of d) out[id] = [300, 200, 100][d.filter(y => y[1] < x).length] || 0; }
    else for (const [id, v] of A) out[id] = v === Q.a ? 100 : 0;
    for (const id in out) if (S.jokers[id] === r) out[id] *= 2;
    return out;
  }
  function table(upTo) {
    const t = Object.fromEntries(people().map(([id]) => [id, 0])), last = { ...t };
    for (let r = 0; r <= upTo; r++) S.rounds[r].qs.forEach((_, q) => { for (const [id, n] of Object.entries(points(r, q))) if (id in t) { t[id] += n; if (r === upTo) last[id] += n; } });
    return people().map(([id, p]) => ({ ...p, id, v: t[id], g: last[id] })).sort((a, b) => b.v - a.v);
  }

  function cast() {
    if (!send) return;
    const s = cur(), m = { seq: Date.now(), t: s.t, in: Object.keys(S.players), kicked: S.kicked };
    if (s.t === 'intro') Object.assign(m, { r: s.r, rname: S.rounds[s.r].name, jokers: S.jokers });
    if (s.t === 'ask') { const R = S.rounds[s.r]; Object.assign(m, { id: qid(s), kind: kindOf(R, R.qs[s.q]), o: R.qs[s.q].o, n: s.q + 1, of: R.qs.length, rname: R.name, done: Object.keys(S.ans[qid(s)] || {}) }); }
    send(m);
  }
  function hear(m) {
    if (!m || typeof m.id !== 'string' || !/^[0-9a-f]{16}$/.test(m.id) || S.kicked.includes(m.id)) return;
    if (m.t === 'join') {
      const name = String(m.name).trim().slice(0, 18);
      if (!name || typeof m.pic !== 'string' || !/^data:image\/jpeg;base64,[\w+/=]+$/.test(m.pic) || m.pic.length > 80000) return;
      const old = S.players[m.id];
      if (!old && people().length >= 40) return;
      if (old?.name !== name || old?.pic !== m.pic) { S.players[m.id] = { name, pic: m.pic }; persist(); if (['lobby', 'ask'].includes(cur().t)) crowd(); }
      return cast();
    }
    const s = cur();
    if (m.t === 'joker' && s.t === 'intro' && m.r === s.r && S.players[m.id] && !Object.hasOwn(S.jokers, m.id)) { S.jokers[m.id] = s.r; persist(); cast(); jokers(); return; }
    if (m.t !== 'ans' || s.t !== 'ask' || m.q !== qid(s) || !S.players[m.id]) return;
    const R = S.rounds[s.r], ok = R.qs[s.q].at ? Array.isArray(m.a) && m.a.length === 2 && m.a.every(Number.isFinite) && Math.abs(m.a[0]) <= 90 && Math.abs(m.a[1]) <= 180 : kindOf(R, R.qs[s.q]) === 'year' ? Number.isInteger(m.a) && m.a >= 1 && m.a <= 2100 : kindOf(R, R.qs[s.q]) === 'price' ? Number.isFinite(m.a) && m.a >= 0 && m.a <= 99999 : Number.isInteger(m.a) && m.a >= 0 && m.a < R.qs[s.q].o.length;
    if (!ok) return;
    const A = S.ans[qid(s)] ||= {};
    if (!Object.hasOwn(A, m.id)) { A[m.id] = m.a; persist(); crowd(); }
    cast();
  }

  function go(d) { S.i = Math.max(-1, Math.min(steps.length - 1, S.i + d)); persist(); cast(); draw(); }
  // Who's here, or who has answered. Updated on its own so the page never jumps.
  function crowd() {
    const el = $('crowd'), s = cur(); if (!el) return;
    const A = S.ans[qid(s)] || {}, n = Object.keys(A).filter(id => S.players[id]).length;
    el.innerHTML = people().map(([id, p]) => `<button data-k="${esc(id)}" class="${s.t === 'ask' && !Object.hasOwn(A, id) ? 'wait' : ''}">${face(p)}${esc(p.name)}</button>`).join('');
    $('count').textContent = s.t === 'ask' ? `${n} of ${people().length} answered` : people().length ? `${people().length} in so far` : 'Scan the code, take a selfie and add your name.';
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (s.t === 'lobby' && confirm(`Remove ${S.players[b.dataset.k].name}?`)) { if (!S.players[b.dataset.k].bot) S.kicked.push(b.dataset.k); delete S.players[b.dataset.k]; persist(); cast(); crowd(); } });
  }
  function jokers() {
    const el = $('jokers'), s = cur(); if (!el) return;
    el.innerHTML = people().filter(([id]) => S.jokers[id] === s.r).map(([, p]) => `<div>${face(p)}🃏 ${esc(p.name)}</div>`).join('');
  }
  // Pretend players, for a trial run on your own.
  function bots() {
    ['Holly', 'Rudolph', 'Frosty'].forEach((name, i) => {
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 120;
      x.fillStyle = ['#cf2233', '#2b5fb8', '#7a3fa0'][i]; x.fillRect(0, 0, 120, 120); x.font = '70px sans-serif'; x.textAlign = 'center'; x.fillText('🎅🦌⛄'.match(/./gu)[i], 60, 85);
      S.players[rid(8)] = { name, pic: c.toDataURL('image/jpeg'), bot: true };
    }); persist(); cast(); draw();
  }
  function botsAnswer() {
    const s = cur(); if (s.t !== 'ask') return; const R = S.rounds[s.r], A = S.ans[qid(s)] ||= {};
    const p = people().find(([id, p]) => p.bot && !Object.hasOwn(A, id)); if (!p || !demo && Math.random() < .5) return;
    A[p[0]] = R.qs[s.q].kind === 'world' ? R.qs[s.q].at.map((v, i) => Math.max(i ? -165 : -55, Math.min(i ? 170 : 70, v + (Math.random() - .5) * 50))) : R.kind === 'map' ? [54.46 + Math.random() * .1, -6.85 + Math.random() * .1] : R.qs[s.q].kind === 'price' ? Math.max(1, Math.round(R.qs[s.q].a * (.3 + Math.random() * 1.6))) : kindOf(R, R.qs[s.q]) === 'year' ? Math.max(1, Math.min(2026, R.qs[s.q].a + Math.round((Math.random() - .5) * 160))) : Math.floor(Math.random() * R.qs[s.q].o.length); persist(); crowd(); cast();
  }

  function draw() {
    map?.remove(); map = null; hush();
    const s = cur(), R = S.rounds[s.r], Q = R?.qs[s.q], kind = kindOf(R, Q); let h, next = 'Next';
    const top = `<div><p class="note">${esc(R?.name)}, question ${s.q + 1} of ${R?.qs.length}</p><h2>${esc(Q?.q)}</h2></div>`;
    const pic = () => { const p = qsOf(quiz.find(x => x.id === R.id))[Q.place]; return p ? `<img class="pic" src="${esc(p.img)}" alt="The mystery place">` : ''; };
    const song = Q?.song ? `<div class="playbar"><button id="play" data-song="${esc(Q.song)}" data-secs="${Q.secs || 1}">▶ ${s.t === 'answer' ? 'Play it again' : 'Play the song'}</button>${s.t === 'answer' ? `<span class="note">${esc(Q.n)}</span>` : ''}</div>` : '';
    const art = Q?.img ? `<img class="pic" src="${esc(Q.img)}" alt="The picture for this question">` : Q?.film ? `<div id="film"></div>` : '';
    if (s.t === 'lobby') {
      const qr = qrcode(0, 'M'); qr.addData(joinURL()); qr.make(); next = 'Start the quiz';
      h = `<div class="lobby"><div class="tag">${qr.createSvgTag({ scalable: true, margin: 2 })}<p>Scan with your phone camera</p></div><div style="display:grid;gap:22px"><h1>Christmas Quiz</h1><p class="note" id="count"></p><div class="crowd" id="crowd"></div>
      ${demo ? '' : `<details><summary>Testing it on your own?</summary><div class="row"><button class="alt" id="bots">Add three pretend players</button><a href="${esc(joinURL())}" target="_blank" style="color:#fff">Open a player’s phone in a new tab</a></div></details>`}${local && !demo && !testRelay ? '<p>This copy is only on this computer, so phones can’t open it.</p>' : ''}</div></div>`;
    } else if (s.t === 'how') {
      next = 'Start round 1';
      h = `<h1 class="howto">How it works</h1><div class="how">
        <div><b>📱</b><h3>Answer on your phone</h3><p>Questions come up on the TV. Choose your answer on your phone and press Submit. You can’t change it after that.</p></div>
        <div><b>🏆</b><h3>Score points</h3><p>A right answer gets 100. For years, prices and maps, the closest gets 300, then 200, then 100. We’ll go through the answers after each round.</p></div>
        <div><b>🃏</b><h3>Play your joker</h3><p>You have one joker. Play it on your phone just before a round starts, and it doubles your points for that whole round.</p></div></div>
        <h2>The ${S.rounds.length} rounds</h2><div class="lineup">${S.rounds.map((x, i) => `<div><b>${quiz.find(y => y.id === x.id)?.icon || '🎄'}</b><span>${i + 1}. ${esc(x.name.replace(/^The | Round$/g, ''))}</span></div>`).join('')}</div>`;
    } else if (s.t === 'intro') { next = 'First question'; h = `<div class="mid"><p class="note">Round ${s.r + 1} of ${S.rounds.length}</p><h1>${esc(R.name)}</h1><p class="note">${esc(R.blurb)}</p><p>Got a joker left? Play it on your phone now to double your points this round.</p><div class="crowd" id="jokers"></div></div>`; }
    else if (s.t === 'ask') {
      next = s.q + 1 < R.qs.length ? 'Next question' : 'Finish the round';
      const opts = `<div class="opts">${(Q.o || []).map((o, i) => `<div class="opt">${optHTML(o, i)}</div>`).join('')}</div>`, who = '<p class="note" id="count"></p><div class="crowd small" id="crowd"></div>';
      h = top + (kind === 'world' ? `<div class="mid"><p class="big">🌍</p><h3>Drop your pin on the map on your phone</h3></div>${who}` : kind === 'map' ? `<div class="beside look">${pic()}<div>${who}</div></div>` : kind === 'year' || kind === 'price' ? `<div class="mid"><p class="big">${kind === 'price' ? '💷' : '🗓️'}</p><h3>Type ${kind === 'price' ? 'the price' : 'the year'} on your phone</h3></div>${who}` : art ? `<div class="beside art">${art}<div>${opts}${who}</div></div>` : `${song}<div class="mid" style="width:100%">${opts}</div>${who}`);
    } else if (s.t === 'over') { next = 'See the guesses'; h = `<div class="mid"><h1>That’s the round over</h1><p class="note">Let’s see what everyone said.</p></div>`; }
    else if (s.t === 'guesses' || s.t === 'answer') {
      const rev = s.t === 'answer', A = S.ans[qid(s)] || {}, pts = points(s.r, s.q); next = rev ? s.q + 1 < R.qs.length ? 'Next question' : 'See the leaderboard' : 'Show the answer';
      const none = people().filter(([id]) => !Object.hasOwn(A, id)).map(([, p]) => esc(p.name));
      if (Q.at) {
        const near = Object.entries(A).filter(([id]) => S.players[id]).map(([id, v]) => ({ id, d: km(v, Q.at) })).sort((a, b) => a.d - b.d);
        h = top + `<div class="${rev ? 'beside' : ''}"><div class="map tall" id="gm"></div>${rev ? `<div><h3>${esc(Q.name)}</h3><div class="who list">${near.map(x => `<span>${face(S.players[x.id])}<b>${esc(S.players[x.id].name)}</b>${far(x.d)}${pts[x.id] ? ` <mark>+${pts[x.id]}</mark>` : ''}</span>`).join('')}</div></div>` : ''}</div>`;
      } else if (kind === 'year' || kind === 'price') {
        const show = v => kind === 'price' ? '£' + v.toLocaleString('en-GB', { minimumFractionDigits: v % 1 ? 2 : 0 }) : v, off = v => Math.round(Math.abs(v - Q.a) * 100) / 100, rows = Object.entries(A).filter(([id]) => S.players[id]).sort((a, b) => rev ? off(a[1]) - off(b[1]) : a[1] - b[1]);
        h = top + `<div class="mid" style="width:100%">${rev ? `<div><p class="big year">${show(Q.a)}</p>${Q.n ? `<p class="note">${esc(Q.n)}</p>` : ''}</div>` : ''}<div class="years">${rows.map(([id, v]) => `<div>${face(S.players[id])}<span>${esc(S.players[id].name)}</span><b>${show(v)}</b>${rev ? `<small>${off(v) ? `${kind === 'price' ? show(off(v)) : off(v).toLocaleString()} out` : 'Spot on'}</small>${pts[id] ? `<mark>+${pts[id]}</mark>` : ''}` : ''}</div>`).join('')}</div></div>`;
      } else h = top + song + `${art && `<div class="beside art">${art}`}<div class="opts" style="margin-block:auto">${Q.o.map((o, i) => `<div class="guess"><div class="opt ${rev ? i === Q.a ? 'right' : 'dim' : ''}">${optHTML(o, i, '', rev && i === Q.a ? '<i>✓</i>' : '')}</div><div class="who">${people().filter(([id]) => A[id] === i).map(([, p]) => `<span>${face(p)}${esc(p.name)}</span>`).join('')}</div></div>`).join('')}</div>${art && '</div>'}${rev && Q.n && !song && !Q.film ? `<p class="note">${esc(Q.n)}</p>` : ''}`;
      if (none.length) { const t = `No answer from ${none.join(', ')}.`; h = kind !== 'choice' ? h.replace('</p>', () => `. ${t}</p>`) : h + `<p>${t}</p>`; }
    } else {
      const t = table(s.r), fin = s.t === 'end', w = t.filter(x => x.v === t[0].v); next = fin ? '' : 'Next round';
      h = `<div class="mid" style="width:100%">${fin && t.length ? `<div class="crowd" style="justify-content:center">${w.map(p => `<div>${face(p)}</div>`).join('')}</div>` : ''}<h1>${fin ? t.length ? `${w.map(p => esc(p.name)).join(' and ')} ${w.length > 1 ? 'win' : 'wins'}!` : 'That’s the quiz!' : 'Leaderboard'}</h1><div class="board ${t.length > 6 ? 'two' : ''}">${t.map(p => `<div class="${t[0].v && p.v === t[0].v ? 'lead' : ''}"><span>${1 + t.filter(x => x.v > p.v).length}</span><span class="row" style="flex-wrap:nowrap">${face(p)}<span>${esc(p.name)}${S.jokers[p.id] === s.r ? ' 🃏' : ''}</span></span><span>+${p.g}</span><span>${p.v}</span></div>`).join('')}</div></div>`;
    }
    $app.innerHTML = h + `<div class="bar"><button class="alt" id="full">Full screen</button>${S.i >= 0 ? '<button class="alt" id="back">Back</button>' : demo ? '' : '<button class="alt" id="quit">Setup</button>'}${next ? `<button id="next">${next}</button>` : ''}</div>`;
    scrollTo(0, 0); crowd(); jokers();
    if (next) $('next').onclick = () => { if (s.t === 'lobby' && !people().length) $('count').textContent = 'Wait for at least one person to join first.'; else go(1); };
    if ($('back')) $('back').onclick = () => go(-1);
    if ($('quit')) $('quit').onclick = () => location.reload();
    if ($('bots')) $('bots').onclick = bots;
    $('full').onclick = () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); p?.catch(() => {}); };
    if ($('play')) { const b = $('play'); b.onclick = () => playSong(Q.song, +b.dataset.secs).catch(e => { b.textContent = `It wouldn’t play (${e.name}). Press again.`; }); getClip(Q.song).then(c => { if (!c) { b.disabled = true; b.textContent = 'No clip on this device. Play the song from your phone.'; } }); }
    if ($('film')) getStill(Q.film).then(p => { if ($('film') && cur() === s) $('film').innerHTML = p ? `<img class="pic" src="${esc(p)}" alt="A still from the film">` : `<p class="big">${Q.clue}</p>`; if ($('film') && cur() === s && s.t === 'answer') $('film').insertAdjacentHTML('beforeend', `<p class="note">${esc(Q.n)}</p>`); });
    if ($('gm')) {
      map = makeMap($('gm'), false, kind === 'world'); const A = S.ans[qid(s)] || {}, at = [];
      for (const [id, v] of Object.entries(A)) if (S.players[id]) { at.push(v); L.marker(v, { icon: L.divIcon({ className: 'pin', html: face(S.players[id]), iconSize: [44, 44] }), title: S.players[id].name }).addTo(map); }
      if (s.t === 'answer') { at.push(Q.at); for (const v of Object.values(A)) L.polyline([v, Q.at], { color: '#cf2233', weight: 3, dashArray: '6 8' }).addTo(map); dot(map, Q.at, '#cf2233').bindTooltip(document.createTextNode(Q.name).textContent.replace(/[&<>]/g, ''), { permanent: true, direction: 'top', offset: [0, -10] }); }
      if (at.length) map.fitBounds(at, { padding: [60, 60], maxZoom: kind === 'world' ? 5 : 16, animate: false });
    }
  }
  const joinURL = () => demo ? location.origin + location.pathname + '#practice' : location.origin + location.pathname + (testRelay ? location.search : '') + '#' + S.room + '.' + S.key;
  async function start() {
    plan(); draw();
    send = await (demo ? toPhone : connect)(S.room, S.key, 'up', 'down', hear); window.xqJoin = joinURL();
    try { await navigator.wakeLock?.request('screen'); } catch {}
    document.addEventListener('visibilitychange', () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); });
    setInterval(cast, 2000); setInterval(botsAnswer, 900);
    document.addEventListener('keydown', e => { if (e.target.closest('input,button,a,summary,.map')) return; if (['ArrowRight', ' ', 'PageDown'].includes(e.key)) { e.preventDefault(); $('next')?.click(); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) $('back')?.click(); });
  }
  if (demo) { fresh(quiz); start(); bots(); window.xqRounds = S.rounds.map(r => r.name); window.xqRound = () => cur().r ?? -1; window.xqJump = r => { S.i = r < 0 ? -1 : steps.findIndex(s => s.r === r); go(0); }; } else setup();
}

// ================= PHONE =================
function phone(room, key, link = connect) {
  const real = link === connect;
  let me = real ? load('xq3-me', null) : null; if (me?.room !== room) me = { id: rid(8), name: me?.name || '', pic: '', room, joined: false };
  countries().catch(() => {});
  let M = null, send = null, sent = {}, joker = null, pick = null, sig = '', heard = 0, map = null;
  const keep = () => real && save('xq3-me', me), post = m => send?.({ id: me.id, ...m });
  const join = () => post({ t: 'join', name: me.name, pic: me.pic });
  const answered = () => M?.t === 'ask' && (sent.q === M.id || M.done.includes(me.id));
  function got(m) {
    if (M && m.seq <= M.seq) return;
    if (m.id !== M?.id) pick = null;
    M = m; heard = Date.now();
    if ($net.textContent.startsWith('Waiting')) $net.textContent = '';
    if (m.kicked.includes(me.id)) { me = { ...me, id: rid(8), joined: false }; keep(); }
    else if (me.joined && !m.in.includes(me.id)) join();
    draw();
  }
  // Keep trying until the TV confirms it has our name or answer.
  function retry() {
    if (me.joined && !M) join();
    if (M?.t === 'ask' && sent.q === M.id && !M.done.includes(me.id)) post({ t: 'ans', q: sent.q, a: sent.a });
    if (M?.t === 'intro' && joker === M.r && !Object.hasOwn(M.jokers, me.id)) post({ t: 'joker', r: joker });
    if (heard && Date.now() - heard > 9000 && !$net.textContent) $net.textContent = 'Waiting for the TV. Keep this page open.';
  }
  function draw() {
    const view = !me.joined ? 'join' : !M?.in.includes(me.id) ? 'joining' : M.t === 'ask' ? answered() ? 'sent' + M.id : 'ask' + M.id : M.t === 'lobby' ? 'lobby' : M.t === 'end' ? 'end' : M.t === 'how' ? 'how' : M.t === 'intro' && (M.jokers[me.id] ?? joker) === M.r ? 'joked' + M.r : M.t === 'intro' && !Object.hasOwn(M.jokers, me.id) ? 'intro' + M.r : 'watch';
    if (view === sig) return; sig = view;
    map?.remove(); map = null; $app.className = 'phone';
    const wait = (a, b) => `<div class="mid"><img class="face selfie" src="${esc(me.pic)}" alt="Your selfie"><h1>${a}</h1><p class="note dots">${b}</p></div>`;
    if (view === 'join') {
      $app.innerHTML = `<h1>Join the quiz</h1><label class="shoot"><span id="shot">${me.pic ? `<img class="face selfie" src="${esc(me.pic)}" alt="Your selfie">` : '<span class="blank">📷</span>'}</span><b id="sl">${me.pic ? 'Take it again' : 'Take a selfie'}</b><input id="cam" type="file" accept="image/*" capture="user" aria-label="Take a selfie"></label>
      <label>Your name<input id="nm" maxlength="18" autocomplete="given-name" value="${esc(me.name)}"></label><button id="in">Join in</button><p id="msg" role="alert"></p>`;
      $('cam').onchange = async e => {
        const f = e.target.files[0]; if (!f) return;
        try { me.pic = await shrink(f, 240, true); $('shot').innerHTML = `<img class="face selfie" src="${esc(me.pic)}" alt="Your selfie">`; $('sl').textContent = 'Take it again'; $('msg').textContent = ''; } catch { $('msg').textContent = 'That photo didn’t work. Please try again.'; }
      };
      $('in').onclick = () => {
        me.name = $('nm').value.trim();
        if (!me.pic || !me.name) { $('msg').textContent = !me.pic ? 'Take a selfie first.' : 'Add your name first.'; return; }
        me.joined = true; keep(); join(); draw(); navigator.wakeLock?.request('screen').catch(() => {});
      };
    } else if (view === 'joining') $app.innerHTML = wait('Getting you in', 'Just a second');
    else if (view === 'lobby') $app.innerHTML = wait(`You’re in, ${esc(me.name)}`, 'Waiting for the quiz to start');
    else if (view.startsWith('sent')) $app.innerHTML = wait('Answer’s in', 'Waiting for the next question');
    else if (view === 'how') $app.innerHTML = wait('Here’s how it works', 'Look at the TV. The first round is coming up');
    else if (view === 'end') $app.innerHTML = `<div class="mid"><img class="face selfie" src="${esc(me.pic)}" alt="Your selfie"><h1>That’s the quiz!</h1><p class="note">Happy Christmas, ${esc(me.name)}.</p></div>`;
    else if (view.startsWith('joked')) $app.innerHTML = wait('🃏 Joker played', 'Double points this round. Waiting for the first question');
    else if (view.startsWith('intro')) {
      $app.innerHTML = `<div class="mid"><p class="note">Next up</p><h1>${esc(M.rname)}</h1><button id="jk">🃏 Play my joker</button><p>It doubles your points for this round. You only get one.</p><p class="note dots">Waiting for the first question</p></div>`;
      $('jk').onclick = () => { joker = M.r; post({ t: 'joker', r: joker }); draw(); };
    } else if (view === 'watch') $app.innerHTML = wait('Look at the TV', 'Waiting for the next question');
    else {
      $app.innerHTML = `<p>${esc(M.rname)}, question ${M.n} of ${M.of}</p>${M.kind === 'map' || M.kind === 'world' ? '<h2>Zoom in and tap to drop your pin</h2><div class="map" id="pm"></div>' : M.kind === 'year' ? '<label class="yr">What year?<input id="yr" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="Type a year"></label>' : M.kind === 'price' ? '<label class="yr">How many pounds (£)?<input id="yr" inputmode="decimal" maxlength="8" autocomplete="off" placeholder="£"></label>' : `<div class="opts">${M.o.map((o, i) => `<button class="opt" aria-pressed="false" data-o="${i}">${optHTML(o, i)}</button>`).join('')}</div>`}<button id="send" disabled>Submit</button>`;
      const choose = v => { pick = v; $('send').disabled = false; };
      $app.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { choose(+b.dataset.o); $app.querySelectorAll('[data-o]').forEach(x => { x.classList.toggle('sel', x === b); x.setAttribute('aria-pressed', x === b); }); });
      if ($('yr')) { const y = $('yr'); y.oninput = () => { const pounds = M.kind === 'price'; y.value = pounds ? y.value.replace(/,/g, '.').replace(/[^\d.]/g, '').replace(/^(\d*\.?\d{0,2}).*/, '$1') : y.value.replace(/\D/g, ''); const v = +y.value; pick = y.value && (pounds ? v >= 0 && v <= 99999 : v >= 1 && v <= 2100) ? v : null; $('send').disabled = pick == null; }; y.onkeydown = e => { if (e.key === 'Enter') $('send').click(); }; }
      if ($('pm')) { let mk; map = makeMap($('pm'), true, M.kind === 'world'); map.on('click', e => { const p = e.latlng.wrap(); mk?.remove(); mk = dot(map, e.latlng, '#cf2233'); choose([p.lat, p.lng]); }); }
      $('send').onclick = () => { if (pick == null) return; sent = { q: M.id, a: pick }; post({ t: 'ans', ...sent }); draw(); };
    }
    scrollTo(0, 0);
  }
  draw();
  link(room, key, 'down', 'up', got).then(f => { send = f; setInterval(retry, 1200); });
}

// ================= PRACTICE =================
// The real TV page runs in a frame above the real phone page, and the two talk
// to each other inside this browser. You press Next, and pretend players join in.
// Rounds still waiting for answers use their draft questions, so every round can be seen.
const DEMO = QUIZ.map(r => r.qs.length ? r : { ...r, qs: r.draft });
const listen = (from, fn) => addEventListener('message', e => { if (e.source === from() && e.origin === location.origin) fn(e.data); });
async function toPhone(room, key, hear, say, got) { listen(() => parent, got); return m => parent.postMessage(m, location.origin); }
async function pretendTV(room, key, hear, say, got) {
  const box = document.createElement('div'); box.className = 'tvbox';
  box.innerHTML = `<div class="set"><iframe title="The TV screen" allow="fullscreen" src="${esc(location.pathname + location.search)}#practice-tv"></iframe></div>
    <div class="row"><button class="alt" id="leave">Leave</button><select id="tvround" aria-label="Go to a round"></select><button class="alt" id="tvplay" aria-label="Play the song" hidden>▶</button><button class="alt" id="tvback">Back</button><button id="tvnext">Next</button></div>`;
  document.body.classList.add('practice'); document.body.prepend(box);
  const set = box.firstElementChild, frame = set.firstElementChild, tv = id => frame.contentDocument?.getElementById(id);
  const fit = () => { frame.style.transform = `scale(${set.clientWidth / 1280})`; }; fit(); new ResizeObserver(fit).observe(set);
  const label = () => {
    const w = frame.contentWindow, pick = $('tvround'); $('tvnext').disabled = !tv('next'); $('tvback').disabled = !tv('back'); $('tvplay').hidden = !tv('play'); $('tvplay').disabled = !!tv('play')?.disabled; if (tv('play')) getClip(tv('play').dataset.song);
    if (!w?.xqRounds) return;
    if (!pick.length) pick.innerHTML = '<option value="-1">Joining screen</option>' + w.xqRounds.map((n, i) => `<option value="${i}">${i + 1}. ${esc(n)}</option>`).join('');
    pick.value = w.xqRound();
  };
  $('tvround').onchange = e => { frame.contentWindow.xqJump(+e.target.value); label(); };
  $('leave').onclick = () => { location.hash = ''; };
  $('tvplay').onclick = () => { const b = tv('play'); if (b) playSong(b.dataset.song, +b.dataset.secs).catch(() => {}); };
  for (const id of ['next', 'back']) $('tv' + id).onclick = () => { tv(id)?.click(); label(); };
  listen(() => frame.contentWindow, m => { got(m); setTimeout(label); });
  return m => frame.contentWindow?.postMessage(m, location.origin);
}

const pics = location.hash.match(/^#pics=([0-9a-f]{32})$/), m = location.hash.match(/^#([0-9a-f]{12})\.([0-9a-f]{32})$/);
addEventListener('hashchange', () => location.reload());
if (!window.isSecureContext) $app.innerHTML = '<h1>Open this page with https</h1><p>The link needs to start with https:// to work.</p>';
else if (location.hash === '#practice') phone('practice', '', pretendTV);
else if (location.hash === '#practice-tv' && parent !== window) host(true);
else if (m) phone(m[1], m[2]); else if (pics) byLink(pics[1]); else host();
}
