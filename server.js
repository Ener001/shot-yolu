// Shot Yolu Online — ana ekran + telefon kontrolcülü parti oyunu
const express = require('express');
const http = require('http');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const QR = require('qrcode');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;
const app = express();
app.set('trust proxy', true);
const srv = http.createServer(app);
const io = new Server(srv);

app.get('/host', (q, r) => r.sendFile(path.join(__dirname, 'public', 'host.html')));
app.use(express.static(path.join(__dirname, 'public')));
app.get('/av/:code/:aid', (q, r) => {
  const R = rooms.get(q.params.code), p = R && R.players.find(x => x.av && x.av.aid === q.params.aid);
  if (!p || !p.av.buf) return r.status(404).end();
  r.set('Content-Type', 'image/jpeg').set('Cache-Control', 'public, max-age=86400').send(p.av.buf);
});

// Gerçek Wi-Fi/Ethernet adresini bul; VirtualBox, VMware, WSL, Docker, VPN gibi sanal ağları atla
function lanIP() {
  if (process.env.HOST_IP) return process.env.HOST_IP;
  const virt = /virtual|vbox|vmware|vethernet|wsl|hyper-v|docker|loopback|tailscale|zerotier|vpn|tap|tun|utun|bridge|host-only/i;
  const cands = [];
  for (const [name, list] of Object.entries(os.networkInterfaces()))
    for (const a of list || []) {
      if (a.family !== 'IPv4' && a.family !== 4) continue;
      if (a.internal || a.address.startsWith('169.254.')) continue;
      let score = 0;
      if (virt.test(name)) score -= 100;
      if (/^192\.168\.56\./.test(a.address)) score -= 100; // VirtualBox varsayılanı
      if (/wi-?fi|wlan|wireless|kablosuz|^en0$|^wlp/i.test(name)) score += 20;
      if (/ethernet|^eth|^en\d|^enp/i.test(name)) score += 10;
      if (/^192\.168\./.test(a.address)) score += 5;
      else if (/^10\./.test(a.address) || /^172\.(1[6-9]|2\d|3[01])\./.test(a.address)) score += 3;
      cands.push({ address: a.address, score, name });
    }
  cands.sort((x, y) => y.score - x.score);
  return cands[0]?.address || 'localhost';
}
app.get('/info', async (q, r) => {
  // Ana ekranın tarayıcıda açık olduğu adres (tünel/sunucu adresi) öncelikli
  const isLocal = h => ['localhost', '127.0.0.1', '::1', '[::1]'].includes(h);
  let base = (process.env.PUBLIC_URL || '').trim().replace(/\/+$/, '');
  if (!base) {
    try { const u = new URL(String(q.query.base || '')); if (/^https?:$/.test(u.protocol) && !isLocal(u.hostname)) base = u.origin; } catch (e) {}
  }
  if (!base) {
    const fh = String(q.get('x-forwarded-host') || '').split(',')[0].trim();
    if (fh && !isLocal(fh.split(':')[0])) base = `https://${fh}`;
  }
  if (!base) base = isLocal(q.hostname) ? `http://${lanIP()}:${PORT}` : `${q.protocol}://${q.get('host')}`;
  const code = String(q.query.code || '').replace(/[^A-Z]/g, '').slice(0, 4);
  const url = `${base}/?r=${code}`;
  r.json({ url, short: base.replace(/^https?:\/\//, ''), qr: await QR.toDataURL(url, { margin: 1, width: 320 }) });
});

/* ---------------- oyun verisi ---------------- */
const COLORS = ['#e3262b', '#3b82e6', '#f0b400', '#2fa36b', '#8b55d6', '#f07b1f', '#e0559b', '#14b8c4', '#7a5b3a', '#5c6b7a'];
const TRUTH = {
  soft: ["Bu odadaki en komik kişi kim?", "Telefonundaki son fotoğrafı göster ya da 2 ceza al.", "Çocukken en utandığın an neydi?", "En son ne zaman ağladın, neden?", "Buradakilerden kiminle bir hafta ıssız adada kalırdın?", "Hiç hasta numarası yapıp okuldan ya da işten kaçtın mı?", "Hayatındaki en kötü randevu nasıldı?", "Bu masadaki birinin hangi huyunu değiştirmek isterdin?", "Sırf beğeni için paylaştığın en saçma şey neydi?", "En son kime yalan söyledin?"],
  hard: ["Eski sevgilini hâlâ takip ediyor musun?", "Mesajlarındaki en son konuşmanın son 3 mesajını sesli oku.", "Bu masada biri hakkında arkasından konuştun mu? İsim yok, sadece evet ya da hayır.", "Gönderdiğine en çok pişman olduğun mesaj?", "Bir arkadaşının sevgilisinden hoşlandığın oldu mu?", "Arama geçmişindeki son 3 şeyi oku."]
};
const DARE = {
  soft: ["Sağındaki kişinin taklidini 20 saniye yap.", "Bir sonraki turuna kadar sadece fısıldayarak konuş.", "Masadaki herkese birer iltifat et.", "Bir şarkının nakaratını mırıldan, diğerleri bilsin.", "10 şınav çek ya da 2 ceza al.", "30 saniye robot gibi dans et.", "Gözlerin kapalıyken birinin yüzüne dokunarak kim olduğunu bil.", "Bir sonraki turuna kadar her cümleni 'efendim' diye bitir."],
  hard: ["Telefonunu soldakine ver, sana bir story hazırlasın; sen onaylarsan paylaş.", "Rehberinden rastgele birini ara ve doğum gününü kutla.", "Herkesin seçtiği bir kelimeyle 4 satırlık rap yap.", "Bir sonraki iki tur boyunca seni kimse adınla çağıramaz; çağıran içer.", "Son attığın sesli mesajı herkese dinlet ya da 2 ceza al."]
};
const REFLEX = ["En son burnuna dokunan içer!", "En son elini kaldıran içer!", "En son yere dokunan içer!", "En son 'şelale' diye bağıran içer!", "Gözlüklü olanlar içer!", "Siyah giyen herkes içer!", "Şarjı en az olan içer!", "Bu ay doğum günü olan içer!", "Telefonunu en son masaya koyan içer!", "Zarı atanın sağındaki ve solundaki içer!"];
const CATS = ["Futbol takımları", "Araba markaları", "Türk şarkıcılar", "Meyveler", "Ülkeler", "Kahvaltılık şeyler", "Diziler", "Hayvanlar", "Rakı masası mezeleri", "İstanbul semtleri", "Kokteyl isimleri", "Çizgi film karakterleri", "Sosyal medya uygulamaları", "Bira markaları", "Okulda olan şeyler"];
const EXTRA_EX = ["Bu masada en çok kime güvenirsin, neden?", "Son 24 saatte yaptığın en garip şey neydi?", "Hiç yanlış kişiye mesaj attın mı? Anlat.", "Grubun en dağınık kişisi kim?", "Bir günlüğüne buradaki birinin hayatını yaşasan kimi seçerdin?", "Bugüne kadar aldığın en kötü hediye neydi?", "Buradaki herkese birer lakap tak.", "En son hangi konuda haksız çıktın ama kabul etmedin?"];
const DEFAULT_SPICY = [
  "Üstünden bir kıyafet çıkar (aksesuar, saat, gözlük sayılmaz)",
  "Son mesajlaştığın kişiye 'seni düşünüyordum' yaz ve cevabı herkese göster",
  "Eski sevgiline 'naber' at",
  "Son aramalarındaki 3. kişiyi ara ve 'seni seviyorum' de",
  "Telefonunu sağındakine ver, 1 dakika galerine baksın",
  "Tarayıcı geçmişindeki son 5 siteyi sesli oku",
  "Masadan birine ilk izlenimini dürüstçe söyle",
  "Bir ayakkabını çıkar, bir tur boyunca kafanda taşı",
  "Instagram'da en son beğendiğin fotoğrafı herkese göster",
  "Masadaki birine en sinir olduğun huyunu söyle",
  "Bir sonraki turuna kadar her cümleni şarkı söyleyerek kur",
  "Son attığın 5 mesajı sesli oku | 2",
  "Grubun seçtiği bir kişiye sesli mesajla iltifat et",
  "Masadakilerden birinin seçtiği bir şeyi profil fotoğrafın yap (1 saat) | 4"
];
const PAWNS = ['bardak', 'yildiz', 'tac', 'kalp', 'simsek', 'sapka', 'zar', 'ay'];
const RULES = ["Sol elle içilir", "Kimse 'içmek' kelimesini söyleyemez", "İçmeden önce 'şerefe' denir", "Kimseyi adıyla çağırmak yok", "Telefona dokunan içer", "Gülen içer"];

const CAT = { spicy: '#b5175a', drink: '#e3262b', safe: '#2fa36b', card: '#3b82e6', mini: '#f07b1f', move: '#8b55d6', power: '#ffc93c' };
const TILES = {
  shot: ['1 {u}', 'drink'], shot2: ['2 {u}', 'drink'], target: ['Birini seç: 2 {u}', 'drink'], all: ['Herkes içer', 'drink'], fall: ['Şelale', 'drink'], selfie: ['Grup selfie', 'drink'],
  safe: ['Güvenli', 'safe'], water: ['Su molası', 'safe'],
  truth: ['Doğruluk', 'card'], dare: ['Cesaret', 'card'], tod: ['Doğruluk / Cesaret', 'card'], rule: ['Kural koy', 'card'], custom: ['Ekstra soru', 'card'], reflex: ['Refleks', 'card'],
  coin: ['Yazı tura', 'mini'], tkm: ['Taş kağıt makas', 'mini'], bomb: ['Bomba', 'mini'], duel: ['Zar düello', 'mini'],
  back: ['2 geri', 'move'], portal: ['Işınlan +4', 'move'], slide: ['Kaydırak −5', 'move'], swap: ['Yer değiştir', 'move'],
  spicy: ['Ya yap ya iç', 'spicy'],
  accent: ['Aksanla konuş', 'power'], buddy: ['İçki eşi', 'power'], shield: ['Kalkan', 'power'], skip: ['Tur kaybı', 'power']
};
const POOL = { shot: 3, shot2: 2, target: 2, all: 1, fall: 1, selfie: 1, safe: 1, water: 1, truth: 2, dare: 3, custom: 2, tod: 1, rule: 1, reflex: 1, coin: 1, tkm: 1, bomb: 2, duel: 1, back: 1, portal: 2, slide: 1, swap: 1, accent: 1, buddy: 1, shield: 1, skip: 1 };
const SIZE = 56, CORNERS = { 0: 'START', 14: 'jail', 28: 'park', 42: 'gojail' };
const CORN = { START: ['Başla', 'Geçen birine 2 {u} dağıtır', '#1d1a16'], jail: ['Hapishane', 'Sadece ziyaret', '#5a4a3a'], park: ['Bar molası', 'Birine 1 ikram et', '#2fa36b'], gojail: ['Hapse gir', '1 içki + 1 tur ceza', '#e3262b'] };
const DEFAULT_BARS = ['Meyhane Lüfer', 'Taverna Kuzu', 'Bar Lodos', 'Pub Martı', 'Kulüp Neon', 'Teras 34', 'Kokteyl Odası', 'Gece Kuşu'];
const BARS = [{ n: 'Meyhane Lüfer', g: 0 }, { n: 'Taverna Kuzu', g: 0 }, { n: 'Bar Lodos', g: 1 }, { n: 'Pub Martı', g: 1 }, { n: 'Kulüp Neon', g: 2 }, { n: 'Teras 34', g: 2 }, { n: 'Kokteyl Odası', g: 3 }, { n: 'Gece Kuşu', g: 3 }];
const BARPOS = [4, 9, 18, 23, 32, 37, 46, 51], SPICYPOS = [6, 12, 20, 26, 34, 40, 48, 54], GCOL = ['#ff6fae', '#19c3cf', '#a0522d', '#7a9e1f'];

const rnd = a => a[Math.floor(Math.random() * a.length)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function wait(R, ms) { const g = R.gid; await sleep(ms); if (R.gid !== g) throw new Error('stale'); }
const unit = R => ({ hafif: 'yudum', normal: 'shot', agir: 'shot', sifir: 'ceza' })[R.settings.lvl] || 'shot';
const barName = (R, i) => R.settings.bars?.[i] || DEFAULT_BARS[i];
function draw(R, key, list) {
  R.bags = R.bags || {};
  let b = R.bags[key];
  if (!b || !b.length || b.src !== list) { b = list.slice().sort(() => Math.random() - .5); b.src = list; R.bags[key] = b; }
  return b.pop();
}
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, n);

function buildBoard(mode) {
  let seed = 7;
  const R = mode === 'fix' ? () => ((seed = (seed * 16807) % 2147483647) / 2147483647) : Math.random;
  const arr = [];
  for (const k in POOL) for (let i = 0; i < POOL[k]; i++) arr.push(k);
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  const b = [];
  for (let i = 0; i < SIZE; i++) b.push(CORNERS[i] || (BARPOS.includes(i) ? 'bar' + BARPOS.indexOf(i) : SPICYPOS.includes(i) ? 'spicy' : arr.pop()));
  return b;
}

/* ---------------- odalar ---------------- */
const rooms = new Map();
function newCode() {
  const L = 'ABCDEFGHJKLMNPRSTUVYZ';
  let c;
  do { c = Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(''); } while (rooms.has(c));
  return c;
}
function freshPlayer(p) { Object.assign(p, { pos: 0, shots: 0, shield: false, skip: 0, accent: 0, buddy: null, laps: 0, lapBonus: false }); return p; }

function tileView(R, k, i) {
  const u = unit(R);
  if (CORN[k]) return { k, kind: 'cor', label: CORN[k][0], sub: CORN[k][1].replace('{u}', u), color: CORN[k][2] };
  if (k.startsWith('bar')) { const bi = +k.slice(3), b = BARS[bi]; return { k: 'bar', kind: 'bar', label: barName(R, bi), color: GCOL[b.g], owner: R.own[bi] ?? null }; }
  return { k, kind: 'n', label: TILES[k][0].replace('{u}', u), color: CAT[TILES[k][1]] };
}
function avView(R, p) {
  if (!p.av) return null;
  if (p.av.type === 'icon') return 'icon:' + p.av.key;
  return `img:/av/${R.code}/${p.av.aid}`;
}
function setAv(p, d) {
  if (d && typeof d.icon === 'string' && PAWNS.includes(d.icon)) { p.av = { type: 'icon', key: d.icon }; return true; }
  if (d && typeof d.img === 'string' && d.img.startsWith('data:image/jpeg;base64,') && d.img.length < 120000) {
    const buf = Buffer.from(d.img.slice(23), 'base64');
    if (buf.length > 100 && buf[0] === 0xff && buf[1] === 0xd8) { p.av = { type: 'img', aid: crypto.randomBytes(6).toString('hex'), buf }; return true; }
  }
  return false;
}
function view(R) {
  return {
    code: R.code, phase: R.phase, settings: R.settings, unit: unit(R), turn: R.turn, dice: R.dice, rollId: R.rollId, busy: R.busy,
    players: R.players.map(p => ({ name: p.name, color: p.color, bot: !!p.bot, av: avView(R, p), connected: p.connected, pos: p.pos, shots: p.shots, shield: p.shield, skip: p.skip, accent: p.accent, buddy: p.buddy, laps: p.laps, bars: Object.values(R.own).filter(o => o === R.players.indexOf(p)).length })),
    board: R.board.map((k, i) => tileView(R, k, i)), rules: R.rules, log: R.log.slice(0, 8), chat: (R.chat || []).slice(-25),
    prompt: R.prompt && { id: R.prompt.id, to: R.prompt.to, title: R.prompt.title, text: R.prompt.text, color: R.prompt.color, options: R.prompt.options.map(o => o.t), input: R.prompt.input || null },
    effect: R.effect, result: R.result
  };
}
const push = R => { R.touched = Date.now(); io.to(R.code).emit('state', view(R)); };
const sfx = (R, s) => io.to(R.code).emit('sfx', s);
const log = (R, t) => { R.log.unshift(t); if (R.log.length > 40) R.log.pop(); };

/* --------- sorular: sırası gelen telefona (ya da ana ekrana) seçenek gönder --------- */
function ask(R, to, title, text, options, color, input) {
  if (R.phase !== 'game') return Promise.reject(new Error('stale'));
  return new Promise(resolve => {
    const id = crypto.randomBytes(4).toString('hex');
    R.prompt = { id, to, title, text, color: color || '#e3262b', options: options.map(o => typeof o === 'string' ? { t: o, v: o } : o), input };
    R.pending = { id, resolve };
    push(R);
    const bp = R.players[to];
    if (bp && bp.bot) setTimeout(() => {
      if (!R.pending || R.pending.id !== id) return;
      const opts = R.prompt.options, o = input ? opts[0] : opts[Math.floor(Math.random() * opts.length)];
      const res = R.pending.resolve; R.pending = null; R.prompt = null; push(R); res(o.v);
    }, 1600 + Math.random() * 1400);
  });
}
const info = (R, to, title, text, color) => ask(R, to, title, text, ['Tamam'], color);
async function pick(R, to, title, text, exclude, color) {
  const opts = R.players.map((p, i) => ({ t: p.name, v: i })).filter(o => !exclude.includes(o.v));
  if (!opts.length) return null;
  return ask(R, to, title, text, opts, color);
}
function drink(R, p, n, via) {
  if (n <= 0) return;
  if (p.shield && !via) { p.shield = false; log(R, `${p.name} kalkanını kullandı, içmedi`); return; }
  p.shots += n;
  if (p.buddy != null && !via) { const b = R.players[p.buddy]; if (b && b !== p) { b.shots += n; log(R, `${b.name}, eşi ${p.name} için ${n} ${unit(R)} içti`); } }
}
async function drinkM(R, to, list, n, title, text) {
  const u = unit(R);
  const names = list.map(p => p.name + (p.shield ? ' (kalkanı var)' : '')).join(', ');
  await ask(R, to, title, `${text ? text + '\n' : ''}${names}: ${n} ${u}`, ['İçildi'], '#e3262b');
  list.forEach(p => drink(R, p, n));
  log(R, `${list.map(p => p.name).join(', ')}: ${n} ${u}`);
}

/* ---------------- tur akışı ---------------- */
async function doTurn(R) {
  R.busy = true;
  const me = R.turn, p = R.players[me];
  try {
    const v = 1 + Math.floor(Math.random() * 6);
    R.dice = v; R.rollId++; sfx(R, 'roll'); push(R);
    await wait(R, 2100);
    log(R, `${p.name} ${v} attı`);
    await wait(R, 700); // ana ekran kamerası piyona yaklaşsın
    await move(R, p, v);
    await wait(R, 650); // kareye vardıktan sonra kısa bir an
    if (await afterMove(R, p, me)) return;
    await land(R, p, me);
    if (R.phase === 'game') endTurn(R);
  } catch (e) { if (e.message === 'stale') return; console.error(e); R.prompt = null; R.pending = null; if (R.phase === 'game') endTurn(R); }
}
async function move(R, p, n) {
  const dir = Math.sign(n);
  for (let i = 0; i < Math.abs(n); i++) {
    p.pos = (p.pos + dir + SIZE) % SIZE;
    if (dir > 0 && p.pos === 0) { p.laps++; p.lapBonus = true; sfx(R, 'lap'); }
    sfx(R, dir > 0 ? 'step' : 'back'); push(R);
    await wait(R, 380);
  }
}
async function afterMove(R, p, me) {
  if (R.settings.laps && p.laps >= R.settings.laps) { finish(R, p); return true; }
  if (p.lapBonus) {
    p.lapBonus = false; log(R, `${p.name} turu tamamladı (${p.laps})`);
    const q = await pick(R, me, 'Maaş günü', `${p.name} başlangıçtan geçti. Kime 2 ${unit(R)} dağıtıyorsun?`, [me], '#1d1a16');
    if (q != null) await drinkM(R, me, [R.players[q]], 2, 'Maaş günü', '');
  }
  return false;
}
async function land(R, p, me, depth = 0) {
  const k = R.board[p.pos], u = unit(R), P = i => R.players[i];
  if (k === 'START') return;
  if (k === 'jail') { log(R, `${p.name} hapishaneyi ziyaret etti`); return info(R, me, 'Hapishane', 'Sadece ziyaret. İçeridekilere el salla.', '#5a4a3a'); }
  if (k === 'park') { const q = await pick(R, me, 'Bar molası', `${p.name}, kime 1 ${u} ikram ediyorsun?`, [me], '#2fa36b'); if (q != null) await drinkM(R, me, [P(q)], 1, 'İkram', ''); return; }
  if (k === 'gojail') { await info(R, me, 'Hapse gir', `${p.name} doğruca hapse. Başlangıçtan geçmeden, maaş almadan. 1 ${u} iç ve bir tur bekle.`, '#e3262b'); p.pos = 14; p.skip = 1; push(R); return drinkM(R, me, [p], 1, 'Hücre servisi', ''); }
  if (k.startsWith('bar')) return barLand(R, p, me, +k.slice(3));
  const col = CAT[TILES[k][1]];
  switch (k) {
    case 'shot': return drinkM(R, me, [p], 1, 'İç bakalım', '');
    case 'shot2': return drinkM(R, me, [p], 2, 'Çift', '');
    case 'target': { const q = await pick(R, me, 'Kurban seç', `${p.name}, kim 2 ${u} içsin?`, [me], col); if (q != null) await drinkM(R, me, [P(q)], 2, 'Hedef vuruldu', ''); return; }
    case 'all': return drinkM(R, me, R.players, 1, 'Herkes içer', 'Şerefe.');
    case 'fall': await info(R, me, 'Şelale', `Herkes aynı anda içmeye başlar. ${p.name} bırakmadan sağındaki bırakamaz, o bırakmadan da onun sağındaki.`, col); R.players.forEach(x => drink(R, x, 1)); log(R, 'Şelale yapıldı'); return;
    case 'selfie': { const q = await pick(R, me, 'Grup selfie', `${p.name} herkesle bir selfie çeksin. Fotoğrafta en kötü çıkan kim?`, [], col); if (q != null) await drinkM(R, me, [P(q)], 1, 'Fotoğraf yalan söylemez', ''); return; }
    case 'safe': log(R, `${p.name} güvende`); return info(R, me, 'Güvenli bölge', 'Bu tur rahat. Bir nefes al.', col);
    case 'water': log(R, `${p.name} su içti`); return info(R, me, 'Su molası', `${p.name} ve isteyen herkes bir bardak su içsin. Gece uzun.`, col);
    case 'truth': return card(R, p, me, 'truth');
    case 'dare': return card(R, p, me, 'dare');
    case 'tod': { const c = await ask(R, me, 'Doğruluk mu cesaret mi?', `${p.name}, seç.`, ['Doğruluk', 'Cesaret'], col); return card(R, p, me, c === 'Doğruluk' ? 'truth' : 'dare'); }
    case 'rule': {
      let v = await ask(R, me, 'Kural koy', `${p.name}, masaya bir kural koy. Oyun boyunca geçerli, bozan +1 ceza alır.`, [{ t: 'Rastgele kural', v: '__rnd' }], '#3b82e6', { placeholder: 'Örn: Sol elle içilir', submit: 'Ekle' });
      v = v === '__rnd' ? rnd(RULES) : clean(v, 90) || rnd(RULES);
      R.rules.push(v); if (R.rules.length > 6) R.rules.shift(); log(R, `${p.name} kural koydu: ${v}`); return;
    }
    case 'spicy': {
      const list = R.settings.spicy?.length ? R.settings.spicy : DEFAULT_SPICY;
      let txt = draw(R, 'spicy', list), n = 3;
      const m = txt.match(/^(.*?)\s*\|\s*(\d{1,2})\s*$/); if (m) { txt = m[1]; n = Math.max(1, Math.min(10, +m[2])); }
      const v = await ask(R, me, 'Ya yap ya iç', `${txt}\nYapmazsan ${n} ${u}.`, [{ t: 'Yaptım', v: 'ok' }, { t: `${n} ${u} içerim`, v: 'drink' }], CAT.spicy);
      if (v === 'drink') return drinkM(R, me, [p], n, 'Korktun', '');
      log(R, `${p.name} cesur görevi yaptı`); sfx(R, 'buy'); return;
    }
    case 'custom': {
      const list = R.settings.custom?.length ? R.settings.custom : EXTRA_EX, ex = !R.settings.custom?.length;
      const v = await ask(R, me, ex ? 'Ekstra soru (örnek)' : 'Ekstra soru', rnd(list), [{ t: 'Yaptım', v: 'ok' }, { t: `Yapmadım (2 ${u})`, v: 'pass' }], '#3b82e6');
      if (v === 'pass') return drinkM(R, me, [p], 2, 'Yapmayan içer', '');
      log(R, `${p.name} ekstra soruyu yaptı`); return;
    }
    case 'reflex': return info(R, me, 'Refleks!', rnd(REFLEX) + '\nKaybeden olursa "Ceza yaz" ile +1 verin.', col);
    case 'coin': {
      await ask(R, me, 'Yazı tura', `Tura: 2 ${u} · Yazı: 1 ${u}`, ['At'], col);
      const tura = Math.random() < .5; R.effect = { type: 'coin', res: tura ? 'TURA' : 'YAZI', id: Date.now() }; sfx(R, 'coin'); push(R);
      await wait(R, 3400); R.effect = null;
      return drinkM(R, me, [p], tura ? 2 : 1, tura ? 'Tura geldi' : 'Yazı geldi', '');
    }
    case 'tkm': {
      const q = await pick(R, me, 'Taş kağıt makas', `${p.name}, rakibini seç. Üç el oynayın, kaybeden 2 ${u}.`, [me], col); if (q == null) return;
      const l = await ask(R, me, 'Kim kaybetti?', `${p.name} vs ${P(q).name}`, [{ t: p.name, v: me }, { t: P(q).name, v: q }], col);
      return drinkM(R, me, [P(l)], 2, 'Kaybettin', '');
    }
    case 'bomb': {
      const cat = rnd(CATS);
      await ask(R, me, 'Bomba', `Kategori: ${cat}\n${p.name} başlar. Bir örnek söyle, bombayı (bardağı) sağına ver. Takılan ya da tekrar eden olmaz. Ne zaman patlayacağını kimse bilmiyor.`, ['Başlat'], col);
      const total = 10000 + Math.random() * 20000;
      R.effect = { type: 'bomb', cat, id: Date.now() }; push(R);
      await wait(R, total);
      R.effect = { type: 'boom', id: Date.now() }; sfx(R, 'boom'); push(R);
      const q = await pick(R, me, 'BOOM', 'Bomba kimin elinde patladı?', [], '#e3262b'); R.effect = null;
      if (q != null) await drinkM(R, me, [P(q)], 2, 'Patladın', '');
      return;
    }
    case 'duel': {
      const q = await pick(R, me, 'Zar düellosu', `${p.name}, kime meydan okuyorsun? Düşük atan 2 ${u} içer.`, [me], col); if (q == null) return;
      const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
      R.effect = { type: 'duel', a, b, an: p.name, bn: P(q).name, id: Date.now() }; sfx(R, 'roll'); push(R);
      await wait(R, 3200); R.effect = null;
      if (a === b) return drinkM(R, me, [p, P(q)], 1, 'Berabere', `${a} – ${b}. İkiniz de içiyorsunuz.`);
      return drinkM(R, me, [a < b ? p : P(q)], 2, 'Düello bitti', `${a} – ${b}`);
    }
    case 'back': await info(R, me, '2 geri', 'Biraz geri git.', col); return move(R, p, -2);
    case 'portal': {
      await info(R, me, 'Işınlan', `${p.name} 4 kare ileri uçuyor. Konduğu karenin görevini de yapacak.`, col);
      await move(R, p, 4);
      if (await afterMove(R, p, me)) return;
      log(R, `${p.name} ışınlandı`);
      if (depth < 3) return land(R, p, me, depth + 1);
      return;
    }
    case 'slide': await info(R, me, 'Kaydırak', 'Kaydın, 5 kare geri.', col); return move(R, p, -5);
    case 'swap': {
      const q = await pick(R, me, 'Yer değiştir', `${p.name}, kiminle yer değiştirmek istiyorsun? Yeni karendeki görevi de yapacaksın.`, [me], col);
      if (q == null) return;
      [p.pos, P(q).pos] = [P(q).pos, p.pos]; sfx(R, 'step'); push(R);
      log(R, `${p.name} ile ${P(q).name} yer değiştirdi`);
      await wait(R, 500);
      if (depth < 3) return land(R, p, me, depth + 1);
      return;
    }
    case 'accent': p.accent = 3; log(R, `${p.name} 3 tur aksanlı`); return info(R, me, 'Aksanla konuş', `${p.name} sonraki 3 turu boyunca bir aksanla konuşmak zorunda. Unutursa ceza yazın.`, col);
    case 'buddy': { const q = await pick(R, me, 'İçki eşi', `${p.name}, birini seç. Oyun boyunca sen her içtiğinde o da içecek.`, [me], col); if (q != null) { p.buddy = q; log(R, `${P(q).name}, ${p.name} oyuncusunun içki eşi oldu`); } return; }
    case 'shield': p.shield = true; log(R, `${p.name} kalkan aldı`); return info(R, me, 'Kalkan', 'Bir sonraki içme cezan iptal. Saklamaya değer.', col);
    case 'skip': p.skip = 1; log(R, `${p.name} bir tur kaybetti`); return info(R, me, 'Tur kaybı', `${p.name} bir sonraki turunu pas geçecek.`, col);
  }
}
async function barLand(R, p, me, bi) {
  const bar = { ...BARS[bi], n: barName(R, bi) }, o = R.own[bi], col = GCOL[bar.g], u = unit(R);
  if (o == null) {
    const v = await ask(R, me, bar.n, `Bu mekan satılık. Tapu bedeli: 1 ${u}.\nMekanına gelen herkes sana giriş ücreti olarak 1 ${u} içer. Aynı renkten iki mekanın olursa ücret 2 olur.`, [{ t: `Satın al (1 ${u})`, v: 'buy' }, { t: 'Geç', v: 'no' }], col);
    if (v === 'buy') { R.own[bi] = me; p.shots += 1; sfx(R, 'buy'); log(R, `${p.name}, ${bar.n} mekanını satın aldı`); }
    return;
  }
  if (o === me) { const q = await pick(R, me, bar.n, `Kendi mekanındasın. Müessesenin ikramı: kime 1 ${u}?`, [me], col); if (q != null) await drinkM(R, me, [R.players[q]], 1, 'Müessesenin ikramı', ''); return; }
  const op = R.players[o], full = BARS.every((b, i) => b.g !== bar.g || R.own[i] === o), n = full ? 2 : 1;
  return drinkM(R, me, [p], n, 'Giriş ücreti', `${bar.n} ${op.name} oyuncusunun.${full ? ' Renk seti tamam, ücret ikiye katlandı.' : ''}`);
}
async function card(R, p, me, type) {
  const deck = type === 'truth' ? TRUTH : DARE, pool = R.settings.lvl === 'agir' ? deck.soft.concat(deck.hard, deck.hard) : deck.soft;
  const v = await ask(R, me, type === 'truth' ? 'Doğruluk' : 'Cesaret', rnd(pool), [{ t: 'Yaptım', v: 'ok' }, { t: `Pas (2 ${unit(R)})`, v: 'pass' }], '#3b82e6');
  if (v === 'pass') return drinkM(R, me, [p], 2, 'Pas geçti', '');
  log(R, `${p.name} ${type === 'truth' ? 'doğruyu söyledi' : 'cesaret gösterdi'}`);
}
function maybeBot(R) {
  const p = R.players[R.turn], g = R.gid;
  if (!p || !p.bot || R.phase !== 'game') return;
  setTimeout(() => { if (R.gid === g && R.phase === 'game' && !R.busy && !R.prompt && R.players[R.turn] === p) doTurn(R); }, 1500 + Math.random() * 1000);
}
function endTurn(R) {
  const n = R.players.length;
  let i = R.turn;
  for (let g = 0; g < n; g++) {
    i = (i + 1) % n;
    const q = R.players[i];
    if (q.skip > 0) { q.skip--; log(R, `${q.name} turu pas geçti`); continue; }
    break;
  }
  R.turn = i;
  const c = R.players[i]; if (c.accent > 0) c.accent--;
  R.busy = false; R.prompt = null; push(R);
  io.to(R.code).emit('yourturn', i);
  maybeBot(R);
}
function finish(R, p) {
  R.gid = (R.gid || 0) + 1;
  R.phase = 'over'; R.busy = false; R.prompt = null; R.pending = null; R.effect = null;
  const by = [...R.players].sort((a, b) => b.shots - a.shots);
  const bc = R.players.map((x, i) => Object.values(R.own).filter(o => o === i).length), bm = Math.max(0, ...bc);
  R.result = {
    winner: p ? p.name : null, most: by[0]?.name, least: by[by.length - 1]?.name, baron: bm ? R.players[bc.indexOf(bm)].name : null,
    table: by.map(x => ({ name: x.name, color: x.color, shots: x.shots }))
  };
  if (p) log(R, `${p.name} kazandı`);
  sfx(R, 'win'); push(R);
}
function startGame(R) {
  R.gid = (R.gid || 0) + 1;
  R.players.forEach(freshPlayer);
  Object.assign(R, { phase: 'game', board: buildBoard(R.settings.brd), own: {}, turn: 0, rules: [], log: [], prompt: null, pending: null, effect: null, result: null, busy: false, dice: 1 });
  log(R, 'Oyun başladı. İlk sıra: ' + R.players[0].name);
  push(R); io.to(R.code).emit('yourturn', 0);
  maybeBot(R);
}

/* ---------------- bağlantılar ---------------- */
io.on('connection', sock => {
  let R = null, role = null, myId = null;
  const meIdx = () => R ? R.players.findIndex(p => p.id === myId) : -1;
  const isHost = () => role === 'host' && R;

  sock.on('host:create', () => {
    const code = newCode(), token = crypto.randomBytes(8).toString('hex');
    R = { code, hostToken: token, settings: { lvl: 'normal', laps: 1, brd: 'mix', bars: DEFAULT_BARS.slice(), custom: [], spicy: [] }, players: [], phase: 'lobby', board: buildBoard('mix'), own: {}, turn: 0, rules: [], log: [], prompt: null, pending: null, effect: null, result: null, busy: false, dice: 1, rollId: 0, touched: Date.now() };
    rooms.set(code, R); role = 'host'; sock.join(code);
    sock.emit('hosted', { code, token }); push(R);
  });
  sock.on('host:resume', d => {
    const r = rooms.get(String(d?.code || ''));
    if (!r || r.hostToken !== d.token) return sock.emit('hosted', null);
    R = r; role = 'host'; sock.join(R.code); sock.emit('hosted', { code: R.code, token: R.hostToken }); push(R);
  });
  sock.on('join', d => {
    const r = rooms.get(clean(d?.code, 4).toUpperCase());
    if (!r) return sock.emit('joinError', 'Böyle bir oda yok. Kodu kontrol et.');
    const id = clean(d?.id, 40), name = clean(d?.name, 16);
    let p = r.players.find(x => x.id === id && id);
    if (!p) {
      if (!name) return sock.emit('joinError', 'Bir isim yaz.');
      if (r.players.length >= 10) return sock.emit('joinError', 'Oda dolu (en fazla 10 kişi).');
      if (r.players.some(x => x.name.toLowerCase() === name.toLowerCase())) return sock.emit('joinError', 'Bu isim alınmış, başka bir isim seç.');
      const used = new Set(r.players.map(x => x.color));
      p = freshPlayer({ id: id || crypto.randomBytes(8).toString('hex'), name, color: COLORS.find(c => !used.has(c)) || COLORS[0] });
      setAv(p, d?.av); r.players.push(p); log(r, `${name} katıldı`);
    }
    p.connected = true; R = r; role = 'player'; myId = p.id; sock.join(r.code);
    sock.emit('joined', { id: p.id, index: r.players.indexOf(p), code: r.code }); push(r);
  });
  sock.on('setAvatar', d => {
    if (!R || role !== 'player') return;
    const p = R.players.find(x => x.id === myId);
    if (p && setAv(p, d)) push(R);
  });
  sock.on('host:settings', d => {
    if (!isHost() || R.phase !== 'lobby') return;
    if (['hafif', 'normal', 'agir', 'sifir'].includes(d?.lvl)) R.settings.lvl = d.lvl;
    if ([0, 1, 2].includes(d?.laps)) R.settings.laps = d.laps;
    if (['mix', 'fix'].includes(d?.brd)) R.settings.brd = d.brd;
    if (Array.isArray(d?.bars)) R.settings.bars = DEFAULT_BARS.map((x, i) => clean(d.bars[i], 20) || x);
    if (Array.isArray(d?.spicy)) R.settings.spicy = d.spicy.map(x => clean(x, 160)).filter(Boolean).slice(0, 80);
    if (Array.isArray(d?.custom)) R.settings.custom = d.custom.map(x => clean(x, 140)).filter(Boolean).slice(0, 60);
    push(R);
  });
  sock.on('host:addBot', () => {
    if (!isHost() || R.phase !== 'lobby' || R.players.length >= 10) return;
    let n = 1; while (R.players.some(x => x.name === 'Bot ' + n)) n++;
    const used = new Set(R.players.map(x => x.color));
    const p = freshPlayer({ id: 'bot-' + crypto.randomBytes(6).toString('hex'), name: 'Bot ' + n, color: COLORS.find(c => !used.has(c)) || COLORS[0], bot: true, connected: true });
    p.av = { type: 'icon', key: rnd(PAWNS) };
    R.players.push(p); log(R, `${p.name} eklendi (test)`); push(R);
  });
  sock.on('host:kick', i => {
    if (!isHost() || R.phase !== 'lobby' || !R.players[i]) return;
    const p = R.players.splice(i, 1)[0];
    io.to(R.code).emit('kicked', p.name); log(R, `${p.name} çıkarıldı`); push(R);
  });
  sock.on('host:start', () => { if (isHost() && R.phase !== 'game' && R.players.length >= 2) startGame(R); });
  sock.on('host:lobby', () => { if (isHost()) { R.gid = (R.gid || 0) + 1; R.pending = null; Object.assign(R, { phase: 'lobby', prompt: null, effect: null, result: null, busy: false }); R.players.forEach(freshPlayer); push(R); } });
  sock.on('host:end', () => { if (isHost() && R.phase === 'game') finish(R, null); });

  sock.on('roll', () => {
    if (!R || R.phase !== 'game' || R.busy || R.prompt) return;
    const cur = R.players[R.turn];
    if (meIdx() === R.turn || (isHost() && !cur.connected)) doTurn(R);
  });
  sock.on('host:roll', () => { if (isHost() && R.phase === 'game' && !R.busy && !R.prompt) doTurn(R); });
  sock.on('answer', d => {
    if (!R || !R.prompt || !R.pending || d?.id !== R.prompt.id) return;
    if (!(isHost() || meIdx() === R.prompt.to)) return;
    let v;
    if (d.text != null && R.prompt.input) v = clean(d.text, 90);
    else { const o = R.prompt.options[d.i]; if (!o) return; v = o.v; }
    const res = R.pending.resolve; R.pending = null; R.prompt = null; push(R); res(v);
  });
  sock.on('chat', d => {
    if (!R || role !== 'player') return;
    const p = R.players.find(x => x.id === myId); if (!p) return;
    const text = clean(d?.text, 140); if (!text) return;
    const now = Date.now(); if (sock.lastChat && now - sock.lastChat < 800) return; sock.lastChat = now;
    R.chat = R.chat || [];
    const m = { id: now + '-' + Math.random().toString(36).slice(2, 6), n: p.name, c: p.color, av: avView(R, p), t: text };
    R.chat.push(m); if (R.chat.length > 60) R.chat.shift();
    io.to(R.code).emit('chatmsg', m); push(R);
  });
  sock.on('penalty', i => {
    if (!R || R.phase !== 'game' || !R.players[i]) return;
    const by = isHost() ? 'Ana ekran' : R.players[meIdx()]?.name; if (!by) return;
    const now = Date.now(); if (sock.lastPen && now - sock.lastPen < 1500) return; sock.lastPen = now;
    R.players[i].shots += 1; log(R, `${by}, ${R.players[i].name} oyuncusuna ceza yazdı (+1)`); push(R);
  });
  sock.on('disconnect', () => {
    if (R && role === 'player') { const p = R.players.find(x => x.id === myId); if (p) { p.connected = false; push(R); } }
  });
});

setInterval(() => { const lim = Date.now() - 8 * 3600e3; for (const [c, r] of rooms) if (r.touched < lim) rooms.delete(c); }, 600e3);

srv.listen(PORT, () => {
  const ip = lanIP();
  console.log('\n  SHOT YOLU hazır!\n');
  console.log(`  Ana ekran (laptop/TV):  http://localhost:${PORT}/host`);
  console.log(`  Telefonlar:             http://${ip}:${PORT}   (aynı Wi-Fi, ya da ekrandaki QR)\n`);
  console.log(`  Telefonlar bağlanamazsa ana ekranı Wi-Fi adresinle aç: http://<Wi-Fi IPv4>:${PORT}/host`);
  console.log('  (Wi-Fi adresini görmek için yeni bir cmd penceresinde: ipconfig)\n');
});
