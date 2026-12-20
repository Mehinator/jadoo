// Mind-reading tricks: the crystal ball, the 21 cards, the number cards and the sealed prophecy.
// Each one is an old maths trick dressed up as magic; the secret stays in the code.
import { h, fa, pick, shuffle, sleep, store } from '../core.js';

/** The glowing ball that "reads" the answer: charge it, then reveal. */
async function gaze(orb, text, ms = 2200) {
  orb.classList.remove('lit'); orb.textContent = '';
  orb.classList.add('gazing');
  await sleep(ms);
  orb.classList.remove('gazing'); orb.classList.add('lit');
  orb.textContent = text;
}
const steps = list => h('ol', { class: 'steps' }, list.map(s => h('li', {}, s)));

/* ── Crystal ball: symbol table ── */
const SYMBOLS = ['✦', '☾', '☉', '♆', '☥', '✠', '❂', '❖', '◈', '⊕', '♃', '☿'];
const mindball = {
  id: 'mindball', cat: 'tricks', mark: 'گوی', title: 'گوی ذهن‌خوان',
  blurb: 'یک عدد در ذهنت انتخاب کن، چند حساب ساده بکن؛ گوی بلورین نمادی را که در ذهنت داری می‌بیند.',
  tags: 'ذهن خوانی شعبده ترفند گوی بلورین جادو عدد نماد',
  about: 'این یکی از ترفندهای قدیمی شعبده‌بازهاست که از اعداد کمک می‌گیرد. رازش را این‌جا نمی‌گوییم؛ ولی اگر خیلی کنجکاوی، چند بار با عددهای مختلف امتحان کن و جدول را خوب نگاه کن.',
  render(stage, ui) {
    const draw = () => {
      ui.clear();
      const magic = pick(SYMBOLS);
      const cells = [];
      for (let n = 99; n >= 0; n--) {
        const s = n % 9 === 0 && n > 0 && n < 90 ? magic : pick(SYMBOLS);
        cells.push(h('span', {}, h('small', {}, fa(n)), h('b', {}, s)));
      }
      const orb = h('div', { class: 'orb big-orb', 'aria-live': 'polite' });
      const go = h('button', { class: 'btn btn-wide', type: 'button' }, 'نمادم را پیدا کردم');
      stage.replaceChildren(
        steps([
          'یک عدد دورقمی در ذهنت انتخاب کن (مثلاً ۴۷).',
          'دو رقمش را با هم جمع کن (۴ + ۷ = ۱۱).',
          'حاصل را از خود عدد کم کن (۴۷ − ۱۱ = ۳۶).',
          'عدد آخر را در جدول پیدا کن و نمادش را در ذهنت نگه دار. به کسی نگو!',
        ]),
        h('div', { class: 'symgrid', 'aria-label': 'جدول عددها و نمادها' }, cells),
        go, h('div', { class: 'oracle' }, orb));
      go.onclick = async () => {
        go.disabled = true; go.textContent = 'به نمادت فکر کن…';
        await gaze(orb, magic);
        ui.result([
          h('h2', {}, 'نمادی که در ذهنت بود'),
          h('p', { class: 'answer sym' }, magic),
          h('p', {}, 'درست گفتم؟ دوباره امتحان کن؛ جدول و نمادها هر بار عوض می‌شوند.'),
          h('button', { class: 'btn btn-sm', type: 'button', onclick: draw }, 'یک بار دیگر'),
        ], { title: 'گوی ذهن‌خوان فکرم را خواند', lines: [`نمادی که در ذهنم بود: ${magic}`, 'تو هم امتحان کن!'] });
        go.textContent = 'ذهنت را خواندم';
      };
    };
    draw();
  },
};

/* ── The 21 cards ── */
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['♠', '♥', '♦', '♣'];
const card = (c, cls = '') => h('span', { class: `mini ${c.red ? 'red' : ''} ${cls}`, dir: 'ltr' }, c.r, h('b', {}, c.s + '︎'));
const cards21 = {
  id: 'cards21', cat: 'tricks', mark: '۲۱', title: 'ترفند ۲۱ کارت',
  blurb: 'یک کارت در ذهنت انتخاب کن و فقط سه بار بگو در کدام ستون است؛ کارتت را پیدا می‌کنم.',
  tags: 'کارت ورق شعبده ترفند ذهن خوانی پاسور',
  about: 'ترفند ۲۱ کارت از قدیمی‌ترین ترفندهای ورق است و نسل‌ها شعبده‌بازها آن را در مهمانی‌ها اجرا کرده‌اند. هیچ حقه‌ی پنهانی در کار نیست؛ فقط چیدن کارت‌ها نظم خاصی دارد.',
  render(stage, ui) {
    let deck, round;
    const start = () => {
      ui.clear();
      const all = [];
      for (const s of SUITS) for (const r of RANKS) all.push({ r, s, red: s === '♥' || s === '♦' });
      deck = shuffle(all).slice(0, 21); round = 0;
      show();
    };
    const PROMPTS = [
      'یک کارت را در ذهنت انتخاب کن. فقط بگو در کدام ستون است.',
      'کارت‌ها را دوباره چیدم. حالا کارتت در کدام ستون است؟',
      'آخرین بار: کارتت در کدام ستون است؟',
    ];
    const NAMES = ['ستون اول', 'ستون دوم', 'ستون سوم'];
    const show = () => {
      const cols = [0, 1, 2].map(c => deck.filter((_, i) => i % 3 === c));
      const grid = h('div', { class: 'cols3' }, cols.map((col, k) =>
        h('button', { class: 'col', type: 'button', 'aria-label': `کارتم در ${NAMES[k]} است`, onclick: () => pickCol(k) },
          col.map(c => card(c)), h('em', {}, 'این ستون'))));
      stage.replaceChildren(h('p', { class: 'prompt' }, `${fa(round + 1)} از ۳ · ${PROMPTS[round]}`), grid);
    };
    const pickCol = async k => {
      stage.querySelectorAll('.col').forEach(b=>b.disabled=true);
      const cols = [0, 1, 2].map(c => deck.filter((_, i) => i % 3 === c));
      const rest = [0, 1, 2].filter(x => x !== k);
      deck = [...cols[rest[0]], ...cols[k], ...cols[rest[1]]];
      round++;
      if (round < 3) { stage.querySelector('.cols3').classList.add('gather'); await sleep(450); show(); return; }
      const chosen = deck[10];
      const orb = h('div', { class: 'orb big-orb' });
      stage.replaceChildren(h('p', { class: 'prompt' }, 'کارتت را در ذهنت تصور کن…'), h('div', { class: 'oracle' }, orb));
      await gaze(orb, '');
      orb.replaceChildren(card(chosen, 'reveal'));
      ui.result([
        h('h2', {}, 'کارت تو این است'),
        h('div', { class: 'oracle' }, h('span', { class: `pcard ${chosen.red ? 'red' : ''}` }, h('small', {}, chosen.r), chosen.s + '︎')),
        h('p', {}, 'درست بود؟ این ترفند را می‌توانی برای دوستانت هم اجرا کنی.'),
        h('button', { class: 'btn btn-sm', type: 'button', onclick: start }, 'دوباره بچین'),
      ], { title: 'ترفند ۲۱ کارت کارتم را پیدا کرد', lines: [`کارت من: ${chosen.r} ${chosen.s}`] });
    };
    start();
  },
};

/* ── Six number cards (1 to 63) ── */
const binary = {
  id: 'binary', cat: 'tricks', mark: '۶۳', title: 'کارت‌های عددخوان',
  blurb: 'یک عدد بین ۱ تا ۶۳ در ذهنت نگه دار؛ شش کارت نشانت می‌دهم و فقط بگو عددت رویش هست یا نه.',
  tags: 'عدد ذهن خوانی ترفند شعبده حدس عدد',
  about: 'این ترفند از قرن‌ها پیش در کتاب‌های سرگرمی ریاضی آمده و هنوز هم آدم‌ها را شگفت‌زده می‌کند. راز آن در شیوه‌ی چیدن عددها روی شش کارت است.',
  render(stage, ui) {
    let order, sum, i;
    const start = () => {
      ui.clear();
      order = shuffle([0, 1, 2, 3, 4, 5]); sum = 0; i = 0;
      const go = h('button', { class: 'btn btn-wide', type: 'button', onclick: next }, 'عددم را انتخاب کردم');
      stage.replaceChildren(steps(['یک عدد بین ۱ تا ۶۳ در ذهنت انتخاب کن.', 'به هیچ‌کس نگو و جایی ننویس.', 'شش کارت نشانت می‌دهم؛ فقط بگو عددت روی هر کارت هست یا نه.']), go);
    };
    const next = () => {
      if (i === 6) return finish();
      const bit = order[i];
      const nums = shuffle(Array.from({ length: 63 }, (_, n) => n + 1).filter(n => n & (1 << bit)));
      const answer = yes => { if (yes) sum += 1 << bit; i++; next(); };
      stage.replaceChildren(
        h('p', { class: 'prompt' }, `کارت ${fa(i + 1)} از ۶ · عددت روی این کارت هست؟`),
        h('div', { class: 'numcard' }, nums.map(n => h('span', {}, fa(n)))),
        h('div', { class: 'btn-row two' },
          h('button', { class: 'btn', type: 'button', onclick: () => answer(true) }, 'هست'),
          h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => answer(false) }, 'نیست')));
    };
    const finish = async () => {
      const orb = h('div', { class: 'orb big-orb' });
      stage.replaceChildren(h('p', { class: 'prompt' }, 'به عددت فکر کن…'), h('div', { class: 'oracle' }, orb));
      await gaze(orb, sum ? fa(sum) : '؟');
      ui.result(sum ? [
        h('h2', {}, 'عددی که در ذهنت بود'),
        h('p', { class: 'answer' }, fa(sum)),
        h('p', {}, 'درست گفتم؟ با یک عدد دیگر هم امتحان کن.'),
        h('button', { class: 'btn btn-sm', type: 'button', onclick: start }, 'یک عدد دیگر'),
      ] : [
        h('h2', {}, 'عددت روی هیچ کارتی نبود!'),
        h('p', {}, 'یعنی عددی بین ۱ تا ۶۳ انتخاب نکرده بودی. دوباره امتحان کن.'),
        h('button', { class: 'btn btn-sm', type: 'button', onclick: start }, 'از اول'),
      ], sum ? { title: 'کارت‌های عددخوان عددم را پیدا کردند', lines: [`عدد من: ${fa(sum)}`] } : null);
    };
    start();
  },
};

/* ── The sealed prophecy (always 1089, dressed up four ways) ── */
const FINALS = [
  { step: null, value: 1089 },
  { step: 'رقم‌های جوابت را با هم جمع کن.', value: 18 },
  { step: 'جوابت را از ۲۰۰۰ کم کن.', value: 911 },
  { step: 'جوابت را بر ۹ تقسیم کن.', value: 121 },
];
const prophecy = {
  id: 'prophecy', cat: 'tricks', mark: 'مهر', title: 'پیشگویی مهروموم‌شده',
  blurb: 'پیشگویی‌ام را از قبل مهر کرده‌ام. تو هر عددی بخواهی انتخاب کن؛ آخرش مهر را بشکن.',
  tags: 'پیشگویی ترفند عدد شعبده نامه مهر ذهن خوانی',
  about: 'این ترفند عددی را ریاضی‌دان‌ها و شعبده‌بازها بیش از صد سال است اجرا می‌کنند. اگر کاغذ و قلم یا ماشین‌حساب داری، کار راحت‌تر است.',
  render(stage, ui) {
    const start = () => {
      ui.clear();
      let k = Math.floor(Math.random() * FINALS.length);
      if (k === store.get('prophecy')) k = (k + 1) % FINALS.length;
      store.set('prophecy', k);
      const fin = FINALS[k];
      const list = [
        'پیشگویی من در این پاکت مهر شده. کاغذ و قلم یا ماشین‌حساب بردار.',
        'یک عدد سه‌رقمی انتخاب کن که رقم اول و آخرش دست‌کم دو تا فرق داشته باشند. مثلاً ۷۴۲ (ولی نه ۷۴۷ یا ۷۴۶).',
        'عددت را برعکس بنویس. (۷۴۲ می‌شود ۲۴۷)',
        'عدد کوچک‌تر را از بزرگ‌تر کم کن.',
        'جواب را برعکس بنویس و با خود جواب جمع کن.',
        ...(fin.step ? [fin.step] : []),
        'عدد آخر را محکم در ذهنت نگه دار. حالا مهر را بشکن.',
      ];
      let s = 0;
      const env = h('div', { class: 'envelope', 'aria-hidden': 'true' }, h('i', { class: 'wax' }, 'جادو'));
      const text = h('p', { class: 'prompt big-step' });
      const btn = h('button', { class: 'btn btn-wide', type: 'button' });
      const paint = () => {
        text.textContent = `${fa(s + 1)} از ${fa(list.length)} · ${list[s]}`;
        btn.textContent = s === list.length - 1 ? 'مهر را بشکن' : 'انجام دادم، بعدی';
      };
      btn.onclick = async () => {
        if (s < list.length - 1) { s++; paint(); return; }
        btn.disabled = true;
        env.classList.add('open');
        env.append(h('b', { class: 'letter' }, fa(fin.value)));
        await sleep(900);
        ui.result([
          h('h2', {}, 'پیشگویی من:'),
          h('p', { class: 'answer' }, fa(fin.value)),
          h('p', {}, `عدد تو هم ${fa(fin.value)} شد؟ این عدد از اول در پاکت بود. با یک عدد سه‌رقمی دیگر هم امتحان کن!`),
          h('button', { class: 'btn btn-sm', type: 'button', onclick: start }, 'یک پیشگویی دیگر'),
        ], { title: 'پیشگویی مهروموم‌شده درست درآمد', lines: [`عدد پیشگویی: ${fa(fin.value)}`, 'تو هم امتحان کن!'] });
      };
      paint();
      stage.replaceChildren(h('div', { class: 'oracle' }, env), text, btn);
    };
    start();
  },
};

export default [mindball, cards21, binary, prophecy];
