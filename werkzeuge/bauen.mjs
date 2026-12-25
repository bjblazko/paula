// Baut die auslieferbaren Fassungen, ohne fremdes Werkzeug:
//   dist/wald-magasti.html   eine einzige Datei, startet auch per Doppelklick ohne Internet
//   dist/web/                dieselbe Datei als installierbare Web-App für einen Webspace
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname, DIST = join(ROOT, 'dist'), ENTRY = 'src/start.js', APP = 'assets/app';
const TYPES = { '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const page = read('index.html'), { imports } = JSON.parse(page.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
const dataUrl = (type, content) => `data:${type};base64,${Buffer.from(content).toString('base64')}`;

function resolve(name, from) {
  if (name.startsWith('.')) return normalize(join(dirname(from), name));
  const prefix = Object.keys(imports).find((key) => name === key || (key.endsWith('/') && name.startsWith(key)));
  return prefix ? normalize(imports[prefix] + name.slice(prefix.length)) : null;
}

// Module aus Daten-Adressen kennen keine Nachbardateien, darum bekommt jedes einen festen Namen.
function collect(path, modules = new Map()) {
  if (modules.has(path)) return modules;
  modules.set(path, null);
  const source = read(path).replace(/((?:^|[;}\n])\s*(?:import|export)\b[^'"();]*?\bfrom\s*|(?:^|\n)\s*import\s*)(['"])([^'"\n]+)\2/g, (whole, before, quote, name) => {
    const target = resolve(name, path);
    if (!target) throw new Error(`${path}: unbekanntes Modul ${name}`);
    collect(target, modules);
    return `${before}${quote}#${target}${quote}`;
  });
  return modules.set(path, source);
}

const filesIn = (folder) => readdirSync(join(ROOT, folder), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && TYPES[extname(f.name)]).map((f) => relative(ROOT, join(f.parentPath, f.name)));

function singleFile(licenses) {
  const modules = Object.fromEntries([...collect(ENTRY)].map(([path, source]) => [`#${path}`, dataUrl('text/javascript;charset=utf-8', source)]));
  const files = Object.fromEntries(filesIn('assets').filter((path) => !path.startsWith(APP)).map((path) => [path, dataUrl(TYPES[extname(path)], readFileSync(join(ROOT, path)))]));
  const swap = (html, pattern, text) => { if (!pattern.test(html)) throw new Error(`Nicht gefunden: ${pattern}`); return html.replace(pattern, () => text); };
  let html = swap(page, /<link rel="stylesheet"[^>]*>/, `<style>\n${read('style.css')}</style>`);
  html = swap(html, /<script type="importmap">[\s\S]*?<\/script>/, `<script type="text/plain" id="lizenzen">\n${licenses}</script>\n<script type="importmap">${JSON.stringify({ imports: modules })}</script>\n<script>globalThis.EINGEBETTET = ${JSON.stringify(files)};</script>`);
  return swap(html, /<script type="module" src="src\/start.js"><\/script>/, `<script type="module">import '#${ENTRY}';</script>`);
}

const MANIFEST = {
  name: 'Wald Magasti', short_name: 'Wald Magasti', start_url: './', scope: './', display: 'standalone', background_color: '#161718', theme_color: '#161718',
  icons: [192, 512].map((size) => ({ src: `symbol-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
};
const worker = (version) => `// Hält das Spiel auf dem Gerät, damit es ohne Internet startet. Eine neue Fassung bringt einen neuen Namen mit.
const CACHE = 'wald-magasti-${version}', FILES = ['./', 'manifest.webmanifest', 'symbol-192.png', 'symbol-512.png'];
addEventListener('install', (event) => event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES))));
addEventListener('activate', (event) => event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((name) => name.startsWith('wald-magasti-') && name !== CACHE).map((name) => caches.delete(name))))));
addEventListener('fetch', (event) => { if (event.request.method === 'GET') event.respondWith(caches.match(event.request, { ignoreSearch: true }).then((hit) => hit ?? fetch(event.request))); });
`;

const LIBRARIES = { 'three.js': 'node_modules/three', 'Rapier (@dimforge/rapier3d-compat)': 'node_modules/@dimforge/rapier3d-compat' };
const licenses = Object.entries(LIBRARIES).map(([name, folder]) => `${name} ${JSON.parse(read(`${folder}/package.json`)).version}\n${read(`${folder}/LICENSE`)}`).join('\n\n');
const html = singleFile(licenses), version = createHash('sha256').update(html).digest('hex').slice(0, 12), web = join(DIST, 'web');
rmSync(DIST, { recursive: true, force: true });
mkdirSync(web, { recursive: true });
writeFileSync(join(DIST, 'wald-magasti.html'), html);
writeFileSync(join(web, 'index.html'), html.replace('<link rel="icon" href="data:,">', '<link rel="icon" href="symbol-192.png">\n<link rel="apple-touch-icon" href="symbol-192.png">\n<link rel="manifest" href="manifest.webmanifest">\n<script>navigator.serviceWorker?.register(\'sw.js\');</script>'));
writeFileSync(join(web, 'manifest.webmanifest'), JSON.stringify(MANIFEST, null, 2));
writeFileSync(join(web, 'sw.js'), worker(version));
writeFileSync(join(web, 'LICENSES.txt'), licenses);
for (const size of [192, 512]) copyFileSync(join(ROOT, APP, `symbol-${size}.png`), join(web, `symbol-${size}.png`));
console.log(`Fassung ${version}: ${(html.length / 1e6).toFixed(1)} MB in einer Datei`);
