// Iranian fals: Hafez, abjad, name change, love abjad, chickpeas, coffee, dreams, daily horoscope, needle.
import {
  h, fa, pick, rand, shuffle, sleep, seeded, abjad, hasPersian, elementOf, signOf, ELEMENTS, SIGNS, JMONTHS,
  normalizeFa, field, textInput, select, monthSelect, todayKey, todayLabel, store,
} from '../core.js';
import { BOYS, GIRLS } from '../data/names.js';
import { DREAMS } from '../data/dreams.js';
import { dailyReading } from '../data/daily.js';

const kv = pairs => h('div', { class: 'kv' }, pairs.map(([k, v]) => h('div', {}, h('b', {}, k), h('span', {}, v))));
const letters = parts => h('div', { class: 'letters', 'aria-label': 'ارزش هر حرف' }, parts.map(([c, v]) => h('span', {}, `${c} = ${fa(v)}`)));
const needPersian = (input, msg) => {
  if (!input.value.trim() || !hasPersian(input.value)) { input.focus(); input.setCustomValidity(msg); input.reportValidity(); setTimeout(() => input.setCustomValidity(''), 2500); return true; }
  return false;
};

/* ── Hafez ── */
// «می» is left out on purpose: the divan writes verbs as «می رود», so it would match almost every ghazal.
const HAFEZ_THEMES = [
  { k: ['یار', 'دوست', 'معشوق', 'عشق', 'دلبر', 'نگار', 'جانان', 'وصل', 'وصال', 'محبوب', 'دلدار', 'حبیب'], m: [
    'غزل از عشق و دیدار می‌گوید. آن‌که در دل داری بی‌خبر از تو نیست؛ با صداقت پیش برو.',
    'حافظ می‌گوید دیدار نزدیک است. دلت را از گلایه خالی کن تا وقتش که رسید، با روی باز به استقبالش بروی.',
    'عشقی که در دل داری پاک است، ولی عجله کارش را خراب می‌کند. بگذار آرام‌آرام جا بیفتد.',
    'کسی که منتظرش هستی، او هم چشم‌به‌راه نشانه‌ای از توست. یک قدم کوچک بردار؛ جوابش را می‌گیری.',
    'غزل می‌گوید عاشقی بی‌دردسر نیست، ولی ارزشش را دارد. دل به دریا بزن و حرف دلت را بگو.',
  ] },
  { k: ['صبر', 'غم', 'هجر', 'فراق', 'درد', 'غصه', 'هجران', 'اندوه', 'محنت', 'فغان'], m: [
    'روزهای سختی که پشت سر می‌گذاری پایان دارد. صبوری کن؛ گره کارت به‌زودی باز می‌شود.',
    'غم این روزها مهمان است، نه صاحب‌خانه. کمی تحمل کن؛ خبر خوشی پشت در است.',
    'دوری و دلتنگی آزارت می‌دهد، ولی حافظ می‌گوید هر فراقی وصالی در پی دارد.',
    'دردت را در دل نگه ندار؛ با کسی که محرم توست در میانش بگذار. همین گفتن، نیمی از بار را برمی‌دارد.',
  ] },
  { k: ['ساقی', 'جام', 'باده', 'مطرب', 'بزم', 'ساغر', 'پیاله', 'شراب', 'میخانه', 'میکده', 'صراحی'], m: [
    'حافظ می‌گوید غصه‌ی فردا را نخور و قدر امروز را بدان. روزهای شاد در راه است.',
    'دور هم بودن با دوستان حالت را عوض می‌کند. یک دورهمی کوچک ترتیب بده.',
    'زندگی کوتاه‌تر از آن است که به دلخوری بگذرد. امروز را به شادی بگذران.',
    'غزل از جشن و سرخوشی می‌گوید؛ خبری در راه است که لبت را به خنده باز می‌کند.',
  ] },
  { k: ['دولت', 'بخت', 'اقبال', 'مراد', 'کام', 'سعادت', 'طالع'], m: [
    'بخت با توست. نیتت به سرانجام می‌رسد، به شرط آن‌که خودت هم دست به کار شوی.',
    'ستاره‌ی بختت در حال طلوع است. کاری را که مدت‌هاست عقب انداخته‌ای، همین روزها شروع کن.',
    'مرادت دیر و زود دارد، ولی سوخت‌وسوز ندارد. امیدت را نگه دار.',
    'حافظ می‌گوید فرصتی در خانه‌ات را می‌زند؛ حواست باشد بی‌اعتنا از کنارش نگذری.',
  ] },
  { k: ['راه', 'سفر', 'منزل', 'کاروان', 'بادیه', 'رهرو', 'مسافر', 'قافله'], m: [
    'تغییری در راه است؛ شاید سفری، شاید فصلی تازه. با دل قرص راه بیفت.',
    'جابه‌جایی یا سفری در پیش داری که برایت خیر دارد. از تغییر نترس.',
    'راهی که انتخاب کرده‌ای درست است، فقط طولانی‌تر از آن است که فکر می‌کردی. خسته نشو.',
    'غزل می‌گوید گاهی باید از جای همیشگی‌ات بیرون بزنی تا چیز تازه‌ای پیدا کنی.',
  ] },
  { k: ['پیر', 'خرد', 'دانش', 'ادب', 'علم', 'حکمت', 'پند', 'نصیحت', 'عقل'], m: [
    'غزل پندی دارد: از تجربه‌ی بزرگ‌ترها کمک بگیر و با خرد تصمیم بگیر.',
    'پیش از تصمیم بزرگ، با کسی مشورت کن که خیرت را می‌خواهد. جواب درست را از زبان او می‌شنوی.',
    'حافظ می‌گوید عجله نکن؛ کاری که با فکر شروع شود، پشیمانی ندارد.',
    'نصیحتی که چندی پیش شنیدی و جدی‌اش نگرفتی، حالا به کارت می‌آید.',
  ] },
  { k: ['دعا', 'لطف', 'کرم', 'رحمت', 'عنایت', 'فیض', 'همت'], m: [
    'به لطفی که در راه است امیدوار باش؛ دعای خیر کسی پشت سر توست.',
    'کمکی از جایی که فکرش را نمی‌کنی می‌رسد. دستت را برای گرفتنش باز نگه دار.',
    'نیتت پاک است و همین پاکی راهت را باز می‌کند.',
    'غزل می‌گوید به دیگران مهربانی کن؛ همان مهربانی روزی به خودت برمی‌گردد.',
  ] },
  { k: ['زاهد', 'ریا', 'شیخ', 'صومعه', 'محتسب', 'واعظ', 'مدعی', 'صوفی', 'خرقه'], m: [
    'از آدم‌های دورو فاصله بگیر و به دل پاک خودت تکیه کن.',
    'به ظاهر آدم‌ها دل نبند؛ کسی که زیاد ادعا می‌کند، کمتر همراهی می‌کند.',
    'حرف مردم را زیاد جدی نگیر. خودت می‌دانی دلت با کدام راه است.',
    'حافظ می‌گوید خودت باش؛ کسی که دوستت دارد، تو را همین‌طور که هستی می‌خواهد.',
  ] },
  { k: ['گل', 'بهار', 'بلبل', 'باغ', 'چمن', 'صبا', 'نسیم', 'سرو', 'بوستان', 'سبزه', 'گلشن', 'لاله', 'نرگس', 'بنفشه'], m: [
    'فصل تازه‌ای در زندگی‌ات شروع می‌شود. مثل بهار، کهنه‌ها را کنار بگذار و برای تازه‌ها جا باز کن.',
    'نسیم خبری خوش در راه است؛ پیامی که منتظرش بودی همین روزها می‌رسد.',
    'غزل از گل و بلبل می‌گوید: دلی که شاد باشد، شادی را به اطرافش هم می‌برد.',
    'آنچه کاشته‌ای دارد گل می‌دهد. کمی دیگر صبر کن تا ثمرش را ببینی.',
  ] },
  { k: ['صبح', 'سحر', 'سحرگاه', 'صبحدم', 'خورشید', 'آفتاب', 'سپیده', 'فجر'], m: [
    'شب هرچقدر بلند باشد، صبح می‌شود. نگرانی‌ات به‌زودی جایش را به آرامش می‌دهد.',
    'حافظ می‌گوید سحرخیز باش؛ کارهایت در ساعت‌های اول روز بهتر پیش می‌رود.',
    'نوری به کارت می‌تابد که مدت‌ها منتظرش بودی. امیدت را از دست نده.',
    'یک شروع تازه در راه است؛ مثل سپیده که آرام‌آرام آسمان را روشن می‌کند.',
  ] },
  { k: ['راز', 'پنهان', 'خلوت', 'پرده', 'نهان', 'محرم', 'اسرار'], m: [
    'رازی در دل داری که سنگینی‌اش را حس می‌کنی. فقط با کسی در میانش بگذار که امتحانش را پس داده.',
    'حافظ می‌گوید هر حرفی را همه‌جا نگو؛ نقشه‌ات را تا به نتیجه نرسیده، پیش خودت نگه دار.',
    'به‌زودی پرده از چیزی کنار می‌رود و موضوعی که برایت مبهم بود، روشن می‌شود.',
    'کمی تنهایی و خلوت به تو نیرو می‌دهد. وقتی برای خودت بگذار.',
  ] },
  { k: ['جهان', 'دنیا', 'زر', 'گنج', 'سلطان', 'شاه', 'ملک', 'تاج', 'خسرو', 'گدا', 'درویش'], m: [
    'حافظ می‌گوید دل به چیزهای گذرا نبند. آنچه می‌ماند، محبتی است که خرج کرده‌ای.',
    'گنجی که دنبالش هستی شاید همین نزدیکی باشد. قدر داشته‌هایت را بدان.',
    'برای رسیدن به مقصد لازم نیست همه‌چیز را یک‌جا داشته باشی. با همین که داری شروع کن.',
    'دل بزرگ از هر ثروتی باارزش‌تر است. امروز به کسی کمک کن؛ حالت را خوب می‌کند.',
  ] },
];
const HAFEZ_OTHER = [
  'غزل می‌گوید دلت را صاف کن و به راهت ادامه بده؛ آنچه برای توست، به تو می‌رسد.',
  'نیتت را دوباره در دل مرور کن. حافظ می‌گوید جوابش را در همین روزها می‌گیری.',
  'آرام باش و به دلت اعتماد کن؛ راه درست خودش را نشان می‌دهد.',
];
/** Each theme the ghazal touches can be its reading; a theme it mentions more often is likelier. */
function hafezTheme(text) {
  const words = normalizeFa(text).split(' ');
  const hits = HAFEZ_THEMES.map(t => words.filter(w => t.k.some(k => normalizeFa(k) === w)).length);
  const total = hits.reduce((a, b) => a + b, 0);
  if (!total) return pick(HAFEZ_OTHER);
  let r = rand(total);
  return pick(HAFEZ_THEMES.find((_, i) => (r -= hits[i]) < 0).m);
}

let DIVAN = null; // all ghazals, loaded on the first click
const hafez = {
  id: 'hafez', cat: 'iran', mark: 'ح', title: 'فال حافظ',
  blurb: 'نیت کن و دیوان حافظ را باز کن؛ یکی از ۴۹۵ غزل لسان‌الغیب برایت می‌آید.',
  tags: 'دیوان غزل یلدا لسان الغیب شعر',
  about: 'ایرانی‌ها قرن‌هاست با دیوان حافظ فال می‌گیرند، به‌خصوص در شب یلدا. رسم این است که نیت کنی، حافظ را به شاخ‌نباتش قسم بدهی و دیوان را باز کنی. متن غزل‌ها از سایت گنجور گرفته شده و «برداشت کوتاه» را خود سایت از واژه‌های غزل می‌سازد.',
  render(stage, ui) {
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'دیوان را باز کن');
    const status = h('p', { class: 'fine', role: 'status' });
    stage.append(
      h('p', { class: 'invocation' }, 'ای حافظ شیرازی! تو محرم هر رازی. تو را به خدا و به شاخ‌نباتت قسم می‌دهم که هر چه صلاح و مصلحت می‌بینی برایم آشکار کنی.'),
      h('p', {}, 'چشم‌هایت را ببند، نیت کن و دیوان را باز کن.'),
      btn, status);
    btn.onclick = async () => {
      btn.disabled = true; status.textContent = 'دیوان در حال باز شدن است…';
      try {
        const inPage = document.getElementById('hafez-data'); // the single offline file carries the ghazals inside it
        DIVAN ||= inPage ? JSON.parse(inPage.textContent) : await fetch(new URL('../data/hafez.json', import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
        const [n, text] = pick(DIVAN);
        const j = { title: `غزل شماره‌ی ${fa(n)}`, plainText: text, fullUrl: `/hafez/ghazal/sh${n}` };
        const lines = String(j.plainText || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        const beyts = [];
        for (let i = 0; i < lines.length; i += 2) beyts.push(h('div', { class: 'beyt' }, h('p', {}, lines[i]), lines[i + 1] ? h('p', {}, lines[i + 1]) : null));
        const theme = hafezTheme(j.plainText || '');
        status.textContent = '';
        ui.result([
          h('h2', {}, `فال تو: ${j.title || 'غزل حافظ'}`),
          h('div', { class: 'poem' }, beyts),
          h('div', { class: 'section' }, h('h3', {}, 'برداشت کوتاه'), h('p', {}, theme)),
          j.fullUrl ? h('p', {}, h('a', { href: 'https://ganjoor.net' + j.fullUrl, target: '_blank', rel: 'noopener' }, 'خواندن این غزل در گنجور')) : null,
        ], { title: `فال حافظ · ${j.title || ''}`, lines: [lines[0], lines[1], lines[2], lines[3], '', theme].filter(x => x != null) });
        btn.textContent = 'یک فال دیگر بگیر';
      } catch {
        status.textContent = '';
        status.append(h('span', { class: 'error' }, 'دیوان باز نشد. صفحه را دوباره بارگذاری کن و باز هم امتحان کن.'));
      } finally { btn.disabled = false; }
    };
  },
};

/* ── Abjad ── */
const abjadTool = {
  id: 'abjad', cat: 'iran', mark: 'ابجد', title: 'فال ابجد و طالع نام',
  blurb: 'اسم خودت و مادرت را بنویس؛ عدد ابجد، برج، طبع، سیاره و روز خوبت را بگیر.',
  tags: 'اسم نام مادر حروف ابجد عدد برج طبع طالع',
  about: 'حروف ابجد ترتیب قدیمی الفبای سامی است که به هر حرف عددی می‌دهد (ا=۱، ب=۲، ج=۳، د=۴ و…). در طالع‌بینی سنتی ایرانی، عدد ابجد اسم خودت و اسم مادرت را جمع می‌کنند؛ باقی‌مانده‌ی تقسیم بر ۱۲ برج و باقی‌مانده‌ی تقسیم بر ۴ طبع تو را نشان می‌دهد.',
  render(stage, ui) {
    const name = textInput({ placeholder: 'مثلاً: مریم' }), mother = textInput({ placeholder: 'مثلاً: فاطمه' });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'طالعم را حساب کن');
    stage.append(h('div', { class: 'form-2' }, field('اسم تو', name), field('اسم مادرت', mother, 'در رسم قدیم، اسم مادر هم حساب می‌شود.')), btn);
    btn.onclick = () => {
      if (needPersian(name, 'اسمت را با حروف فارسی بنویس.') || needPersian(mother, 'اسم مادرت را با حروف فارسی بنویس.')) return;
      const a = abjad(name.value), b = abjad(mother.value), sum = a.total + b.total;
      const sign = signOf(sum), el = ELEMENTS[sign.el];
      ui.result([
        h('h2', {}, `${name.value.trim()}، طبع تو ${el.fa} است`),
        kv([['ابجد اسم تو', fa(a.total)], ['ابجد اسم مادر', fa(b.total)], ['جمع', fa(sum)], ['برج', `${sign.fa} (${sign.pic})`], ['سیاره', sign.planet], ['روز خوب', sign.day]]),
        letters(a.parts),
        h('p', { class: 'big' }, el.traits),
        h('p', {}, `رنگ‌های هم‌طبع تو: ${el.color}. سیاره‌ی ${sign.planet} روز ${sign.day} را برایت پرانرژی‌تر می‌کند.`),
      ], { title: `طالع ابجد ${name.value.trim()}`, lines: [`برج: ${sign.fa} · طبع: ${el.fa}`, `عدد ابجد: ${fa(sum)}`, el.traits] });
    };
  },
};

/* ── Name change by abjad ── */
const nameChange = {
  id: 'namechange', cat: 'iran', mark: 'نام', title: 'تغییر نام با ابجد',
  blurb: 'ببین اسمت با طبع ماه تولدت جور است یا نه، و اسم‌های هم‌طبع با خودت را پیدا کن.',
  tags: 'عوض کردن اسم تغییر اسم نام مناسب ابجد طبع ماه تولد',
  about: 'در باور قدیمی، اسم خوب اسمی است که طبعش (آتشی، خاکی، بادی، آبی) با طبع برج تولدت هماهنگ باشد. طبع اسم از جمع ابجد اسم تو و اسم مادرت به دست می‌آید. یادت باشد این فقط سرگرمی است؛ تغییر نام در شناسنامه تصمیمی جدی است که باید با فکر کافی گرفت.',
  render(stage, ui) {
    const name = textInput({ placeholder: 'اسم فعلی' }), mother = textInput({ placeholder: 'اسم مادر' });
    const month = monthSelect(store.get('birth', { m: 1 }).m);
    const gender = select([['g', 'اسم دخترانه'], ['b', 'اسم پسرانه'], ['all', 'هر دو']], 'all');
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'اسم‌های هم‌طبعم را نشان بده');
    stage.append(h('div', { class: 'form-2' }, field('اسم فعلی تو', name), field('اسم مادرت', mother), field('ماه تولدت', month), field('دنبال چه اسمی هستی؟', gender)), btn);
    btn.onclick = () => {
      if (needPersian(name, 'اسمت را با حروف فارسی بنویس.') || needPersian(mother, 'اسم مادرت را با حروف فارسی بنویس.')) return;
      const m = abjad(mother.value).total;
      const cur = elementOf(abjad(name.value).total + m);
      const target = SIGNS[+month.value - 1].el;
      const pool = gender.value === 'b' ? BOYS : gender.value === 'g' ? GIRLS : [...BOYS, ...GIRLS];
      const matches = shuffle(pool.filter(n => elementOf(abjad(n).total + m) === target)).slice(0, 18);
      const ok = cur === target;
      ui.result([
        h('h2', {}, ok ? 'اسمت با طبعت هماهنگ است' : `اسمت ${ELEMENTS[cur].fa} است، ولی طبع تولدت ${ELEMENTS[target].fa}`),
        kv([['طبع اسم فعلی', ELEMENTS[cur].fa], ['طبع ماه تولد', `${ELEMENTS[target].fa} (${JMONTHS[+month.value - 1]})`]]),
        h('p', {}, ok ? 'در حساب ابجد، اسمت درست روی طبع تو نشسته؛ لازم نیست عوضش کنی. اگر کنجکاوی، اسم‌های هم‌طبع دیگر را هم ببین:' : 'اسم‌های زیر با اسم مادرت جمع که بشوند، طبعشان با ماه تولدت یکی می‌شود:'),
        matches.length ? h('div', { class: 'namegrid' }, matches.map(n => h('span', {}, n, h('small', {}, fa(abjad(n).total))))) : h('p', {}, 'در فهرست ما اسم هم‌طبعی پیدا نشد. «هر دو» را انتخاب کن تا فهرست بزرگ‌تر شود.'),
        h('p', { class: 'fine' }, 'عدد کنار هر اسم، ابجد خود آن اسم است. هر بار فهرست را بزنی، اسم‌های دیگری می‌آید.'),
      ], { title: 'اسم‌های هم‌طبع من', lines: [`طبع تولد: ${ELEMENTS[target].fa}`, matches.slice(0, 8).join('، ')] });
    };
  },
};

/* ── Love by abjad ── */
const ELEMENT_LOVE = {
  same: 'هم‌طبع هستید؛ همدیگر را بی‌حرف می‌فهمید. فقط مراقب باشید عیب‌های مشترکتان هم دو برابر نشود.',
  'fire-air': 'آتش و باد: باد آتش را شعله‌ورتر می‌کند. رابطه‌ای پرهیجان و پر از ایده.',
  'earth-water': 'خاک و آب: آب خاک را سبز می‌کند. رابطه‌ای آرام، امن و رو به رشد.',
  'fire-earth': 'آتش و خاک: یکی تند است و یکی صبور. اگر به سرعت هم احترام بگذارید، خوب از هم یاد می‌گیرید.',
  'air-water': 'باد و آب: یکی با فکر زندگی می‌کند، یکی با دل. حرف زدن رمز این رابطه است.',
  'fire-water': 'آتش و آب: کشش زیاد، بخار هم زیاد! این رابطه به صبر و گذشت بیشتری نیاز دارد.',
  'earth-air': 'خاک و باد: یکی ریشه می‌خواهد، یکی پرواز. اگر به هم فضا بدهید، کامل‌کننده‌ی هم می‌شوید.',
};
export const pairKey = (a, b) => {
  if (a === b) return 'same';
  for (const k of Object.keys(ELEMENT_LOVE)) { const [x, y] = k.split('-'); if ((x === a && y === b) || (x === b && y === a)) return k; }
  return 'same';
};
export const PAIR_RANGE = { same: [80, 94], 'fire-air': [78, 95], 'earth-water': [78, 95], 'fire-earth': [55, 72], 'air-water': [52, 70], 'fire-water': [38, 58], 'earth-air': [42, 62] };

const love = {
  id: 'love', cat: 'love', mark: 'دل', title: 'فال عشق با ابجد',
  blurb: 'دو اسم را بنویس؛ ابجد می‌گوید طبعتان چقدر با هم جور است.',
  tags: 'عشق سازگاری دو اسم ازدواج رابطه دوست دارد',
  about: 'این فال از حساب ابجد هر اسم، طبع آن (آتشی، خاکی، بادی، آبی) را درمی‌آورد و بر اساس هماهنگی طبع‌ها در طب و نجوم قدیم، درصد سازگاری را می‌سازد. برای هر جفت اسم، جواب همیشه همان است.',
  render(stage, ui) {
    const a = textInput({ placeholder: 'اسم اول' }), b = textInput({ placeholder: 'اسم دوم' });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'سازگاری‌مان را بسنج');
    stage.append(h('div', { class: 'form-2' }, field('اسم تو', a), field('اسم او', b)), btn);
    btn.onclick = () => {
      if (needPersian(a, 'اسم را با حروف فارسی بنویس.') || needPersian(b, 'اسم را با حروف فارسی بنویس.')) return;
      const na = a.value.trim(), nb = b.value.trim();
      const ea = elementOf(abjad(na).total), eb = elementOf(abjad(nb).total), key = pairKey(ea, eb);
      const [lo, hi] = PAIR_RANGE[key], r = seeded([na, nb].sort().join('|'));
      const pct = Math.round(lo + r() * (hi - lo));
      ui.result([
        h('h2', {}, `${na} و ${nb}: ${fa(pct)}٪`),
        h('div', { class: 'meter', role: 'img', 'aria-label': `${fa(pct)} درصد` }, h('i', { style: `width:${pct}%` })),
        kv([[na, `طبع ${ELEMENTS[ea].fa}`], [nb, `طبع ${ELEMENTS[eb].fa}`]]),
        h('p', { class: 'big' }, ELEMENT_LOVE[key]),
      ], { title: `${na} و ${nb}`, lines: [`سازگاری: ${fa(pct)}٪`, ELEMENT_LOVE[key]] });
    };
  },
};

/* ── Chickpeas ── */
const NOKHOD = {
  'ففف': 'نیتت برآورده می‌شود. راه باز است و مانع جدی‌ای نمی‌بینم؛ با دل قرص شروع کن.',
  'ففز': 'نیتت خوب است ولی کمی صبر می‌خواهد. خبر خوشی در راه است که دلت را محکم می‌کند.',
  'فزف': 'کسی در این کار کمکت می‌کند. تنها جلو نرو؛ از دوستی قدیمی کمک بخواه.',
  'فزز': 'اول راه سختی کوچکی هست، ولی آخرش خیر است. نیمه‌راه کنار نکش.',
  'زفف': 'دلت دودل است. یک بار دیگر خوب فکر کن؛ جواب دوم، جواب درست است.',
  'زفز': 'حرف مردم را رها کن. این کار وقتی جواب می‌دهد که برای دل خودت باشد.',
  'ززف': 'فعلاً وقتش نیست. چند روز صبر کن؛ فرصت بهتری از راه می‌رسد.',
  'ززز': 'نیتت از این راه جواب نمی‌دهد. راه دیگری را امتحان کن؛ در دیگری برایت باز است.',
};
const nokhod = {
  id: 'nokhod', cat: 'iran', mark: '∴', title: 'فال نخود',
  blurb: 'بازی قدیمی مادربزرگ‌ها با سه دسته نخود و یک نیت.',
  tags: 'نخود مادربزرگ قدیمی نیت',
  about: 'فال نخود از فال‌های خانگی قدیم ایران است. فالگیر مشتی نخود را روی پارچه می‌ریخت، دسته‌دسته می‌کرد و از زوج یا فرد بودن دسته‌ها جواب نیت را می‌خواند. شیوه‌ها از شهری به شهر دیگر فرق داشت؛ این نسخه‌ی ساده‌ی سه‌دسته‌ای است.',
render(stage, ui) {
    const area = h('div', {class:'piles'});
    const btn = h('button', {class:'btn btn-wide',type:'button'},'نخودها را بریز');
    const names = ['دستهٔ اول','دستهٔ دوم','دستهٔ سوم'];
    const draw = (count, preview = false) => {
      const dish = h('div',{class:'pile-dots','aria-hidden':'true'});
      // Pack the grains on concentric rings, leaving room even for seventeen.
      const rings = preview ? [1,6,12,16] : count<9 ? [1,count-1] : count<13 ? [3,count-3] : [1,5,count-6];
      let index=0;
      rings.forEach((items,r)=>{
        const radius = preview ? r*12 : rings.length===2 ? (r?26:items===1?0:12) : [0,18,34][r];
        for(let i=0;i<items;i++){
          const a = i*2*Math.PI/items + r*1.14 + (count%4);
          const x = 50 + radius*Math.cos(a), y = 50 + radius*Math.sin(a);
          dish.append(h('i',{style:`left:${x}%;top:${y}%;--turn:${rand(360)}deg;animation-delay:${preview?0:index*28}ms`}));
          index++;
        }
      });
      return dish;
    };
    area.append(h('div',{class:'pile offering',role:'img','aria-label':'سینی برنجی پر از نخود'},draw(35,true)));
    stage.append(h('p',{},'نیت کن و نخودها را بریز. زوج یا فرد بودنِ سه دسته پیام فالت را می‌سازد.'),area,btn);
    btn.onclick=async()=>{
      btn.disabled=true;
      btn.textContent='در حال ریختن نخودها…';
      ui.clear();
      const counts=Array.from({length:3},()=>5+rand(13));
      const trays=names.map(name=>h('div',{class:'pile'},h('b',{},name),h('div',{class:'pile-dots empty'})));
      area.replaceChildren(...trays);
      for(let p=0;p<3;p++){
        const count=counts[p];
        trays[p].lastElementChild.replaceWith(draw(count));
        trays[p].append(h('span',{class:'tally'},`${fa(count)} · ${count%2?'فرد':'زوج'}`));
        await sleep(500);
      }
      const key=counts.map(c=>c%2?'ف':'ز').join('');
      const pattern=counts.map(c=>c%2?'فرد':'زوج').join('، ');
      btn.disabled=false;
      btn.textContent='دوباره بریز';
      ui.result([h('h2',{},pattern),h('p',{class:'big'},NOKHOD[key])],{title:'فال نخود من',lines:[pattern,NOKHOD[key]]});
    };
  },
};

/* ── Coffee cup ── */
const SYMBOLS = [
  ['پرنده', 'خبری خوش از راه می‌رسد.'], ['ماهی', 'روزی و پولی تازه در راه است.'], ['مار', 'کسی به تو حسادت می‌کند؛ رازهایت را نگه دار.'],
  ['حلقه', 'پیوند، نامزدی یا قراری مهم.'], ['قلب', 'عشقی تازه یا گرم‌تر شدن رابطه‌ای قدیمی.'], ['درخت', 'رشد، سلامتی و ریشه‌دار شدن.'],
  ['کوه', 'مانعی بزرگ که با پشتکار از آن بالا می‌روی.'], ['جاده', 'سفر یا مسیری تازه.'], ['کلید', 'گره‌ای که مدت‌ها بسته بود باز می‌شود.'],
  ['چتر', 'کسی پشت و پناه توست.'], ['گل', 'شادی و مهمانی.'], ['ستاره', 'آرزویی برآورده می‌شود.'], ['ماه', 'رؤیایی که دنبالش هستی نزدیک‌تر می‌شود.'],
  ['اسب', 'خبری از راه دور یا پیشرفتی سریع.'], ['گربه', 'حرف‌وحدیث؛ به هر کسی اعتماد نکن.'], ['سگ', 'دوستی وفادار کنارت است.'],
  ['خانه', 'جابه‌جایی یا اتفاقی خوب در خانه.'], ['کشتی', 'فرصتی بزرگ از دور می‌رسد.'], ['چشم', 'کسی تو را زیر نظر دارد؛ چشم‌زخم را دور کن.'],
  ['شمع', 'امید؛ در تاریکی راه پیدا می‌شود.'], ['نردبان', 'ترقی و بالا رفتن در کار.'], ['تاج', 'موفقیت و احترام.'], ['پروانه', 'تغییری زیبا.'],
  ['ترازو', 'تصمیمی که باید منصفانه بگیری.'], ['ساعت', 'زمانش نزدیک است؛ دیر نکن.'], ['کتاب', 'یاد گرفتن چیزی تازه در راه است.'],
  ['عقاب', 'قدرت و پیروزی بر رقیب.'], ['زنبور', 'کار زیاد ولی نتیجه‌ی شیرین.'], ['نامه', 'پیامی که منتظرش هستی.'], ['قفل', 'رازی که به‌زودی باز می‌شود.'],
  ['دست', 'کسی به کمکت می‌آید.'], ['لنگر', 'آرامش و ثبات.'], ['ابر', 'نگرانی‌ای موقت که زود می‌رود.'], ['خورشید', 'روزهای روشن و موفق.'],
];
const ZONES = [
  { name: 'لبه‌ی فنجان', when: 'به‌زودی' },
  { name: 'دیواره‌ی فنجان', when: 'چند هفته‌ی آینده' },
  { name: 'ته فنجان', when: 'دورتر یا ریشه‌ی ماجرا' },
];
const coffee = {
  id: 'coffee', cat: 'iran', mark: '◎', title: 'فال قهوه',
  blurb: 'فنجان را برگردان، بگذار سرد شود و ببین ته‌مانده‌ی قهوه چه نقش‌هایی کشیده.',
  tags: 'قهوه فنجان ترک نقش',
  about: 'فال قهوه از عثمانی به ایران آمد و در دورهمی‌ها محبوب شد. بعد از نوشیدن قهوه‌ی ترک، فنجان را روی نعلبکی برمی‌گردانند تا تفاله نقش ببندد. نقش‌های لبه‌ی فنجان به‌زودی، دیواره چند هفته‌ی بعد و ته فنجان آینده‌ی دورتر یا ریشه‌ی ماجرا را نشان می‌دهد.',
  render(stage, ui) {
    const cup = h('div', { class: 'cup', role: 'img', 'aria-label': 'فنجان قهوه از بالا' });
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'فنجان را برگردان');
    const status = h('p', { class: 'fine', role: 'status' });
    const foam = () => {
      cup.replaceChildren();
      for (let i=0;i<92;i++) {
        const a=i*2.39996, r=37+Math.cos(a+.6)*3+rand(9);
        cup.append(h('i',{style:'left:'+(50+r*Math.cos(a))+'%;top:'+(50+r*Math.sin(a))+'%;width:'+(1+rand(38)/10)+'%'}));
      }
    };
    foam();
    stage.append(h('p', {}, 'قهوه‌ات را تا ته بنوش، نیت کن و فنجان را برگردان.'), cup, status, btn);
    btn.onclick = async () => {
      btn.disabled = true; ui.clear(); foam(); cup.classList.add('cooling');
      status.textContent = 'فنجان دارد سرد می‌شود…';
      await sleep(2400);
      cup.classList.remove('cooling'); status.textContent = '';
      const syms = shuffle(SYMBOLS).slice(0, 4);
      const found = [
        {s:syms[0],z:ZONES[0],p:[50,13]},
        {s:syms[1],z:ZONES[0],p:[50,87]},
        {s:syms[2],z:ZONES[1],p:[pick([26,74]),33]},
        {s:syms[3],z:ZONES[2],p:[50,56]},
      ];
      found.forEach((f, i) => cup.append(h('span', { style: `right:${f.p[0]}%;top:${f.p[1]}%;animation-delay:${i * 120}ms` }, f.s[0])));
      btn.disabled = false; btn.textContent = 'یک فنجان دیگر';
      ui.result([
        h('h2', {}, 'در فنجانت این‌ها را دیدم'),
        h('ul', { class: 'list' }, found.map(f => h('li', {}, h('b', {}, `${f.s[0]} در ${f.z.name}`), ` (${f.z.when}): ${f.s[1]}`))),
      ], { title: 'فال قهوه‌ی من', lines: found.map(f => `${f.s[0]}: ${f.s[1]}`) });
    };
  },
};

/* ── Dreams ── */
const dreams = {
  id: 'dreams', cat: 'iran', mark: '☾', title: 'تعبیر خواب',
  blurb: `در میان ${fa(DREAMS.length)} نماد خواب، از افتادن دندان تا پرواز، دنبال نشانهٔ خوابت بگرد.`,
  tags: 'خواب دیدن رویا معنی تعبیر',
  about: 'تعبیر خواب در ایران پیشینه‌ای طولانی دارد و کتاب‌های خوابنامه قرن‌ها دست‌به‌دست شده‌اند. معنی‌های این صفحه را خود جادو نوشته؛ ترکیبی از باورهای عامیانه و نگاه روان‌شناسی امروز که خواب را زبان احساسات می‌داند.',
  render(stage, ui) {
    const q = h('input', { class: 'input', type: 'search', placeholder: 'چه خوابی دیدی؟ مثلاً مار، دندان، آب…', 'aria-label': 'جست‌وجوی خواب' });
    const list = h('div', { class: 'dream-list' });
    const show = d => ui.result([h('h2', {}, `خواب ${d[0]}`), h('p', { class: 'big' }, d[2])], { title: `تعبیر خواب ${d[0]}`, lines: [d[2]] });
    const draw = () => {
      const s = normalizeFa(q.value);
      const words = s.split(' ').filter(w=>!['خواب','دیدم','که','در','من','یک','از','می','به','بود','را'].includes(w));
      const score = d => {
        const name = normalizeFa(d[0]);
        const aliases = normalizeFa(d[1]).split(' ').filter(Boolean);
        if (!s || s === name) return 5;
        if (normalizeFa(d[1])===s) return 4;
        if (aliases.includes(s) || (name !== 'در' && (' ' + s + ' ').includes(' ' + name + ' '))) return 3;
        if (name.includes(s) || aliases.some(a=>a.includes(s)) || normalizeFa(d[1]).includes(s)) return 2;
        return words.some(w=>aliases.includes(w)) ? 1 : 0;
      };
      const items = DREAMS.map(d=>[d,score(d)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
      list.replaceChildren(...items.map(d => h('button', { type: 'button', onclick: () => show(d) }, d[0])));
      if (!items.length) list.append(h('p', { class: 'fine' }, 'این نماد هنوز در خوابنامه‌ی ما نیست. کلمه‌ی ساده‌تری امتحان کن، مثلاً «پرنده» به جای «طوطی».'));
    };
    q.oninput = () => { ui.clear(); draw(); };
    q.onkeydown = e => { if (e.key === 'Enter') { const b = list.querySelector('button'); if (b) b.click(); } };
    draw();
    stage.append(q, list);
  },
};

/* ── Daily horoscope by birth month ── */
const MONTH_TRAITS = [
  'پیشرو و پرانرژی؛ دوست داری اولین نفر باشی. رک و صادقی و از چالش نمی‌ترسی. گاهی زود از کوره در می‌روی، ولی زود هم آشتی می‌کنی.',
  'آرام، وفادار و اهل لذت‌های ساده؛ غذای خوب، موسیقی و آرامش خانه. دیر تصمیم می‌گیری، ولی وقتی گرفتی کوتاه نمی‌آیی.',
  'باهوش، شوخ‌طبع و کنجکاو؛ هم‌زمان سراغ چند کار می‌روی. هم‌صحبتی با تو هیچ‌وقت خسته‌کننده نیست، ولی حوصله‌ات زود سر می‌رود.',
  'مهربان، خانواده‌دوست و حساس؛ دلت برای همه می‌سوزد. حافظه‌ی احساسی‌ات قوی است و خوبی و بدی را دیر فراموش می‌کنی.',
  'گرم، سخاوتمند و پرجذبه؛ هر جا بروی دیده می‌شوی. دوست داری قدرت را بدانند و در عوض، برای عزیزانت از جانت مایه می‌گذاری.',
  'دقیق، منظم و اهل کمک؛ جزئیاتی را می‌بینی که از چشم بقیه پنهان است. کمی کمال‌گرایی و به خودت سخت می‌گیری.',
  'خوش‌سلیقه، اهل صلح و دوست‌داشتنی؛ از دعوا بیزاری و دنبال تعادلی. انتخاب برایت سخت است، چون همه‌ی طرف‌ها را می‌فهمی.',
  'عمیق، رازدار و پرشور؛ یا با تمام وجود دوست داری یا اصلاً. شهودت قوی است و آدم‌ها را زود می‌خوانی.',
  'آزاده، خوش‌بین و ماجراجو؛ عاشق سفر و یاد گرفتنی. رک حرف می‌زنی و قفس هیچ قاعده‌ای را تحمل نمی‌کنی.',
  'جدی، مسئول و بلندپرواز؛ قله را هدف گرفته‌ای و قدم‌به‌قدم بالا می‌روی. پشت ظاهر محکمت، شوخ‌طبعی بامزه‌ای پنهان است.',
  'متفاوت، نوآور و انسان‌دوست؛ فکرت جلوتر از زمانه است. دوستانت برایت مهم‌اند، ولی استقلالت را با هیچ چیز عوض نمی‌کنی.',
  'رؤیاپرداز، هنرمند و دلسوز؛ دنیا را با احساس می‌بینی. خیال‌پردازی‌ات زیباست؛ گاهی هم یادت می‌رود که پاهایت روی زمین است.',
];
export { MONTH_TRAITS, HAFEZ_THEMES, HAFEZ_OTHER };
const horoscope = {
  id: 'horoscope', cat: 'birth', mark: '☉', title: 'فال روزانه‌ی ماه تولد',
  blurb: 'طالع امروز متولدین هر ماه: عشق، کار، سلامتی، عدد و رنگ شانس. هر روز تازه.',
  tags: 'طالع بینی امروز روزانه متولدین فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند برج',
  about: 'ماه‌های تقویم شمسی ایران با دوازده برج منطقه‌البروج هم‌خوان‌اند: فروردین برج حمل است، اردیبهشت ثور و همین‌طور تا اسفند که حوت است. فال روزانه هر روز برای هر ماه عوض می‌شود و در طول یک روز ثابت می‌ماند.',
  render(stage, ui) {
    const month = monthSelect(store.get('horoscopeMonth',store.get('birth', { m: 1 }).m));
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'فال امروزم را نشان بده');
    stage.append(field('ماه تولدت', month), btn);
    btn.onclick = () => {
      const m = +month.value, sign = SIGNS[m - 1], d = dailyReading(`sign:${todayKey()}`, m);
      store.set('horoscopeMonth', m);
      ui.result([
        h('p', { class: 'fine' }, todayLabel()),
        h('h2', {}, `متولدین ${JMONTHS[m - 1]} (${sign.fa})`),
        h('p', { class: 'big' }, d.msg),
        h('div', { class: 'section' }, h('h3', {}, 'عشق'), h('p', {}, d.love)),
        h('div', { class: 'section' }, h('h3', {}, 'کار و پول'), h('p', {}, d.work)),
        h('div', { class: 'section' }, h('h3', {}, 'سلامتی'), h('p', {}, d.health)),
        kv([['عدد شانس', fa(d.number)], ['رنگ امروز', d.color[0]], ['ساعت خوب', d.hour], ['طبع', ELEMENTS[sign.el].fa]]),
        h('div', { class: 'section' }, h('h3', {}, `متولدین ${JMONTHS[m - 1]} چطور آدم‌هایی‌اند؟`), h('p', {}, MONTH_TRAITS[m - 1])),
      ], { title: `فال امروز متولدین ${JMONTHS[m - 1]}`, lines: [d.msg, d.love, `عدد شانس: ${fa(d.number)} · رنگ: ${d.color[0]}`] });
    };
  },
};

/* ── Needle (folk party game) ── */
const NEEDLE_SVG = `<svg class="needle-svg" viewBox="0 0 200 170" aria-hidden="true">
<defs><linearGradient id="wristTone" x2="0" y2="1"><stop stop-color="#f6c59c"/><stop offset="1" stop-color="#ac6553"/></linearGradient></defs><path class="arm" d="M0 142 Q100 128 200 142 L200 170 L0 170Z"/><path d="M33 138 Q45 150 35 170 M38 137 Q50 150 40 170" fill="none" stroke="#925833" stroke-width="2"/><path d="M35 137 Q48 150 37 170" stroke="#ffda79" stroke-width="4" fill="none"/><circle cx="41" cy="152" r="6" fill="#28736d" stroke="#ffe0a2" stroke-width="2"/>
<path class="trace" d="M30 122 H170" pathLength="1"/>
<g class="needle"><line x1="100" y1="6" x2="100" y2="96" class="thread"/><path d="M98 94 L100 122 L102 94Z" class="pin"/><circle cx="100" cy="6" r="4" class="knot"/></g></svg>`;
const sozan = {
  id: 'sozan', cat: 'iran', mark: 'سوزن', title: 'فال سوزن',
  blurb: 'سوزن نخ‌شده را بالای مچ دستت نگه دار؛ ببین چند بار عقب‌وجلو می‌رود و چند بار دور می‌زند. فال خنده‌دار دورهمی‌ها!',
  tags: 'سوزن نخ مچ فرزند بچه دختر پسر فال قدیمی مادربزرگ دورهمی',
  about: 'فال سوزن از بازی‌های قدیمی دورهمی‌های ایرانی است: سوزنی را نخ می‌کنند و بالای مچ دست نگه می‌دارند. می‌گویند اگر سوزن عقب‌وجلو برود پسر است، اگر دور بزند دختر، و وقتی بایستد یعنی تمام. هیچ پایه‌ای ندارد و فقط برای خنده است.',
  render(stage, ui) {
    const box = h('div', { class: 'needle-box', html: NEEDLE_SVG });
    const label = h('p', { class: 'prompt', 'aria-live': 'polite' }, 'سوزن آماده است. دستت را صاف نگه دار.');
    const btn = h('button', { class: 'btn btn-wide', type: 'button' }, 'سوزن را آویزان کن');
    stage.append(box, label, btn);
    btn.onclick = async () => {
      btn.disabled = true; ui.clear();
      const n = [0, 1, 1, 2, 2, 2, 2, 3, 3, 4][rand(10)];
      const kids = Array.from({ length: n }, () => (rand(2) ? 'پسر' : 'دختر'));
      const trace = box.querySelector('.trace'), needle = box.querySelector('.needle');
      for (const [i, k] of kids.entries()) {
        const line = k === 'پسر';
        label.textContent = `حرکت ${fa(i + 1)}: ${line ? 'عقب و جلو می‌رود…' : 'دایره می‌زند…'}`;
        trace.setAttribute('d', line ? 'M30 122 H170' : 'M30 122 A70 16 0 1 1 30.1 122');
        trace.classList.remove('draw'); needle.classList.remove('swing', 'circle'); void box.offsetWidth;
        trace.classList.add('draw'); needle.classList.add(line ? 'swing' : 'circle');
        await sleep(1600);
      }
      needle.classList.remove('swing', 'circle');
      label.textContent = n ? 'سوزن ایستاد.' : 'سوزن اصلاً تکان نخورد!';
      btn.disabled = false; btn.textContent = 'یک بار دیگر';
      ui.result(n ? [
        h('h2', {}, `فال سوزن می‌گوید: ${fa(n)} فرزند`),
        h('p', { class: 'answer' }, kids.join('، ')),
        h('p', {}, 'به ترتیبی که سوزن نشان داد. مادربزرگ‌ها قسم می‌خوردند درست است؛ ما فقط می‌خندیم!'),
      ] : [
        h('h2', {}, 'سوزن تکان نخورد'),
        h('p', { class: 'big' }, 'یعنی فعلاً خبری نیست؛ از زندگی‌ات لذت ببر!'),
      ], { title: 'فال سوزن من', lines: [n ? `${fa(n)} فرزند: ${kids.join('، ')}` : 'سوزن تکان نخورد!'] });
    };
  },
};

export default [hafez, abjadTool, nameChange, love, nokhod, coffee, dreams, horoscope, sozan];
