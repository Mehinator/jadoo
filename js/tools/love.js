// Love & relationships: love tarot, "thinking of me?", will they come back, future initial, FLAMES, marriage, love language.
import { h, fa, pick, rand, shuffle, sleep, seeded, spick, field, textInput, select, monthSelect, store, todayKey, ELEMENTS, SIGNS } from '../core.js';
import { TAROT } from '../data/tarot.js';
import { BOYS, GIRLS } from '../data/names.js';
import { tarotMini } from './decide.js';

const needText = (input, msg) => {
  if (input.value.trim()) return false;
  input.focus(); input.setCustomValidity(msg); input.reportValidity(); setTimeout(() => input.setCustomValidity(''), 2500);
  return true;
};

/* ── Love tarot ── */
// [upright, reversed] love meaning for each Major Arcana card, same order as TAROT.
const TAROT_LOVE = [
  ['عشقی تازه و بی‌پروا؛ با دل باز امتحانش کن.', 'عجله در عشق؛ پیش از دل بستن، بیشتر بشناس.'],
  ['جذابیتت در اوج است؛ وقت قدم برداشتن است.', 'مراقب حرف‌های قشنگ بی‌عمل باش.'],
  ['احساسی پنهان و عمیق؛ چیزی گفته نشده ولی حس می‌شود.', 'رازی در رابطه هست که باید گفته شود.'],
  ['عشقی گرم و پربار؛ رابطه رو به رشد است.', 'زیادی می‌بخشی؛ تعادل را برگردان.'],
  ['رابطه‌ای محکم و قابل‌اتکا.', 'کنترل‌گری یا سردی، عشق را خاموش می‌کند.'],
  ['تعهد، نامزدی یا رابطه‌ای جدی در راه است.', 'قاعده‌های دیگران را کنار بگذارید و به دل خودتان گوش کنید.'],
  ['پیوندی واقعی و دوطرفه؛ کارت عشق!', 'خواسته‌هایتان با هم جور نیست؛ حرف بزنید.'],
  ['برای به دست آوردن دلش، قاطع و صادق باش.', 'هر کدام به یک سمت می‌کشید.'],
  ['صبر و مهربانی دلش را نرم می‌کند.', 'حسادت یا ترس، رابطه را ضعیف می‌کند.'],
  ['کمی فاصله لازم است تا بفهمی چه می‌خواهی.', 'تنهایی بس است؛ دلت همراه می‌خواهد.'],
  ['تقدیر شما را به هم می‌رساند؛ اتفاقی خوش در راه است.', 'زمان‌بندی هنوز جور نیست؛ صبر کن.'],
  ['رابطه‌ای منصفانه و برابر.', 'یکی بیشتر می‌دهد و یکی کمتر؛ حسابش را روشن کنید.'],
  ['رابطه در مکث است؛ عجله نکن.', 'منتظر ماندن بس است؛ تصمیم بگیر.'],
  ['فصل کهنه‌ی رابطه تمام می‌شود و فصلی تازه شروع می‌شود.', 'به چیزی که تمام شده نچسب.'],
  ['هماهنگی و آرامش؛ با هم جور می‌شوید.', 'زیاده‌روی در احساس؛ کمی آرام‌تر.'],
  ['کششی شدید و پرهیجان؛ مراقب وابستگی باش.', 'داری از رابطه‌ای آزاردهنده رها می‌شوی.'],
  ['تکانی ناگهانی در رابطه که حقیقت را رو می‌کند.', 'از دعوایی بزرگ گذشته‌اید؛ حالا از نو بسازید.'],
  ['امید در عشق؛ زخم‌های قدیمی خوب می‌شوند.', 'ناامید نشو؛ عشق هنوز در راه است.'],
  ['احساساتی مبهم؛ هنوز همه‌چیز را نمی‌دانی.', 'ابهام کنار می‌رود و حقیقت رابطه روشن می‌شود.'],
  ['شادی، عشق روشن و شاید یک خبر خوش!', 'شادی هست، فقط کم‌رنگ‌تر؛ قدرش را بدان.'],
  ['فرصتی دوباره برای عشق؛ شاید بازگشت یک نفر.', 'خودت را برای گذشته سرزنش نکن.'],
  ['رابطه کامل می‌شود؛ شاید قدم بزرگ بعدی.', 'تا رسیدن فقط یک قدم مانده.'],
];
const loveTarot = {
  id: 'lovetarot', cat: 'love', mark: '♡', title: 'تاروت عشق',
  blurb: 'سه کارت: احساس تو، احساس او و آینده‌ی رابطه‌تان.',
  tags: 'تاروت عشق رابطه احساس او آینده رابطه دوست دارد',
  about: 'در این چیدمان تاروت، هر کارت به یک سؤال عاشقانه جواب می‌دهد: تو چه حسی داری، او چه حسی دارد و رابطه به کجا می‌رود. کارت وارونه یعنی آن انرژی گیر کرده یا برعکس شده.',
  render(stage, ui) {
    const name = textInput({ placeholder: 'اسم او (اختیاری)' });
    const table = h('div', { class: 'spread', 'aria-hidden': 'true' });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'سه کارت عشق بکش');
    stage.append(field('به چه کسی فکر می‌کنی؟', name), table, btn);
    btn.onclick = async () => {
      btn.disabled = true; table.replaceChildren(); ui.clear();
      const idx = shuffle(TAROT.map((_, i) => i)).slice(0, 3);
      const cards = idx.map(i => ({ i, c: TAROT[i], rev: rand(4) === 0 }));
      const who = name.value.trim() || 'او';
      const pos = ['احساس تو', `احساس ${who}`, 'آینده‌ی رابطه'];
      for (let k = 0; k < 3; k++) { table.append(h('div', { class: 'tslot' }, h('b', {}, pos[k]), tarotMini(cards[k].c, cards[k].rev))); await sleep(350); }
      btn.disabled = false; btn.textContent = 'دوباره بکش';
      const lines = cards.map((x, k) => `${pos[k]}: ${x.c.fa}${x.rev ? ' (وارونه)' : ''}. ${TAROT_LOVE[x.i][x.rev ? 1 : 0]}`);
      ui.result([h('h2', {}, `تاروت عشق تو و ${who}`), h('ul', { class: 'list' }, lines.map(l => h('li', {}, l)))], { title: `تاروت عشق من و ${who}`, lines });
    };
  },
};

/* ── Is he/she thinking of me? ── */
const THINK = [
  [80, 'خیلی زیاد! امروز بارها به ذهنش رسیده‌ای.'],
  [60, 'بیشتر از آنچه فکر می‌کنی. اسمت که بیاید، لبخند می‌زند.'],
  [40, 'گاهی؛ وقتی چیزی او را یاد تو می‌اندازد.'],
  [25, 'امروز سرش شلوغ است، ولی جای تو خالی نیست.'],
  [0, 'امروز کمتر. بگذار کمی دلتنگت شود.'],
];
const WHEN = ['شب‌ها، پیش از خواب', 'وقتی آهنگی خاص پخش می‌شود', 'وقتی از جایی که با هم بودید رد می‌شود', 'وقتی گوشی‌اش را باز می‌کند', 'صبح‌ها با اولین چای یا قهوه', 'وقتی چیزی خنده‌دار می‌بیند'];
const SIGN = ['یک پیام بی‌دلیل', 'دیدن استوری‌ها و پست‌هایت', 'یک لایک یا واکنش به چیزی قدیمی', 'پرسیدن حالت از یک دوست مشترک', 'یک تماس کوتاه', 'یک خاطره که ناگهان تعریف می‌کند'];
const thinks = {
  id: 'thinks', cat: 'love', mark: '؟♡', title: 'به من فکر می‌کند؟',
  blurb: 'اسم خودت و او را بنویس؛ ستاره‌ها می‌گویند امروز چقدر در فکر توست.',
  tags: 'به من فکر میکند دلتنگ دوستم دارد عشق او',
  about: 'این فال برای هر جفت اسم، هر روز یک جواب تازه می‌دهد و در طول همان روز ثابت می‌ماند. بیشتر یک بازی دلگرم‌کننده است تا ذهن‌خوانی!',
  render(stage, ui) {
    const me = textInput({ placeholder: 'اسم تو' }), you = textInput({ placeholder: 'اسم او' });
    const art = h('div', { class: 'oracle', 'aria-hidden': 'true' });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'ببینم به من فکر می‌کند');
    stage.append(h('div', { class: 'form-2' }, field('اسم تو', me), field('اسم او', you)), art, btn);
    btn.onclick = async () => {
      if (needText(me, 'اسمت را بنویس.') || needText(you, 'اسم او را بنویس.')) return;
      btn.disabled = true; ui.clear();
      art.replaceChildren(h('div', { class: 'orb shake' }, '♡'));
      await sleep(1200);
      const a = me.value.trim(), b = you.value.trim(), r = seeded(`think|${a}|${b}|${todayKey()}`);
      const pct = 15 + Math.floor(r() * 86), msg = THINK.find(t => pct >= t[0])[1];
      const when = spick(r, WHEN), sign = spick(r, SIGN);
      art.replaceChildren(h('div', { class: 'orb' }, `${fa(pct)}٪`));
      btn.disabled = false;
      ui.result([
        h('h2', {}, `${b} امروز ${fa(pct)}٪ به ${a} فکر می‌کند`),
        h('div', { class: 'meter', role: 'img', 'aria-label': `${fa(pct)} درصد` }, h('i', { style: `width:${pct}%` })),
        h('p', { class: 'big' }, msg),
        h('div', { class: 'kv' }, h('div', {}, h('b', {}, 'بیشتر کی؟'), h('span', {}, when)), h('div', {}, h('b', {}, 'نشانه‌اش'), h('span', {}, sign))),
        h('p', { class: 'fine' }, 'این فال هر روز عوض می‌شود؛ فردا دوباره سر بزن.'),
      ], { title: `${b} به من فکر می‌کند؟`, lines: [`امروز: ${fa(pct)}٪`, msg] });
    };
  },
};

/* ── Will my old love come back? ── */
const COMEBACK = [
  ['برمی‌گردد', 'نشانه‌ها می‌گویند او هنوز به تو فکر می‌کند و راه برگشت را باز گذاشته. ولی تصمیم نهایی با توست که در را باز کنی یا نه.'],
  ['پیامی می‌آید', 'به‌زودی پیامی یا خبری از او می‌رسد. قبل از جواب دادن، از خودت بپرس واقعاً چه می‌خواهی.'],
  ['هنوز زود است', 'هر دو هنوز زخم دارید. فاصله‌ی این روزها لازم است؛ اگر قرار باشد، بعداً بهتر برمی‌گردد.'],
  ['او دلتنگ است', 'دلش تنگ است ولی غرورش اجازه نمی‌دهد. اگر خودت هم می‌خواهی، یک پیام ساده کافی است.'],
  ['فصل تازه‌ی تو', 'این در بسته شده تا در بهتری باز شود. نشانه‌ها کسی را نشان می‌دهند که بیشتر قدرت را می‌داند.'],
  ['اول خودت برگرد', 'پیش از برگشتن او، وقت برگشتن تو پیش خودت است. دوباره خودت را دوست داشته باش؛ بقیه پشت سرش می‌آید.'],
  ['شاید، در زمانی دیگر', 'راه‌هایتان باز به هم می‌رسد، ولی نه حالا. زندگی‌ات را بساز؛ اگر قسمت باشد، در زمان درست پیدایش می‌شود.'],
  ['خاطره‌ای شیرین', 'او جایی گرم در خاطرت دارد، ولی آینده‌ات جای دیگری است. این خاطره را با لبخند نگه دار و جلو برو.'],
];
const comeback = {
  id: 'comeback', cat: 'love', mark: '↺', title: 'عشق قدیمی برمی‌گردد؟',
  blurb: 'دلت پیش کسی جا مانده؟ نیت کن و ببین نشانه‌ها درباره‌ی برگشتنش چه می‌گویند.',
  tags: 'برگشت عشق قدیمی اکس برمی‌گردد جدایی آشتی',
  about: 'سؤال «برمی‌گردد؟» از پرتکرارترین سؤال‌های فالگیری در همه‌ی دنیاست. جواب‌های این فال با مهربانی نوشته شده‌اند: هر چه باشد، ارزش تو به برگشتن یا نبرگشتن کسی بستگی ندارد.',
  render(stage, ui) {
    const name = textInput({ placeholder: 'اسم او (اختیاری)' });
    const art = h('div', { class: 'oracle', 'aria-hidden': 'true' });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'نشانه‌ها را نشان بده');
    stage.append(field('به چه کسی فکر می‌کنی؟', name), art, btn);
    btn.onclick = async () => {
      btn.disabled = true; ui.clear();
      art.replaceChildren(h('div', { class: 'pendulum swing' }));
      await sleep(1200);
      art.replaceChildren();
      const [t, m] = pick(COMEBACK), who = name.value.trim();
      btn.disabled = false; btn.textContent = 'دوباره بپرس';
      ui.result([
        h('p', { class: 'answer' }, t),
        h('p', { class: 'big' }, m),
        h('p', {}, 'یادت باشد: اگر رابطه آزارت می‌داد، برنگشتنش هدیه است، نه شکست.'),
      ], { title: who ? `${who} برمی‌گردد؟` : 'عشق قدیمی برمی‌گردد؟', lines: [t, m] });
    };
  },
};

/* ── First letter of a future love's name (apple peel) ── */
const PEEL = '<svg class="peel" viewBox="0 0 220 160" aria-hidden="true"><path d="M20 120 C 20 40, 120 20, 150 60 C 180 100, 120 140, 90 110 C 60 80, 110 50, 140 80 C 170 110, 200 90, 200 60"/></svg>';
const initial = {
  id: 'initial', cat: 'love', mark: 'الف', title: 'حرف اول اسم عشق آینده',
  blurb: 'فال پوست سیب: پوست را پشت سرت بینداز و ببین چه حرفی می‌سازد.',
  tags: 'حرف اول اسم همسر آینده عشق آینده پوست سیب',
  about: 'در جشن‌های قدیمی پاییزی در ایرلند و بریتانیا، دخترها سیب را یک‌تکه پوست می‌کندند و پوست را از روی شانه پشت سرشان می‌انداختند. شکلی که پوست روی زمین می‌ساخت، حرف اول اسم همسر آینده بود.',
  render(stage, ui) {
    const g = select([['b', 'پسر'], ['g', 'دختر']], store.get('seek', 'b'));
    const art = h('div', { class: 'oracle', 'aria-hidden': 'true' });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'پوست سیب را بینداز');
    stage.append(field('عشق آینده‌ات…', g), art, btn);
    btn.onclick = async () => {
      btn.disabled = true; ui.clear(); store.set('seek', g.value);
      art.innerHTML = PEEL;
      await sleep(1500);
      const pool = g.value === 'g' ? GIRLS : BOYS, letter = [...pick(pool)][0];
      const examples = shuffle(pool.filter(n => n.startsWith(letter))).slice(0, 4);
      art.replaceChildren(h('div', { class: 'bigletter' }, letter));
      btn.disabled = false; btn.textContent = 'یک سیب دیگر';
      ui.result([
        h('h2', {}, `حرف اول اسمش: «${letter}»`),
        h('p', { class: 'big' }, `پوست سیب روی زمین شکل «${letter}» را ساخت.`),
        h('p', {}, `مثلاً: ${examples.join('، ')}… شاید هم اسمی که هنوز نشنیده‌ای!`),
      ], { title: 'حرف اول اسم عشق آینده‌ی من', lines: [`«${letter}»`, `مثلاً: ${examples.join('، ')}`] });
    };
  },
};

/* ── FLAMES letter game ── */
const FLAMES = [
  ['دوستی', 'شما بهترین دوست‌های هم هستید؛ پایه‌ی هر عشق بزرگی همین است.'],
  ['عشق', 'عشق! حروف اسم‌هایتان می‌گویند دل‌هایتان به هم گره خورده.'],
  ['علاقه', 'کششی شیرین بینتان هست که هنوز اسمی ندارد.'],
  ['ازدواج', 'ازدواج! حروف اسم‌هایتان صدای ساز و دهل می‌دهند.'],
  ['دشمنی', 'دشمنی؟! نگران نباش، این فقط یک بازی است؛ شاید فقط زیادی شبیه همید!'],
  ['خواهر و برادری', 'مثل خواهر و برادر؛ صمیمی، دعوایی و همیشه پشت هم.'],
];
const normLetters = s => [...s.replace(/[\s‌‎‏]/g, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[آأإ]/g, 'ا').replace(/[ً-ْ]/g, '')];
function flamesOf(a, b) {
  const A = normLetters(a).map(c => ({ c, x: false })), B = normLetters(b).map(c => ({ c, x: false }));
  for (const p of A) { const q = B.find(o => !o.x && o.c === p.c); if (q) { p.x = true; q.x = true; } }
  const n = A.filter(p => !p.x).length + B.filter(p => !p.x).length;
  if (!n) return { A, B, n, res: null };
  const list = [...FLAMES]; let i = 0;
  while (list.length > 1) { i = (i + n - 1) % list.length; list.splice(i, 1); }
  return { A, B, n, res: list[0] };
}
const lettersRow = arr => h('div', { class: 'letters-row' }, arr.map(p => h('span', { class: p.x ? 'x' : '' }, p.c)));
const flames = {
  id: 'flames', cat: 'love', mark: 'حرف', title: 'بازی حروف عشق',
  blurb: 'حروف مشترک دو اسم خط می‌خورند؛ حروف باقی‌مانده می‌گویند دوستی است، عشق یا ازدواج.',
  tags: 'بازی حروف اسم عشق ازدواج دوستی flames',
  about: 'این بازی قدیمی مدرسه‌ای در انگلیسی «FLAMES» نام دارد: حروف مشترک دو اسم را خط می‌زنی، باقی را می‌شماری و با آن عدد، روی شش کلمه می‌چرخی و هر بار یکی را حذف می‌کنی تا یکی بماند. این‌جا با حروف فارسی بازی می‌شود.',
  render(stage, ui) {
    const a = textInput({ placeholder: 'اسم اول' }), b = textInput({ placeholder: 'اسم دوم' });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'حروف را خط بزن');
    stage.append(h('div', { class: 'form-2' }, field('اسم تو', a), field('اسم او', b)), btn);
    btn.onclick = () => {
      if (needText(a, 'اسم اول را بنویس.') || needText(b, 'اسم دوم را بنویس.')) return;
      const { A, B, n, res } = flamesOf(a.value.trim(), b.value.trim());
      const title = res ? res[0] : 'یک روح در دو بدن';
      const msg = res ? res[1] : 'همه‌ی حروف با هم جفت شدند! این دیگر بازی نیست؛ شما عین هم هستید.';
      ui.result([
        h('div', { class: 'section' }, h('h3', {}, a.value.trim()), lettersRow(A)),
        h('div', { class: 'section' }, h('h3', {}, b.value.trim()), lettersRow(B)),
        h('p', { class: 'fine' }, `${fa(n)} حرف باقی ماند.`),
        h('p', { class: 'answer' }, title),
        h('p', { class: 'big' }, msg),
      ], { title: `${a.value.trim()} و ${b.value.trim()}`, lines: [title, msg] });
    };
  },
};

/* ── When will I marry? ── */
const M_TIME = ['همین یک سال پیش رو', 'یکی دو سال دیگر', 'دو تا سه سال دیگر', 'زودتر از آنچه فکرش را می‌کنی', 'درست وقتی دست از گشتن برداری'];
const M_SEASON = ['بهار', 'تابستان', 'پاییز', 'زمستان'];
const M_WHERE = ['محل کار یا درس', 'معرفی یک دوست مشترک', 'یک سفر', 'یک مهمانی یا عروسی', 'فضای مجازی', 'یک اتفاق کاملاً تصادفی', 'کلاس یا گروهی با علاقه‌ی مشترک', 'یک آشنای قدیمی که دوباره پیدا می‌شود'];
const M_TRAITS = ['مهربان', 'شوخ‌طبع', 'باهوش', 'اهل سفر', 'خانواده‌دوست', 'آرام', 'پرانرژی', 'هنرمند', 'سخت‌کوش', 'رک و صادق', 'اهل کتاب', 'آشپز خوب', 'خوش‌سلیقه', 'دست‌ودلباز'];
const MATCH_EL = { fire: 'air', air: 'fire', earth: 'water', water: 'earth' };
const marriage = {
  id: 'marriage', cat: 'love', mark: '⚯', title: 'فال ازدواج',
  blurb: 'کی ازدواج می‌کنم؟ کجا آشنا می‌شویم؟ او چه شکلی آدمی است؟',
  tags: 'ازدواج کی ازدواج میکنم همسر آینده خواستگار عروسی',
  about: 'فال ازدواج از قدیمی‌ترین فال‌های دنیاست. در این نسخه، اسم و ماه تولدت ترکیب می‌شوند تا جوابی بسازند که برای تو همیشه همان بماند. طبع همسر آینده از طبع مکمل برج تو انتخاب می‌شود: آتش با باد، خاک با آب.',
  render(stage, ui) {
    const name = textInput({ placeholder: 'اسمت' });
    const month = monthSelect(store.get('birth', { m: 1 }).m);
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'فال ازدواجم را بگیر');
    stage.append(h('div', { class: 'form-2' }, field('اسم تو', name), field('ماه تولدت', month)), btn);
    btn.onclick = () => {
      if (needText(name, 'اسمت را بنویس.')) return;
      const n = name.value.trim(), r = seeded(`marry|${n}|${month.value}`);
      const time = spick(r, M_TIME), season = spick(r, M_SEASON), where = spick(r, M_WHERE);
      const traits = [...M_TRAITS].sort(() => r() - 0.5).slice(0, 3);
      const el = ELEMENTS[MATCH_EL[SIGNS[+month.value - 1].el]];
      ui.result([
        h('h2', {}, `${n}، فال ازدواج تو`),
        h('div', { class: 'kv' },
          h('div', {}, h('b', {}, 'کی؟'), h('span', {}, time)),
          h('div', {}, h('b', {}, 'چه فصلی؟'), h('span', {}, season)),
          h('div', {}, h('b', {}, 'کجا آشنا می‌شوید؟'), h('span', {}, where)),
          h('div', {}, h('b', {}, 'طبع او'), h('span', {}, el.fa))),
        h('p', { class: 'big' }, `او آدمی ${traits.join('، ')} است.`),
        h('p', {}, `طبع ${el.fa} مکمل طبع توست: ${el.traits}`),
      ], { title: `فال ازدواج ${n}`, lines: [`کی: ${time}، در ${season}`, `کجا: ${where}`, `او: ${traits.join('، ')}`] });
    };
  },
};

/* ── Love language quiz ── */
const LANGS = [
  { fa: 'کلمه‌های محبت‌آمیز', d: 'برای تو حرف‌ها جان دارند. یک «دوستت دارم» یا یک تعریف صادقانه روزت را می‌سازد و حرف تند خیلی بیشتر از بقیه آزارت می‌دهد.', tip: 'به آدمت بگو گاهی برایت پیام یا نامه‌ای از دل بنویسد.' },
  { fa: 'وقت باکیفیت', d: 'برای تو حضور مهم‌تر از همه‌چیز است. یک عصر بی‌گوشی و گفت‌وگوی واقعی از هر هدیه‌ای ارزشمندتر است.', tip: 'یک «وقت فقط برای ما» در هفته بگذارید.' },
  { fa: 'هدیه', d: 'برای تو هدیه نماد فکر کردن به توست، نه قیمتش. یک یادگاری کوچک که معلوم است با فکر انتخاب شده، دلت را می‌برد.', tip: 'هدیه‌های کوچک و بی‌مناسبت، بزرگ‌ترین اثر را دارند.' },
  { fa: 'کمک و انجام کار', d: 'برای تو عشق یعنی عمل. وقتی کسی باری از دوشت برمی‌دارد، بیشتر از هر حرفی حس می‌کنی دوستت دارد.', tip: 'بگو کدام کار کوچک بیشتر از همه کمکت می‌کند.' },
  { fa: 'لمس و آغوش', d: 'برای تو آغوش، دست گرفتن و نزدیکی یعنی امنیت. یک بغل محکم حرف‌هایی می‌زند که کلمه‌ها نمی‌توانند.', tip: 'یک بغل ده‌ثانیه‌ای هر روز را امتحان کنید.' },
];
const QUIZ = [
  ['کدام کار بیشتر خوشحالت می‌کند؟', ['یک جمله‌ی محبت‌آمیز', 'یک عصر کامل با هم', 'یک هدیه‌ی کوچک غیرمنتظره', 'اینکه کاری را برایت انجام دهد', 'یک بغل محکم']],
  ['وقتی ناراحتی، چه چیزی آرامت می‌کند؟', ['اینکه بگوید درکت می‌کند', 'اینکه کنارت بنشیند و گوش کند', 'یک یادگاری که حالت را خوب کند', 'اینکه کارهایت را سبک کند', 'اینکه دستت را بگیرد']],
  ['چه چیزی بیشتر دلخورت می‌کند؟', ['حرف تند یا بی‌توجهی به حرف‌هایت', 'سرگرم گوشی بودنش وقتی با هم هستید', 'فراموش کردن مناسبت‌ها', 'کمک نکردن وقتی دستت بند است', 'سرد و دور بودنش']],
  ['خودت محبتت را چطور نشان می‌دهی؟', ['با تعریف و پیام قشنگ', 'با وقت گذاشتن', 'با خریدن چیزی که دوست دارد', 'با انجام کاری برایش', 'با بغل و نوازش']],
  ['بهترین سالگرد از نظر تو؟', ['نامه‌ای پر از حرف دل', 'یک روز کامل فقط برای دو نفر', 'هدیه‌ای که معلوم است با فکر انتخاب شده', 'اینکه او همه‌چیز را برنامه‌ریزی کند', 'رقصی آرام و آغوش']],
  ['کدام جمله به تو نزدیک‌تر است؟', ['حرف‌ها برایم خیلی مهم‌اند', 'حضور از همه‌چیز مهم‌تر است', 'یادگاری‌ها را نگه می‌دارم', 'عشق یعنی عمل، نه حرف', 'با لمس امنیت حس می‌کنم']],
];
const loveLang = {
  id: 'lovelang', cat: 'love', mark: 'زبان', title: 'زبان عشق تو',
  blurb: 'شش سؤال کوتاه: محبت را با کلمه می‌فهمی، با وقت، با هدیه، با کمک یا با آغوش؟',
  tags: 'زبان عشق تست رابطه محبت',
  about: 'ایده‌ی «پنج زبان عشق» را گری چپمن، مشاور خانواده‌ی آمریکایی، مطرح کرد: هر کس محبت را بیشتر به یکی از پنج شکل حس می‌کند. دانستن زبان عشق خودت و طرف مقابلت، کلی سوءتفاهم را کم می‌کند. این تست ساده‌شده و سرگرم‌کننده است.',
  render(stage, ui) {
    const ans = {};
    const qs = QUIZ.map(([q, opts], qi) => {
      const g = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': q });
      opts.forEach((o, li) => {
        const b = h('button', { class: 'chip', type: 'button', role: 'radio', 'aria-checked': 'false' }, o);
        b.onclick = () => { ans[qi] = li; g.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-checked', String(c === b))); };
        g.append(b);
      });
      return h('div', { class: 'qcard' }, h('h3', {}, `${fa(qi + 1)}. ${q}`), g);
    });
    const msg = h('p', { class: 'error', role: 'alert' });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'زبان عشقم را نشان بده');
    stage.append(...qs, msg, btn);
    btn.onclick = () => {
      const left = QUIZ.length - Object.keys(ans).length;
      if (left) { msg.textContent = `هنوز ${fa(left)} سؤال بی‌جواب مانده.`; return; }
      msg.textContent = '';
      const score = [0, 0, 0, 0, 0];
      Object.values(ans).forEach(i => score[i]++);
      const order = score.map((s, i) => [s, i]).sort((x, y) => y[0] - x[0]);
      const top = LANGS[order[0][1]], second = LANGS[order[1][1]];
      ui.result([
        h('h2', {}, `زبان عشق تو: ${top.fa}`),
        h('p', { class: 'big' }, top.d),
        h('p', {}, `زبان دوم تو: ${second.fa}.`),
        h('ul', { class: 'list' }, order.map(([s, i]) => h('li', {}, h('b', {}, LANGS[i].fa), ` ${fa(s)} از ${fa(QUIZ.length)}`))),
        h('p', {}, `پیشنهاد: ${top.tip}`),
      ], { title: `زبان عشق من: ${top.fa}`, lines: [top.d] });
    };
  },
};

export default [loveTarot, thinks, comeback, initial, flames, marriage, loveLang];
