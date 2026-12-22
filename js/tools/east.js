// Far East: I Ching, Chinese zodiac, fortune cookie.
import { h, fa, pick, rand, sleep, birthDateField } from '../core.js';
import { HEX } from '../data/iching.js';

/* ── I Ching ── */
const hexByBits = bits => HEX.findIndex(x => x[0] === bits);
const hexGlyph = n => String.fromCodePoint(0x4DC0 + n);
const drawHex = (lines, showChanging) => h('div', { class: 'hex', 'aria-hidden': 'true' },
  lines.map((v, i) => h('div', { class: 'line' + (showChanging && (v === 6 || v === 9) ? ' chg' : ''), style: `animation-delay:${i * 80}ms` },
    v % 2 ? h('i') : [h('i'), h('i')])));
const iching = {
  id: 'iching', cat: 'east', mark: '䷀', title: 'ای‌چینگ: کتاب دگرگونی‌ها',
  blurb: 'شش بار سه سکه بینداز تا یکی از ۶۴ شش‌خطی کتاب کهن چینی جوابت را بدهد.',
  tags: 'ای چینگ یی جینگ چین سکه هگزاگرام تائو',
  about: 'ای‌چینگ یا «کتاب دگرگونی‌ها» بیش از سه هزار سال قدمت دارد و از کهن‌ترین کتاب‌های چین است. پرسشگر شش بار سه سکه می‌اندازد و هر بار یک خط (پر یا شکسته) از پایین به بالا ساخته می‌شود. خط‌هایی که نقطه دارند «در حال دگرگونی‌اند» و شش‌خطی دوم، آینده‌ی ماجرا را نشان می‌دهد.',
  render(stage, ui) {
    const area = h('div', { class: 'hexrow' });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'سکه‌ها را بینداز');
    stage.append(h('p', {}, 'سؤالت را روشن در ذهنت نگه دار. شش بار سکه انداخته می‌شود.'), area, btn);
    btn.onclick = async () => {
      btn.disabled = true; area.replaceChildren(); ui.clear();
      const lines = [];
      const box = h('div', { class: 'hex', 'aria-hidden': 'true' });
      area.append(box);
      for (let i = 0; i < 6; i++) {
        const v = [0, 0, 0].reduce(s => s + (rand(2) ? 3 : 2), 0); // 6 old yin, 7 young yang, 8 young yin, 9 old yang
        lines.push(v);
        box.append(h('div', { class: 'line' + (v === 6 || v === 9 ? ' chg' : '') }, v % 2 ? h('i') : [h('i'), h('i')]));
        await sleep(260);
      }
      const bits = lines.map(v => (v % 2 ? '1' : '0')).join('');
      const changed = lines.map(v => (v === 6 ? 7 : v === 9 ? 8 : v));
      const hasChange = lines.some(v => v === 6 || v === 9);
      const a = hexByBits(bits), b = hexByBits(changed.map(v => (v % 2 ? '1' : '0')).join(''));
      area.replaceChildren(
        h('div', { class: 'hexbox' }, h('span', { class: 'sym' }, hexGlyph(a)), drawHex(lines, true), h('b', {}, `${fa(a + 1)}. ${HEX[a][2]}`)),
        hasChange ? h('div', { class: 'hexbox' }, h('span', { class: 'sym' }, hexGlyph(b)), drawHex(changed, false), h('b', {}, `${fa(b + 1)}. ${HEX[b][2]}`)) : null);
      btn.disabled = false; btn.textContent = 'دوباره بینداز';
      ui.result([
        h('h2', {}, `شش‌خطی ${fa(a + 1)}: ${HEX[a][2]}`),
        h('p', { class: 'fine' }, `نام چینی: ${HEX[a][1]}`),
        h('p', { class: 'big' }, HEX[a][3]),
        hasChange
          ? h('div', { class: 'section' }, h('h3', {}, `به سوی شش‌خطی ${fa(b + 1)}: ${HEX[b][2]}`), h('p', {}, `خط‌های نقطه‌دار در حال دگرگونی‌اند؛ ماجرا به این سمت می‌رود: ${HEX[b][3]}`))
          : h('p', {}, 'هیچ خطی در حال دگرگونی نیست؛ وضعیت فعلاً پایدار می‌ماند.'),
      ], { title: `ای‌چینگ · ${HEX[a][2]}`, lines: [HEX[a][3], hasChange ? `به سوی: ${HEX[b][2]}` : ''] });
    };
  },
};

/* ── Chinese zodiac ── */
const ANIMALS = [
  ['موش', 'زیرک، صرفه‌جو و فرصت‌شناس؛ همیشه یک راه فرار بلدی.'],
  ['گاو', 'صبور، سخت‌کوش و قابل‌اعتماد؛ آهسته و پیوسته به مقصد می‌رسی.'],
  ['ببر', 'شجاع، پرشور و رهبر؛ از خطر نمی‌ترسی و عدالت برایت مهم است.'],
  ['خرگوش', 'مهربان، باسلیقه و آرام؛ از دعوا دوری می‌کنی و صلح را دوست داری.'],
  ['اژدها', 'پرانرژی، بلندپرواز و خوش‌شانس؛ در چین نماد قدرت و برکت است.'],
  ['مار', 'باهوش، رازدار و شهودی؛ عمیق فکر می‌کنی و کم ولی دقیق حرف می‌زنی.'],
  ['اسب', 'آزاد، اجتماعی و پرتحرک؛ عاشق سفر و استقلالی.'],
  ['بز', 'هنرمند، لطیف و دلسوز؛ به زیبایی و آرامش نیاز داری.'],
  ['میمون', 'بامزه، باهوش و خلاق؛ هر مشکلی را با یک ترفند حل می‌کنی.'],
  ['خروس', 'دقیق، رک و سخت‌کوش؛ سحرخیز و اهل نظمی.'],
  ['سگ', 'وفادار، صادق و حامی؛ دوستی بهتر از تو پیدا نمی‌شود.'],
  ['خوک', 'دست‌ودلباز، خوش‌قلب و اهل لذت؛ زندگی را ساده و شیرین می‌گیری.'],
];
const CN_ELEMENT = ['فلز', 'فلز', 'آب', 'آب', 'چوب', 'چوب', 'آتش', 'آتش', 'خاک', 'خاک'];
const chinese = {
  id: 'chinese', cat: 'birth', mark: '龍', title: 'طالع چینی',
  blurb: 'حیوان سال تولدت کدام است؟ شخصیت، عنصر و بهترین هم‌سال‌هایت را ببین.',
  tags: 'چینی حیوان سال تولد موش گاو ببر خرگوش اژدها مار اسب بز میمون خروس سگ خوک',
  about: 'تقویم چینی دوازده سال را به نام دوازده حیوان می‌شناسد. جالب است بدانی ایرانی‌ها هم قرن‌ها از همین چرخه‌ی دوازده‌حیوانی استفاده می‌کردند و شعرش معروف است: «موش و بقر و پلنگ و خرگوش شمار / زین چار چو بگذری نهنگ آید و مار / آنگاه به اسب و گوسفند است حساب / حمدونه و مرغ و سگ و خوک آخر کار». سال نو چینی معمولاً بین اول تا اواخر بهمن است.',
  render(stage, ui) {
    const bd = birthDateField();
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'حیوان سالم را پیدا کن');
    stage.append(bd.el, btn);
    btn.onclick = () => {
      const v = bd.value();
      stage.querySelector('.error')?.remove();
      if (!v.date) { stage.append(h('p', { class: 'error', role: 'alert' }, 'این تاریخ در تقویم وجود ندارد؛ روز یا ماه را درست کن.')); return; }
      const g = v.date;
      let year = g.getUTCFullYear();
      // Lunar new year falls between ~21 Jan and ~20 Feb; 4 Feb (Lichun) is the usual cut-off.
      if (g.getUTCMonth() === 0 || (g.getUTCMonth() === 1 && g.getUTCDate() < 4)) year--;
      const i = (((year - 4) % 12) + 12) % 12, an = ANIMALS[i];
      const friends = [(i + 4) % 12, (i + 8) % 12].map(k => ANIMALS[k][0]);
      const clash = ANIMALS[(i + 6) % 12][0];
      ui.result([
        h('h2', {}, `تو متولد سال ${an[0]} هستی`),
        h('p', { class: 'big' }, an[1]),
        h('div', { class: 'kv' },
          h('div', {}, h('b', {}, 'سال چینی'), h('span', {}, fa(year))),
          h('div', {}, h('b', {}, 'عنصر'), h('span', {}, CN_ELEMENT[year % 10])),
          h('div', {}, h('b', {}, 'بهترین جفت‌ها'), h('span', {}, friends.join(' و '))),
          h('div', {}, h('b', {}, 'کمتر جور'), h('span', {}, clash))),
        h('p', { class: 'fine' }, 'اگر نزدیک بهمن به دنیا آمده‌ای، حیوانت ممکن است حیوان سال قبل باشد؛ سال نو چینی هر سال تاریخ متفاوتی دارد.'),
      ], { title: `من متولد سال ${an[0]} هستم`, lines: [an[1], `عنصر: ${CN_ELEMENT[year % 10]}`] });
    };
  },
};

/* ── Fortune cookie ── */
const COOKIES = [
  'فرصتی که منتظرش بودی، در لباسی که فکرش را نمی‌کنی می‌آید.', 'لبخندت امروز دری را باز می‌کند که کلیدش را نداشتی.',
  'سفری کوچک، خاطره‌ای بزرگ می‌سازد.', 'کسی که کمتر انتظارش را داری، بیشترین کمک را می‌کند.', 'صبر امروزت، جشن فردایت است.',
  'ایده‌ای که دیشب به ذهنت رسید را جدی بگیر.', 'بزرگ‌ترین ثروت تو، آدم‌های دور و برت هستند.', 'یک «نه» شجاعانه، امروز آزادت می‌کند.',
  'آنچه را که از دست دادی، به شکل بهتری پس می‌گیری.', 'هر قدم کوچک، تو را به کوه نزدیک‌تر می‌کند.', 'خبری خوش در راه است؛ گوشی‌ات را دور نینداز!',
  'امروز به حس اولت اعتماد کن.', 'مهربانی‌ای که امروز می‌کنی، سال‌ها بعد به تو برمی‌گردد.', 'دلت را جایی بگذار که قدرش را بدانند.',
  'شانس به ذهن آماده رو می‌کند؛ آماده باش.', 'به‌زودی کسی از تو تشکر می‌کند که فکرش را نمی‌کنی.', 'یک آشتی، از یک برد ارزشمندتر است.',
  'زمستان هر چقدر طولانی، بهار همیشه می‌آید.', 'تو بیشتر از آنچه فکر می‌کنی دوست‌داشتنی هستی.', 'امروز چیزی یاد می‌گیری که مسیرت را عوض می‌کند.',
  'گنج واقعی در سفر است، نه در مقصد.', 'به خودت فرصت اشتباه کردن بده؛ استادها هم این‌طور شروع کردند.', 'پولی که خرج یادگیری کنی، هیچ‌وقت هدر نمی‌رود.',
  'یک تماس قدیمی، حال امروزت را خوب می‌کند.', 'آرامشت قوی‌ترین جواب به هر طوفانی است.', 'ستاره‌ها امروز برای تو چشمک می‌زنند.',
  'دوستی تازه، رنگ تازه‌ای به روزهایت می‌دهد.', 'هرچه ساده‌تر، شادتر.', 'کاری را که از آن می‌ترسی، اول انجام بده.',
  'تو همان جایی هستی که باید باشی.',
];
const COOKIE_SVG = `<svg viewBox="0 0 240 180" aria-hidden="true">
<defs>
 <linearGradient id="wafer" x1=".26" y1="0" x2=".66" y2="1"><stop stop-color="#fff5c3"/><stop offset=".32" stop-color="#ffd185"/><stop offset=".7" stop-color="#ea8a32"/><stop offset="1" stop-color="#944112"/></linearGradient>
 <radialGradient id="biscuit"><stop stop-color="#914019"/><stop offset=".74" stop-color="#79330e"/><stop offset="1" stop-color="#e4a048"/></radialGradient>
</defs>
<ellipse cx="117" cy="152" rx="78" ry="12" fill="#100718" opacity=".7"/>
<g transform="rotate(-10 120 90)">
 <path d="M56 77L5 116 35 140 86 103" fill="#fff3cd"/>
 <path d="M20 116L39 132M27 109L47 126" stroke="#c24c45" stroke-width="2"/>
 <path d="M28 103Q40 30 116 28Q200 27 219 108Q223 131 203 139Q172 144 135 118Q115 103 104 119Q59 152 39 139Q21 129 28 103" fill="url(#wafer)" stroke="#ffda87" stroke-width="2"/>
 <path d="M31 113Q84 65 116 108Q80 139 47 137Q30 135 31 113M130 105Q164 76 212 111Q216 143 185 134Q157 126 130 105" fill="url(#biscuit)"/>
 <path d="M33 112Q61 62 100 77Q118 84 120 110Q116 122 95 130Q60 139 33 112M120 110Q130 63 174 76Q208 80 213 114Q169 93 141 117Z" fill="url(#wafer)" stroke="#d88b34" stroke-width="1.5"/>
 <path d="M40 89Q83 24 151 42M59 81Q97 62 114 91" fill="none" stroke="#fff4b7" opacity=".75" stroke-width="3" stroke-linecap="round"/>
 <path d="M120 100Q123 65 154 66" fill="none" stroke="#aa561b" stroke-width="3" stroke-linecap="round"/>
</g></svg>`;
const cookie = {
  id: 'cookie', cat: 'east', mark: '福', title: 'کلوچه‌ی بخت',
  blurb: 'کلوچه را بشکن و پیام کاغذ کوچک داخلش را بخوان، همراه عددهای شانس.',
  tags: 'کلوچه بخت شانس پیام کوکی چینی',
  about: 'کلوچه‌ی بخت را بیشتر با رستوران‌های چینی می‌شناسند، ولی در واقع اوایل قرن بیستم در کالیفرنیا و احتمالاً از روی شیرینی‌ای ژاپنی ساخته شد. داخل هر کلوچه کاغذی با یک پیام کوتاه و چند عدد شانس است.',
  render(stage, ui) {
    const btn = h('button', { class: 'cookie', type: 'button', 'aria-label': 'شکستن کلوچه', html: COOKIE_SVG });
    const label = h('button', { class: 'btn btn-wide', type: 'button' }, 'کلوچه را بشکن');
    const crack = () => {
      const msg = pick(COOKIES);
      const nums = [...new Set(Array.from({ length: 8 }, () => 1 + rand(49)))].slice(0, 5).sort((a, b) => a - b);
      label.textContent = 'یک کلوچه‌ی دیگر';
      ui.result([h('p', { class: 'slip' }, msg), h('p', {}, `عددهای شانس: ${nums.map(fa).join(' · ')}`)], { title: 'کلوچه‌ی بخت من', lines: [msg, `عددهای شانس: ${nums.map(fa).join(' ')}`] });
    };
    btn.onclick = crack; label.onclick = crack;
    stage.append(btn, label);
  },
};

// The Telegram bot reads these too (tools/bot-data.mjs).
export { COOKIES };
export default [iching, chinese, cookie];
