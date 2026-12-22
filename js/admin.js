// The admin panel (#admin): anonymous visits, readers, the bot, and a database backup. Only admins get data from the server.
import { h, store } from './core.js';
import { API, api } from './api.js';

const num = n => new Intl.NumberFormat('fa-IR').format(n || 0);
const dayFa = (day, opts = { day: 'numeric', month: 'short' }) => {
  try { return new Intl.DateTimeFormat('fa-IR-u-ca-persian', opts).format(new Date(day + 'T12:00:00Z')); } catch { return day; }
};
const SOURCES = { direct: 'مستقیم یا نشانه‌گذاری', google: 'گوگل', search: 'موتورهای جست‌وجوی دیگر', telegram: 'تلگرام', instagram: 'اینستاگرام', bot: 'ربات جادو', other: 'سایت‌های دیگر' };
const DEVICES = { m: 'موبایل', d: 'کامپیوتر' };
const SITES = { main: 'jadoo.tryasp.net', pages: 'نسخه‌ی گیت‌هاب', dev: 'آزمایشی', other: 'دیگر' };
const COMMANDS = { start: 'شروع', login: 'ورود به سایت', hafez: 'فال حافظ', tarot: 'کارت تاروت', daily: 'فال روزانه', cookie: 'کلوچه‌ی بخت', yesno: 'آره یا نه', site: 'رفتن به سایت', id: 'شناسه', help: 'راهنما', other: 'پیام‌های دیگر' };

/** Daily visitors as columns. Time runs right to left, like the page; the newest day is on the left. */
function visitorsChart(days) {
  // A narrower drawing on phones keeps the 12px labels readable once the SVG is scaled to fit.
  const small = matchMedia('(max-width:570px)').matches;
  const W = small ? 300 : 720, H = small ? 200 : 230, top = 22, bottom = 30, right = 36, left = 8;
  const plotW = W - right - left, plotH = H - top - bottom;
  const max = Math.max(...days.map(d => d.visitors), 1);
  const step = 10 ** Math.floor(Math.log10(max));
  let nice = Math.ceil(max / step) * step;
  if (nice % 2) nice += step; // the middle tick stays a whole number of visitors
  const y = v => top + plotH - (v / nice) * plotH;
  const slot = plotW / days.length, bar = Math.max(1, Math.min(24, slot - (slot > 6 ? 2 : 1)));
  const x = i => W - right - (i + 1) * slot + (slot - bar) / 2; // i = 0 is the oldest day, at the right
  const ns = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, text) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text != null) e.textContent = text; return e; };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': `بازدیدکننده در ${num(days.length)} روز گذشته؛ بیشترین ${num(max)} در یک روز. جدول روزها پایین نمودار است.` });
  for (const v of [0, nice / 2, nice]) {
    svg.append(el('line', { x1: left, x2: W - right, y1: y(v), y2: y(v), class: 'grid' }));
    svg.append(el('text', { x: W - right + 6, y: y(v) + 4, class: 'tick', 'text-anchor': 'start' }, num(v)));
  }
  const peak = days.reduce((a, d, i) => (d.visitors > days[a].visitors ? i : a), 0);
  days.forEach((d, i) => {
    const hgt = Math.max(0, y(0) - y(d.visitors)), bx = x(i), by = y(d.visitors), r = Math.min(4, hgt, bar / 2);
    // 4px rounded data end, square at the baseline
    if (hgt > 0) svg.append(el('path', { class: 'bar', d: `M${bx} ${y(0)}V${by + r}Q${bx} ${by} ${bx + r} ${by}H${bx + bar - r}Q${bx + bar} ${by} ${bx + bar} ${by + r}V${y(0)}Z` }));
    if ((i === peak || i === days.length - 1) && d.visitors > 0)
      svg.append(el('text', { x: bx + bar / 2, y: by - 6, class: 'value', 'text-anchor': 'middle' }, num(d.visitors)));
    svg.append(Object.assign(el('rect', { x: W - right - (i + 1) * slot, y: top, width: slot, height: plotH, class: 'hit' }), { _day: d }));
  });
  svg.append(el('text', { x: W - right - slot / 2, y: H - 8, class: 'tick', 'text-anchor': 'middle' }, dayFa(days[0].day)));
  svg.append(el('text', { x: left + slot / 2 + (plotW - days.length * slot), y: H - 8, class: 'tick', 'text-anchor': 'middle' }, 'امروز'));

  const tip = h('div', { class: 'chart-tip', hidden: true });
  const box = h('div', { class: 'chart-box' }, svg, tip);
  const show = e => {
    const d = e.target._day;
    if (!d) { tip.hidden = true; return; }
    tip.replaceChildren(h('b', {}, dayFa(d.day, { weekday: 'long', day: 'numeric', month: 'long' })),
      h('span', {}, `${num(d.visitors)} بازدیدکننده`), h('span', {}, `${num(d.views)} بازدید صفحه · ${num(d.results)} فال`));
    tip.hidden = false;
    const r = box.getBoundingClientRect();
    const px = e.clientX - r.left, flip = px > r.width / 2;
    tip.style.left = flip ? '' : px + 14 + 'px';
    tip.style.right = flip ? r.width - px + 14 + 'px' : '';
    tip.style.top = Math.max(0, e.clientY - r.top - 70) + 'px';
  };
  svg.addEventListener('pointermove', show);
  svg.addEventListener('pointerdown', show); // a tap on a phone
  svg.addEventListener('pointerleave', () => { tip.hidden = true; });
  const table = h('details', { class: 'about' }, h('summary', {}, 'جدول روزها'),
    h('div', { class: 'table-wrap' }, h('table', { class: 'data' },
      h('thead', {}, h('tr', {}, ['روز', 'بازدیدکننده', 'بازدید صفحه', 'فال گرفته‌شده'].map(t => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, [...days].reverse().map(d => h('tr', {}, h('th', { scope: 'row' }, dayFa(d.day, { day: 'numeric', month: 'long' })), h('td', {}, num(d.visitors)), h('td', {}, num(d.views)), h('td', {}, num(d.results))))))));
  return [box, table];
}

/** A ranked list with a thin bar per row: names in text, the bar only shows the size. */
function ranked(title, rows, nameOf, empty = 'هنوز چیزی ثبت نشده است.') {
  const max = Math.max(...rows.map(r => r.n), 1);
  return h('section', { class: 'panel' }, h('h2', {}, title),
    rows.length ? h('ol', { class: 'ranked' }, rows.map(r => h('li', {},
      h('span', { class: 'name' }, nameOf(r.key)), h('span', { class: 'n' }, num(r.n)),
      h('i', { class: 'meterbar', 'aria-hidden': 'true' }, h('b', { style: `width:${Math.max(2, (r.n / max) * 100)}%` })))))
      : h('p', { class: 'fine' }, empty));
}

export function adminPage(kit, days = store.get('adminDays', 30)) {
  const page = h('article', { class: 'wrap inner admin' }, kit.back('#me', 'حساب من'), h('h1', {}, 'پنل مدیریت'));
  if (!API) { page.append(h('p', { class: 'lead' }, 'نسخه‌ی آفلاین جادو سرور و آمار ندارد. پنل را در سایت جادو باز کن.')); return page; }
  const body = h('div', { class: 'admin-body' }, h('p', { class: 'fine', role: 'status' }, 'در حال آوردن آمار…'));
  const range = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'بازه‌ی آمار' }, [7, 30, 90].map(n => {
    const c = h('button', { type: 'button', class: 'chip', role: 'radio', 'aria-checked': String(n === days) }, `${num(n)} روز`);
    c.onclick = () => { store.set('adminDays', n); page.replaceWith(adminPage(kit, n)); };
    return c;
  }));
  page.append(h('div', { class: 'admin-bar' }, h('p', { class: 'lead' }, 'بازدیدکننده‌ها بی‌نام شمرده می‌شوند: بدون کوکی و بدون نگه داشتن IP.'), range), body);

  api('/admin/stats?days=' + days).then(s => {
    const t = s.traffic, today = t.days.at(-1);
    const total = k => t.days.reduce((a, d) => a + d[k], 0);
    const facts = list => h('div', { class: 'facts kpis' }, list.map(([k, v, note]) => h('div', { class: 'fact' }, h('b', {}, k), h('span', {}, v), note ? h('small', {}, note) : null)));
    body.replaceChildren(
      facts([
        ['بازدیدکننده‌ی امروز', num(today.visitors)],
        ['بازدید صفحه‌ی امروز', num(today.views)],
        ['فال‌های امروز', num(today.results)],
        [`بازدیدکننده در ${num(days)} روز`, num(total('visitors')), 'جمع روزها'],
        ['کاربران', num(s.users.total), `${num(s.users.active7)} فعال در ۷ روز`],
        ['کاربران ربات', num(s.bot.users), `${num(s.bot.active7)} فعال در ۷ روز`],
      ]),
      h('section', { class: 'stage chart-panel' }, h('h2', {}, 'بازدیدکننده در هر روز'), ...visitorsChart(t.days)),
      h('div', { class: 'panels' },
        ranked('پربازدیدترین صفحه‌ها', t.views, kit.titleOf),
        ranked('فال‌هایی که بیشتر گرفته شد', t.results, kit.titleOf),
        ranked('از کجا آمده‌اند', t.sources, k => SOURCES[k] || k),
        ranked('دستگاه', t.devices, k => DEVICES[k] || k),
        ranked('نسخه‌ی سایت', t.sites, k => SITES[k] || k),
        ranked('فرمان‌های ربات', s.bot.commands, k => COMMANDS[k] || k, s.bot.on ? 'هنوز کسی از ربات استفاده نکرده است.' : 'ربات هنوز راه نیفتاده است: سکرت TELEGRAM_BOT_TOKEN را در گیت‌هاب بگذار.')),
      h('section', { class: 'group' }, kit.heading('کاربران', 'user'),
        facts([['همه', num(s.users.total)], ['با تلگرام', num(s.users.telegram)], ['با ایمیل', num(s.users.email)], ['فال‌های ذخیره‌شده', num(s.users.saved)]]),
        s.users.latest.length ? h('div', { class: 'table-wrap' }, h('table', { class: 'data' },
          h('caption', {}, 'تازه‌ترین کاربران'),
          h('thead', {}, h('tr', {}, ['نام', 'ورود با', 'عضو از', 'آخرین بازدید'].map(x => h('th', { scope: 'col' }, x)))),
          h('tbody', {}, s.users.latest.map(u => h('tr', {}, h('th', { scope: 'row' }, u.name),
            h('td', {}, [u.telegram ? 'تلگرام' : null, u.email ? h('span', { dir: 'ltr' }, u.email) : null].filter(Boolean).flatMap((x, i) => i ? ['، ', x] : [x])),
            h('td', {}, dayFa(u.created.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' })),
            h('td', {}, dayFa(u.lastSeen.slice(0, 10), { day: 'numeric', month: 'long' }))))))) : h('p', { class: 'fine' }, 'هنوز کسی حساب نساخته است.')),
      tools(kit, s));
  }).catch(e => {
    body.replaceChildren(h('div', { class: 'zero' }, kit.icon('chart', 36), h('h2', {}, e.status === 403 ? 'این صفحه فقط برای مدیر جادو است.' : e.status === 401 ? 'اول وارد حساب شو.' : 'آمار نیامد.'),
      h('p', {}, e.status === 403 ? 'شناسه‌ی تلگرام یا ایمیل تأییدشده‌ات باید در سکرت JADOO_ADMINS باشد.' : e.message),
      h('a', { class: 'btn btn-ghost btn-sm', href: '#me' }, 'حساب من')));
  });
  return page;
}

function tools(kit, s) {
  const backup = kit.button('دانلود پشتیبان پایگاه داده', async () => {
    backup.disabled = true;
    try {
      const res = await fetch(API + '/admin/backup', { headers: { Authorization: 'Bearer ' + store.get('token') } });
      if (!res.ok) throw new Error();
      const url = URL.createObjectURL(await res.blob());
      const a = h('a', { href: url, download: `jadoo-${new Date().toISOString().slice(0, 10)}.db` });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      kit.notify('پشتیبان دانلود شد. آن را جای امنی نگه دار؛ ایمیل‌ها و فال‌های ذخیره‌شده در آن است.');
    } catch { kit.notify('پشتیبان ساخته نشد. دوباره امتحان کن.'); }
    finally { backup.disabled = false; }
  }, 'save', 'btn-ghost btn-sm');
  const email = h('input', { class: 'input', type: 'email', dir: 'ltr', autocomplete: 'off', 'aria-label': 'ایمیل کاربر' });
  const out = h('div', { class: 'reset-out' });
  const make = kit.button('ساختن پیوند تغییر رمز', async () => {
    make.disabled = true; out.replaceChildren();
    try {
      const { url } = await api('/admin/reset-link', { method: 'POST', body: { email: email.value } });
      const field = h('input', { class: 'input', readonly: true, dir: 'ltr', value: url, 'aria-label': 'پیوند تغییر رمز' });
      const copy = kit.button('کپی پیوند', async () => { try { await navigator.clipboard.writeText(url); kit.notify('پیوند کپی شد.'); } catch { field.select(); } }, null, 'btn-ghost btn-sm');
      out.append(field, h('div', { class: 'btn-row' }, copy), h('p', { class: 'fine' }, 'این پیوند یک ساعت کار می‌کند. فقط برای خود صاحب حساب بفرست.'));
    } catch (e) { out.append(h('p', { class: 'error', role: 'alert' }, e.message)); }
    finally { make.disabled = false; }
  }, null, 'btn-ghost btn-sm');
  return h('section', { class: 'group' }, kit.heading('ابزارها', 'wand'),
    h('div', { class: 'panels' },
      h('section', { class: 'panel' }, h('h2', {}, 'پشتیبان'),
        h('p', { class: 'fine' }, 'پلن رایگان هاست پشتیبان نمی‌گیرد. هر چند وقت یک بار پایگاه داده را دانلود کن.'), backup),
      h('section', { class: 'panel' }, h('h2', {}, 'کاربری که رمزش را فراموش کرده'),
        h('p', { class: 'fine' }, s.mail ? 'ایمیل فرستادن روشن است؛ کاربر خودش می‌تواند پیوند بگیرد. اگر ایمیل نرسید، اینجا پیوند بساز.' : 'فرستادن ایمیل خاموش است. ایمیل کاربر را بنویس تا پیوند تغییر رمز بسازی و خودت برایش بفرستی.'),
        h('label', { class: 'field' }, h('span', {}, 'ایمیل کاربر'), email), h('div', { class: 'btn-row' }, make), out)));
}
