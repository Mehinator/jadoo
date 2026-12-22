// تصمیم‌ساز جادویی — yes/no oracles and a raffle between options.
import { h, pick, rand, sleep } from '../core.js';
import { TAROT } from '../data/tarot.js';

const ORB = {
  yes: ['بی‌تردید آره.', 'ستاره‌ها می‌گویند آره.', 'آره؛ همه‌چیز به نفع توست.', 'آره، ولی با حوصله.', 'نشانه‌ها روشن‌اند: آره.', 'دلت درست می‌گوید؛ آره.', 'آره، و زودتر از آنچه فکر می‌کنی.', 'بله؛ این در برایت باز است.'],
  maybe: ['مه هنوز کنار نرفته؛ فردا دوباره بپرس.', 'جواب دست خودت است، نه ستاره‌ها.', 'نیمی آره، نیمی نه.', 'اول یک نفس عمیق، بعد دوباره بپرس.', 'زمانش هنوز نرسیده.'],
  no: ['فعلاً نه.', 'نشانه‌ها موافق نیستند.', 'نه؛ راه بهتری هم هست.', 'صبر کن؛ الان وقتش نیست.', 'ستاره‌ها می‌گویند نه.'],
};
const VERDICT = { yes: 'آره', no: 'نه', maybe: 'شاید' };
const SECRET = 'یک راز کوچک: همان لحظه که جواب را دیدی، اولین حست چه بود؟ خیال راحت یا دلخوری؟ همان حس، جواب واقعی دل خودت است.';
const REASONS = ['ستاره‌ها این‌طور خواستند.', 'قرعه دو بار دور این گزینه چرخید و همان‌جا ماند.', 'انرژی این گزینه امروز از بقیه روشن‌تر بود.', 'گوی بلورین روی این اسم برق زد.', 'باد به این سمت می‌وزد.'];

const RITUALS = [
  { id: 'coin', label: 'سکه‌ی طلا' },
  { id: 'orb', label: 'گوی بلورین' },
  { id: 'pendulum', label: 'آونگ' },
  { id: 'tarot', label: 'کارت تاروت' },
];

function chipGroup(items, current, onPick, label) {
  const g = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': label });
  for (const it of items) {
    const b = h('button', { class: 'chip', type: 'button', role: 'radio', 'aria-checked': String(it.id === current) }, it.label);
    b.onclick = () => { g.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-checked', 'false')); b.setAttribute('aria-checked', 'true'); onPick(it.id); };
    g.append(b);
  }
  return g;
}

async function yesNo(ritual, stageArt) {
  if (ritual === 'coin') {
    const coin = h('div', { class: 'coin spin' }, '؟');
    stageArt.replaceChildren(coin); await sleep(1200);
    const yes = rand(2) === 0; coin.textContent = yes ? 'شیر' : 'خط';
    return { v: yes ? 'yes' : 'no', how: `سکه روی «${yes ? 'شیر' : 'خط'}» نشست.` };
  }
  if (ritual === 'orb') {
    const orb = h('div', { class: 'orb shake' }, '…');
    stageArt.replaceChildren(orb); await sleep(1200);
    const r = rand(18), v = r < 8 ? 'yes' : r < 13 ? 'no' : 'maybe';
    const text = pick(ORB[v]); orb.textContent = text;
    return { v, how: `گوی بلورین روشن شد و نوشت: «${text}»` };
  }
  if (ritual === 'pendulum') {
    const p = h('div', { class: 'pendulum swing', 'aria-hidden': 'true' });
    stageArt.replaceChildren(p); await sleep(1200);
    const r = rand(5);
    if (r < 2) return { v: 'yes', how: 'آونگ جلو و عقب رفت؛ در زبان آونگ یعنی آره.' };
    if (r < 4) return { v: 'no', how: 'آونگ به چپ و راست تاب خورد؛ در زبان آونگ یعنی نه.' };
    return { v: 'maybe', how: 'آونگ دایره‌وار چرخید؛ یعنی هنوز چیزی معلوم نیست.' };
  }
  const c = pick(TAROT), up = rand(2) === 0;
  stageArt.replaceChildren(tarotMini(c, !up)); await sleep(600);
  return { v: up ? 'yes' : 'no', how: `کارت «${c.fa}» ${up ? 'سرپا' : 'وارونه'} آمد: ${up ? c.up : c.rev}` };
}

// The Telegram bot reads these too (tools/bot-data.mjs).
export { ORB, SECRET };

export const tarotMini = (c, rev) => h('div', { class: 'tcard' + (rev ? ' rev' : '') },
  h('span', { class: 'num' }, c.r), h('span', { class: 'glyph', 'aria-hidden': 'true' }, c.g),
  h('div', {}, h('div', { class: 'nm' }, c.fa), h('div', { class: 'en' }, rev ? 'وارونه' : c.en)));

export default [{
  id: 'decide', cat: 'decide', mark: '؟', title: 'تصمیم‌ساز جادویی',
  blurb: 'سر دوراهی ماندی؟ سؤالت را بنویس؛ سکه، گوی، آونگ یا تاروت جواب می‌دهند. یا بین چند گزینه قرعه بینداز.',
  tags: 'آره نه بله خیر yes no تصمیم انتخاب قرعه سکه',
  about: 'پرتاب سکه و قرعه‌کشی از قدیمی‌ترین راه‌های تصمیم‌گیری‌اند و آونگ و گوی بلورین از ابزارهای محبوب فالگیرهای غربی. ولی یک فوت‌وفن روان‌شناسی هم پشتش هست: وقتی جواب می‌آید، تازه می‌فهمی ته دلت چه می‌خواستی.',
  render(stage, ui) {
    let mode = 'yn', ritual = 'coin';
    const art = h('div', { class: 'oracle', 'aria-hidden': 'true' });
    const q = h('textarea', { class: 'input', placeholder: 'مثلاً: این هفته به او پیام بدهم؟', rows: 2 });
    const ynBox = h('div', { class: 'form' },
      h('label', { class: 'field' }, h('span', {}, 'سؤالت (اختیاری)'), q),
      h('div', { class: 'field' }, h('span', {}, 'با چه جادویی جواب بگیرم؟'), chipGroup(RITUALS, ritual, id => { ritual = id; }, 'روش جواب')));

    const opts = h('div', { class: 'options' });
    const addOpt = (val = '') => {
      if (opts.children.length >= 6) return;
      const inp = h('input', { class: 'input', type: 'text', value: val, placeholder: `گزینه‌ی ${opts.children.length + 1}`, 'aria-label': `گزینه‌ی ${opts.children.length + 1}` });
      const rm = h('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'aria-label': 'حذف این گزینه' }, 'حذف');
      const row = h('div', { class: 'opt-row' }, inp, rm);
      rm.onclick = () => { if (opts.children.length > 2) row.remove(); };
      opts.append(row);
    };
    addOpt(); addOpt();
    const multiBox = h('div', { class: 'form', hidden: true },
      h('div', { class: 'field' }, h('span', {}, 'گزینه‌هایت را بنویس (۲ تا ۶ تا)'), opts),
      h('div', {}, h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => addOpt() }, 'گزینه‌ی دیگر')));

    const go = h('button', { class: 'btn btn-wide', type: 'button' }, 'جوابم را نشان بده');
    const modes = chipGroup([{ id: 'yn', label: 'آره یا نه' }, { id: 'multi', label: 'بین چند گزینه' }], mode, id => {
      mode = id; ynBox.hidden = id !== 'yn'; multiBox.hidden = id !== 'multi';
      go.textContent = id === 'yn' ? 'جوابم را نشان بده' : 'قرعه بینداز'; art.replaceChildren(); ui.clear();
    }, 'نوع سؤال');

    go.onclick = async () => {
      go.disabled = true;
      try {
        if (mode === 'yn') {
          const r = await yesNo(ritual, art);
          const question = q.value.trim();
          ui.result([
            question ? h('p', { class: 'fine' }, `سؤال: ${question}`) : null,
            h('p', { class: 'answer' }, VERDICT[r.v]),
            h('p', { class: 'big' }, r.how),
            h('p', {}, SECRET),
          ], { title: question || 'جواب جادو', lines: [`جواب: ${VERDICT[r.v]}`, r.how] });
        } else {
          const items = [...opts.querySelectorAll('input')].map(i => i.value.trim()).filter(Boolean);
          if (items.length < 2) { art.replaceChildren(h('p', { class: 'error' }, 'دست‌کم دو گزینه بنویس تا قرعه بیفتد.')); return; }
          const chips = items.map(t => h('span', {}, t));
          art.replaceChildren(h('div', { class: 'raffle' }, chips));
          const win = rand(items.length);
          let i = 0, delay = 60;
          const total = items.length * 3 + win + 1;
          for (let step = 0; step < total; step++) {
            chips.forEach(c => c.classList.remove('on'));
            chips[i].classList.add('on');
            if (step < total - 1) { i = (i + 1) % items.length; await sleep(delay); delay *= 1.12; }
          }
          ui.result([
            h('h2', {}, `قرعه به نام «${items[win]}» افتاد`),
            h('p', { class: 'big' }, pick(REASONS)),
            h('p', {}, SECRET),
          ], { title: 'قرعه‌ی جادو', lines: [`از میان: ${items.join('، ')}`, `قرعه به نام «${items[win]}» افتاد.`] });
        }
      } finally { go.disabled = false; }
    };
    stage.append(h('div', { class: 'field' }, h('span', {}, 'چه می‌خواهی بپرسی؟'), modes), ynBox, multiBox, art, go);
  },
}];
