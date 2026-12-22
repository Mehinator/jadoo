// Accounts: sign in with Telegram or email, «حساب من», saved fortunes, and favorites/progress shared across devices.
import { h, fa, store, todayKey, todayLabel, birthDateField, shareCard } from './core.js';
import { dailyReading } from './data/daily.js';
import { API, api, OFFLINE, serverInfo } from './api.js';

let kit = null;          // icon, button, notify, back, heading, progress, titleOf, refresh: given by app.js
let me = store.get('me'); // the signed-in user, kept so the header is right before the server answers
let info = null;          // { bot, mail } from the server, once it has answered
const ready = () => !!API && store.get('apiSeen', false);

export const user = () => (store.get('token') ? me : null);
export const accountReady = ready;

function setUser(u) {
  me = u;
  store.set('me', u);
  paintHeader();
}
function signedIn(token, u) {
  store.set('token', token);
  store.set('synced', null); // a different account may have used this device before
  setUser(u);
  syncState().then(() => kit.refresh());
  kit.notify(`خوش آمدی، ${u.name}.`);
}
async function signOut(everywhere = false) {
  try { await api(everywhere ? '/me/logout-all' : '/auth/logout', { method: 'POST' }); } catch { /* the session ends here either way */ }
  for (const k of ['token', 'me', 'synced']) store.set(k, null);
  me = null;
  paintHeader();
}

/* ── Server info and start-up ── */
async function loadInfo() {
  if (info) return info;
  info = await serverInfo();
  // Accounts show up only once there is a way to sign in: the bot, or passwords over HTTPS.
  store.set('apiSeen', !!(info.bot || info.passwords));
  return info;
}

export function initAccount(k) {
  kit = k;
  if (!API) return;
  paintHeader();
  loadInfo().then(() => {
    paintHeader();
    if (store.get('token')) refreshUser();
  }).catch(() => { /* offline: tools keep working */ });
}

async function refreshUser() {
  try {
    const data = await api('/me');
    setUser(data.user);
    if (await syncState(data.state)) kit.refresh();
  } catch (e) {
    if (e.status === 401) { for (const k of ['token', 'me', 'synced']) store.set(k, null); me = null; paintHeader(); }
  }
}

function paintHeader() {
  const a = document.getElementById('account');
  if (!a) return;
  a.hidden = !ready();
  const u = user();
  a.classList.toggle('signed', !!u);
  a.replaceChildren(u ? h('span', { class: 'initial', 'aria-hidden': 'true' }, [...u.name.trim()][0] || '؟') : kit.icon('user', 20));
  const label = u ? `حساب من، ${u.name}` : 'ورود به حساب';
  a.setAttribute('aria-label', label);
  a.title = label;
}

/* ── Favorites and progress on every device ──
   Three-way merge: what this device added or removed since the last sync is applied to the server's copy. */
const lists = ['favorites', 'seen'];
function merge(server = [], local = [], base = []) {
  const out = new Set(server);
  for (const id of local) if (!base.includes(id)) out.add(id);
  for (const id of base) if (!local.includes(id)) out.delete(id);
  return [...out];
}
async function syncState(server) {
  if (!user()) return false;
  try {
    server ||= (await api('/me')).state;
    const base = store.get('synced') || {}, next = {};
    let changedHere = false;
    for (const k of lists) {
      const local = store.get(k) || [];
      next[k] = merge(server[k], local, base[k]);
      if (next[k].join() !== local.join()) { store.set(k, next[k]); changedHere = true; }
    }
    if (lists.some(k => next[k].join() !== (server[k] || []).join())) await api('/me/state', { method: 'PUT', body: next });
    store.set('synced', next);
    return changedHere;
  } catch { return false; }
}
let pushTimer;
/** app.js calls this after a heart or a finished fortune changes the lists. */
export function stateChanged() {
  if (!user()) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(async () => {
    const next = Object.fromEntries(lists.map(k => [k, store.get(k) || []]));
    try { await api('/me/state', { method: 'PUT', body: next }); store.set('synced', next); } catch { /* next change retries */ }
  }, 1500);
}

/* ── Sign-in panel: Telegram first, email second ── */
const errorLine = () => h('p', { class: 'error', role: 'alert' });
function busy(btn, on) { btn.disabled = on; btn.setAttribute('aria-busy', String(on)); }

function telegramBox({ link = false, onDone }) {
  const status = h('p', { class: 'fine', role: 'status' });
  const go = h('a', { class: 'btn btn-wide', href: '#' }, kit.icon('send', 20), link ? 'وصل کردن تلگرام' : 'ورود با تلگرام');
  const command = h('code', { class: 'tg-code', dir: 'ltr' });
  const web = h('a', { href: '#', target: '_blank', rel: 'noopener' }, 'پیوند تلگرام');
  const copy = h('button', { type: 'button', class: 'btn btn-ghost btn-sm' }, 'کپی پیام');
  const manual = h('details', { class: 'tg-manual' }, h('summary', {}, 'تلگرام باز نشد؟'),
    h('p', {}, 'در تلگرام ربات ', h('b', { class: 'bot-name', dir: 'ltr' }), ' را باز کن و این پیام را برایش بفرست:'),
    h('div', { class: 'btn-row' }, command, copy),
    h('p', { class: 'fine' }, 'یا این را باز کن: ', web, '. تلگرام در ایران فیلتر است و ممکن است فقط با فیلترشکن باز شود.'));
  const box = h('div', { class: 'tg-login' }, go, h('p', { class: 'fine' },
    link ? 'تلگرام باز می‌شود. در ربات جادو «تأیید» را بزن و به همین صفحه برگرد.' : 'تلگرام باز می‌شود. در ربات جادو «تأیید» را بزن و به همین صفحه برگرد؛ رمز لازم نیست.'),
    status, manual);
  let ticket = null, polling = false;
  const fresh = async () => {
    ticket = await api('/auth/telegram/start', { method: 'POST', body: { link } });
    ticket.until = Date.now() + (ticket.expiresIn - 10) * 1000;
    go.href = `tg://resolve?domain=${ticket.bot}&start=login_${ticket.code}`;
    web.href = `https://t.me/${ticket.bot}?start=login_${ticket.code}`;
    web.textContent = `t.me/${ticket.bot}`;
    command.textContent = `/start login_${ticket.code}`;
    box.querySelector('.bot-name').textContent = '@' + ticket.bot;
  };
  const poll = async () => {
    if (polling) return;
    polling = true;
    status.textContent = 'منتظر تأیید در تلگرام…';
    while (box.isConnected && ticket) {
      if (Date.now() > ticket.until) { status.textContent = 'زمان تأیید تمام شد. دوباره «ورود با تلگرام» را بزن.'; ticket = null; fresh().catch(() => {}); break; }
      try {
        const r = await api('/auth/telegram/poll', { method: 'POST', body: { code: ticket.code, secret: ticket.secret } });
        if (r.status === 'done') { signedIn(r.token, r.user); onDone?.(); break; }
        if (r.status === 'linked') { kit.notify('تلگرام به حسابت وصل شد.'); onDone?.(); break; }
        if (r.status === 'denied') { status.textContent = 'در تلگرام «من نبودم» زده شد و ورود انجام نشد.'; ticket = null; fresh().catch(() => {}); break; }
        if (r.status === 'taken') { status.textContent = 'این تلگرام به حساب دیگری در جادو وصل است. با همان حساب وارد شو.'; ticket = null; fresh().catch(() => {}); break; }
        if (r.status === 'expired') { status.textContent = 'این درخواست تمام شد. دوباره «ورود با تلگرام» را بزن.'; ticket = null; fresh().catch(() => {}); break; }
      } catch { /* a slow or sleeping server: keep waiting */ }
      await new Promise(res => setTimeout(res, document.hidden ? 4000 : 2000));
    }
    polling = false;
  };
  go.onclick = async e => {
    if (!ticket || Date.now() > ticket.until) {
      e.preventDefault();
      try { await fresh(); location.href = go.href; } catch (err) { status.textContent = err.message; return; }
    }
    poll();
  };
  manual.addEventListener('toggle', () => { if (manual.open) poll(); });
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(command.textContent); kit.notify('پیام کپی شد.'); }
    catch { getSelection().selectAllChildren(command); }
  };
  fresh().catch(err => { status.textContent = err.message; });
  return box;
}

function emailBox({ onDone }) {
  let mode = 'login';
  const name = h('input', { class: 'input', type: 'text', autocomplete: 'nickname', maxlength: 40 });
  const email = h('input', { class: 'input', type: 'email', autocomplete: 'email', dir: 'ltr', required: true, maxlength: 254 });
  const pass = h('input', { class: 'input', type: 'password', autocomplete: 'current-password', dir: 'ltr', required: true, minlength: 8, maxlength: 128 });
  const nameField = h('label', { class: 'field', hidden: true }, h('span', {}, 'نامت (برای سلام کردن)'), name);
  const passField = h('label', { class: 'field' }, h('span', {}, 'رمز'), pass, h('small', { hidden: true }, 'دست‌کم ۸ حرف.'));
  const submit = h('button', { class: 'btn btn-ghost btn-wide', type: 'submit' }, 'ورود'); // Telegram is the one gold action here
  const forgot = h('button', { class: 'linkish', type: 'button' }, 'رمز را فراموش کرده‌ام');
  const err = errorLine(), note = h('p', { class: 'fine', role: 'status' });
  const tabs = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'ورود یا ساختن حساب' });
  const form = h('form', { class: 'form', novalidate: true }, tabs, nameField,
    h('label', { class: 'field' }, h('span', {}, 'ایمیل'), email), passField, err, submit, note, forgot);
  const paint = () => {
    tabs.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-checked', String(c.dataset.mode === mode)));
    nameField.hidden = mode !== 'register';
    passField.hidden = mode === 'forgot';
    passField.querySelector('small').hidden = mode !== 'register';
    pass.autocomplete = mode === 'register' ? 'new-password' : 'current-password';
    submit.textContent = { login: 'ورود', register: 'ساختن حساب', forgot: 'فرستادن پیوند تغییر رمز' }[mode];
    forgot.hidden = mode !== 'login';
    err.textContent = '';
  };
  for (const [m, label] of [['login', 'ورود'], ['register', 'ساختن حساب']]) {
    const c = h('button', { type: 'button', class: 'chip', role: 'radio', 'data-mode': m }, label);
    c.onclick = () => { mode = m; note.textContent = ''; paint(); };
    tabs.append(c);
  }
  forgot.onclick = () => { mode = 'forgot'; paint(); email.focus(); };
  form.onsubmit = async e => {
    e.preventDefault();
    err.textContent = ''; note.textContent = '';
    if (!email.value.includes('@')) { err.textContent = 'ایمیلت را بنویس، مثلاً name@example.com'; email.focus(); return; }
    if (mode !== 'forgot' && pass.value.length < 8) { err.textContent = 'رمز باید دست‌کم ۸ حرف باشد.'; pass.focus(); return; }
    busy(submit, true);
    try {
      if (mode === 'forgot') {
        const r = await api('/auth/forgot', { method: 'POST', body: { email: email.value } });
        note.textContent = r.mail
          ? 'اگر حسابی با این ایمیل باشد، پیوند تغییر رمز با ایمیل (و اگر تلگرام وصل باشد، در ربات جادو) فرستاده شد. پوشه‌ی هرزنامه را هم ببین.'
          : 'اگر این حساب به تلگرام وصل باشد، پیوند تغییر رمز در ربات جادو فرستاده شد. اگر نه، از راه ربات جادو به مدیر پیام بده تا برایت پیوند بسازد.';
      } else {
        const r = await api(mode === 'login' ? '/auth/login' : '/auth/register', { method: 'POST', body: { email: email.value, password: pass.value, name: name.value } });
        signedIn(r.token, r.user);
        onDone?.();
      }
    } catch (x) { err.textContent = x.message; }
    finally { busy(submit, false); }
  };
  paint();
  return form;
}

function signInPanel({ onDone, intro }) {
  const panel = h('div', { class: 'signin' }, h('p', { class: 'lead' }, intro));
  const body = h('div', { class: 'signin-body' }, h('p', { class: 'fine', role: 'status' }, 'در حال وصل شدن به جادو…'));
  panel.append(body);
  loadInfo().then(i => {
    if (!i.bot && !i.passwords) return body.replaceChildren(h('p', { class: 'fine' }, 'ورود به حساب جادو به‌زودی راه می‌افتد. تا آن موقع همه‌ی فال‌ها بدون ورود کار می‌کنند.'));
    body.replaceChildren(
      i.bot ? telegramBox({ onDone }) : h('p', { class: 'fine' }, 'ورود با تلگرام به‌زودی راه می‌افتد.'),
      h('div', { class: 'or' }, h('span', {}, 'یا با ایمیل')),
      i.passwords ? emailBox({ onDone }) : h('p', { class: 'fine' }, 'ورود با ایمیل و رمز وقتی باز می‌شود که نشانی امن (https) سایت روشن شود.'));
  }).catch(() => body.replaceChildren(h('p', { class: 'error', role: 'alert' }, OFFLINE),
    kit.button('دوباره امتحان کن', () => { info = null; serverInfo(true); panel.replaceWith(signInPanel({ onDone, intro })); }, null, 'btn-ghost btn-sm')));
  return panel;
}

/** A sheet over the page (for «ذخیره» under a result). Resolves true once signed in. */
export function signInDialog(reason) {
  return new Promise(resolve => {
    const close = h('button', { type: 'button', class: 'btn btn-ghost btn-sm' }, 'بستن');
    const dlg = h('dialog', { class: 'sheet signin-sheet', 'aria-label': 'ورود به جادو' },
      h('header', {}, h('h2', {}, 'ورود به جادو'), close), signInPanel({ intro: reason, onDone: () => dlg.close() }));
    close.onclick = () => dlg.close();
    dlg.addEventListener('close', () => { dlg.remove(); resolve(!!user()); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

/* ── Saving a result ── */
/** The text of a result as the reader saw it, without the caption, rank news and buttons. */
function resultText(result) {
  return [...result.children].filter(n => !n.matches('[data-skip], .result-actions'))
    .map(n => (n.innerText || n.textContent || '').trim()).filter(Boolean).join('\n').slice(0, 4000);
}
export function saveButton(t, result) {
  if (!ready()) return null;
  const b = kit.button('ذخیره در فال‌های من', async () => {
    const text = resultText(result); // read it now: signing in may redraw the page
    if (!user() && !(await signInDialog('برای نگه داشتن این فال وارد شو. فال‌هایت روی هر دستگاهی که وارد شوی دیده می‌شوند.'))) return;
    busy(b, true);
    try {
      await api('/me/saved', { method: 'POST', body: { tool: t.id, title: t.title, text } });
      b.replaceChildren(kit.icon('check', 17), 'ذخیره شد');
      kit.notify('در «فال‌های من» ذخیره شد.');
    } catch (e) { kit.notify(e.message); b.disabled = false; }
    b.removeAttribute('aria-busy');
  }, 'bookmark', 'btn-ghost btn-sm');
  return b;
}

/* ── «حساب من» ── */
const dateFa = iso => { try { return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso)); } catch { return ''; } };

function personalReading(u) {
  const birth = u.birth || '';
  const d = dailyReading(`me:${u.name}:${birth}:${todayKey()}`);
  return h('section', { class: 'stage daily-panel personal' },
    h('p', { class: 'eyebrow' }, 'فال شخصی امروز · ', todayLabel()),
    h('h2', {}, d.msg),
    h('div', { class: 'facts' }, [['عدد شانس', fa(d.number)], ['رنگ امروز', [h('i', { class: 'swatch', style: `background:${d.color[1]}` }), d.color[0]]], ['ساعت خوب', d.hour]]
      .map(([k, v]) => h('div', { class: 'fact' }, h('b', {}, k), h('span', {}, v)))),
    [['عشق و دوستی', d.love, 'heart'], ['کارهای امروز', d.work, 'sun'], ['وقتی برای خودت', d.health, 'moon']]
      .map(([title, text, sym]) => h('div', { class: 'reflection' }, kit.icon(sym, 24), h('div', {}, h('h3', {}, title), h('p', {}, text)))),
    h('p', { class: 'fine' }, birth ? 'این فال از نام و تاریخ تولدت ساخته می‌شود و هر روز عوض می‌شود. فقط برای سرگرمی.'
      : 'تاریخ تولدت را در «تنظیمات حساب» بنویس تا فالت شخصی‌تر شود. این فال هر روز عوض می‌شود و فقط برای سرگرمی است.'));
}

function savedList() {
  const list = h('div', { class: 'saved-list' }, h('p', { class: 'fine', role: 'status' }, 'در حال آوردن فال‌هایت…'));
  api('/me/saved').then(items => {
    if (!items.length) {
      list.replaceChildren(h('div', { class: 'zero' }, kit.icon('bookmark', 36), h('h2', {}, 'هنوز فالی ذخیره نکرده‌ای.'),
        h('p', {}, 'زیر هر نتیجه، «ذخیره در فال‌های من» را بزن تا اینجا بماند.'), h('a', { class: 'btn btn-ghost btn-sm', href: '#all' }, 'همه فال‌ها')));
      return;
    }
    list.replaceChildren(...items.map(item => {
      const text = h('p', { class: 'saved-text' }, item.text);
      const more = h('button', { type: 'button', class: 'linkish' }, 'نمایش کامل');
      more.onclick = () => { const open = text.classList.toggle('open'); more.textContent = open ? 'بستن' : 'نمایش کامل'; };
      const del = kit.button('پاک کردن این فال', async () => {
        busy(del, true);
        try { await api('/me/saved/' + item.id, { method: 'DELETE' }); row.remove(); kit.notify('فال پاک شد.'); if (!list.children.length) list.replaceWith(savedList()); }
        catch (e) { kit.notify(e.message); busy(del, false); }
      }, null, 'btn-ghost btn-sm');
      const story = kit.button('ذخیره برای استوری', () => shareCard({ title: item.title, lines: item.text.split('\n').slice(0, 10) }).catch(() => kit.notify('تصویر ساخته نشد. دوباره امتحان کن.')), 'save', 'btn-ghost btn-sm');
      const row = h('article', { class: 'saved-item' },
        h('header', {}, h('a', { href: '#' + item.tool }, item.title), h('time', { datetime: item.created }, dateFa(item.created))),
        text, item.text.length > 260 || item.text.split('\n').length > 5 ? more : null,
        h('div', { class: 'btn-row' }, story, del));
      return row;
    }));
  }).catch(e => list.replaceChildren(h('p', { class: 'error', role: 'alert' }, e.message)));
  return list;
}

function settings(u) {
  const out = h('div', { class: 'settings' });
  const row = (title, ...kids) => h('section', { class: 'setting' }, h('h3', {}, title), ...kids);
  const saveName = h('input', { class: 'input', value: u.name, maxlength: 40, autocomplete: 'nickname', 'aria-label': 'نام' });
  const nameErr = errorLine();
  const nameBtn = kit.button('ذخیره‌ی نام', async () => {
    busy(nameBtn, true); nameErr.textContent = '';
    try { setUser((await api('/me', { method: 'PATCH', body: { name: saveName.value } })).user); kit.notify('نامت ذخیره شد.'); kit.refresh(); }
    catch (e) { nameErr.textContent = e.message; }
    finally { busy(nameBtn, false); }
  }, null, 'btn-ghost btn-sm');
  if (u.birth) { const [y, m, d] = u.birth.split('-').map(Number); store.set('birth', { y, m, d }); }
  const birth = birthDateField('تاریخ تولد');
  birth.el.querySelector('small').textContent = 'تاریخ شمسی. در حسابت ذخیره می‌شود تا فال شخصی‌ات ساخته شود.';
  birth.el.querySelector(':scope > span').remove(); // the row's heading already says it
  const birthErr = errorLine();
  const birthBtn = kit.button('ذخیره‌ی تاریخ تولد', async () => {
    const v = birth.value();
    if (!v.date) { birthErr.textContent = 'این تاریخ در تقویم نیست. روز یا ماه را درست کن.'; return; }
    busy(birthBtn, true); birthErr.textContent = '';
    try { setUser((await api('/me', { method: 'PATCH', body: { birth: `${v.y}-${v.m}-${v.d}` } })).user); kit.notify('تاریخ تولدت ذخیره شد.'); kit.refresh(); }
    catch (e) { birthErr.textContent = e.message; }
    finally { busy(birthBtn, false); }
  }, null, 'btn-ghost btn-sm');
  out.append(row('نام', saveName, nameErr, h('div', { class: 'btn-row' }, nameBtn)), row('تاریخ تولد', birth.el, birthErr, h('div', { class: 'btn-row' }, birthBtn)));

  // Telegram
  const tgRow = row('تلگرام');
  if (u.telegram) tgRow.append(h('p', { class: 'ok-line' }, kit.icon('check', 17), 'تلگرام به این حساب وصل است. می‌توانی با آن وارد شوی.'));
  else if (info?.bot) {
    const open = kit.button('وصل کردن تلگرام', () => { open.replaceWith(telegramBox({ link: true, onDone: () => refreshUser().then(kit.refresh) })); }, 'send', 'btn-ghost btn-sm');
    tgRow.append(h('p', { class: 'fine' }, 'با وصل کردن تلگرام، بدون رمز هم وارد می‌شوی و اگر رمز را فراموش کنی، پیوند تغییر رمز در ربات می‌آید.'), open);
  } else tgRow.append(h('p', { class: 'fine' }, 'ورود با تلگرام به‌زودی راه می‌افتد.'));
  out.append(tgRow);

  // Email and password
  const mailRow = row('ایمیل و رمز');
  if (!u.email) {
    const email = h('input', { class: 'input', type: 'email', dir: 'ltr', autocomplete: 'email', 'aria-label': 'ایمیل' });
    const pass = h('input', { class: 'input', type: 'password', dir: 'ltr', autocomplete: 'new-password', minlength: 8, 'aria-label': 'رمز تازه' });
    const err = errorLine();
    const add = kit.button('افزودن ایمیل و رمز', async () => {
      busy(add, true); err.textContent = '';
      try { setUser((await api('/me/email', { method: 'POST', body: { email: email.value, password: pass.value } })).user); kit.notify('ایمیل و رمز به حسابت اضافه شد.'); kit.refresh(); }
      catch (e) { err.textContent = e.message; }
      finally { busy(add, false); }
    }, null, 'btn-ghost btn-sm');
    if (info && !info.passwords) mailRow.append(h('p', { class: 'fine' }, 'افزودن ایمیل و رمز وقتی باز می‌شود که نشانی امن (https) سایت روشن شود.'));
    else mailRow.append(h('p', { class: 'fine' }, 'اگر ایمیل و رمز اضافه کنی، بدون تلگرام هم می‌توانی وارد شوی.'),
      h('label', { class: 'field' }, h('span', {}, 'ایمیل'), email), h('label', { class: 'field' }, h('span', {}, 'رمز (دست‌کم ۸ حرف)'), pass), err, h('div', { class: 'btn-row' }, add));
  } else {
    mailRow.append(h('p', { dir: 'ltr', class: 'mail-line' }, u.email));
    if (!u.emailVerified) {
      const again = info?.mail ? kit.button('فرستادن دوباره‌ی پیوند تأیید', async () => {
        busy(again, true);
        try { await api('/me/verify-email', { method: 'POST' }); kit.notify('پیوند تأیید فرستاده شد. پوشه‌ی هرزنامه را هم ببین.'); }
        catch (e) { kit.notify(e.message); }
        finally { busy(again, false); }
      }, null, 'btn-ghost btn-sm') : null;
      mailRow.append(h('p', { class: 'fine' }, 'این ایمیل هنوز تأیید نشده است.' + (info?.mail ? ' پیوند تأیید را در ایمیلت باز کن.' : '')), again);
    }
    const cur = h('input', { class: 'input', type: 'password', dir: 'ltr', autocomplete: 'current-password', 'aria-label': 'رمز فعلی' });
    const next = h('input', { class: 'input', type: 'password', dir: 'ltr', autocomplete: 'new-password', minlength: 8, 'aria-label': 'رمز تازه' });
    const err = errorLine();
    const change = kit.button('عوض کردن رمز', async () => {
      busy(change, true); err.textContent = '';
      try { await api('/me/password', { method: 'POST', body: { current: cur.value, password: next.value } }); cur.value = next.value = ''; kit.notify('رمزت عوض شد.'); }
      catch (e) { err.textContent = e.message; }
      finally { busy(change, false); }
    }, null, 'btn-ghost btn-sm');
    mailRow.append(h('details', { class: 'about' }, h('summary', {}, 'عوض کردن رمز'),
      h('div', { class: 'form' }, u.hasPassword ? h('label', { class: 'field' }, h('span', {}, 'رمز فعلی'), cur) : null,
        h('label', { class: 'field' }, h('span', {}, 'رمز تازه (دست‌کم ۸ حرف)'), next), err, h('div', { class: 'btn-row' }, change))));
  }
  out.append(mailRow);

  // Leaving
  const leave = kit.button('خروج از حساب', async () => { await signOut(); kit.notify('از حساب خارج شدی. علاقه‌مندی‌های این دستگاه سر جایشان ماندند.'); kit.refresh(); }, 'logout', 'btn-ghost btn-sm');
  const leaveAll = kit.button('خروج از همه‌ی دستگاه‌ها', async () => { await signOut(true); kit.notify('از همه‌ی دستگاه‌ها خارج شدی.'); kit.refresh(); }, null, 'btn-ghost btn-sm');
  const erase = kit.button('پاک کردن حساب', () => {
    const yes = kit.button('حساب را پاک کن', async () => {
      busy(yes, true);
      try { await api('/me', { method: 'DELETE' }); await signOut(); dlg.close(); kit.notify('حسابت و فال‌های ذخیره‌شده‌اش پاک شدند.'); kit.refresh(); }
      catch (e) { kit.notify(e.message); busy(yes, false); }
    }, null, 'btn-danger');
    const dlg = h('dialog', { class: 'sheet erase', 'aria-label': 'پاک کردن حساب' },
      h('h2', {}, 'حساب جادو پاک شود؟'),
      h('p', {}, 'حساب، فال‌های ذخیره‌شده و علاقه‌مندی‌های همگام‌شده از سرور جادو پاک می‌شوند. این کار قابل بازگشت نیست. علاقه‌مندی‌های همین دستگاه سر جایشان می‌مانند.'),
      h('div', { class: 'btn-row' }, kit.button('انصراف', () => dlg.close(), null, 'btn-ghost'), yes));
    document.body.append(dlg); dlg.onclose = () => dlg.remove(); dlg.showModal();
  }, null, 'btn-ghost btn-sm danger-text');
  out.append(row('خروج', h('div', { class: 'btn-row' }, leave, leaveAll, erase)));
  return out;
}

export function accountPage() {
  const page = h('article', { class: 'wrap inner narrow account' }, kit.back());
  if (!API) {
    page.append(h('h1', {}, 'حساب من'), h('p', { class: 'lead' }, 'این نسخه‌ی آفلاین جادو است و حساب کاربری ندارد. برای ورود، سایت جادو را باز کن.'));
    return page;
  }
  const u = user();
  if (!u) {
    page.append(h('h1', {}, 'ورود به جادو'),
      h('div', { class: 'stage' }, signInPanel({ intro: 'با حساب جادو، فال‌هایت را نگه می‌داری، فال شخصی هر روز را می‌گیری و علاقه‌مندی‌ها و رتبه‌ات روی همه‌ی دستگاه‌ها یکی می‌شود.', onDone: () => kit.refresh() })),
      h('p', { class: 'fine center' }, 'همه‌ی فال‌ها بدون ورود هم کار می‌کنند.'));
    return page;
  }
  page.append(
    h('header', { class: 'tool-head' }, h('div', { class: 'thumb avatar', 'aria-hidden': 'true' }, [...u.name.trim()][0] || '؟'),
      h('div', {}, h('p', { class: 'eyebrow' }, 'حساب من'), h('h1', {}, u.name),
        h('p', { class: 'lead' }, [u.telegram ? 'تلگرام' : null, u.email ? 'ایمیل' : null].filter(Boolean).join(' و ') + ' · عضو از ' + dateFa(u.created)))),
    personalReading(u),
    kit.progress(),
    u.admin ? h('a', { class: 'btn btn-ghost btn-sm admin-link', href: '#admin' }, kit.icon('chart', 18), 'پنل مدیریت') : null,
    h('section', { class: 'group' }, kit.heading('فال‌های من', 'bookmark'), savedList()),
    h('section', { class: 'group' }, kit.heading('تنظیمات حساب', 'user'), settings(u)));
  return page;
}

/* ── Links from emails and the bot ── */
export function resetPage(token) {
  const pass = h('input', { class: 'input', type: 'password', dir: 'ltr', autocomplete: 'new-password', minlength: 8 });
  const err = errorLine();
  const go = h('button', { class: 'btn btn-wide', type: 'submit' }, 'گذاشتن رمز تازه');
  const form = h('form', { class: 'form stage' }, h('label', { class: 'field' }, h('span', {}, 'رمز تازه'), pass, h('small', {}, 'دست‌کم ۸ حرف. بعد از این کار، از همه‌ی دستگاه‌های دیگر خارج می‌شوی.')), err, go);
  form.onsubmit = async e => {
    e.preventDefault();
    if (pass.value.length < 8) { err.textContent = 'رمز باید دست‌کم ۸ حرف باشد.'; return; }
    busy(go, true); err.textContent = '';
    try {
      const r = await api('/auth/reset', { method: 'POST', body: { token, password: pass.value } });
      store.set('token', r.token); store.set('synced', null); setUser(r.user);
      kit.notify('رمز تازه گذاشته شد و وارد شدی.');
      location.replace('#me');
    } catch (x) { err.textContent = x.message; }
    finally { busy(go, false); }
  };
  return h('article', { class: 'wrap inner narrow' }, kit.back(), h('h1', {}, 'رمز تازه'), form);
}

export function verifyPage(token) {
  const status = h('p', { class: 'lead', role: 'status' }, 'در حال تأیید ایمیل…');
  api('/auth/verify', { method: 'POST', body: { token } })
    .then(() => { status.textContent = 'ایمیلت تأیید شد. حالا اگر رمز را فراموش کنی، پیوند تغییر رمز به همین ایمیل می‌آید.'; if (user()) refreshUser(); })
    .catch(e => { status.textContent = e.message; status.classList.add('error'); });
  return h('article', { class: 'wrap inner narrow' }, kit.back(), h('h1', {}, 'تأیید ایمیل'), status,
    h('div', { class: 'btn-row' }, h('a', { class: 'btn btn-sm', href: '#me' }, 'رفتن به حساب من')));
}
