// Sorcery: spell sigils, the cauldron, esfand against the evil eye, witch name, wand, candle wax, past life, aura.
import { h, fa, pick, rand, shuffle, sleep, seeded, spick, field, textInput, monthSelect, store, todayKey, JMONTHS } from '../core.js';

const errorBox = () => h('p', { class: 'error', role: 'alert' });
const need = (input, box, msg) => { if (input.value.trim()) { box.textContent = ''; return false; } box.textContent = msg; input.focus(); return true; };
const kv = pairs => h('div', { class: 'kv' }, pairs.map(([k, v]) => h('div', {}, h('b', {}, k), h('span', {}, v))));
const section = (title, ...kids) => h('div', { class: 'section' }, h('h3', {}, title), ...kids);
let uid = 0; // unique ids for SVG filters

/** A radio group of chips; returns the element and a getter for the chosen index. */
function choice(label, opts, start = null) {
  let value = start;
  const g = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': label });
  opts.forEach((o, i) => {
    const b = h('button', { class: 'chip', type: 'button', role: 'radio', 'aria-checked': String(i === start) }, o);
    b.onclick = () => { value = i; g.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-checked', String(c === b))); };
    g.append(b);
  });
  return { el: g, get: () => value };
}
const qcard = (n, q, el) => h('div', { class: 'qcard' }, h('h3', {}, `${fa(n)}. ${q}`), el);

/* ───────── Sigil (spell crafter) ───────── */
const ALPHA = [...'ابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی'];
const NORM = { 'آ': 'ا', 'أ': 'ا', 'إ': 'ا', 'ة': 'ه', 'ي': 'ی', 'ى': 'ی', 'ك': 'ک', 'ؤ': 'و', 'ئ': 'ی' };
function sigilLetters(text) {
  const all = [...text].map(c => NORM[c] || c).filter(c => ALPHA.includes(c));
  const run = dropVowels => {
    const keep = [];
    const marks = all.map(c => { const drop = keep.includes(c) || (dropVowels && 'اوی'.includes(c)); if (!drop) keep.push(c); return [c, drop]; });
    return { marks, keep };
  };
  const r = run(true);
  return r.keep.length >= 2 ? r : run(false);
}
const angle = i => i / ALPHA.length * Math.PI * 2 - Math.PI / 2;
const sigilPoints = keep => keep.map(c => { const a = angle(ALPHA.indexOf(c)); return [Math.cos(a), Math.sin(a)]; });
function sigilSVG(keep) {
  const R = 92, pts = sigilPoints(keep).map(([x, y]) => [x * R, y * R]);
  const n = v => v.toFixed(1);
  const ring = ALPHA.map((c, i) => `<text x="${n(Math.cos(angle(i)) * 119)}" y="${n(Math.sin(angle(i)) * 119)}"${keep.includes(c) ? ' class="on"' : ''}>${c}</text>`).join('');
  const d = 'M' + pts.map(p => p.map(n).join(' ')).join(' L');
  const [x0, y0] = pts[0], [x1, y1] = pts.at(-1), [xp, yp] = pts.at(-2);
  const L = Math.hypot(x1 - xp, y1 - yp) || 1, nx = -(y1 - yp) / L * 11, ny = (x1 - xp) / L * 11;
  return `<svg class="sigil" viewBox="-140 -140 280 280" role="img" aria-label="طلسم تو روی چرخ حروف">
<circle r="135" class="o"/><circle r="104" class="i"/>${ring}
<path d="${d}" class="p" pathLength="1"/><circle cx="${n(x0)}" cy="${n(y0)}" r="7" class="s"/>
<line x1="${n(x1 + nx)}" y1="${n(y1 + ny)}" x2="${n(x1 - nx)}" y2="${n(y1 - ny)}" class="e"/></svg>`;
}
const SYL = ['سا', 'را', 'نو', 'شا', 'می', 'تا', 'ها', 'زو', 'دا', 'کا', 'لو', 'ما', 'ری', 'نا', 'هو', 'یا', 'شو', 'رو', 'دی', 'سو'];
const ward = r => Array.from({ length: 3 }, () => Array.from({ length: 2 + Math.floor(r() * 2) }, () => spick(r, SYL)).join('')).join(' ');
const WEEK = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
const CANDLES = ['سفید', 'طلایی', 'سبز', 'سرخ', 'بنفش', 'آبی'];

const sigil = {
  id: 'sigil', cat: 'magic', mark: 'طلسم', title: 'طلسم‌ساز',
  blurb: 'آرزویت را بنویس؛ حروفش روی چرخ جادو به هم وصل می‌شوند و طلسم مخصوص خودت ساخته می‌شود.',
  tags: 'طلسم جادو سیگیل آرزو دعا نویسی ورد افسون جادوگری',
  about: 'ساختن نشانه‌ی جادویی از حروف یک آرزو، رسمی قدیمی است که جادوگرهای اروپایی قرن بیستم دوباره زنده‌اش کردند: حروف تکراری و صدادار را خط می‌زنند و بقیه را روی چرخ حروف به هم وصل می‌کنند تا آرزو در یک شکل پنهان شود. این‌جا همان کار با الفبای فارسی انجام می‌شود. فقط برای سرگرمی است و هیچ اثر واقعی ندارد.',
  render(stage, ui) {
    const wish = h('textarea', { class: 'input', rows: 2, maxlength: 80, placeholder: 'مثلاً: امسال به سفر دلخواهم می‌روم' });
    const msg = errorBox();
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'طلسمم را بساز');
    const work = h('div', { class: 'work' });
    stage.append(field('آرزویت را طوری بنویس که انگار اتفاق افتاده', wish, 'کوتاه و روشن، با حروف فارسی. آرزویت جایی ذخیره یا فرستاده نمی‌شود.'), msg, btn, work);
    btn.onclick = async () => {
      const text = wish.value.trim();
      const { marks, keep } = sigilLetters(text);
      if (keep.length < 2) { msg.textContent = 'آرزویت را با حروف فارسی بنویس؛ دست‌کم چند حرف.'; wish.focus(); return; }
      msg.textContent = ''; ui.clear(); btn.disabled = true;
      const row = h('div', { class: 'letters-row' }, marks.map(([c]) => h('span', {}, c)));
      work.replaceChildren(h('p', { class: 'prompt' }, 'حروف تکراری و صدادار خط می‌خورند…'), row);
      for (const [i, [, drop]] of marks.entries()) if (drop) { row.children[i].classList.add('x'); await sleep(110); }
      await sleep(350);
      const wrap = h('div', { class: 'sigil-wrap', html: sigilSVG(keep) });
      const charge = h('button', { class: 'btn btn-wide', type: 'button' }, 'طلسم را فعال کن');
      work.append(h('p', { class: 'prompt' }, `${fa(keep.length)} حرف ماند و روی چرخ حروف به هم وصل شد:`), wrap, charge);
      btn.disabled = false;
      charge.onclick = async () => {
        charge.disabled = true;
        wrap.classList.add('charging');
        for (const n of ['۳', '۲', '۱']) { charge.textContent = `نیرو در حال جمع شدن… ${n}`; await sleep(750); }
        wrap.classList.replace('charging', 'active');
        charge.textContent = 'طلسم فعال شد';
        const r = seeded('sigil:' + text);
        const words = ward(r), day = spick(r, WEEK), candle = spick(r, CANDLES);
        ui.result([
          h('h2', {}, 'طلسم تو آماده است'),
          h('div', { class: 'sigil-wrap active', html: sigilSVG(keep) }),
          section('ورد طلسم', h('p', { class: 'big ward' }, words)),
          kv([['روز قدرت طلسم', day], ['رنگ شمع کنارش', candle]]),
          section('دستور کار', h('p', {}, 'هفت شب، پیش از خواب سه بار به طلسم نگاه کن و وردش را آرام بخوان. بعد فراموشش کن؛ جادوگرها می‌گویند طلسم وقتی کارش را شروع می‌کند که فراموشش کنی.')),
          h('p', {}, 'آرزویت در این شکل پنهان است؛ هیچ‌کس از روی طلسم نمی‌فهمد چه خواسته‌ای.'),
        ], { title: 'طلسم من', lines: [`ورد: ${words}`, `روز قدرت: ${day}`], shape: sigilPoints(keep) });
      };
    };
  },
};

/* ───────── Cauldron ───────── */
const ASPECTS = { love: 'عشق', luck: 'بخت', courage: 'شجاعت', calm: 'آرامش', wisdom: 'خرد', guard: 'محافظت' };
const ING = [
  ['rose', 'گلبرگ گل سرخ', '#D94A6A', { love: 3 }],
  ['cinnamon', 'دارچین', '#A0522D', { love: 2, courage: 1 }],
  ['mandrake', 'ریشه‌ی مهرگیاه', '#8B6B3E', { love: 1, courage: 1, wisdom: 1 }],
  ['coin', 'سکه‌ی طلای کهنه', '#E8B84A', { luck: 3 }],
  ['saffron', 'زعفران', '#F28C28', { luck: 2, calm: 1 }],
  ['cat', 'موی گربه‌ی سیاه', '#3A3348', { luck: 1, wisdom: 1, guard: 1 }],
  ['phoenix', 'خاکستر ققنوس', '#E2552B', { courage: 3 }],
  ['dragon', 'دندان اژدها', '#E9E4D4', { courage: 2, guard: 1 }],
  ['borage', 'گل گاوزبان', '#6C7BD9', { calm: 3 }],
  ['moon', 'اشک ماه', '#BFD7F2', { calm: 2, wisdom: 1 }],
  ['simorgh', 'پر سیمرغ', '#3FB8A6', { wisdom: 3 }],
  ['dew', 'شبنم سحر', '#9BE3E0', { wisdom: 2, luck: 1 }],
  ['esfand', 'اسپند', '#C9B27A', { guard: 3 }],
  ['salt', 'نمک دریا', '#F4F1EA', { guard: 2, calm: 1 }],
];
const POTIONS = {
  'love-1': ['شربت دلبری', 'یک لبخندت امروز دو برابر اثر دارد. فقط یک لبخند؛ زیاده‌روی نکن!'],
  'love-2': ['معجون مهر', 'کسی که فکرش را می‌کنی، امروز بی‌دلیل یادت می‌افتد.'],
  'love-3': ['اکسیر عشق جاودان', 'قوی‌ترین معجون عشق این دیگ. یک قطره‌اش دلی را که سرد شده دوباره گرم می‌کند.'],
  'luck-1': ['شربت سکه', 'امروز شاید پولی در جیب یک لباس قدیمی پیدا کنی.'],
  'luck-2': ['معجون بخت بلند', 'این هفته برای درخواست، معامله یا شروع کار تازه خوش‌یمن است.'],
  'luck-3': ['اکسیر کیمیا', 'همانی که کیمیاگرها قرن‌ها دنبالش بودند: دست به هر چه بزنی طلا می‌شود. (فعلاً به‌صورت استعاری!)'],
  'courage-1': ['شربت دل‌وجرئت', 'برای فرستادن پیامی که مدت‌هاست در دلت مانده، کافی است.'],
  'courage-2': ['معجون شیردل', 'حرفی را که باید بزنی، امروز می‌زنی و صدایت نمی‌لرزد.'],
  'courage-3': ['اکسیر هفت‌خان', 'زور رستم در هفت‌خان، در یک شیشه. هیچ دیوی جلودارت نیست.'],
  'calm-1': ['شربت خواب ناز', 'امشب زود خوابت می‌برد و خواب‌های خوش می‌بینی.'],
  'calm-2': ['معجون آرامش', 'نگرانی‌ها مثل مه صبح کنار می‌روند.'],
  'calm-3': ['اکسیر سکوت دریا', 'هیچ طوفانی آرامشت را به هم نمی‌زند؛ حتی گروه خانوادگی!'],
  'wisdom-1': ['شربت هوش', 'جواب یک سؤال قدیمی امروز ناگهان به ذهنت می‌رسد.'],
  'wisdom-2': ['معجون بینش', 'آدم‌ها را همان‌طور که هستند می‌بینی، نه آن‌طور که نشان می‌دهند.'],
  'wisdom-3': ['اکسیر سیمرغ', 'دانایی هزارساله‌ی سیمرغ در یک جرعه. از امروز هر پندی بدهی، شنیده می‌شود.'],
  'guard-1': ['شربت سپر', 'حرف‌های منفی امروز از رویت سر می‌خورند.'],
  'guard-2': ['معجون نگهبان', 'چشم‌زخم و حسادت از خانه‌ات دور می‌ماند.'],
  'guard-3': ['اکسیر حصار نور', 'حصاری از نور دورت کشیده شد؛ هیچ انرژی بدی از آن رد نمی‌شود.'],
  chaos: ['معجون قُل‌قُلی', 'مواد با هم دعوا کردند! این معجون اثری ندارد جز اینکه تا یک ساعت سکسکه کنی.'],
  'secret-myth': ['اکسیر اسطوره‌ها', 'سه موجود افسانه‌ای در یک دیگ! هر کاری شروع کنی، قصه‌اش سال‌ها تعریف می‌شود.'],
  'secret-yalda': ['معجون شب یلدا', 'بلندترین شب سال در یک شیشه: دورهمی گرم، انار، و آدم‌هایی که دوستت دارند.'],
  'secret-night': ['معجون شب‌گرد', 'رازهای شب برایت باز می‌شوند؛ امشب خوابی می‌بینی که یادت می‌ماند.'],
};
const SECRETS = { 'dragon+phoenix+simorgh': 'secret-myth', 'coin+moon+rose': 'secret-yalda', 'cat+mandrake+moon': 'secret-night' };
function brew(ids) {
  const sums = {};
  for (const id of ids) for (const [a, v] of Object.entries(ING.find(x => x[0] === id)[3])) sums[a] = (sums[a] || 0) + v;
  const secret = SECRETS[[...ids].sort().join('+')];
  if (secret) return { id: secret, sums, tier: 0 };
  const max = Math.max(...Object.values(sums));
  const tops = Object.keys(sums).filter(a => sums[a] === max);
  if (tops.length > 1) return { id: 'chaos', sums, tier: 0 };
  const tier = max >= 6 ? 3 : max >= 4 ? 2 : 1;
  return { id: `${tops[0]}-${tier}`, sums, tier };
}
function mix(ids) {
  if (!ids.length) return '#3A2F5C';
  const rgb = [0, 0, 0];
  for (const id of ids) { const c = ING.find(x => x[0] === id)[2]; for (let k = 0; k < 3; k++) rgb[k] += parseInt(c.slice(1 + 2 * k, 3 + 2 * k), 16) / ids.length; }
  return `rgb(${rgb.map(Math.round).join(' ')})`;
}
const POT_SVG = `<svg class="pot" viewBox="0 0 200 190" aria-hidden="true">
<g class="fire"><path d="M62 186 Q70 158 80 186Z"/><path d="M88 186 Q100 150 112 186Z"/><path d="M120 186 Q130 160 138 186Z"/></g>
<path class="leg" d="M52 150 L42 178 M148 150 L158 178"/>
<path class="body" d="M28 70 Q26 168 100 168 Q174 168 172 70Z"/>
<ellipse class="liquid" cx="100" cy="70" rx="70" ry="15"/>
<circle class="bub b1" cx="78" cy="70" r="5"/><circle class="bub b2" cx="112" cy="68" r="4"/><circle class="bub b3" cx="96" cy="72" r="3"/>
<line class="spoon" x1="100" y1="14" x2="112" y2="70"/>
<ellipse class="rim" cx="100" cy="70" rx="74" ry="17"/></svg>`;

const cauldron = {
  id: 'cauldron', cat: 'magic', mark: 'دیگ', title: 'دیگ جادوگر',
  blurb: 'سه ماده‌ی جادویی در دیگ بریز و هم بزن؛ ببین چه معجونی می‌پزی. ۲۲ معجون برای کشف کردن، چندتایش رازآلود!',
  tags: 'معجون دیگ جادوگر کیمیا اکسیر جادو بازی سیمرغ ققنوس',
  about: 'در قصه‌های همه‌ی سرزمین‌ها، جادوگر دیگی دارد که در آن گیاه و سنگ و چیزهای عجیب را می‌جوشاند. این دیگ یک بازی است: هر ماده بوی یکی از شش نیرو را می‌دهد و ترکیب‌ها معجون‌های متفاوتی می‌سازند. معجون‌هایی که کشف می‌کنی روی همین دستگاه می‌مانند.',
  render(stage, ui) {
    const chosen = [];
    const box = h('div', { class: 'potbox', html: POT_SVG });
    const count = h('p', { class: 'prompt', 'aria-live': 'polite' });
    const stir = h('button', { class: 'btn btn-wide', type: 'button', disabled: true }, 'هم بزن');
    const chips = h('div', { class: 'chips' });
    const paint = () => {
      box.querySelector('.liquid').style.fill = mix(chosen);
      count.textContent = chosen.length < 3 ? `${fa(chosen.length)} از ۳ ماده در دیگ` : 'دیگ پر شد؛ حالا هم بزن!';
      stir.disabled = chosen.length < 3;
      chips.querySelectorAll('.chip').forEach(c => { c.disabled = chosen.length >= 3 && c.getAttribute('aria-pressed') !== 'true'; });
    };
    for (const [id, name, color] of ING) {
      const b = h('button', { class: 'chip', type: 'button', 'aria-pressed': 'false' }, h('i', { class: 'swatch', style: `background:${color}` }), name);
      b.onclick = () => {
        const on = b.getAttribute('aria-pressed') === 'true';
        if (on) chosen.splice(chosen.indexOf(id), 1);
        else {
          if (chosen.length >= 3) return;
          chosen.push(id);
          const drop = h('i', { class: 'drop', style: `background:${color};inset-inline-start:${40 + rand(20)}%` });
          box.append(drop); setTimeout(() => drop.remove(), 700);
        }
        b.setAttribute('aria-pressed', String(!on));
        paint();
      };
      chips.append(b);
    }
    stage.append(box, count, h('p', { class: 'fine' }, 'سه ماده انتخاب کن (با زدن دوباره، ماده از دیگ بیرون می‌آید):'), chips, stir);
    paint();
    stir.onclick = async () => {
      stir.disabled = true;
      box.querySelector('.pot').classList.add('stir');
      await sleep(1600);
      box.querySelector('.pot').classList.remove('stir');
      const p = brew(chosen);
      const [name, effect] = POTIONS[p.id];
      const found = new Set(store.get('potions', []));
      const isNew = !found.has(p.id);
      found.add(p.id); store.set('potions', [...found]);
      const all = Object.keys(POTIONS);
      const power = p.id === 'chaos' ? 'بی‌اثر' : p.tier ? '★'.repeat(p.tier) + '☆'.repeat(3 - p.tier) : 'معجون راز';
      ui.result([
        isNew ? h('p', { class: 'badge-new' }, 'کشف تازه!') : null,
        h('h2', {}, name),
        h('div', { class: 'vial', style: `--potion:${mix(chosen)}`, 'aria-hidden': 'true' }),
        h('p', { class: 'big' }, effect),
        kv([['قدرت', power], ['دستور پخت', chosen.map(id => ING.find(x => x[0] === id)[1]).join('، ')]]),
        section('نیروهای این معجون', h('div', { class: 'bars' }, Object.entries(p.sums).sort((a, b) => b[1] - a[1]).map(([a, v]) =>
          h('div', { class: 'bar' }, h('b', {}, ASPECTS[a]), h('span', { class: 'meter' }, h('i', { style: `width:${Math.min(100, v / 6 * 100)}%` })), h('small', {}, fa(v)))))),
        section(`کتاب معجون‌های تو: ${fa(found.size)} از ${fa(all.length)} کشف شده`,
          h('div', { class: 'namegrid' }, all.map(k => h('span', { class: found.has(k) ? '' : 'unknown' }, found.has(k) ? POTIONS[k][0] : '؟؟؟')))),
        h('p', { class: 'fine' }, 'راهنما: هر ماده بوی یکی از شش نیرو را می‌دهد. سه ماده که نیرویشان یکی باشد، اکسیر سه‌ستاره می‌سازند. سه معجون راز هم فقط با ترکیب‌های خاص پخته می‌شوند.'),
        h('button', { class: 'btn btn-sm', type: 'button', onclick: () => { chosen.length = 0; chips.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', 'false')); paint(); ui.clear(); stage.scrollIntoView({ block: 'start' }); } }, 'یک معجون دیگر بپز'),
      ], { title: `معجون من: ${name}`, lines: [effect, '', `${fa(found.size)} از ${fa(all.length)} معجون را کشف کرده‌ام`] });
    };
  },
};

/* ───────── Esfand against the evil eye ───────── */
const SUSPECTS = [
  'همسایه‌ای که خریدهایت را دید', 'فامیلی که عکس سفرت را دید', 'همکاری که تشویقی‌ات را شنید',
  'کسی که گفت «چه لاغر شدی!»', 'یک غریبه در صف نانوایی', 'کسی که پرسید «کی عروسیته؟»',
  'دوستی که لباس تازه‌ات را دید', 'کسی که نمره‌ات را فهمید', 'آشنایی که دید چقدر خوشحالی',
];
const VERSE = ['اسپند و اسپند دونه', 'اسپند سی‌وسه دونه', 'بترکه چشم حسود', 'و بخیل و بیگونه'];
const BRAZIER = `<svg class="brazier-svg" viewBox="0 0 200 110" aria-hidden="true">
<path class="bowl" d="M18 38 Q100 128 182 38Z"/><ellipse class="coals" cx="100" cy="40" rx="78" ry="10"/>
<circle class="coal" cx="62" cy="40" r="6"/><circle class="coal" cx="92" cy="42" r="7"/><circle class="coal" cx="124" cy="39" r="6"/><circle class="coal" cx="146" cy="41" r="5"/>
<path class="foot" d="M70 92 L60 108 H140 L130 92"/></svg>`;
const esfand = {
  id: 'esfand', cat: 'magic', mark: 'دود', title: 'اسپند دود کن',
  blurb: 'چشم‌زخم امروزت را بسنج، یک مشت اسپند روی آتش بریز و ببین چشم حسود چطور می‌ترکد!',
  tags: 'اسپند اسفند چشم زخم چشم حسود نظر بلا دفع جادو ایرانی',
  about: 'دود کردن اسپند (اسفند) برای دور کردن چشم‌زخم از رسم‌های قدیمی ایرانی است: دانه‌ها را روی زغال گداخته می‌ریزند، دانه‌ها با صدا می‌ترکند و شعر معروف «اسپند و اسپند دونه» را می‌خوانند. این‌جا نسخه‌ی بی‌دود و بی‌خطرش را داری.',
  render(stage, ui) {
    const who = textInput({ placeholder: 'خودم', maxlength: 30 });
    const meter = h('i', { style: 'width:0%' });
    const level = h('p', { class: 'prompt', 'aria-live': 'polite' }, 'سطح چشم‌زخم هنوز سنجیده نشده.');
    const suspects = h('ul', { class: 'list' });
    const brazier = h('div', { class: 'brazier', html: BRAZIER });
    const verse = h('div', { class: 'verse', 'aria-live': 'polite' });
    const measure = h('button', { class: 'btn btn-wide', type: 'button' }, 'چشم‌زخم را بسنج');
    const burn = h('button', { class: 'btn btn-wide', type: 'button', hidden: true }, 'یک مشت اسپند بریز');
    stage.append(field('برای چه کسی اسپند دود می‌کنی؟', who), measure, h('div', { class: 'meter eye' }, meter), level, suspects, brazier, verse, burn);
    let lv = 0;
    const name = () => who.value.trim() || 'تو';
    measure.onclick = async () => {
      ui.clear(); verse.replaceChildren(); brazier.classList.remove('smoking');
      const r = seeded('eye:' + todayKey() + ':' + name());
      lv = 38 + Math.floor(r() * 59);
      meter.style.width = '0%'; await sleep(50);
      meter.style.width = lv + '%';
      level.textContent = `سطح چشم‌زخم ${name()} امروز: ${fa(lv)}٪ ${lv > 75 ? '(خیلی زیاد!)' : lv > 55 ? '(زیاد)' : '(متوسط)'}`;
      suspects.replaceChildren(h('li', {}, h('b', {}, 'مظنون‌های اصلی:')), ...shuffle(SUSPECTS).slice(0, 2).map(s => h('li', {}, s)));
      burn.hidden = false; burn.disabled = false;
    };
    burn.onclick = async () => {
      burn.disabled = true; measure.disabled = true;
      for (let i = 0; i < 16; i++) {
        const s = h('i', { class: 'seed', style: `inset-inline-start:${22 + rand(56)}%;animation-delay:${rand(500)}ms` });
        brazier.append(s); setTimeout(() => { s.classList.add('pop'); setTimeout(() => s.remove(), 400); }, 650 + rand(700));
      }
      await sleep(700);
      brazier.classList.add('smoking');
      for (const line of VERSE) { verse.append(h('p', {}, line)); await sleep(750); }
      const after = 1 + rand(5);
      meter.style.width = after + '%';
      level.textContent = `سطح چشم‌زخم ${name()}: ${fa(after)}٪`;
      const times = store.get('esfand', 0) + 1; store.set('esfand', times);
      measure.disabled = false;
      ui.result([
        h('h2', {}, 'چشم حسود ترکید!'),
        h('p', { class: 'big' }, `چشم‌زخم ${name()} از ${fa(lv)}٪ رسید به ${fa(after)}٪.`),
        h('div', { class: 'poem' }, VERSE.map(l => h('p', {}, l))),
        h('p', {}, times > 1 ? `این ${fa(times)}مین باری است که این‌جا اسپند دود کرده‌ای.` : 'اولین اسپندت را دود کردی. فردا دوباره سر بزن؛ چشم‌زخم هر روز عوض می‌شود.'),
      ], { title: 'برایم اسپند دود کردند', lines: [...VERSE, '', `چشم‌زخم: ${fa(lv)}٪ ← ${fa(after)}٪`] });
    };
  },
};

/* ───────── Witch name ───────── */
const W_NAMES = ['آذرفر', 'ماه‌سیما', 'شب‌آویز', 'اخترنوش', 'زرین‌گیس', 'سایه‌ران', 'مهرآوا', 'کیمیانوش', 'دودباف', 'سپیدبال', 'تیرنوش', 'نیلوفرسا', 'ماهتیسا', 'شب‌نوا', 'فروغ‌تاب', 'آتش‌ناز', 'مه‌پری', 'ستاره‌چین', 'بادران', 'کهرباگون', 'شبدرنگ', 'آبان‌دخت', 'رازبان', 'سیم‌تاب'];
const W_TITLES = ['بافنده‌ی طوفان‌ها', 'نگهبان دروازه‌ی ماه', 'خواننده‌ی ستاره‌ها', 'رام‌کننده‌ی آتش', 'کیمیاگر رؤیاها', 'استاد سایه‌ها', 'دوست کلاغ‌ها', 'نگهبان چشمه‌ی زندگی', 'نجواگر باد', 'پاسدار گنج‌های گم‌شده', 'شکارچی طلسم‌ها', 'نگارنده‌ی کتاب سرنوشت'];
const W_PLACES = ['کوه دماوند', 'جنگل‌های هیرکانی', 'کویر لوت', 'دره‌ی الموت', 'جزیره‌ی هرمز', 'باغ‌های شیراز', 'غارهای علی‌صدر', 'قله‌ی سبلان', 'کرانه‌ی خزر', 'بادگیرهای یزد', 'قلعه‌ی رودخان', 'کوچه‌های کاشان', 'تخت‌جمشید', 'دریاچه‌ی ارومیه'];
const W_POWERS = ['دیدن خواب‌هایی که درست درمی‌آیند', 'حرف زدن با پرنده‌ها', 'پیدا کردن هر چیز گم‌شده', 'آرام کردن هر دعوا با یک نگاه', 'فهمیدن دروغ از لرزش صدا', 'دم کردن چایی که غم را می‌برد', 'عوض کردن حال‌وهوای هر مهمانی', 'بیدار شدن یک دقیقه قبل از زنگ ساعت', 'دیدن رنگ هاله‌ی آدم‌ها', 'بردن همه‌ی بازی‌های تخته', 'شنیدن فکر گربه‌ها', 'روشن کردن شمع با یک نگاه'];
const W_WEAK = ['جلوی شیرینی بی‌دفاعی', 'اگر صبحانه نخوری، جادویت کار نمی‌کند', 'با صدای جاروبرقی قدرتت قطع می‌شود', 'نمی‌توانی جلوی خنده‌ات را در جلسه‌ی جدی بگیری', 'جادوهایت روی خودت اثر نمی‌کند', 'دم غروب کمی بی‌حوصله می‌شوی', 'وقتی گرسنه‌ای، وردها را برعکس می‌خوانی', 'هر گربه‌ای جادویت را می‌دزدد', 'بدون موسیقی نمی‌توانی ورد بخوانی', 'زیادی به همه اعتماد می‌کنی'];
const W_FAMILIAR = ['جغد سپید', 'گربه‌ی سیاه', 'کلاغ زبان‌دان', 'روباه نقره‌ای', 'مار سبز کوچک', 'یوز ایرانی', 'سنجاب زرد', 'قورباغه‌ی طلایی', 'پروانه‌ی شب‌تاب', 'لاک‌پشت هزارساله', 'شاهین', 'خرگوش سفید'];
const W_COLOR = ['بنفش شب', 'سبز زمردی', 'طلایی', 'آبی نیلی', 'سرخ یاقوتی', 'نقره‌ای ماه', 'فیروزه‌ای', 'کهربایی'];
const witchname = {
  id: 'witchname', cat: 'magic', mark: 'ساحر', title: 'نام جادوگری تو',
  blurb: 'اگر جادوگر بودی اسمت چه بود؟ لقب، سرزمین، قدرت ویژه، نقطه‌ی ضعف و جانور همراهت را بگیر.',
  tags: 'اسم جادوگری جادوگر ساحر نام لقب بازی',
  about: 'در قصه‌ها و افسانه‌ها، جادوگرها اسم و لقبی دارند که از سرزمین و قدرتشان می‌آید. این بازی با اسم و ماه تولدت، نام جادوگری تو را می‌سازد؛ با همان اسم و ماه همیشه همان نتیجه را می‌گیری.',
  render(stage, ui) {
    const nm = textInput({ placeholder: 'مثلاً نازنین', maxlength: 30 });
    const mo = monthSelect(store.get('birth')?.m || 1);
    const msg = errorBox();
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'نام جادوگری‌ام را بگو');
    stage.append(h('div', { class: 'form-2' }, field('اسمت', nm), field('ماه تولدت', mo)), msg, btn);
    btn.onclick = () => {
      if (need(nm, msg, 'اول اسمت را بنویس.')) return;
      const m = Number(mo.value), r = seeded('witch:' + nm.value.trim() + ':' + m);
      const wn = spick(r, W_NAMES), title = W_TITLES[m - 1], place = spick(r, W_PLACES);
      const power = spick(r, W_POWERS), weak = spick(r, W_WEAK), fam = spick(r, W_FAMILIAR), color = spick(r, W_COLOR);
      ui.result([
        h('p', { class: 'eyebrow' }, `${nm.value.trim()}، از امروز تو را این‌طور صدا می‌زنند:`),
        h('h2', { class: 'answer' }, wn),
        h('p', { class: 'big' }, `${title}، از ${place}`),
        kv([['قدرت ویژه', power], ['نقطه‌ی ضعف', weak], ['جانور همراه', fam], ['رنگ جادو', color]]),
      ], { title: `نام جادوگری من: ${wn}`, lines: [`${title}، از ${place}`, '', `قدرت ویژه: ${power}`, `جانور همراه: ${fam}`, `نقطه‌ی ضعف: ${weak}`] });
    };
  },
};

/* ───────── Wand ───────── */
const WOODS = [
  ['سرو', '#6B5434', 'ایستاده و سربلند در هر طوفانی'], ['چنار', '#B08A5B', 'سخاوتمند و سایه‌گستر'], ['انار', '#8E3B3B', 'پرشور و پربرکت'],
  ['بید مجنون', '#9C9361', 'احساساتی و عمیق'], ['گز کویری', '#A88F6A', 'صبور در سخت‌ترین روزها'], ['بلوط زاگرس', '#5C4128', 'قدرتمند و وفادار'],
  ['انجیر', '#8A7357', 'شیرین و رازدار'], ['توت', '#6E4A57', 'مهربان و دست‌ودلباز'], ['بادام', '#C49A6C', 'پر از امید و شروع تازه'],
  ['شمشاد', '#D9C38E', 'دقیق و منظم'], ['زیتون', '#8C8B5A', 'صلح‌جو و آرام'], ['گردو', '#4E3626', 'دانا و ژرف‌اندیش'],
];
const CORES = [
  ['پر سیمرغ', 'دانایی و شفا'], ['پر هما', 'بخت بلند'], ['اخگر آتشی هزارساله', 'شجاعت بی‌پایان'], ['موی یال اسبی سپید', 'وفاداری'],
  ['شبنم گل نیلوفر', 'دل پاک و آرام'], ['فلس ماهی سپید خزر', 'سفرهای دور'], ['گرد ستاره‌ی دنباله‌دار', 'رؤیاپردازی'], ['ریشه‌ی مهرگیاه', 'جادوی عشق'],
];
const FLEX = ['سخت و محکم', 'کمی انعطاف‌پذیر', 'بسیار انعطاف‌پذیر', 'نرم و فرمان‌بردار'];
const wandSVG = wood => `<svg class="wand" viewBox="0 0 300 50" aria-hidden="true">
<path d="M14 18 Q10 25 14 32 L60 31 L252 27 L252 23 L60 19Z" fill="${wood}"/>
<path d="M22 19.5 L250 23.6" stroke="#fff" stroke-opacity=".25" stroke-width="1.5"/>
<rect x="34" y="17.5" width="5" height="15" rx="2" fill="#000" fill-opacity=".35"/><rect x="48" y="18" width="4" height="14" rx="2" fill="#000" fill-opacity=".35"/>
<circle class="tip" cx="256" cy="25" r="5"/><text class="spark s1" x="270" y="14">✦</text><text class="spark s2" x="282" y="36">✧</text><text class="spark s3" x="262" y="44">✦</text></svg>`;
const wand = {
  id: 'wand', cat: 'magic', mark: 'عصا', title: 'چوب‌دستی جادویی تو',
  blurb: 'به سه سؤال جواب بده تا بفهمی چوب‌دستی‌ات از چه درختی است، مغزش چیست و چقدر بلند است.',
  tags: 'چوب دستی عصای جادویی جادوگر درخت سیمرغ هما',
  about: 'در قصه‌های جادو، هر جادوگر چوب‌دستی مخصوص خودش را دارد. این‌جا چوب‌ها از درخت‌های ایرانی‌اند و مغزها از موجودات افسانه‌های ایرانی مثل سیمرغ و هما. با جواب‌های یکسان، همیشه همان چوب‌دستی را می‌گیری.',
  render(stage, ui) {
    const nm = textInput({ placeholder: 'مثلاً آرش', maxlength: 30 });
    const q1 = choice('وقت محبوب', ['سپیده‌دم', 'ظهر آفتابی', 'غروب', 'نیمه‌شب']);
    const q2 = choice('عنصر', ['آتش', 'آب', 'باد', 'خاک']);
    const q3 = choice('در سختی', ['می‌جنگم', 'صبر می‌کنم', 'راه تازه پیدا می‌کنم', 'از دوستانم کمک می‌گیرم']);
    const msg = errorBox();
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'چوب‌دستی‌ام را پیدا کن');
    stage.append(field('اسمت', nm), qcard(1, 'کدام وقت روز را بیشتر دوست داری؟', q1.el), qcard(2, 'کدام عنصر به تو نزدیک‌تر است؟', q2.el), qcard(3, 'در روزهای سخت چه می‌کنی؟', q3.el), msg, btn);
    btn.onclick = () => {
      if (need(nm, msg, 'اول اسمت را بنویس.')) return;
      if ([q1, q2, q3].some(q => q.get() == null)) { msg.textContent = 'به هر سه سؤال جواب بده.'; return; }
      const r = seeded(`wand:${nm.value.trim()}:${q1.get()}${q2.get()}${q3.get()}`);
      const w = WOODS[q1.get() * 3 + Math.floor(r() * 3)], c = CORES[q2.get() * 2 + Math.floor(r() * 2)];
      const len = 22 + Math.floor(r() * 15), flex = FLEX[q3.get()];
      ui.result([
        h('h2', {}, 'چوب‌دستی تو'),
        h('div', { class: 'wand-box', html: wandSVG(w[1]) }),
        kv([['چوب', w[0]], ['مغز', c[0]], ['طول', `${fa(len)} سانتی‌متر`], ['انعطاف', flex]]),
        h('p', { class: 'big' }, `چوب ${w[0]} است، ${w[2]}؛ و مغزی از ${c[0]} دارد که با خودش ${c[1]} می‌آورد.`),
        h('p', {}, `این چوب‌دستی برای کسی ساخته شده که ${['روزش را با امید شروع می‌کند', 'زیر نور روشن، بی‌پروا می‌درخشد', 'زیبایی لحظه‌های پایانی را می‌بیند', 'رازهای شب را می‌فهمد'][q1.get()]}. مراقبش باش؛ چوب‌دستی‌ها صاحبشان را فراموش نمی‌کنند.`),
      ], { title: 'چوب‌دستی جادویی من', lines: [`چوب: ${w[0]}`, `مغز: ${c[0]}`, `طول: ${fa(len)} سانتی‌متر، ${flex}`] });
    };
  },
};

/* ───────── Candle wax (ceromancy) ───────── */
const CANDLE_COLORS = [
  ['سفید', '#F2EEE6', 'آرامش و پاکی'], ['سرخ', '#D23B3B', 'عشق و شور'], ['سبز', '#3E9E5A', 'پول و رشد'],
  ['زرد', '#E9C23A', 'شادی و موفقیت'], ['بنفش', '#8A5CC7', 'خرد و شهود'], ['آبی', '#4A7FD1', 'سلامتی و صلح'],
];
const WAX = [
  ['قلب', '<path d="M50 84 C18 62 8 40 24 24 C37 12 50 22 50 32 C50 22 63 12 76 24 C92 40 82 62 50 84Z"/>', 'عشقی تازه یا گرم شدن رابطه‌ای قدیمی در راه است.'],
  ['حلقه', '<circle cx="50" cy="50" r="26" fill="none" stroke-width="13"/>', 'پیوند و تعهد؛ قول و قراری بسته می‌شود.'],
  ['پرنده', '<path d="M8 50 Q30 26 50 46 Q70 26 92 50 Q70 40 50 60 Q30 40 8 50Z"/>', 'خبری خوش از راه دور می‌رسد.'],
  ['مار', '<path d="M14 72 C24 36 40 38 45 58 C50 80 66 80 70 54 C74 36 82 30 90 30" fill="none" stroke-width="10" stroke-linecap="round"/>', 'تغییر و پوست‌اندازی در راه است؛ ولی مراقب حرف‌هایی باش که پشت سرت زده می‌شود.'],
  ['درخت', '<path d="M50 12 L76 54 L61 54 L73 74 L27 74 L39 54 L24 54Z M44 74 H56 V92 H44Z"/>', 'رشد آرام و پایدار؛ کاری که شروع کرده‌ای ریشه می‌دواند.'],
  ['کلید', '<circle cx="28" cy="50" r="15" fill="none" stroke-width="10"/><path d="M42 45 H90 V55 H82 V67 H72 V55 H42Z"/>', 'دری که بسته بود باز می‌شود؛ فرصتی تازه در راه است.'],
  ['ماه', '<path d="M62 12 A38 38 0 1 0 62 88 A30 30 0 1 1 62 12Z"/>', 'به حس ششمت اعتماد کن؛ تغییری آرام در راه است.'],
  ['ستاره', '<path d="M50 10 L61 38 L90 40 L67 58 L75 88 L50 71 L25 88 L33 58 L10 40 L39 38Z"/>', 'آرزویی که در دل داری برآورده می‌شود.'],
  ['خانه', '<path d="M50 12 L88 46 L76 46 L76 88 L24 88 L24 46 L12 46Z"/>', 'آرامش و ثبات در خانه و خانواده.'],
  ['چشم', '<path fill-rule="evenodd" d="M6 50 Q50 10 94 50 Q50 90 6 50Z M50 37 A13 13 0 1 0 50.1 37Z"/>', 'کسی مراقب توست؛ تو هم چشمت را باز نگه دار.'],
  ['کوه', '<path d="M6 84 L38 28 L52 50 L64 34 L94 84Z"/>', 'مانعی بزرگ در راه است؛ ولی از بالای آن منظره‌ای زیبا می‌بینی.'],
  ['کشتی', '<path d="M12 62 H88 L74 84 H26Z M47 14 V60 H53 V14Z M55 18 L82 54 H55Z"/>', 'سفری در پیش داری؛ شاید سفری به دل خودت.'],
];
const waxSVG = (shape, color, seed) => {
  const id = 'wax' + (++uid);
  return `<svg class="waxshape" viewBox="0 0 100 100" role="img" aria-label="موم به شکل ${shape[0]}">
<defs><filter id="${id}"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter></defs>
<g filter="url(#${id})" fill="${color}" stroke="${color}">${shape[1]}</g></svg>`;
};
const CANDLE_SVG = color => `<svg class="candle" viewBox="0 0 120 200" aria-hidden="true">
<ellipse class="halo" cx="60" cy="42" rx="34" ry="40"/>
<path class="flame" d="M60 18 Q72 40 60 58 Q48 40 60 18Z"/><line x1="60" y1="56" x2="60" y2="66" stroke="#2A2433" stroke-width="2"/>
<g class="body"><rect x="40" y="64" width="40" height="120" rx="5" fill="${color}"/><path d="M40 70 Q44 86 48 72 Q52 92 56 70" fill="${color}"/></g>
<rect x="30" y="184" width="60" height="8" rx="3" fill="#6B5A3E"/></svg>`;
const candle = {
  id: 'candle', cat: 'magic', mark: 'شمع', title: 'فال شمع',
  blurb: 'رنگ شمعت را انتخاب کن، روشنش کن و موم داغ را در آب بریز؛ شکلی که موم می‌گیرد پیامت است.',
  tags: 'شمع موم فال شمع جادو رنگ آرزو',
  about: 'فال موم یا شمع از رسم‌های کهن اروپای شرقی و آسیای میانه است: موم داغ را در آب سرد می‌ریزند و از شکلی که می‌گیرد آینده را می‌خوانند. رنگ شمع هم در جادوی شمع معنای خودش را دارد.',
  render(stage, ui) {
    const pickColor = choice('رنگ شمع', CANDLE_COLORS.map(([n, , m]) => `${n} · ${m}`), 0);
    const q = h('textarea', { class: 'input', rows: 2, maxlength: 120, placeholder: 'اختیاری: سؤالت را در دل یا این‌جا بنویس' });
    const view = h('div', { class: 'candle-box' });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'شمع را روشن کن');
    stage.append(qcard(1, 'رنگ شمعت را انتخاب کن', pickColor.el), field('نیتت', q), view, btn);
    let lit = false;
    btn.onclick = async () => {
      const col = CANDLE_COLORS[pickColor.get() ?? 0];
      if (!lit) {
        ui.clear(); lit = true;
        view.innerHTML = CANDLE_SVG(col[1]);
        btn.textContent = 'موم را در آب بریز';
        return;
      }
      btn.disabled = true; lit = false;
      view.querySelector('.candle').classList.add('melt');
      await sleep(1400);
      const shape = pick(WAX);
      view.innerHTML = `<div class="water">${waxSVG(shape, col[0] === 'سفید' ? '#EFE4CC' : col[1], rand(999))}</div>`;
      btn.textContent = 'یک شمع دیگر روشن کن'; btn.disabled = false;
      ui.result([
        h('h2', {}, `موم به شکل «${shape[0]}» درآمد`),
        h('div', { class: 'water', html: waxSVG(shape, col[0] === 'سفید' ? '#EFE4CC' : col[1], rand(999)) }),
        h('p', { class: 'big' }, shape[2]),
        h('p', {}, `شمع ${col[0]} برای ${col[2]} روشن می‌شود؛ پس این پیام بیشتر به همین بخش زندگی‌ات مربوط است.`),
      ], { title: `فال شمع من: ${shape[0]}`, lines: [shape[2], '', `شمع ${col[0]} · ${col[2]}`] });
    };
  },
};

/* ───────── Past life ───────── */
const LIVES = [
  ['کاتب دربار', 'تخت‌جمشید، حدود ۲۵۰۰ سال پیش', 'روی لوح‌های گلی حساب‌وکتاب دربار را می‌نوشتی و از همه‌ی رازها خبر داشتی.', 'رازداری', 'برای همین است که همه رازشان را به تو می‌گویند.'],
  ['دریانورد', 'بندر سیراف، هزار سال پیش', 'کشتی‌ات تا چین می‌رفت و ابریشم و ظرف چینی می‌آورد.', 'دل به دریا زدن', 'برای همین است که دلت این‌قدر برای سفر تنگ می‌شود.'],
  ['منجم', 'رصدخانه‌ی مراغه، ۷۵۰ سال پیش', 'شب‌ها ستاره‌ها را می‌شمردی و حرکت سیاره‌ها را می‌نوشتی.', 'صبر و دقت', 'برای همین است که بیدار ماندن در شب را دوست داری.'],
  ['شاعر دوره‌گرد', 'شیراز، ۷۰۰ سال پیش', 'در باغ‌ها و قهوه‌خانه‌ها شعر می‌خواندی و مردم دورت جمع می‌شدند.', 'زیبا دیدن', 'برای همین است که یک آهنگ می‌تواند حالت را عوض کند.'],
  ['نقاش مینیاتور', 'هرات، ۶۰۰ سال پیش', 'با قلم‌موی یک‌مویی باغ‌های بهشت را روی کاغذ می‌کشیدی.', 'حوصله برای جزئیات', 'برای همین است که چیزهای کوچک را زودتر از همه می‌بینی.'],
  ['کیمیاگر', 'بغداد، ۱۲۰۰ سال پیش', 'در آزمایشگاهی پر از شیشه و دود دنبال راز تبدیل مس به طلا بودی.', 'کنجکاوی', 'برای همین است که دوست داری بدانی هر چیزی چطور کار می‌کند.'],
  ['بازرگان جاده‌ی ابریشم', 'سمرقند، ۹۰۰ سال پیش', 'کاروانت از چین تا ری می‌رفت و به ده زبان سلام کردن بلد بودی.', 'دوستی و معامله', 'برای همین است که با همه زود رفیق می‌شوی.'],
  ['کاهن معبد', 'کنار رود نیل، مصر باستان', 'نگهبان کتاب‌های معبد بودی و طغیان نیل را پیش‌بینی می‌کردی.', 'شهود', 'برای همین است که گاهی چیزی را قبل از اتفاقش حس می‌کنی.'],
  ['کشتی‌ران وایکینگ', 'سواحل نروژ، هزار سال پیش', 'با کشتی‌های اژدهاسر از دریاهای یخ‌زده می‌گذشتی.', 'شجاعت', 'برای همین است که از سرما و تاریکی نمی‌ترسی.'],
  ['شفادهنده‌ی گیاهی', 'روستایی در جنگل‌های گیلان', 'با گیاه‌های جنگل دم‌نوش و مرهم می‌ساختی و همه برای دردشان پیش تو می‌آمدند.', 'مراقبت از دیگران', 'برای همین است که آدم‌ها وقتی ناراحتند سراغ تو می‌آیند.'],
  ['معمار گنبدها', 'اصفهان، ۴۰۰ سال پیش', 'کاشی‌های فیروزه‌ای گنبدها را طرح می‌زدی.', 'ساختن', 'برای همین است که از مرتب کردن و ساختن چیزها لذت می‌بری.'],
  ['نوازنده‌ی بربط', 'دربار ساسانی', 'برای مهمان‌های دربار ساز می‌زدی و هیچ‌کس دلش نمی‌خواست آهنگت تمام شود.', 'هنر', 'برای همین است که موسیقی خوب اشکت را درمی‌آورد.'],
  ['شمشیرزن', 'ژاپن قدیم', 'به قانون شرف وفادار بودی و چای را با آداب دم می‌کردی.', 'انضباط', 'برای همین است که قولت قول است.'],
  ['نقال قهوه‌خانه', 'تبریز، ۳۰۰ سال پیش', 'شب‌های زمستان شاهنامه نقل می‌کردی و نفس مردم بند می‌آمد.', 'خوش‌بیانی', 'برای همین است که خاطره تعریف کردنت همه را می‌خنداند.'],
  ['فرمانده‌ی سواران', 'ایران باستان', 'سواران زیر پرچم تو می‌جنگیدند و به تصمیم‌هایت اعتماد داشتند.', 'رهبری', 'برای همین است که در جمع، تصمیم آخر با توست.'],
  ['گربه‌ی محبوب یک ملکه', 'کاخی در مصر باستان', 'آدم نبودی؛ گربه‌ی عزیز ملکه بودی و روی بالش‌های ابریشمی می‌خوابیدی.', 'آرامش', 'برای همین است که چرت بعد از ناهار را این‌قدر دوست داری!'],
];
const pastlife = {
  id: 'pastlife', cat: 'magic', mark: 'قرن', title: 'زندگی قبلی تو',
  blurb: 'در زندگی قبلی‌ات که بودی؟ کاتب تخت‌جمشید، کیمیاگر بغداد یا گربه‌ی ملکه‌ی مصر؟',
  tags: 'زندگی قبلی تناسخ گذشته روح سرنوشت',
  about: 'باور به زندگی‌های پیشین در آیین‌های هند و بعضی فلسفه‌های یونانی ریشه دارد. این‌جا فقط یک بازی قصه‌گویی است: با اسم و ماه تولدت همیشه به همان قصه می‌رسی.',
  render(stage, ui) {
    const nm = textInput({ placeholder: 'مثلاً سینا', maxlength: 30 });
    const mo = monthSelect(store.get('birth')?.m || 1);
    const msg = errorBox();
    const orb = h('div', { class: 'orb big-orb' });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'به زندگی قبلی‌ام سفر کن');
    stage.append(h('div', { class: 'form-2' }, field('اسمت', nm), field('ماه تولدت', mo)), msg, btn, h('div', { class: 'oracle' }, orb));
    btn.onclick = async () => {
      if (need(nm, msg, 'اول اسمت را بنویس.')) return;
      ui.clear(); btn.disabled = true;
      orb.classList.remove('lit'); orb.textContent = ''; orb.classList.add('gazing');
      await sleep(1800);
      orb.classList.remove('gazing'); orb.classList.add('lit'); orb.textContent = 'رسیدیم';
      btn.disabled = false;
      const L = spick(seeded('past:' + nm.value.trim() + ':' + mo.value), LIVES);
      ui.result([
        h('p', { class: 'eyebrow' }, `${nm.value.trim()}، در زندگی قبلی‌ات…`),
        h('h2', { class: 'answer' }, L[0]),
        kv([['کجا و کی', L[1]], ['درسی که با خودت آوردی', L[3]]]),
        h('p', { class: 'big' }, L[2]),
        h('p', {}, L[4]),
      ], { title: `در زندگی قبلی‌ام ${L[0]} بودم`, lines: [L[1], '', L[2], L[4]] });
    };
  },
};

/* ───────── Aura ───────── */
const AURAS = [
  ['قرمز', '#E5484D', 'پرانرژی، پرشور و اهل عمل. وقتی وارد جمع می‌شوی، همه حس می‌کنند.', 'گاهی عجول می‌شوی؛ قبل از تصمیم یک نفس عمیق بکش.'],
  ['نارنجی', '#F28C28', 'خلاق، ماجراجو و اجتماعی. ایده‌هایت تمامی ندارند.', 'همه‌ی کارها را با هم شروع نکن؛ یکی را تمام کن.'],
  ['زرد', '#F2C94C', 'شاد، باهوش و خوش‌بین. خنده‌ات مسری است.', 'لازم نیست همیشه همه را خوشحال کنی.'],
  ['سبز', '#46A758', 'مهربان، شفابخش و اهل رشد. آدم‌ها کنارت آرام می‌شوند.', 'به خودت هم همان‌قدر برس که به دیگران.'],
  ['آبی', '#3E8ED0', 'آرام، صادق و وفادار. حرفت را رک و مهربان می‌زنی.', 'احساساتت را قورت نده؛ بگو.'],
  ['نیلی', '#5B5BD6', 'شهودی، عمیق و رازدار. چیزهایی را می‌فهمی که دیگران نمی‌بینند.', 'همه‌چیز را تنها به دوش نکش.'],
  ['بنفش', '#8E4EC6', 'رؤیاپرداز، هنرمند و اهل معنا. دنیایت پر از رنگ و خیال است.', 'گاهی پایت را روی زمین بگذار و برنامه بریز.'],
  ['صورتی', '#E86FA5', 'لطیف، عاشق و پرمحبت. دلت برای همه می‌سوزد.', 'نه گفتن هم بخشی از مهربانی است.'],
];
const AURA_Q = [
  ['آخر هفته‌ی ایده‌آلت؟', [['ماجراجویی و ورزش', 0], ['دورهمی و مهمانی', 1], ['طبیعت و پیاده‌روی', 3], ['کتاب و خلوت', 5]]],
  ['دوستانت تو را با کدام کلمه توصیف می‌کنند؟', [['شاد', 2], ['آرام', 4], ['مهربان', 7], ['خاص و متفاوت', 6]]],
  ['وقتی ناراحتی چه می‌کنی؟', [['کاری می‌کنم، بیکار نمی‌نشینم', 0], ['با یکی حرف می‌زنم', 7], ['چیزی می‌سازم یا می‌نویسم', 1], ['تنهایی فکر می‌کنم', 5]]],
  ['کدام را بیشتر دوست داری؟', [['خورشید', 2], ['ماه', 6], ['دریا', 4], ['جنگل', 3]]],
  ['چه چیزی بیشتر خوشحالت می‌کند؟', [['بردن', 0], ['یاد گرفتن', 2], ['کمک به کسی', 3], ['عاشق بودن', 7]]],
  ['خواب‌هایت معمولاً…', [['رنگی و عجیب‌اند', 6], ['یادم نمی‌ماند', 1], ['گاهی درست درمی‌آیند', 5], ['آرام و ساده‌اند', 4]]],
];
const auraFigure = (c1, c2) => h('div', { class: 'aura', style: `--a1:${c1};--a2:${c2}`, html: '<svg viewBox="0 0 100 120" aria-hidden="true"><circle cx="50" cy="40" r="17"/><path d="M16 120 Q16 70 50 64 Q84 70 84 120Z"/></svg>' });
const aura = {
  id: 'aura', cat: 'magic', mark: 'هاله', title: 'رنگ هاله‌ی تو',
  blurb: 'شش سؤال کوتاه؛ ببین هاله‌ی دور تو چه رنگی است و درباره‌ی انرژی‌ات چه می‌گوید.',
  tags: 'هاله اورا انرژی رنگ شخصیت تست',
  about: 'در باورهای عرفانی و عصر جدید، دور هر آدم هاله‌ای از نور هست که رنگش از حال و شخصیتش خبر می‌دهد. هیچ دستگاهی هاله را اندازه نگرفته؛ این تست یک بازی شخصیتی است.',
  render(stage, ui) {
    const qs = AURA_Q.map(([q, opts]) => ({ q, opts, c: choice(q, opts.map(o => o[0])) }));
    const msg = errorBox();
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'هاله‌ام را ببین');
    stage.append(...qs.map((x, i) => qcard(i + 1, x.q, x.c.el)), msg, btn);
    btn.onclick = () => {
      const left = qs.filter(x => x.c.get() == null).length;
      if (left) { msg.textContent = `هنوز ${fa(left)} سؤال بی‌جواب مانده.`; return; }
      msg.textContent = '';
      const score = Array(AURAS.length).fill(0);
      qs.forEach(x => score[x.opts[x.c.get()][1]]++);
      const order = score.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]);
      const top = AURAS[order[0][1]], second = AURAS[order[1][1]];
      ui.result([
        h('h2', {}, `هاله‌ی تو ${top[0]} است`),
        auraFigure(top[1], second[1]),
        h('p', { class: 'big' }, top[2]),
        h('p', {}, `رنگ دوم هاله‌ات ${second[0]} است: ${second[2]}`),
        h('p', {}, `پیشنهاد: ${top[3]}`),
      ], { title: `هاله‌ی من ${top[0]} است`, lines: [top[2], '', `رنگ دوم: ${second[0]}`] });
    };
  },
};

export default [sigil, cauldron, esfand, witchname, wand, candle, pastlife, aura];
