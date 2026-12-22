// Talks to Jadoo's server: anonymous visit counts, sign-in and saved fortunes.
// Every tool works without it; when the server is out of reach these calls fail quietly.
import { store } from './core.js';

const MAIN = 'https://jadoo.tryasp.net';
/** The same site serves the API; the GitHub Pages copy uses the main site's; the offline file has none. */
export const API = !/^https?:$/.test(location.protocol) ? null
  : location.hostname.endsWith('github.io') ? MAIN + '/api' : location.origin + '/api';

export const OFFLINE = 'سرور جادو الان در دسترس نیست. فال‌ها کار می‌کنند؛ کمی بعد دوباره امتحان کن.';
export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export async function api(path, { method = 'GET', body, timeout = 25000 } = {}) {
  if (!API) throw new ApiError('در نسخه‌ی آفلاین جادو حساب کاربری نیست.', 0);
  const token = store.get('token');
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), timeout);
  let res;
  try {
    res = await fetch(API + path, {
      method, signal: stop.signal,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch { throw new ApiError(OFFLINE, 0); }
  finally { clearTimeout(timer); }
  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch { /* no body */ }
  if (!res.ok) throw new ApiError(data?.error || (res.status >= 500 ? OFFLINE : 'کار انجام نشد. دوباره امتحان کن.'), res.status);
  return data;
}

let probe = null;
/** The server's { bot, mail }, asked once per page load (again only when retry is set). Rejects while the server is out of reach. */
export function serverInfo(retry = false) {
  if (!probe || retry) {
    probe = api('/info', { timeout: 30000 });
    probe.catch(() => { /* callers handle it */ });
  }
  return probe;
}

/** Where this visit came from, in a few broad groups. Only the first page of a visit carries it. */
function source() {
  if (/[?&]src=bot\b/.test(location.search)) return 'bot';
  let host = '';
  try { host = new URL(document.referrer).hostname; } catch { /* no referrer */ }
  if (!host || host === location.hostname) return 'direct';
  if (/(^|\.)google\./.test(host)) return 'google';
  if (/(^|\.)(bing|yahoo|duckduckgo|yandex)\./.test(host)) return 'search';
  if (/(^|\.)t\.me$|telegram/.test(host)) return 'telegram';
  if (/instagram\./.test(host)) return 'instagram';
  return 'other';
}

let landed = false, alive = null, queue = [];
const beacon = hit => { try { navigator.sendBeacon(API + '/hit', new Blob([JSON.stringify(hit)], { type: 'text/plain' })); } catch { /* counting is optional */ } };
/** Counts a page view ('v') or a finished fortune ('r'). No cookies, nothing typed into the tools.
 *  Hits wait for the first server check, so a server that is down gets no stream of failing requests. */
export function track(path, kind = 'v') {
  if (!API || !navigator.sendBeacon) return;
  let s = 'internal';
  if (kind === 'v' && !landed) { landed = true; s = source(); }
  const hit = { p: path, k: kind, s, d: matchMedia('(pointer: coarse)').matches ? 'm' : 'd' };
  if (alive === true) return beacon(hit);
  if (alive === false) return;
  queue.push(hit);
  if (queue.length > 1) return;
  // A sleeping free-plan server can take a few seconds to answer; a reader who leaves first is still counted.
  const flush = ok => { alive ??= ok; if (ok) queue.forEach(beacon); queue = []; removeEventListener('pagehide', leave); };
  const leave = () => flush(true);
  addEventListener('pagehide', leave);
  serverInfo().then(() => flush(true), () => flush(false));
}
