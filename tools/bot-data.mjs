// Writes server/Data/bot-data.json: the lists the Telegram bot needs, taken from the site's own modules,
// so the bot and the site never drift apart. Run: node tools/bot-data.mjs   (Node 22 or newer)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = file => import(new URL('../' + file, import.meta.url));
// The modules only touch the page inside their functions, so they import cleanly here.
globalThis.matchMedia ??= () => ({ matches: false });

const { JMONTHS, SIGNS } = await load('js/core.js');
const { TAROT } = await load('js/data/tarot.js');
const { LOVE, WORK, HEALTH, MSG, COLORS, HOURS } = await load('js/data/daily.js');
const { HAFEZ_THEMES, HAFEZ_OTHER, MONTH_TRAITS } = await load('js/tools/iran.js');
const { COOKIES } = await load('js/tools/east.js');
const { ORB, SECRET } = await load('js/tools/decide.js');

const data = {
  hafezThemes: HAFEZ_THEMES, hafezOther: HAFEZ_OTHER,
  divan: JSON.parse(fs.readFileSync(path.join(root, 'js/data/hafez.json'), 'utf8')),
  tarot: TAROT, cookies: COOKIES, orb: ORB, orbSecret: SECRET,
  daily: { love: LOVE, work: WORK, health: HEALTH, msg: MSG, colors: COLORS, hours: HOURS },
  months: JMONTHS, signs: SIGNS.map(s => s.fa), monthTraits: MONTH_TRAITS,
};
for (const [k, v] of Object.entries(data)) if (!v || (Array.isArray(v) && !v.length)) throw new Error('bot data is missing ' + k);

const out = path.join(root, 'server', 'Data', 'bot-data.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(data));
console.log(`${path.relative(root, out)}: ${(fs.statSync(out).size / 1024).toFixed(0)} KB, ${data.divan.length} ghazals, ${data.tarot.length} cards`);
