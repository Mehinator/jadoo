// Shared helpers: DOM, randomness, Persian digits, Jalali dates, abjad, share cards.

/* ── DOM ── */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : String(kid));
  }
  return el;
}
export const sleep = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms));

/* ── Randomness ── */
export function rand(n) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; }
/** Random item that skips the ones this same list gave most recently (about half the list), so tries in a row don't repeat. Two-item lists stay a plain coin toss. */
const recent = new WeakMap();
export function pick(arr) {
  const keep = (arr.length - 1) >> 1, last = recent.get(arr) || [];
  const free = arr.map((_, i) => i).filter(i => !last.includes(i));
  const i = free[rand(free.length)];
  recent.set(arr, keep ? [...last, i].slice(-keep) : []);
  return arr[i];
}
export function shuffle(arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** Deterministic RNG from a string: same seed → same reading (daily fortunes). */
export function seeded(str) {
  let x = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { x = Math.imul(x ^ str.charCodeAt(i), 3432918353); x = (x << 13) | (x >>> 19); }
  let s = x >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const spick = (r, arr) => arr[Math.floor(r() * arr.length)];

/* ── Persian digits ── */
const FA = '۰۱۲۳۴۵۶۷۸۹';
export const fa = x => String(x).replace(/\d/g, d => FA[d]);

/* ── Jalali calendar (via Intl, no tables) ── */
export const JMONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
const PF = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' });
export function toJalali(date) {
  const p = {};
  for (const x of PF.formatToParts(date)) p[x.type] = x.value;
  return { y: parseInt(p.year, 10), m: parseInt(p.month, 10), d: parseInt(p.day, 10) };
}
const localUTC = (d = new Date()) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
export const todayJalali = () => toJalali(localUTC());
/** Jalali → Date (UTC midnight), or null if the date doesn't exist. */
export function jalaliToDate(jy, jm, jd) {
  const offset = jm <= 6 ? (jm - 1) * 31 + jd - 1 : 186 + (jm - 7) * 30 + jd - 1;
  const base = Date.UTC(jy + 621, 2, 20) + offset * 864e5;
  for (const k of [0, 1, -1, 2, -2, 3, -3]) {
    const d = new Date(base + k * 864e5), j = toJalali(d);
    if (j.y === jy && j.m === jm && j.d === jd) return d;
  }
  return null;
}
export const todayKey = () => { const j = todayJalali(); return `${j.y}-${j.m}-${j.d}`; };
export const todayLabel = () => {
  const j = todayJalali(), wd = new Intl.DateTimeFormat('fa-IR', { weekday: 'long' }).format(new Date());
  return `${wd} ${fa(j.d)} ${JMONTHS[j.m - 1]} ${fa(j.y)}`;
};
export const daysBetween = (a, b) => Math.round((b - a) / 864e5);
export const todayUTC = localUTC;

/* ── Astrology tables shared by several fals ── */
export const ELEMENTS = {
  fire: { fa: 'آتشی', word: 'آتش', traits: 'پرشور، شجاع و پرانرژی؛ زود تصمیم می‌گیری و دیگران را با شوقت گرم می‌کنی. مراقب عجله و زودرنجی باش.', color: 'سرخ و نارنجی' },
  earth: { fa: 'خاکی', word: 'خاک', traits: 'صبور، واقع‌بین و قابل‌اعتماد؛ آرام ولی محکم پیش می‌روی. مراقب لجبازی و نگرانی بیش از حد باش.', color: 'سبز و قهوه‌ای' },
  air: { fa: 'بادی', word: 'باد', traits: 'باهوش، اجتماعی و کنجکاو؛ ایده‌هایت تمامی ندارد و هم‌صحبتی با تو لذت دارد. مراقب پراکندگی و بی‌قراری باش.', color: 'زرد و آبی آسمانی' },
  water: { fa: 'آبی', word: 'آب', traits: 'حساس، مهربان و شهودی؛ حال دیگران را زودتر از خودشان می‌فهمی. مراقب دل‌نازکی و غرق شدن در غصه باش.', color: 'آبی و نقره‌ای' },
};
export const ELEMENT_ORDER = ['fire', 'earth', 'air', 'water'];
// Jalali months line up with the zodiac: Farvardin = Aries … Esfand = Pisces.
export const SIGNS = [
  { fa: 'حمل', pic: 'قوچ', el: 'fire', planet: 'مریخ', day: 'سه‌شنبه' },
  { fa: 'ثور', pic: 'گاو', el: 'earth', planet: 'زهره', day: 'جمعه' },
  { fa: 'جوزا', pic: 'دوپیکر', el: 'air', planet: 'عطارد', day: 'چهارشنبه' },
  { fa: 'سرطان', pic: 'خرچنگ', el: 'water', planet: 'ماه', day: 'دوشنبه' },
  { fa: 'اسد', pic: 'شیر', el: 'fire', planet: 'خورشید', day: 'یکشنبه' },
  { fa: 'سنبله', pic: 'خوشه', el: 'earth', planet: 'عطارد', day: 'چهارشنبه' },
  { fa: 'میزان', pic: 'ترازو', el: 'air', planet: 'زهره', day: 'جمعه' },
  { fa: 'عقرب', pic: 'کژدم', el: 'water', planet: 'مریخ', day: 'سه‌شنبه' },
  { fa: 'قوس', pic: 'کماندار', el: 'fire', planet: 'مشتری', day: 'پنجشنبه' },
  { fa: 'جدی', pic: 'بزغاله', el: 'earth', planet: 'زحل', day: 'شنبه' },
  { fa: 'دلو', pic: 'دلو آب', el: 'air', planet: 'زحل', day: 'شنبه' },
  { fa: 'حوت', pic: 'ماهی', el: 'water', planet: 'مشتری', day: 'پنجشنبه' },
];

/* ── Abjad (حروف ابجد) ── */
const ABJ = {
  'ا': 1, 'آ': 1, 'أ': 1, 'إ': 1, 'ء': 1, 'ب': 2, 'پ': 2, 'ج': 3, 'چ': 3, 'د': 4, 'ه': 5, 'ة': 5,
  'و': 6, 'ؤ': 6, 'ز': 7, 'ژ': 7, 'ح': 8, 'ط': 9, 'ی': 10, 'ي': 10, 'ئ': 10, 'ى': 10,
  'ک': 20, 'ك': 20, 'گ': 20, 'ل': 30, 'م': 40, 'ن': 50, 'س': 60, 'ع': 70, 'ف': 80, 'ص': 90,
  'ق': 100, 'ر': 200, 'ش': 300, 'ت': 400, 'ث': 500, 'خ': 600, 'ذ': 700, 'ض': 800, 'ظ': 900, 'غ': 1000,
};
export function abjad(str) {
  let total = 0; const parts = [];
  for (const ch of String(str)) { const v = ABJ[ch]; if (v) { total += v; parts.push([ch, v]); } }
  return { total, parts };
}
export const hasPersian = s => abjad(s).parts.length > 0;
export const normalizeFa = text => fa(text).toLowerCase().normalize('NFKC')
  .replace(/[يىئ]/g,'ی').replace(/ك/g,'ک').replace(/[أإآ]/g,'ا').replace(/[ةۀ]/g,'ه')
  .replace(/[\u064B-\u065F\u0670ـ]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
/** Traditional reading: remainder of 4 → element, remainder of 12 → zodiac sign. */
export const elementOf = n => ELEMENT_ORDER[(((n - 1) % 4) + 4) % 4];
export const signOf = n => SIGNS[(((n - 1) % 12) + 12) % 12];

/* ── Local memory (only on this device) ── */
const sessionData = new Map();
export const store = {
  get(k, def = null) {
    if (sessionData.has(k)) return sessionData.get(k);
    try { return JSON.parse(localStorage.getItem('jadoo.' + k)) ?? def; } catch { return def; }
  },
  set(k, v) {
    try { localStorage.setItem('jadoo.' + k, JSON.stringify(v)); sessionData.delete(k); }
    catch { sessionData.set(k,v); }
  },
  clear() {
    sessionData.clear();
    try {
      for (const key of Object.keys(localStorage)) if (key.startsWith('jadoo.')) localStorage.removeItem(key);
    } catch { /* private browsing */ }
  }
};
/* ── Sound: a short magical chime on each reveal (off switch in the header) ── */
let actx = null;
export const sound = { on: () => !store.get('mute', false), set: v => store.set('mute', !v) };
const audio = () => (actx ||= new (window.AudioContext || window.webkitAudioContext)());
/** Phones only allow sound after a touch: wake the audio on the first one. */
export function primeAudio() {
  addEventListener('pointerdown', () => { try { if (sound.on()) audio().resume(); } catch { /* no audio */ } }, { once: true });
}
export function chime(kind = 'reveal') {
  if (!sound.on()) return;
  try {
    const a = audio(); a.resume();
    const notes = kind === 'rank' ? [523.25, 659.25, 783.99, 1046.5] : [783.99, 1174.66, 1567.98];
    notes.forEach((f, i) => {
      const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + 0.02 + i * 0.1;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 1.2);
    });
  } catch { /* no audio here */ }
}

export function visitStreak() {
  const today = todayKey(), y = toJalali(new Date(todayUTC().getTime() - 864e5));
  const yKey = `${y.y}-${y.m}-${y.d}`;
  const s = store.get('streak', {});
  if (s.last !== today) { s.n = s.last === yKey ? (s.n || 0) + 1 : 1; s.last = today; store.set('streak', s); }
  return s.n;
}

/* ── Form pieces ── */
export function field(label, control, hint) {
  return h('label', { class: 'field' }, h('span', {}, label), control, hint ? h('small', {}, hint) : null);
}
export const textInput = (props = {}) => h('input', { class: 'input', type: 'text', autocomplete: 'off', ...props });
export function select(options, value, props = {}) {
  const s = h('select', { class: 'input', ...props });
  options.forEach(([v, label]) => s.append(h('option', { value: v }, label)));
  if (value != null) s.value = String(value);
  return s;
}
export function monthSelect(value, props = {}) {
  return select(JMONTHS.map((m, i) => [i + 1, `${m} (${SIGNS[i].fa})`]), value, props);
}
/** Jalali birth date: three selects, remembered on this device. */
export function birthDateField(label = 'تاریخ تولد') {
  const saved = store.get('birth', { y: 1375, m: 1, d: 1 });
  const ty = todayJalali().y;
  const years = []; for (let y = ty; y >= 1300; y--) years.push([y, fa(y)]);
  const days = []; for (let d = 1; d <= 31; d++) days.push([d, fa(d)]);
  const d = select(days, saved.d, { 'aria-label': 'روز' });
  const m = select(JMONTHS.map((n, i) => [i + 1, n]), saved.m, { 'aria-label': 'ماه' });
  const y = select(years, saved.y, { 'aria-label': 'سال' });
  const wrap = h('div', { class: 'field' }, h('span', {}, label), h('div', { class: 'date-row' }, d, m, y), h('small', {}, 'تاریخ شمسی. فقط روی همین دستگاه ذخیره می‌شود.'));
  return {
    el: wrap,
    value() {
      const v = { y: +y.value, m: +m.value, d: +d.value };
      const date = jalaliToDate(v.y, v.m, v.d);
      if (date && date <= todayUTC()) store.set('birth', v);
      return { ...v, date };
    },
  };
}

/* ── Story card (1080×1920 PNG) ── */
function wrapLines(ctx, text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const w of para.split(/\s+/)) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out;
}
/** shape: optional points on a unit circle (a talisman), drawn between the title and the text. */
export async function shareCard({ title, lines = [], shape = null }) {
  try { await document.fonts?.ready; } catch { /* ignore */ }
  const W = 1080, H = 1920, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const sky = x.createRadialGradient(W / 2, 0, 30, W / 2, 0, H);
  sky.addColorStop(0, '#462455'); sky.addColorStop(.55, '#1b122d'); sky.addColorStop(1, '#100b1b');
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  const r = seeded(title);
  for (let i = 0; i < 160; i++) { x.globalAlpha = 0.15 + r() * 0.6; x.fillStyle = r() > 0.85 ? '#F2C35B' : '#F3EFFC'; x.beginPath(); x.arc(r() * W, r() * H, r() * 2.4 + 0.4, 0, 7); x.fill(); }
  x.globalAlpha = 1;
  x.strokeStyle = '#F2C35B'; x.lineWidth = 3; x.strokeRect(64, 64, W - 128, H - 128);
  x.lineWidth = 1; x.strokeRect(77, 77, W - 154, H - 154);
  for (const px of [77,W-77]) for (const py of [77,H-77]) {
    x.save(); x.translate(px,py); x.rotate(Math.PI/4); x.fillStyle = '#ffdb91';
    x.fillRect(-10,-10,20,20); x.restore();
  }
  x.direction = 'rtl'; x.textAlign = 'center';
  // Measure first, then centre the whole block vertically.
  x.font = '800 62px Vazirmatn, Tahoma, sans-serif';
  const titleLines = wrapLines(x, title, W - 260);
  let size = 50, body, lh;
  const SH = shape ? 460 : 0;
  do { x.font = `400 ${size}px Vazirmatn, Tahoma, sans-serif`; body = wrapLines(x, lines.join('\n'), W - 260); lh = size * 1.75; size -= 2; } while (body.length * lh > H - 900 - SH && size > 26);
  const blockH = 132 + 110 + titleLines.length * 84 + 50 + SH + body.length * lh;
  let y = Math.max(230, (H - blockH) / 2 + 100);
  x.fillStyle = '#F2C35B'; x.font = '700 132px Amiri, Vazirmatn, serif'; x.fillText('جادو', W / 2, y);
  y += 170;
  x.fillStyle = '#F3EFFC'; x.font = '800 62px Vazirmatn, Tahoma, sans-serif';
  for (const l of titleLines) { x.fillText(l, W / 2, y, W - 240); y += 84; }
  y += 50;
  if (shape) {
    const cx = W / 2, cy = y + 190, R = 190;
    x.strokeStyle = '#5A4E86'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, R + 14, 0, 7); x.stroke();
    x.strokeStyle = '#F2C35B'; x.lineWidth = 9; x.lineJoin = x.lineCap = 'round'; x.beginPath();
    shape.forEach(([px, py], i) => (i ? x.lineTo : x.moveTo).call(x, cx + px * R * 0.88, cy + py * R * 0.88)); x.stroke();
    x.fillStyle = '#F2C35B'; x.beginPath(); x.arc(cx + shape[0][0] * R * 0.88, cy + shape[0][1] * R * 0.88, 16, 0, 7); x.fill();
    y += SH;
  }
  x.fillStyle = '#D9D1EE'; x.font = `400 ${size + 2}px Vazirmatn, Tahoma, sans-serif`;
  for (const l of body) { x.fillText(l, W / 2, y, W - 240); y += lh; }
  x.fillStyle = '#A59BC6'; x.font = '400 36px Vazirmatn, Tahoma, sans-serif';
  x.fillText('فقط برای سرگرمی · جادو', W / 2, H - 140);
  const blob = await new Promise(res => c.toBlob(res, 'image/png'));
  const file = new File([blob], 'jadoo-fal.png', { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'جادو' }); return 'shared'; }
    catch (e) { if (e.name === 'AbortError') return 'cancelled'; }
  }
  // No share sheet (desktop, or a sandboxed frame that blocks downloads): show the picture to save by hand.
  const url = URL.createObjectURL(blob);
  const close = h('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, 'بستن');
  const dlg = h('dialog', { class: 'sheet', 'aria-label': 'عکس استوری' },
    h('img', { src: url, alt: title, width: 1080, height: 1920 }),
    h('p', { class: 'fine' }, 'برای ذخیره، دکمهٔ دانلود را بزن یا انگشتت را روی تصویر نگه دار.'),
    h('div', { class: 'btn-row' }, h('a', { class: 'btn btn-sm', href: url, download: 'jadoo-fal.png' }, 'دانلود عکس'), close));
  close.onclick = () => dlg.close();
  dlg.addEventListener('close', () => { dlg.remove(); URL.revokeObjectURL(url); });
  document.body.append(dlg); dlg.showModal();
  return 'shown';
}

