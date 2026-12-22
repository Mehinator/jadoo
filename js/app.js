// Page components, navigation and discovery. Existing tool hashes remain valid.
import { h, fa, pick, shuffle, todayKey, todayLabel, visitStreak, shareCard, store, chime, sound, primeAudio, normalizeFa } from './core.js';
import { dailyReading } from './data/daily.js';
import decide from './tools/decide.js';
import iran from './tools/iran.js';
import west from './tools/west.js';
import east from './tools/east.js';
import africa from './tools/africa.js';
import love from './tools/love.js';
import nordic from './tools/nordic.js';
import birth from './tools/birth.js';
import magic from './tools/magic.js';
import tricks from './tools/tricks.js';
import stories from './tools/stories.js';
import { api, track } from './api.js';
import { initAccount, accountPage, resetPage, verifyPage, saveButton, stateChanged } from './account.js';
import { adminPage } from './admin.js';

const TOOLS = [...iran, ...west, ...love, ...birth, ...stories, ...decide, ...magic, ...tricks, ...nordic, ...east, ...africa];
const byId = new Map(TOOLS.map(t => [t.id, t]));
const CATS = [
  ['iran', 'فال‌های ایرانی', 'book'], ['love', 'عشق و رابطه', 'heart'], ['birth', 'تولد و سرنوشت', 'sun'],
  ['magic', 'جادوگری', 'wand'], ['tricks', 'ذهن‌خوانی', 'eye'], ['stories', 'قصه‌های جادو', 'stars'],
  ['west', 'فال‌های غربی', 'cards'], ['nordic', 'خدایان شمال', 'mountain'], ['east', 'شرق دور', 'lotus'],
  ['africa', 'آفریقا', 'shell'], ['decide', 'تصمیم‌ساز', 'coin'],
];
const catOf = t => CATS.find(c => c[0] === t.cat);
const covers = ['hafez','tarot','love','coffee','dreams','horoscope','gems','letter','fireflies','wish','cauldron','decide'];
const shortTitle = { love:'فال عشق', horoscope:'طالع‌بینی', decide:'تصمیم‌ساز' };
const main = document.querySelector('main');
const paths = {
  stars:'M9.5 3.5C10.7 10.1 10.9 10.7 17 12.5C10.9 14 10.6 14.6 9.5 21.5C8.3 14.7 8.1 14 2 12.5C8 10.8 8.3 10.1 9.5 3.5ZM19 1v6m-3-3h6m-3 13v5m-2.5-2.5h5',
  search:'M17 10.5a7 7 0 1 1-14 0a7 7 0 1 1 14 0ZM15.2 15.4 21 21',
  sound:'M11 4 5.7 9H2v6h3.7l5.3 5ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  muted:'M11 4 5.7 9H2v6h3.7l5.3 5ZM16 9l6 6m0-6-6 6',
  heart:'M12 21S2 15 2 8.8C2 3.2 9.1 1.4 12 6.7C14.9 1.4 22 3.2 22 8.8C22 15 12 21 12 21Z',
  menu:'M3 5.5h18M3 12h18M3 18.5h18', close:'M5 5l14 14m0-14L5 19',
  arrow:'M21 12H3m7-7-7 7 7 7', back:'M3 12h18m-7-7 7 7-7 7',
  shuffle:'M3 6h2q2.2 0 3.7 2.2l5.6 7.6Q16 18 18 18h3m-3-3 3 3-3 3M3 18h2q2.2 0 3.7-2.2L10 14m4-5.8Q16 6 18 6h3m-3-3 3 3-3 3',
  sun:'M17 12a5 5 0 1 1-10 0a5 5 0 0 1 10 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.2 2.2m11.2 11.2 2.2 2.2m0-15.6-2.2 2.2M6.4 17.6l-2.2 2.2',
  moon:'M21 14a9.5 9.5 0 1 1-11-11 8 8 0 0 0 11 11ZM17 2v6m-3-3h6',
  book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  cards:'M8 3h12v17H8zM5 6 1 7l4 15 9-2m0-13 3 4-3 4-3-4Z',
  wand:'M3 18 16 5l3 3L6 21zM12 9l3 3M5 2v6M2 5h6m11 10v6m-3-3h6',
  eye:'M1.5 12q10.5-15 21 0-10.5 15-21 0ZM15.5 12a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0Z',
  mountain:'M1 20 10 3l9 17ZM13 9l3-4 7 15h-4M7 9l2 2 2-2 2 2',
  lotus:'M12 21Q2 12 12 2q10 10 0 19ZM7.5 9 2 7q0 12 10 14 10-2 10-14l-5.5 2',
  shell:'M8 20 2 10q0-7 10-7t10 7l-6 10ZM10 18 6 5m6-2v15m2 0 4-13M8 18h8',
  coin:'M21.5 12a9.5 9.5 0 1 1-19 0a9.5 9.5 0 1 1 19 0ZM12 6l4 6-4 6-4-6Z',
  check:'m4 12 5 5L20 6', save:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  cup:'M3 10h14v4a7 7 0 0 1-14 0Zm14 1h2a3 3 0 0 1 0 6h-3M7 7Q5 6 7 3m5 4q-2-1 0-4',
  user:'M16.25 7.25a4.25 4.25 0 1 1-8.5 0a4.25 4.25 0 1 1 8.5 0ZM3.5 21q.8-6.5 8.5-6.5t8.5 6.5',
  bookmark:'M6 3h12v18l-6-4.5L6 21Z', send:'M21.5 3 2.5 10.6l7 2.6 2.7 7.8ZM9.5 13.2 21.5 3',
  logout:'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10', chart:'M4 20V11m6 9V4m6 16v-6m5 6H3',
};
function icon(key, size = 21) {
  const box = h('span', { class:'ico', 'aria-hidden':'true' });
  box.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
  return box;
}
const drawIcon = t => icon(({coffee:'cup',dreams:'moon',tarot:'cards',cards:'cards',candle:'stars',cookie:'moon',mindball:'eye',cauldron:'moon'})[t.id] || catOf(t)[2],25);
const miniArt = {
  legends: ['cowrie','ifa','birthday','iching','chinese','cookie','abjad','namechange','nokhod','sozan','lovetarot','thinks','comeback','initial','flames','marriage','lovelang','compat','flower'],
  mystic: ['sigil','esfand','witchname','wand','candle','pastlife','aura','odin','ravens','fylgja','runes','mindball','cards21','binary','prophecy','palm','numerology','cards','biorhythm']
};
function art(id) {
  for (const [sheet, list] of Object.entries(miniArt)) {
    const idx=list.indexOf(id);
    if(idx>=0) return h('span',{class:'art '+sheet,'aria-hidden':'true',
      style:'background-position:'+ (idx % 5 * 25)+'% '+(Math.floor(idx/5)*100/3)+'%'});
  }
  const n = covers.indexOf(id);
  if (n < 0) return null;
  return h('span', { class: 'art ' + (n < 6 ? 'gallery' : 'stories'), 'aria-hidden':'true',
    style:`background-position:${n % 3 * 50}% ${(n % 6) < 3 ? 0 : 100}%` });
}
let toastTimer;
function notify(msg) {
  const toast = document.querySelector('#toast');
  toast.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.textContent = ''; }, 2300);
}
const savedIds = key => {
  const list = store.get(key);
  return new Set(Array.isArray(list) ? list.filter(id => byId.has(id)) : []);
};
const favorites = () => savedIds('favorites');
const seenSet = () => savedIds('seen');
function paintHeart(el, t, liked) {
  el.setAttribute('aria-pressed', String(liked));
  const label = liked ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها';
  el.title = label;
  el.setAttribute('aria-label', `${label}، ${t.title}`);
}
function heart(t) {
  const el = h('button', { type:'button', class:'heart', 'data-fav':t.id }, icon('heart',19));
  paintHeart(el, t, favorites().has(t.id));
  el.onclick = () => {
    const saved = favorites(), add = !saved.has(t.id);
    if (add) saved.add(t.id); else saved.delete(t.id);
    store.set('favorites',[...saved]);
    stateChanged();
    document.querySelectorAll(`[data-fav="${t.id}"]`).forEach(b => paintHeart(b,t,add));
    if (current() === 'favorites') {
      const row = el.closest('.tile');
      const target = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      if (target) target.querySelector('button').focus();
      else { main.replaceChildren(favoritesPage()); main.focus({preventScroll:true}); }
    }
    notify(`«${t.title}» ${add ? 'به علاقه‌مندی‌ها اضافه شد.' : 'از علاقه‌مندی‌ها حذف شد.'}`);
  };
  return el;
}
function cover(id) {
  const t = byId.get(id);
  return h('div', { class:'cover' }, h('a', { href:'#'+id }, art(id),
    h('h3', {}, shortTitle[id] || t.title), icon('arrow',19)), heart(t));
}
function tile(t, seen = seenSet()) {
  return h('div', {class:'tile'}, h('a', { href:'#'+t.id },
    h('span', {class:'thumb'}, art(t.id) || drawIcon(t), seen.has(t.id) ? h('span',{class:'complete',title:'امتحان کرده‌ای'},icon('check',13),h('span',{class:'sr'},'امتحان کرده‌ای')) : null),
    h('div', {}, h('h3',{},t.title), h('p',{}, t.blurb))), heart(t));
}
function tiles(tools) {
  const seen = seenSet();
  return h('div',{class:'grid'}, tools.map(t=>tile(t,seen)));
}
const heading = (title, symbol, label, href) => h('div', {class:'heading'},
  h('h2',{},icon(symbol,27),title), h('i',{'aria-hidden':'true'}),
  label ? h('a',{href},label, icon('arrow',18)) : null);
const button = (label, action, symbol, cls = '') => h('button',{type:'button',class:'btn '+cls,onclick:action},symbol && icon(symbol),label);
const randomTool = () => { location.hash = pick(TOOLS.filter(t=>t.id!==current())).id; };
const browse = () => h('a',{class:'btn btn-ghost',href:'#all'},'همه فال‌ها',icon('arrow',18));
const RANKS = [[0,'مسافر کنجکاو'],[3,'شاگرد جادوگر'],[8,'جادوگر جوان'],[15,'ساحر'],[25,'استاد طلسم‌ها'],[35,'جادوگر اعظم'],[TOOLS.length,'افسانه‌ی جادو']];
function rankOf(n) {
  let i=0;
  while (RANKS[i+1]?.[0]<=n) i++;
  return {name:RANKS[i][1], next:RANKS[i+1]};
}
function progress() {
  const n = seenSet().size, rank=rankOf(n);
  return h('section',{class:'progress'}, icon('wand',32),
    h('div',{}, h('h2',{},rank.name),h('p',{}, `${fa(n)} از ${fa(TOOLS.length)} فال و بازی را امتحان کرده‌ای.`)),
    h('div',{}, h('div',{class:'meter'},h('i',{style:`width:${n / TOOLS.length * 100}%`})),
      h('p',{},rank.next ? `${fa(rank.next[0]-n)} تجربه تا رتبهٔ «${rank.next[1]}»` : 'تمام فال‌ها و بازی‌ها را تجربه کردی!')));
}
function home() {
  const date = todayLabel();
  const daily = dailyReading('day:' + todayKey());
  return h('div',{class:'home'},
    h('section',{class:'hero'},
      h('div',{class:'sky','aria-hidden':'true'}), h('div',{class:'orb-art','aria-hidden':'true'}),
      h('div',{class:'wrap hero-in'}, h('div',{class:'intro'},
        h('div',{class:'dateline'}, h('i'), date, h('i')),
        h('h1',{},'دنیای ',h('em',{},'فال و جادو')),
        h('p',{},'چشم‌هایت را ببند، نیت کن و فالت را بگیر.'),
        h('div',{class:'hero-actions'}, h('a',{class:'btn',href:'#daily'},icon('sun',23),'فال امروز من'),
          button('فال تصادفی',randomTool,'shuffle','btn-ghost'))))),
    h('div',{class:'wrap home-content'},
      h('section',{},heading('فال‌های محبوب','stars','مشاهده همه','#all'),
        h('div',{class:'shelf'},covers.slice(0,6).map(cover))),
      h('section',{class:'today-strip'}, h('div',{class:'thumb'},art('horoscope')),
        h('div',{},h('h2',{},'پیام امروز'), h('p',{},daily.msg)),
        h('a',{href:'#horoscope'},'فال ماه تولد من',icon('arrow',18))),
      h('section',{}, heading('تازه‌های جادو','wand','همه قصه‌ها','#all/stories'),
        h('div',{class:'shelf fresh'},stories.map(t=>cover(t.id)))),
      h('section',{},heading('کاوش در فال‌ها و بازی‌ها','grid',`هر ${fa(TOOLS.length)} تجربه`,'#all'),
        h('div',{class:'categories'},CATS.map(([id,name,sym])=>h('a',{href:'#all/'+id},icon(sym),name,h('small',{},fa(TOOLS.filter(t=>t.cat===id).length)))),h('a',{href:'#favorites'},icon('heart'),'علاقه‌مندی‌ها'))),
      progress()));
}

// Category and search results share the same list. Keep the query in this history
// entry so Back can restore it without putting private text in a link.
function catalog(filter, query = '') {
  const cat = CATS.find(c => c[0] === filter);
  const input = h('input',{type:'search',class:'input', 'aria-label':'جست‌وجوی فال و بازی', placeholder:'جست‌وجو در فال‌ها و بازی‌ها…',value:query, autocomplete:'off'});
  const count = h('p',{class:'count',role:'status'});
  const list = h('div');
  const reset = button('پاک کردن جست‌وجو',()=>{ input.value=''; update(); input.focus(); },null,'btn-sm btn-ghost');
  const chips = h('div',{class:'filters','aria-label':'دسته‌بندی فال‌ها'},
    [['','همه','grid'],...CATS].map(([id,title,sym])=>h('a',{href:id?'#all/'+id:'#all','aria-current':id===(cat?.[0]||'')?'page':null},icon(sym,17),title)));
  const update = () => {
    const words = normalizeFa(input.value).split(' ').filter(Boolean);
    if(words.length>1 && words[0]==='فال') words.shift();
    const matches = catInfo => TOOLS.filter(t=>{
      if (t.cat !== catInfo[0]) return false;
      const text = normalizeFa([t.title,t.tags,t.blurb,catInfo[1]].join(' ')).replaceAll(' ','');
      return words.every(w=>text.includes(w));
    });
    let total = 0;
    const groups = (cat?[cat]:CATS).map(c=>{
      const group = matches(c);
      if (!group.length) return null;
      total += group.length;
      return h('section',{class:'group'},heading(c[1],c[2]),tiles(group));
    });
    count.textContent = total ? `${fa(total)} فال و بازی` : 'نتیجه‌ای پیدا نشد.';
    list.replaceChildren(...groups.filter(Boolean));
    if (!total) list.append(h('div',{class:'zero'}, icon('search',33), h('h2',{},'با واژهٔ دیگری جست‌وجو کن'),
      h('p',{},cat?'می‌توانی دسته را هم تغییر بدهی.':'مثلاً «تاروت»، «تولد» یا «قهوه» را امتحان کن.'),reset));
    history.replaceState({...history.state,query:input.value},'');
  };
  input.oninput = update;
  input.onkeydown = e=>{ if(e.key==='Enter') list.querySelector('.tile a')?.click(); };
  update();
  return h('section',{class:'wrap inner catalog'}, h('h1',{},'همه فال‌ها و بازی‌ها'),
    h('div',{class:'lookup'},icon('search'),input,count),chips,list);
}
function favoritesPage() {
  const tools = [...favorites()].reverse().map(id=>byId.get(id));
  return h('div',{class:'wrap inner'},h('h1',{},'علاقه‌مندی‌های من'),
    tools.length ? tiles(tools) : h('section',{class:'zero'},icon('heart',40),
      h('h2',{},'هنوز فالی را به علاقه‌مندی‌ها اضافه نکرده‌ای.'),
      h('p',{},'روی قلب کنار هر فال یا بازی بزن تا اینجا پیدایش کنی.'), browse()),progress());
}
function shareButton(content) {
  const b = button('ذخیره برای استوری',async ()=>{
    b.disabled = true;
    try { await shareCard(content); }
    catch { notify('تصویر ساخته نشد. دوباره امتحان کن.'); }
    finally { b.disabled=false; }
  },'save','btn-ghost btn-sm');
  return b;
}
function dailyPage() {
  const d = dailyReading('day:'+todayKey()), streak = visitStreak();
  const facts = [['عدد شانس',fa(d.number)],['رنگ امروز', [h('i',{class:'swatch',style:`background:${d.color[1]}`}),d.color[0]]],['ساعت خوب',d.hour]];
  const lines = [['عشق و دوستی',d.love,'heart'],['کارهای امروز',d.work,'sun'],['وقتی برای خودت',d.health,'moon']];
  return h('article',{class:'wrap inner narrow'},back(),
    h('header',{class:'tool-head'},h('div',{class:'thumb'},art('horoscope')),h('div',{},h('h1',{},'فال امروز من'),h('p',{class:'lead'},todayLabel()))),
    h('section',{class:'stage daily-panel'},h('h2',{},d.msg),
      h('div',{class:'facts'},facts.map(([k,v])=>h('div',{class:'fact'},h('b',{},k), h('span',{},v)))),
      lines.map(([title,text,sym])=>h('div',{class:'reflection'},icon(sym,24),h('div',{},h('h3',{},title),h('p',{},text)))),
      h('div',{class:'btn-row'},h('a',{class:'btn btn-sm',href:'#horoscope'},'فال امروز ماه تولدم',icon('arrow',17)),
        shareButton({title:'فال امروز من',lines:[todayLabel(),d.msg,d.love,`عدد شانس ${fa(d.number)} · رنگ ${d.color[0]}`]})),
      h('p',{class:'fine'},(streak>1?`${fa(streak)} روز پیاپی به جادو سر زده‌ای. `:'')+'این فال هر روز عوض می‌شود و فقط برای سرگرمی است.')),
    h('section',{class:'group'},heading('پیشنهاد امروز','stars'),tiles(['hafez','tarot','wish'].map(k=>byId.get(k)))));
}
const back = (href='#',label='خانه') => h('a',{href,class:'back'},icon('back',17),label);
function aboutPage() {
  const qa = [
    ['از کجا شروع کنم؟','اگر شعر دوست داری، فال حافظ را باز کن و نیتت را در دل نگه دار. برای یک دورهمی، ترفند ۲۱ کارت را به دوستت نشان بده. اگر بین چند گزینه مرددی، در تصمیم‌ساز بین آن‌ها قرعه بینداز.'],
    ['فال‌ها چطور ساخته می‌شوند؟','کارت‌ها، غزل‌ها و نشانه‌ها را مرورگر به قرعه انتخاب می‌کند. در فال‌های نام و تولد، حروف یا تاریخ ورودی را به عدد تبدیل می‌کنیم. تعبیرها متن‌های سرگرم‌کننده‌اند و از آینده یا احساس واقعی دیگران خبر نمی‌دهند.'],
    ['چرا فال امروز تکرار می‌شود؟','تاریخ محلی دستگاه، پیام روز را تعیین می‌کند. فال امروز برای همه یکسان است. در طالع‌بینی ماه تولد، هر ماه پیام مخصوص خودش را دارد. فردا پیام تازه‌ای می‌گیری.'],
    ['چطور نتیجه‌ام را نگه دارم؟','قلب کنار عنوان، خودِ فال یا بازی را در علاقه‌مندی‌ها نگه می‌دارد. برای داشتن تصویر نتیجه، دکمهٔ «ذخیره برای استوری» را زیر پاسخ بزن. پیش از اشتراک‌گذاری بررسی کن چه اطلاعاتی روی تصویر آمده است.'],
    ['چه اطلاعاتی ذخیره می‌شود؟','نام‌ها و نیت‌هایی که در فال‌ها می‌نویسی به سرور فرستاده نمی‌شوند، مگر خودت فالی را در «فال‌های من» ذخیره کنی. مرورگر تاریخ تولد، تنظیم صدا، علاقه‌مندی‌ها، روزهای بازدید و پیشرفت بازی‌ها را روی همین دستگاه نگه می‌دارد. سرور جادو فقط می‌شمارد کدام صفحه‌ها باز شده‌اند، از کجا آمده‌اند و با موبایل یا کامپیوتر؛ بدون کوکی و بدون نگه داشتن IP، و هیچ‌کس را از یک روز تا روز دیگر دنبال نمی‌کند.'],
    ['حساب جادو چه چیزی را نگه می‌دارد؟','ورود اختیاری است و همه‌ی فال‌ها بدون آن هم کار می‌کنند. اگر وارد شوی، سرور نام، ایمیل یا شناسه‌ی تلگرام، تاریخ تولد (اگر بنویسی)، فال‌های ذخیره‌شده، علاقه‌مندی‌ها و فال‌های امتحان‌شده‌ات را نگه می‌دارد تا روی هر دستگاهی یکی باشند. رمز فقط به‌صورت درهم‌شده ذخیره می‌شود. از صفحه‌ی «حساب من» می‌توانی همه‌ی این‌ها را برای همیشه پاک کنی.'],
    ['چطور رتبه‌ام را بالا ببرم؟','هر فال یا بازی که برای اولین بار به نتیجه برسانی، یک امتیاز دارد. تکرار آن امتیاز تازه ندارد. همه را که امتحان کنی، به رتبهٔ «افسانه‌ی جادو» می‌رسی.'],
    ['متن شعرها و تعبیرها از کجاست؟','۴۹۵ غزل حافظ از گنجور آمده‌اند. برداشت کوتاه را جادو با توجه به واژه‌های پررنگ در هر غزل انتخاب می‌کند. متن قصه‌ها و تعبیرهای جادو خوانشی آزاد و خیال‌پردازانه است.'],
  ];
  const clean = button('پاک کردن داده‌های جادو',()=>{
    const dlg = h('dialog',{class:'sheet erase','aria-label':'پاک کردن داده‌ها'},
      h('h2',{},'داده‌های جادو پاک شوند؟'),
      h('p',{},'علاقه‌مندی‌ها، پیشرفت، تاریخ تولد و تنظیمات این مرورگر پاک می‌شوند و از حساب جادو هم خارج می‌شوی. این کار قابل بازگشت نیست. فال‌های ذخیره‌شده در حساب سر جایشان می‌مانند؛ برای پاک کردن آن‌ها، حساب را از صفحه‌ی «حساب من» پاک کن.'),
      h('div',{class:'btn-row'},button('انصراف',()=>dlg.close(),null,'btn-ghost'),button('پاک کن',async ()=>{
        await signOutQuietly(); store.clear(); paintSound(); dlg.close(); main.replaceChildren(aboutPage()); notify('داده‌های جادو پاک شدند.');
      })));
    document.body.append(dlg); dlg.onclose=()=>dlg.remove(); dlg.showModal();
  },null,'btn-sm btn-ghost');
  return h('article',{class:'wrap inner narrow'},back(), h('h1',{},'درباره جادو'),
    h('p',{class:'lead'},'جادو برای چند دقیقه خیال‌پردازی ساخته شده است، از ورق زدن دیوان حافظ تا پختن معجون و کشف راز یک شعبده. همهٔ فال‌ها و بازی‌ها رایگان و فقط برای سرگرمی‌اند.'),
    progress(), h('section',{class:'group'},heading('راهنما و پرسش‌های رایج','moon'),
    qa.map(([q,a])=>h('details',{class:'about'},h('summary',{},q),h('p',{},a)))),
    h('div',{class:'group'},heading('حریم خصوصی','eye'),h('p',{class:'lead'},'برای حذف اطلاعاتی که جادو روی این مرورگر نگه داشته است، از دکمهٔ زیر استفاده کن.'),clean));
}
/** Ends this device's session on the server before local data is erased; offline it simply forgets it. */
async function signOutQuietly() {
  if (!store.get('token')) return;
  try { await api('/auth/logout', { method:'POST', timeout:5000 }); } catch { /* offline */ }
}

function toolPage(t) {
  const cat=catOf(t);
  const stage = h('section',{class:'stage'});
  const result = h('section',{class:'result',hidden:true,'aria-live':'polite',tabindex:'-1'});
  const ui = {
    result(nodes, share) {
      if (!stage.isConnected) return;
      const actions=h('div',{class:'result-actions'}, share ? shareButton(share) : null, saveButton(t, result),
        button('فال تصادفی',randomTool,'shuffle','btn-ghost btn-sm'),h('a',{class:'btn btn-sm',href:'#all'},'همه فال‌ها'));
      const seen=seenSet(), before=rankOf(seen.size).name;
      seen.add(t.id); store.set('seen',[...seen]); stateChanged(); track(t.id,'r');
      const after=rankOf(seen.size).name;
      const up=after!==before ? h('p',{class:'rankup',role:'status','data-skip':true},`به رتبهٔ «${after}» رسیدی!`):null;
      chime(up?'rank':'reveal');
      const caption=h('div',{class:'reading-name','data-skip':true},h('span',{class:'thumb'},art(t.id)),t.title);
      result.replaceChildren(...[caption,up,nodes].flat().filter(Boolean),h('p',{class:'fine','data-skip':true},'فقط برای سرگرمی'), actions);
      result.hidden=false;
      result.focus({preventScroll:true});
      result.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
    },
    clear() { result.hidden=true; result.replaceChildren(); }
  };
  t.render(stage,ui);
  // Fill the table while the reader is deciding. The first draw clears it.
  const table = stage.querySelector('.oracle:empty,.hexrow:empty,.spread:empty');
  if (table && t.id !== 'decide') {
    const deck = ['tarot','lovetarot','cards'].includes(t.id);
    table.append(h('div',{class:deck?'fan-art':'token-art','aria-hidden':'true'},
      h('span',{class:'reading-print'},art(t.id))));
  }
  const others=shuffle(TOOLS.filter(x=>x.cat===t.cat && x!==t)).slice(0,2);
  others.push(...shuffle(TOOLS.filter(x=>x.cat!==t.cat)).slice(0,3-others.length));
  return h('article',{class:'wrap inner narrow'},
    back('#all','همه فال‌ها'),
    h('header',{class:'tool-head'},h('div',{class:'thumb'},art(t.id)||drawIcon(t)),
      h('div',{},h('a',{class:'eyebrow',href:'#all/'+cat[0]},cat[1]),h('h1',{},t.title),h('p',{class:'lead'},t.blurb)),heart(t)),
    stage,result,
    t.about ? h('details',{class:'about'},h('summary',{},'دربارهٔ این بخش'),h('p',{},t.about)):null,
    h('section',{class:'group'},heading('شاید این‌ها را هم دوست داشته باشی','stars'),tiles(others)));
}

const current = () => location.hash.replace(/^#\/?/,'');
const menu = document.getElementById('menu');
const nav = document.getElementById('nav');
const soundBtn = document.getElementById('sound');
const searchBtn = document.getElementById('search');
const favLink = document.querySelector('.fav-link');
const accountLink = document.getElementById('account');
const metaDesc=document.querySelector('meta[name=description]');
const defaultDesc=metaDesc.content;
const titles = {all:'همه فال‌ها', about:'درباره جادو', daily:'فال امروز من', favorites:'علاقه‌مندی‌ها', me:'حساب من', login:'ورود به جادو', admin:'پنل مدیریت', reset:'رمز تازه', verify:'تأیید ایمیل'};
const PAGES = {home:'خانه', ...titles};
/** Page names for the admin panel's lists ("hafez" → «فال حافظ», "all/iran" → «همه فال‌ها · فال‌های ایرانی»). */
const titleOf = path => {
  const [a, b] = path.split('/');
  if (byId.has(a)) return byId.get(a).title;
  if (a === 'all' && b) return 'همه فال‌ها · ' + (CATS.find(c => c[0] === b)?.[1] || b);
  return PAGES[a] || path;
};
const kit = { icon, button, notify, back, heading, progress, titleOf, refresh };
/** Redraws the page after sign-in or a sync. A tool page keeps its result: only its hearts are repainted. */
function refresh() {
  const id = current().split('/')[0];
  if (byId.has(id)) {
    const fav = favorites();
    document.querySelectorAll('[data-fav]').forEach(b => paintHeart(b, byId.get(b.dataset.fav), fav.has(b.dataset.fav)));
    return;
  }
  const y = scrollY;
  route(true, true);
  scrollTo(0, y);
}
const setNav = open => {
  menu.setAttribute('aria-expanded',String(open));
  menu.replaceChildren(icon(open?'close':'menu'));
  nav.classList.toggle('open',open);
};
function paintSound() {
  soundBtn.setAttribute('aria-pressed',String(sound.on()));
  soundBtn.title=sound.on()?'قطع صدا':'روشن کردن صدا';
  soundBtn.replaceChildren(icon(sound.on()?'sound':'muted'));
}
function focusSearch() {
  setNav(false);
  if (current()!=='all') { location.hash='all'; focusPending=true; }
  else {
    const input=main.querySelector('input');
    window.scrollTo(0,0); input.focus({preventScroll:true}); input.select();
  }
}
let focusPending=false;
function route(initial=false, quiet=false) {
  setNav(false);
  const [id,cat]=current().split('/');
  const t=byId.get(id);
  const page = t ? toolPage(t) : id==='all' ? catalog(cat,history.state?.query) :
    id==='daily' ? dailyPage() : id==='favorites' ? favoritesPage() : id==='about' ? aboutPage() :
    id==='me' || id==='login' ? accountPage() : id==='admin' ? adminPage(kit) :
    id==='reset' && cat ? resetPage(cat) : id==='verify' && cat ? verifyPage(cat) : home();
  main.replaceChildren(page);
  // Count the page, never the token in a #reset or #verify link, and not the admin's own visits to the panel.
  if (!quiet && id !== 'admin') track(t ? t.id : id==='all' && CATS.some(c=>c[0]===cat) ? 'all/'+cat : id==='login' ? 'me' : Object.hasOwn(titles,id) ? id : '');
  const active = ['dreams','daily','favorites','about','all','me'].includes(id) ? id : id==='login' ? 'me' : t ? 'all' : '';
  for(const a of [...nav.children, favLink, accountLink]) {
    if (a.getAttribute('href') === '#'+active) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  const title = t?.title || (Object.hasOwn(titles,id) ? titles[id] : '');
  document.title=title ? title+' | جادو' : 'جادو | دنیای فال و سرگرمی';
  metaDesc.content=t?.blurb||defaultDesc;
  window.scrollTo(0,history.state?.scroll||0);
  if (!initial) main.focus({preventScroll:true});
  if (focusPending && id==='all') focusSearch();
  focusPending=false;
}
soundBtn.onclick=()=>{ sound.set(!sound.on()); paintSound(); if(sound.on())chime(); };
menu.onclick=()=>setNav(!nav.classList.contains('open'));
searchBtn.replaceChildren(icon('search'));
searchBtn.onclick=focusSearch;
favLink.prepend(icon('heart',18));
initAccount(kit);
document.querySelector('.skip').onclick=e=>{ e.preventDefault(); main.focus(); };
document.addEventListener('keydown',e=>{
  if (e.key==='Escape' && nav.classList.contains('open')) {setNav(false);menu.focus();}
  if (e.key==='/' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !document.querySelector('dialog[open]')) {
    e.preventDefault(); focusSearch();
  }
});
document.addEventListener('click',e=>{
  if (!e.composedPath().includes(menu) && nav.classList.contains('open')) setNav(false);
  const href=e.target.closest('a')?.getAttribute('href');
  if (href?.startsWith('#') && !e.defaultPrevented && !e.ctrlKey && !e.metaKey) {
    if (href.slice(1)===current()) { e.preventDefault(); window.scrollTo(0,0); main.focus({preventScroll:true}); }
    else history.replaceState({...history.state,scroll:window.scrollY},'');
  }
});
history.scrollRestoration='manual';
addEventListener('hashchange',()=>route());
paintSound();
primeAudio();
visitStreak();
route(true);

try {
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && window.top === window) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
} catch { /* unavailable in previews */ }


