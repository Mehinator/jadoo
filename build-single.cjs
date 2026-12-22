// Builds dist/jadoo.html: the whole site in one file that opens offline (double-click, or send it to someone).
// Run: node build-single.cjs
const fs = require('fs');
const path = require('path');
const root = __dirname;
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

// Dependencies come before the modules that import them.
const ORDER = [
  'js/core.js', 'js/data/daily.js', 'js/data/tarot.js', 'js/data/names.js', 'js/data/dreams.js', 'js/data/iching.js', 'js/data/runes.js',
  'js/tools/decide.js', 'js/tools/iran.js', 'js/tools/west.js', 'js/tools/east.js', 'js/tools/africa.js',
  'js/tools/love.js', 'js/tools/nordic.js', 'js/tools/birth.js', 'js/tools/magic.js', 'js/tools/tricks.js', 'js/tools/stories.js',
  'js/api.js', 'js/account.js', 'js/admin.js', 'js/app.js',
];
const varOf = p => 'M_' + p.replace(/^js\//, '').replace(/\.js$/, '').replace(/\W/g, '_');

// Each ES module becomes a function scope that returns its exports.
function wrap(file) {
  const names = [];
  let code = read(file);
  code = code.replace(/^import\s+(\{[\s\S]*?\}|\w+)\s+from\s+'([^']+)';/gm, (_, what, from) => {
    const dep = path.posix.join(path.posix.dirname(file), from);
    if (!ORDER.includes(dep)) throw new Error(`${file}: unknown import ${from}`);
    return what.startsWith('{') ? `const ${what.replace(/\s+/g, ' ')} = ${varOf(dep)};` : `const ${what} = ${varOf(dep)}.default;`;
  });
  code = code.replace(/^export default /m, () => { names.push('default: __default'); return 'const __default = '; });
  code = code.replace(/^export (async function|function|const|let|class) (\w+)/gm, (_, kind, n) => { names.push(n); return `${kind} ${n}`; });
  code = code.replace(/^export \{([^}]+)\};?$/gm, (_, list) => { names.push(...list.split(',').map(s => s.trim())); return ''; });
  if (/^\s*(import|export)\s/m.test(code)) throw new Error(`${file}: an import or export was not converted`);
  return `const ${varOf(file)} = (() => {\n${code}\nreturn { ${names.join(', ')} };\n})();`;
}

let js = ORDER.map(wrap).join('\n\n');
// The single file is already offline; it has no service worker to register.
if (!js.includes("'serviceWorker' in navigator &&")) throw new Error('service worker check not found');
js = js.replace("'serviceWorker' in navigator &&", 'false &&');
// The bundled page always carries its poems and can use a plain script.
js = js.replace("new URL('../data/hafez.json', import.meta.url)", "'js/data/hafez.json'");
const hafez = JSON.stringify(JSON.parse(read('js/data/hafez.json')));
for (const [what, text] of [['code', js], ['Hafez data', hafez]]) {
  if (/<\/script/i.test(text)) throw new Error(`${what} contains </script`);
}
const icon = 'data:image/svg+xml,' + encodeURIComponent(read('icon.svg').trim());
const mime = { '.webp': 'image/webp', '.woff2': 'font/woff2' };
const css = read('css/style.css').replace(/url\(\.\.\/assets\/([a-z0-9.-]+)\)/g, (_, file) => {
  const format = mime[path.extname(file)];
  if (!format) throw new Error('Unsupported asset: ' + file);
  const bytes = fs.readFileSync(path.join(root, 'assets', file));
  return 'url(data:' + format + ';base64,' + bytes.toString('base64') + ')';
});
const licenses = ['vazirmatn', 'amiri'].map(font => read('assets/OFL-' + font + '.txt')).join('\n');

let html = read('index.html').replace(/\r\n/g, '\n');
const swap = (from, to) => { if (!html.includes(from)) throw new Error(`index.html has no ${from}`); html = html.replace(from, () => to); };
swap('  <link rel="manifest" href="manifest.webmanifest">\n', '');
swap('href="icon.svg"', `href="${icon}"`);
swap('<link rel="stylesheet" href="css/style.css">', `<style>\n${css}\n</style>\n  <!--\n${licenses}\n  -->`);
const loader = html.match(/<script id="app-loader">[\s\S]*?<\/script>/);
if (!loader) throw new Error('Missing app loader');
swap(loader[0],
  `<script type="application/json" id="hafez-data">${hafez}</script>\n  <script>\n"use strict";\n{\n${js}\n}\n</script>`);

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'jadoo.html'), html);
console.log(`dist/jadoo.html: ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB, ${ORDER.length} modules`);

// Load a small, equally sized selection from the Divan and preserve file:// support.
const web = path.join(root, 'dist', 'web');
fs.mkdirSync(web, {recursive:true});
const files = ['./','index.html','icon.svg','manifest.json'];
const poems = JSON.parse(hafez);
const batchSize = 33;
const batchCount = Math.ceil(poems.length / batchSize);
for (let batch=0; batch<batchCount; batch++) {
  const part = poems.slice(batch * batchSize, (batch+1) * batchSize);
  const name = 'poems-' + batch + '.js';
  files.push(name);
  fs.writeFileSync(path.join(web,name),'(window.jadooPoems ||= {})[' + batch + '] = ' + JSON.stringify(part) + ';\n');
}
const fallback = [0,14,42,69,101,186,208,296,344,403].map(i=>poems[i]);
function readPoems() {
  const batch = Math.floor(rand(TOTAL_POEMS) / BATCH_SIZE);
  if (window.jadooPoems?.[batch]) return Promise.resolve(window.jadooPoems[batch]);
  return new Promise(resolve => {
    const script = document.createElement('script');
    const finish = () => {
      clearTimeout(timer);
      script.remove();
      resolve(window.jadooPoems?.[batch] || FALLBACK_POEMS);
    };
    const timer = setTimeout(finish, 5500);
    script.src = 'poems-' + batch + '.js';
    script.onload = script.onerror = finish;
    document.head.appendChild(script);
  });
}
const getter = readPoems.toString().replace('TOTAL_POEMS', poems.length)
  .replace('BATCH_SIZE', batchSize).replace('FALLBACK_POEMS', () => JSON.stringify(fallback));
const webCss = read('css/style.css').replace(/url\(\.\.\/assets\/([a-z0-9.-]+)\)/g, (_, file) => {
  files.push(file);
  const isImage = file.endsWith('.webp');
  const dir = path.join(root, 'assets', isImage ? 'web' : '');
  fs.copyFileSync(path.join(dir, file), path.join(web,file));
  if (!isImage) return 'url(' + file + ')';
  const thumbnail = fs.readFileSync(path.join(dir, file.replace('.webp','-preview.webp'))).toString('base64');
  const style = file === 'hero.webp' ? 'center/contain no-repeat ' : '';
  return 'url(' + file + '),'+style+'url(data:image/webp;base64,' + thumbnail + ')';
}) + '\n.top button:empty{visibility:hidden}';
const popular = [['hafez','فال حافظ'],['tarot','فال تاروت'],['love','فال عشق'],['coffee','فال قهوه'],['dreams','تعبیر خواب']];
const covers = popular.map(([id,label],i) =>
  '<div class="cover"><a href="#'+id+'"><span aria-hidden="true" class="art gallery" style="background-position:'+(i%3*50)+'% '+(i<3?0:100)+'%"></span><h3>'+label+'</h3></a></div>').join('');
const opening = [
  '<div class="home"><section class="hero"><div class="sky"></div><div class="orb-art"></div>',
  '<div class="wrap hero-in"><div class="intro"><h1>دنیای <em>فال و جادو</em></h1>',
  '<p>چشم‌هایت را ببند، نیت کن و فالت را بگیر.</p>',
  '<div class="hero-actions"><a class="btn" href="#daily">فال امروز من</a><a class="btn btn-ghost" href="#all">همه فال‌ها</a></div></div></div></section>',
  '<div class="wrap home-content"><section><div class="heading"><h2>فال‌های محبوب</h2><i></i><a href="#all">مشاهده همه</a></div>',
  '<div class="shelf">'+covers+'</div></section></div></div>'
].join('');
const online = html.replace(css, () => webCss)
  .replace(/(<main id="main" tabindex="-1">)[\s\S]*?<\/main>/, (_, tag)=>tag+opening+'</main>')
  .replace('<script type="application/json" id="hafez-data">'+hafez+'</script>', '')
  .replace(/let DIVAN = null;[^\n]*/, () => getter)
  .replace(/const inPage = document\.getElementById\('hafez-data'\);[^\n]*\n\s*DIVAN \|\|= [^\n]+/, 'const DIVAN = await readPoems();')
  .replace('false && location.protocol', "'serviceWorker' in navigator && location.protocol")
  .replace('</head>', '  <link rel="manifest" href="manifest.json">\n</head>')
  .replace('<style>', '<link rel="preload" as="image" href="hero.webp" fetchpriority="high">\n  <link rel="preload" as="image" href="gallery.webp">\n  <style>');
if (!online.includes('await readPoems()') || !online.includes('function readPoems()') || online.includes('id="hafez-data"')) throw new Error('Failed to build website');
fs.writeFileSync(path.join(web,'index.html'),online);
fs.copyFileSync(path.join(root,'icon.svg'),path.join(web,'icon.svg'));
fs.copyFileSync(path.join(root,'manifest.webmanifest'),path.join(web,'manifest.json'));
const sw = read('sw.js').replace(/const appFiles = \[[\s\S]*?\];/, 'const appFiles = ' + JSON.stringify(files) + ';')
  .replace("'jadoo-v2'", "'jadoo-web-v5'");
fs.writeFileSync(path.join(web,'sw.js'),sw);
console.log('dist/web/index.html:', Buffer.byteLength(online), 'bytes');
