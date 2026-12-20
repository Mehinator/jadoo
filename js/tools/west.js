// Western fals: tarot, palmistry, numerology, playing cards, biorhythm, runes, zodiac match, daisy.
import { h, fa, pick, rand, shuffle, sleep, seeded, ELEMENTS, SIGNS, JMONTHS, field, monthSelect, birthDateField, todayUTC, daysBetween, store } from '../core.js';
import { TAROT } from '../data/tarot.js';
import { tarotMini } from './decide.js';
import { pairKey, PAIR_RANGE, MONTH_TRAITS } from './iran.js';

const kv = pairs => h('div', { class: 'kv' }, pairs.map(([k, v]) => h('div', {}, h('b', {}, k), h('span', {}, v))));
const dateError = (stage, msg = 'این تاریخ در تقویم وجود ندارد؛ روز یا ماه را درست کن.') => {
  stage.querySelector('.error')?.remove();
  stage.append(h('p', { class: 'error', role: 'alert' }, msg));
};

/* ── Tarot ── */
const tarot = {
  id: 'tarot', cat: 'west', mark: '✦', title: 'فال تاروت',
  blurb: 'از ۲۲ کارت اعظم تاروت بکش: یک کارت برای امروز یا سه کارت برای گذشته، حال و آینده.',
  tags: 'تاروت کارت آرکانا آینده گذشته',
  about: 'تاروت در قرن پانزدهم در ایتالیا یک بازی کارتی بود و از قرن هجدهم در فرانسه برای فال‌گیری به کار رفت. ۲۲ کارت «آرکانای اعظم» مثل ابله، ستاره و جهان، داستان سفر یک انسان را تعریف می‌کنند. کارتی که وارونه بیاید معنایش برعکس یا کم‌رنگ‌تر می‌شود.',
  render(stage, ui) {
    let spread = 1;
    const chips = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'تعداد کارت' });
    [[1, 'یک کارت (پیام امروز)'], [3, 'سه کارت (گذشته، حال، آینده)']].forEach(([n, l]) => {
      const b = h('button', { class: 'chip', type: 'button', role: 'radio', 'aria-checked': String(n === spread) }, l);
      b.onclick = () => { spread = n; chips.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-checked', String(c === b))); };
      chips.append(b);
    });
    const table = h('div', { class: 'spread' });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'کارت‌ها را بکش');
    stage.append(h('p', {}, 'سؤالت را در دل نگه دار و کارت بکش.'), field('چند کارت؟', chips), table, btn);
    btn.onclick = async () => {
      btn.disabled = true; table.replaceChildren(); ui.clear();
      const cards = shuffle(TAROT).slice(0, spread).map(c => ({ c, rev: rand(4) === 0 }));
      const pos = spread === 1 ? ['پیام امروز'] : ['گذشته', 'حال', 'آینده'];
      for (let i = 0; i < cards.length; i++) {
        table.append(h('div', { class: 'tslot' }, h('b', {}, pos[i]), tarotMini(cards[i].c, cards[i].rev)));
        await sleep(350);
      }
      btn.disabled = false; btn.textContent = 'دوباره بکش';
      ui.result([
        h('h2', {}, spread === 1 ? `کارت تو: ${cards[0].c.fa}` : 'سه کارت تو'),
        h('ul', { class: 'list' }, cards.map((x, i) => h('li', {},
          h('b', {}, `${pos[i]}: ${x.c.fa}${x.rev ? ' (وارونه)' : ''}`), h('br'),
          h('span', { class: 'fine' }, x.c.key), h('br'), x.rev ? x.c.rev : x.c.up))),
      ], { title: 'فال تاروت من', lines: cards.map((x, i) => `${pos[i]}: ${x.c.fa}${x.rev ? ' (وارونه)' : ''}. ${x.rev ? x.c.rev : x.c.up}`) });
    };
  },
};

/* ── Palmistry ── */
const PALM_Q = [
  { id: 'shape', q: 'شکل کف دست و انگشت‌ها', hint: 'کف دستت را با طول انگشت‌هایت مقایسه کن.', o: [
    ['کف مربعی، انگشت‌های کوتاه', 'دست خاکی: آدم عملی، نه حرف. قابل‌اعتماد و پرتلاشی و با دست‌هایت معجزه می‌کنی.'],
    ['کف مربعی، انگشت‌های بلند', 'دست بادی: ذهنت تند و کنجکاو است و ارتباط و گفت‌وگو نقطه‌ی قوت توست.'],
    ['کف کشیده، انگشت‌های کوتاه', 'دست آتشی: پرانرژی و شجاعی؛ زود شروع می‌کنی و دیگران را هم به حرکت درمی‌آوری.'],
    ['کف کشیده، انگشت‌های بلند', 'دست آبی: حساس، هنرمند و شهودی هستی و دنیای درونت عمیق و رنگارنگ است.']] },
  { id: 'heart', q: 'خط قلب (بالاترین خط افقی)', hint: 'از لبه‌ی زیر انگشت کوچک شروع می‌شود.', o: [
    ['بلند، تا زیر انگشت اشاره', 'در عشق آرمان‌گرا و وفاداری؛ وقتی دل می‌دهی، تمام‌قد پایش می‌ایستی.'],
    ['کوتاه، تا زیر انگشت وسط', 'در عشق مستقلی و محبتت را بیشتر با کار نشان می‌دهی تا با حرف.'],
    ['صاف و موازی خط سر', 'دل و عقلت با هم کنار می‌آیند؛ در رابطه آرام و منطقی هستی.'],
    ['موجی یا تکه‌تکه', 'دلت زود می‌لرزد و عشق‌های پرفرازونشیبی را تجربه کرده‌ای؛ هر کدام قوی‌ترت کرده.']] },
  { id: 'head', q: 'خط سر (خط افقی وسط)', hint: 'بین انگشت شست و اشاره شروع می‌شود و از کف دست می‌گذرد.', o: [
    ['بلند و صاف', 'فکرت دقیق و منطقی است؛ تا ته ماجرا را نبینی تصمیم نمی‌گیری.'],
    ['کوتاه', 'سریع و عملی فکر می‌کنی؛ حاشیه را دوست نداری و مستقیم سراغ اصل مطلب می‌روی.'],
    ['خمیده به پایین', 'خیال‌پرداز و خلاقی؛ ذهنت پر از داستان و ایده است.'],
    ['شروعش از خط زندگی جداست', 'از بچگی مستقل بوده‌ای و از ریسک نمی‌ترسی.']] },
  { id: 'life', q: 'خط زندگی (قوس دور شست)', hint: 'دور برآمدگی پای انگشت شست می‌چرخد.', o: [
    ['عمیق و بلند', 'انرژی و سرزندگی‌ات بالاست و از پس روزهای شلوغ برمی‌آیی.'],
    ['کم‌عمق یا کم‌رنگ', 'انرژی‌ات را باید مدیریت کنی؛ استراحت برای تو مثل سوخت است.'],
    ['قوس بزرگ و باز', 'گرم و اهل زندگی هستی و دور و برت همیشه شلوغ است.'],
    ['دوتکه یا شکسته', 'تغییری بزرگ یا نقطه‌ی عطفی در زندگی‌ات بوده یا خواهد بود که بعدش آدم تازه‌ای می‌شوی.']] },
  { id: 'fate', q: 'خط سرنوشت (خط عمودی وسط کف)', hint: 'از پایین کف دست به سمت انگشت وسط بالا می‌رود. همه ندارند.', o: [
    ['واضح و عمیق', 'مسیرت را زود پیدا کرده‌ای و با هدف جلو می‌روی.'],
    ['کم‌رنگ یا تکه‌تکه', 'مسیرت را با تجربه کردن می‌سازی؛ چند کار یا علاقه را امتحان می‌کنی تا جایت را پیدا کنی.'],
    ['ندارم', 'تقدیر از پیش نوشته‌شده‌ای نداری؛ قلم دست خودت است.'],
    ['از خط زندگی شروع شده', 'موفقیتت حاصل تلاش خودت است، نه شانس.']] },
  { id: 'thumb', q: 'انگشت شست', hint: 'شستت را آرام به عقب خم کن.', o: [
    ['سفت است و خم نمی‌شود', 'اراده‌ات قوی است و سر حرفت می‌مانی.'],
    ['راحت به عقب خم می‌شود', 'سازگار و دست‌ودلبازی و با هر شرایطی کنار می‌آیی.']] },
];
const PALM_SVG = `<svg class="palm" viewBox="0 0 200 270" role="img" aria-label="نقشه‌ی خط‌های کف دست راست">
  <rect class="hand" x="44" y="18" width="24" height="92" rx="12"/><rect class="hand" x="72" y="6" width="24" height="104" rx="12"/>
  <rect class="hand" x="100" y="12" width="24" height="98" rx="12"/><rect class="hand" x="128" y="32" width="22" height="80" rx="11"/>
  <rect class="hand" x="150" y="120" width="26" height="80" rx="13" transform="rotate(-32 163 160)"/>
  <rect class="hand" x="40" y="96" width="122" height="150" rx="34"/>
  <path class="pl" d="M46 132 C 80 124, 110 116, 138 118"/><text x="74" y="120">قلب</text>
  <path class="pl" d="M150 146 C 120 150, 80 158, 52 172" stroke-dasharray="10 5"/><text x="70" y="158">سر</text>
  <path class="pl" d="M150 146 C 120 170, 118 210, 132 240" stroke-dasharray="2 5"/><text x="180" y="236">زندگی</text>
  <path class="pl" d="M98 240 L 98 134" stroke-dasharray="14 4 2 4"/><text x="72" y="228">سرنوشت</text>
</svg>`;
const palm = {
  id: 'palm', cat: 'west', mark: 'کف', title: 'کف‌بینی',
  blurb: 'دستت را نگاه کن و به شش سؤال جواب بده؛ خط قلب، سر، زندگی و سرنوشتت را بخوانیم.',
  tags: 'کف بینی دست خط زندگی خط قلب کف دست',
  about: 'کف‌بینی در هند، چین و یونان باستان ریشه دارد و از قرون وسطا در اروپا رایج شد. کف‌بین‌ها معمولاً دست غالب را (دستی که با آن می‌نویسی) می‌خوانند. یک باور غلط رایج: بلندی خط زندگی هیچ ربطی به طول عمر ندارد!',
  render(stage, ui) {
    const answers = {};
    const qs = PALM_Q.map(q => {
      const g = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': q.q });
      q.o.forEach(([label], i) => {
        const b = h('button', { class: 'chip', type: 'button', role: 'radio', 'aria-checked': 'false' }, label);
        b.onclick = () => { answers[q.id] = i; g.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-checked', String(c === b))); };
        g.append(b);
      });
      return h('div', { class: 'qcard' }, h('h3', {}, q.q), h('p', {}, q.hint), g);
    });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'دستم را بخوان');
    const msg = h('p', { class: 'error', role: 'alert' });
    stage.append(h('p', {}, 'دست غالبت را جلوی نور بگیر و این نقشه را کنارش ببین:'), h('div', { html: PALM_SVG }), ...qs, msg, btn);
    btn.onclick = () => {
      const missing = PALM_Q.filter(q => answers[q.id] == null);
      if (missing.length) { msg.textContent = `هنوز به ${fa(missing.length)} سؤال جواب نداده‌ای: ${missing.map(q => q.q.split(' (')[0]).join('، ')}.`; return; }
      msg.textContent = '';
      const parts = PALM_Q.map(q => [q.q.split(' (')[0], q.o[answers[q.id]][1]]);
      ui.result([
        h('h2', {}, 'دستت این را می‌گوید'),
        h('ul', { class: 'list' }, parts.map(([t, m]) => h('li', {}, h('b', {}, t), h('br'), m))),
        h('p', { class: 'fine' }, 'خط‌های دست در طول زندگی کمی عوض می‌شوند؛ چند سال دیگر دوباره نگاه کن.'),
      ], { title: 'کف‌بینی من', lines: parts.slice(0, 4).map(([, m]) => m) });
    };
  },
};

/* ── Numerology ── */
const LIFE = {
  1: 'رهبر و پیشرو؛ مستقل، جسور و پر از ایده‌ی تازه. درس زندگی‌ات: کار گروهی هم قدرت است.',
  2: 'صلح‌جو و همدل؛ میانجی خوبی هستی و رابطه‌ها برایت مهم‌اند. درس زندگی‌ات: نظر خودت را هم بلند بگو.',
  3: 'خلاق و شاد؛ هنر حرف زدن و سرگرم کردن داری. درس زندگی‌ات: تمرکز روی یک کار تا آخر.',
  4: 'سازنده و منظم؛ پایه‌های محکم می‌سازی و می‌شود به تو تکیه کرد. درس زندگی‌ات: کمی انعطاف.',
  5: 'آزاده و ماجراجو؛ عاشق تغییر، سفر و تجربه‌ی تازه. درس زندگی‌ات: آزادی با تعهد هم جمع می‌شود.',
  6: 'مسئول و مهربان؛ خانه و خانواده و مراقبت از دیگران مرکز زندگی‌ات است. درس زندگی‌ات: به خودت هم برس.',
  7: 'جست‌وجوگر و اهل فکر؛ دنبال معنا و حقیقت پشت ظاهری. درس زندگی‌ات: اعتماد کردن به آدم‌ها.',
  8: 'بلندپرواز و قدرتمند؛ مدیر و اهل موفقیت مالی. درس زندگی‌ات: تعادل میان پول و دل.',
  9: 'انسان‌دوست و بخشنده؛ دلت برای دنیا می‌تپد. درس زندگی‌ات: رها کردن گذشته.',
  11: 'عدد استاد ۱۱: شهودی قوی و الهام‌بخش؛ مثل چراغی برای دیگران. درس زندگی‌ات: آرام کردن ذهن پرتلاطم.',
  22: 'عدد استاد ۲۲: معمار بزرگ؛ رؤیاهای بزرگ را به واقعیت تبدیل می‌کنی. درس زندگی‌ات: نترسیدن از بزرگی رؤیاها.',
  33: 'عدد استاد ۳۳: معلم مهربانی؛ با عشق و فداکاری الهام می‌دهی. درس زندگی‌ات: مراقبت از خودت.',
};
const PYEAR = { 1: 'سال شروع: بذرهای تازه بکار.', 2: 'سال صبر و همکاری: رابطه‌ها پررنگ می‌شوند.', 3: 'سال شادی و خلاقیت: خودت را نشان بده.', 4: 'سال کار و ساختن: پایه‌ها را محکم کن.', 5: 'سال تغییر و آزادی: منتظر غافلگیری باش.', 6: 'سال خانه و مسئولیت: عشق و خانواده در مرکزند.', 7: 'سال تأمل: کمی خلوت و یادگیری.', 8: 'سال قدرت و پول: وقت برداشت است.', 9: 'سال پایان یک چرخه: رها کن تا جای تازه باز شود.' };
const digitSum = n => String(n).split('').reduce((s, d) => s + +d, 0);
const reduce = (n, master = true) => { while (n > 9 && !(master && [11, 22, 33].includes(n))) n = digitSum(n); return n; };
const numerology = {
  id: 'numerology', cat: 'birth', mark: '۹', title: 'عدد سرنوشت',
  blurb: 'از تاریخ تولدت عدد مسیر زندگی و عدد سال شخصی‌ات را حساب کن.',
  tags: 'اعداد عدد تاریخ تولد علم الاعداد نومرولوژی فیثاغورث',
  about: 'علم‌الاعداد غربی منسوب به فیثاغورث است: رقم‌های تاریخ تولد میلادی را جمع می‌کنند تا به یک رقم برسند. عددهای ۱۱، ۲۲ و ۳۳ «عدد استاد» حساب می‌شوند و کوچک نمی‌شوند. تاریخ شمسی تو خودکار به میلادی تبدیل می‌شود.',
  render(stage, ui) {
    const bd = birthDateField();
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'عدد سرنوشتم را حساب کن');
    stage.append(bd.el, btn);
    btn.onclick = () => {
      const v = bd.value();
      if (!v.date) return dateError(stage);
      if (v.date > todayUTC()) return dateError(stage, 'تاریخ تولد نمی‌تواند بعد از امروز باشد.');
      stage.querySelector('.error')?.remove();
      const g = v.date, gy = g.getUTCFullYear(), gm = g.getUTCMonth() + 1, gd = g.getUTCDate();
      const life = reduce(digitSum(`${gy}${gm}${gd}`));
      const py = reduce(digitSum(gd) + digitSum(gm) + digitSum(new Date().getFullYear()), false);
      ui.result([
        h('h2', {}, `عدد مسیر زندگی تو: ${fa(life)}`),
        h('p', { class: 'big' }, LIFE[life]),
        kv([['تولد میلادی', fa(`${gy}/${gm}/${gd}`)], ['عدد سال شخصی', fa(py)]]),
        h('div', { class: 'section' }, h('h3', {}, 'امسال برای تو'), h('p', {}, PYEAR[py])),
      ], { title: `عدد سرنوشت من: ${fa(life)}`, lines: [LIFE[life], '', PYEAR[py]] });
    };
  },
};

/* ── Playing cards ── */
const SUITS = [
  { s: '♥', fa: 'دل', red: true, t: 'عشق و احساس' }, { s: '♦', fa: 'خشت', red: true, t: 'پول و کار' },
  { s: '♣', fa: 'گشنیز', red: false, t: 'دوستی و تلاش' }, { s: '♠', fa: 'پیک', red: false, t: 'چالش و هشدار' },
];
const RANKS = [
  ['A', 'آس', 'آغازی تازه در'], ['2', 'دو', 'همراهی یا انتخابی دوگانه در'], ['3', 'سه', 'رشد و جمع شدن در'], ['4', 'چهار', 'ثبات و آرامش در'],
  ['5', 'پنج', 'تغییر و کمی تنش در'], ['6', 'شش', 'هماهنگی یا سفری کوتاه در'], ['7', 'هفت', 'شانس و آزمونی در'], ['8', 'هشت', 'حرکت و پیشرفت سریع در'],
  ['9', 'نه', 'آرزویی در آستانه‌ی برآوردن در'], ['10', 'ده', 'کامل شدن و نتیجه در'], ['J', 'سرباز', 'پیام یا جوانی اثرگذار در'],
  ['Q', 'بی‌بی', 'زنی مهربان و اثرگذار در'], ['K', 'شاه', 'مردی باتجربه و قدرتمند در'],
];
const SUIT_TONE = { '♥': 'دلت را گرم می‌کند.', '♦': 'به کار و جیبت مربوط است.', '♣': 'با کمک دوستان پیش می‌رود.', '♠': 'کمی احتیاط می‌خواهد.' };
const cards = {
  id: 'cards', cat: 'west', mark: '♠', title: 'فال ورق',
  blurb: 'سه ورق از دسته‌ی ۵۲تایی بکش: گذشته، حال و آینده با زبان دل، خشت، گشنیز و پیک.',
  tags: 'ورق پاسور کارت بازی دل پیک خشت گشنیز',
  about: 'پیش از آن‌که تاروت مشهور شود، فالگیرها با ورق‌های معمولی بازی فال می‌گرفتند. در فال ورق، دل نشانه‌ی عشق، خشت نشانه‌ی پول، گشنیز نشانه‌ی دوستی و تلاش، و پیک نشانه‌ی چالش است. عدد هر ورق هم رنگ‌وبوی خودش را دارد.',
  render(stage, ui) {
    const table = h('div', { class: 'spread', 'aria-hidden': 'true' });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'ورق‌ها را بکش');
    stage.append(h('p', {}, 'دسته‌ی ورق بُر خورده؛ نیت کن و سه ورق بکش.'), table, btn);
    btn.onclick = async () => {
      btn.disabled = true; table.replaceChildren(); ui.clear();
      const deck = SUITS.flatMap(s => RANKS.map(r => ({ s, r })));
      const draw = shuffle(deck).slice(0, 3), pos = ['گذشته', 'حال', 'آینده'];
      for (let i = 0; i < 3; i++) {
        const { s, r } = draw[i];
        table.append(h('div', { class: 'tslot' }, h('b', {}, pos[i]), h('div', { class: 'pcard' + (s.red ? ' red' : '') }, h('small', {}, r[0]), s.s)));
        await sleep(300);
      }
      btn.disabled = false; btn.textContent = 'دوباره بکش';
      const lines = draw.map(({ s, r }, i) => `${pos[i]}: ${r[1]} ${s.fa}. ${r[2]} ${s.t}؛ ${SUIT_TONE[s.s]}`);
      ui.result([h('h2', {}, 'ورق‌های تو'), h('ul', { class: 'list' }, lines.map(l => h('li', {}, l)))], { title: 'فال ورق من', lines });
    };
  },
};

/* ── Biorhythm ── */
const CYCLES = [
  { id: 'p', fa: 'جسمی', days: 23, color: '#F2C35B', dash: '', up: 'بدنت پرانرژی است؛ روز خوبی برای ورزش و کار سنگین.', down: 'بدنت استراحت می‌خواهد؛ کارهای سنگین را عقب بینداز.' },
  { id: 'e', fa: 'احساسی', days: 28, color: '#E77FB0', dash: '6 4', up: 'دلت شاد و مهربان است؛ وقت خوبی برای دیدار و گفت‌وگو.', down: 'زودرنج‌تری؛ با خودت مهربان باش و بحث را عقب بینداز.' },
  { id: 'i', fa: 'ذهنی', days: 33, color: '#3BB7C4', dash: '2 4', up: 'ذهنت تیز است؛ برای درس، برنامه‌ریزی و تصمیم عالی است.', down: 'تمرکزت کمتر است؛ تصمیم‌های مهم را دوباره چک کن.' },
];
const bio = {
  id: 'biorhythm', cat: 'birth', mark: '∿', title: 'بیوریتم',
  blurb: 'نمودار انرژی جسمی، احساسی و ذهنی‌ات را از روز تولد تا امروز ببین.',
  tags: 'بیوریتم انرژی چرخه نمودار تاریخ تولد',
  about: 'نظریه‌ی بیوریتم در اواخر قرن نوزدهم مطرح شد و می‌گوید از روز تولد، سه چرخه‌ی ۲۳ روزه (جسمی)، ۲۸ روزه (احساسی) و ۳۳ روزه (ذهنی) در ما جریان دارد. علم این نظریه را تأیید نکرده، ولی دیدن نمودارش سرگرم‌کننده است.',
  render(stage, ui) {
    const bd = birthDateField();
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'نمودارم را بکش');
    stage.append(bd.el, btn);
    btn.onclick = () => {
      const v = bd.value();
      if (!v.date) return dateError(stage);
      const days = daysBetween(v.date, todayUTC());
      if (days < 0) return dateError(stage, 'تاریخ تولد نمی‌تواند بعد از امروز باشد.');
      stage.querySelector('.error')?.remove();
      const val = (c, d) => Math.sin((2 * Math.PI * d) / c.days);
      const W = 600, H = 220, pad = 24, span = 15;
      const x = k => pad + ((k + span) / (2 * span)) * (W - 2 * pad), y = v2 => H / 2 - v2 * (H / 2 - pad);
      const paths = CYCLES.map(c => {
        let d = '';
        for (let k = -span; k <= span; k += 0.5) d += `${d ? 'L' : 'M'}${x(k).toFixed(1)} ${y(val(c, days + k)).toFixed(1)} `;
        return `<path d="${d}" fill="none" stroke="${c.color}" stroke-width="2.5" stroke-dasharray="${c.dash}"/>`;
      }).join('');
      const svg = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="نمودار بیوریتم ۱۵ روز قبل تا ۱۵ روز بعد">
        <line class="axis" x1="${pad}" x2="${W - pad}" y1="${H / 2}" y2="${H / 2}"/>
        <line class="today" x1="${x(0)}" x2="${x(0)}" y1="${pad / 2}" y2="${H - pad / 2}"/>
        <text x="${x(0)}" y="${H - 4}" text-anchor="middle">امروز</text>
        <text x="${W - pad}" y="${H - 4}" text-anchor="end">۱۵ روز قبل</text><text x="${pad}" y="${H - 4}">۱۵ روز بعد</text>
        <g transform="translate(${W} 0) scale(-1 1)">${paths}</g></svg>`;
      const now = CYCLES.map(c => ({ c, p: Math.round(val(c, days) * 100) }));
      ui.result([
        h('h2', {}, `${days.toLocaleString('fa-IR')} روز از تولدت گذشته`),
        h('div', { html: svg }),
        h('div', { class: 'legend' }, CYCLES.map(c => h('span', {}, h('i', { style: `background:${c.color}` }), c.fa))),
        h('ul', { class: 'list' }, now.map(({ c, p }) => h('li', {}, h('b', {}, `${c.fa}: ${fa(p)}٪`), h('br'), p >= 0 ? c.up : c.down))),
      ], { title: 'بیوریتم امروز من', lines: now.map(({ c, p }) => `${c.fa}: ${fa(p)}٪`) });
    };
  },
};

/* ── Zodiac compatibility ── */
const PAIR_TEXT = {
  same: 'هم‌طبع‌اید؛ زبان هم را خوب می‌فهمید. فقط مراقب باشید ضعف‌های مشترکتان دو برابر نشود.',
  'fire-air': 'آتش و باد: هیجان، ایده و ماجراجویی. کنار هم کسل نمی‌شوید.',
  'earth-water': 'خاک و آب: امنیت و مهربانی. رابطه‌ای که هر سال عمیق‌تر می‌شود.',
  'fire-earth': 'آتش و خاک: یکی تند، یکی صبور. با احترام به ریتم هم، تیم خوبی می‌شوید.',
  'air-water': 'باد و آب: فکر و احساس. اگر حرف بزنید، همدیگر را کامل می‌کنید.',
  'fire-water': 'آتش و آب: کشش زیاد، دعوا هم زیاد! صبر و شوخ‌طبعی نجاتتان می‌دهد.',
  'earth-air': 'خاک و باد: یکی ریشه می‌خواهد، یکی پرواز. فضا دادن به هم رمز موفقیت است.',
};
const compat = {
  id: 'compat', cat: 'love', mark: '⚭', title: 'سازگاری ماه تولد',
  blurb: 'ماه تولد خودت و او را انتخاب کن؛ ستاره‌ها می‌گویند چقدر با هم جورید.',
  tags: 'سازگاری ازدواج عشق ماه تولد برج طالع رابطه',
  about: 'در طالع‌بینی، دوازده برج به چهار طبع تقسیم می‌شوند: آتش (حمل، اسد، قوس)، خاک (ثور، سنبله، جدی)، باد (جوزا، میزان، دلو) و آب (سرطان، عقرب، حوت). طبع‌های هم‌خانواده یا مکمل، رابطه‌ی هماهنگ‌تری دارند.',
  render(stage, ui) {
    const a = monthSelect(store.get('birth', { m: 1 }).m), b = monthSelect(7);
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'سازگاری‌مان را نشان بده');
    stage.append(h('div', { class: 'form-2' }, field('ماه تولد تو', a), field('ماه تولد او', b)), btn);
    btn.onclick = () => {
      const ma = +a.value, mb = +b.value, sa = SIGNS[ma - 1], sb = SIGNS[mb - 1], key = pairKey(sa.el, sb.el);
      const [lo, hi] = PAIR_RANGE[key], r = seeded([ma, mb].sort().join('-'));
      const pct = Math.round(lo + r() * (hi - lo));
      ui.result([
        h('h2', {}, `${JMONTHS[ma - 1]} و ${JMONTHS[mb - 1]}: ${fa(pct)}٪`),
        h('div', { class: 'meter', role: 'img', 'aria-label': `${fa(pct)} درصد` }, h('i', { style: `width:${pct}%` })),
        h('p', { class: 'big' }, PAIR_TEXT[key]),
        h('ul', { class: 'list' },
          h('li', {}, h('b', {}, `${JMONTHS[ma - 1]} (${sa.fa}، ${ELEMENTS[sa.el].fa})`), h('br'), MONTH_TRAITS[ma - 1]),
          h('li', {}, h('b', {}, `${JMONTHS[mb - 1]} (${sb.fa}، ${ELEMENTS[sb.el].fa})`), h('br'), MONTH_TRAITS[mb - 1])),
      ], { title: `${JMONTHS[ma - 1]} و ${JMONTHS[mb - 1]}`, lines: [`سازگاری: ${fa(pct)}٪`, PAIR_TEXT[key]] });
    };
  },
};

/* ── Daisy: loves me, loves me not ── */
const flower = {
  id: 'flower', cat: 'love', mark: '✿', title: 'فال گل‌پر',
  blurb: 'دوستم دارد، دوستم ندارد… آخرین گلبرگ چه می‌گوید؟',
  tags: 'دوستم داره نداره گل مینا گلبرگ عشق',
  about: 'کندن گلبرگ‌های گل مینا و گفتن «دوستم دارد، دوستم ندارد» از بازی‌های عاشقانه‌ی قدیمی فرانسه است که به همه‌جای دنیا، از جمله ایران، رسیده. آخرین گلبرگ جواب را می‌گوید.',
render(stage, ui) {
    const word = h('p', { class:'loveword', 'aria-live':'polite' });
    const holder = h('div', {class:'bloom'});
    const again = h('button', {class:'btn btn-ghost btn-wide',type:'button'}, 'گل تازه بیاور');
    const build = () => {
      ui.clear();
      word.textContent = 'یک گلبرگ انتخاب کن';
      const n = 9 + rand(8);
      let left = n;
      // The parent group holds the rotation in SVG coordinates. Animation only
      // affects the artwork inside it, so plucking cannot move the hit area.
      const rotate = (count, draw) => Array.from({length:count}, (_,i) =>
        `<g transform="rotate(${i * 360 / count} 160 160)">${draw(i)}</g>`).join('');
      const leaves = rotate(n,i=>`<path d="M160 159 Q133 122 149 101 Q178 119 160 159" fill="url(#sepal)" stroke="#92bb87" stroke-width=".6"/>`);
      const petals = rotate(n,i=>`<g class="petal" role="button" tabindex="0" aria-label="چیدن گلبرگ ${fa(i+1)}">
        <path class="petal-edge" d="M160 143 C149 135 131 68 139 45 Q145 24 159 31 Q171 23 180 43 C194 72 169 135 160 143Z" fill="url(#blush)"/>
        <path d="M160 137 Q144 76 150 45 M160 130 Q168 74 163 38 M163 122 Q179 66 172 46" stroke="#b53f68" stroke-opacity=".23" stroke-width="1.1" fill="none"/>
        <path d="M157 128 Q149 75 157 45 L159 36 Q161 70 157 128" fill="white" opacity=".62"/>
      </g>`);
      const dots = Array.from({length:118},(_,i)=>{
        const a=i*2.39996, r=2.61*Math.sqrt(i);
        return `<circle cx="${160+r*Math.cos(a)}" cy="${160+r*Math.sin(a)}" r="1.95" fill="url(#pollen)"/>`;
      }).join('');
      holder.innerHTML = `<svg class="flower" viewBox="0 0 320 320" role="group" aria-label="گل مینا با ${fa(n)} گلبرگ">
        <defs>
          <linearGradient id="blush" x2="0" y2="1"><stop stop-color="#fffaf4"/><stop offset=".37" stop-color="#fff0eb"/><stop offset=".74" stop-color="#ffb5be"/><stop offset="1" stop-color="#c34371"/></linearGradient>
          <linearGradient id="sepal" x2="1" y2="1"><stop stop-color="#97b986"/><stop offset=".6" stop-color="#326060"/><stop offset="1" stop-color="#1b3146"/></linearGradient>
          <radialGradient id="honey" cx=".38" cy=".35"><stop stop-color="#ffd268"/><stop offset=".78" stop-color="#e48222"/><stop offset="1" stop-color="#883310"/></radialGradient>
          <radialGradient id="pollen" cx=".3" cy=".25"><stop stop-color="#fff6ac"/><stop offset=".54" stop-color="#ffbe47"/><stop offset="1" stop-color="#b55315"/></radialGradient>
        </defs>
        <circle cx="160" cy="160" r="151" fill="none" stroke="#ecbe8b55" stroke-dasharray="1 6" stroke-width="2"/>
        <circle cx="160" cy="160" r="143" fill="none" stroke="#ecbe8b30"/>
        ${rotate(8,()=>'<path d="M160 3l2 6 4 2-4 2-2 6-2-6-4-2 4-2z" fill="#f2cb89"/>')}
        ${leaves}${petals}
        <g pointer-events="none"><circle cx="160" cy="160" r="32" fill="url(#honey)" stroke="#ffda91" stroke-width="2"/>${dots}</g>
      </svg>`;
      const pluck = el => {
        if (el.classList.contains('gone')) return;
        const focused = document.activeElement === el;
        el.classList.add('gone');
        el.setAttribute('tabindex','-1');
        left--;
        const loves = (n - left) % 2 === 1;
        if (left) {
          word.replaceChildren(loves ? 'دوستم دارد…' : 'دوستم ندارد…',h('small',{},fa(left)+' گلبرگ مانده'));
        } else {
          const verdict = loves ? 'دوستم دارد!' : 'دوستم ندارد…';
          word.textContent = verdict;
          ui.result([h('h2',{},verdict),h('p',{},`آخرین گلبرگ از ${fa(n)} گلبرگ را چیدی. ${loves ? 'حالا نوبت خودت است که از احساست بگویی.' : 'یادت باشد که جواب گل فقط یک بازی است.'}`)],{title:'گل‌پر من',lines:[verdict]});
        }
        if (focused && left) holder.querySelector('.petal:not(.gone)').focus({preventScroll:true});
        if (focused && !left) again.focus({preventScroll:true});
        el.setAttribute('aria-hidden','true');
      };
      const flower = holder.querySelector('.flower');
      // SVG bounds can overlap on touch screens. Hit-test the actual shape
      // before the browser converts a tap to a click on a nearby control.
      let touch;
      flower.addEventListener('touchstart', e => {
        touch = e.touches.length === 1 ? e.touches[0] : null;
      }, {passive:true});
      flower.addEventListener('touchcancel', () => { touch = null; });
      flower.addEventListener('touchend', e => {
        if (!touch || !e.changedTouches.length) return;
        const {clientX:x,clientY:y} = touch;
        touch = null;
        const end = e.changedTouches[0];
        if (Math.hypot(end.clientX-x,end.clientY-y) > 14) return;
        const target = document.elementFromPoint(x,y)?.closest('.petal');
        if (e.cancelable) e.preventDefault();
        if (target && flower.contains(target)) pluck(target);
      }, {passive:false});
      holder.querySelectorAll('.petal').forEach(p => {
        p.addEventListener('click',()=>pluck(p));
        p.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){e.preventDefault(); if(!e.repeat) pluck(p);} });
      });
    };
    again.onclick=build;
    stage.append(h('p',{},'اسمش را در دل بگو و گلبرگ‌ها را یکی‌یکی بچین.'),holder,word,again);
    build();
  },
};

export default [tarot, palm, numerology, cards, bio, compat, flower];
