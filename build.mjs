// Tek dosyalık index.html üretir: node build.mjs
import { build } from 'esbuild'; import fs from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: !process.env.DEV, format: 'esm', write: false, target: 'es2022', loader: { '.json': 'json' }, legalComments: 'none' });
const F = [['sofia-sans-extra-condensed', 'Sofia Sans Extra Condensed Variable'], ['sofia-sans', 'Sofia Sans Variable']], R = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122', 'latin-ext': 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1EFF' };
const css = F.flatMap(([p, n]) => Object.keys(R).map(k => `@font-face{font-family:'${n}';font-weight:1 1000;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource-variable/${p}/files/${p}-${k}-wght-normal.woff2`).toString('base64')}) format('woff2');unicode-range:${R[k]}}`)).join('\n');
const b64 = (id, f) => `<script type="text/plain" id="${id}">${fs.readFileSync(f).toString('base64')}</script>`;
// ses/muzik ve ses/efekt; ses/konusma/tr ve en içine konan mp3'ler telsiz konuşmalarını seslendirir
function sesler() { const L = (d, p) => fs.existsSync(d) ? fs.readdirSync(d).filter(f => /\.(mp3|m4a|wav)$/.test(f)).map(f => b64('sn-' + p + f.replace(/\.\w+$/, ''), d + '/' + f)) : []; return [...L('ses/muzik', ''), ...L('ses/efekt', ''), ...L('ses/konusma/tr', 'k-tr-'), ...L('ses/konusma/en', 'k-en-')]; }
const assets = [b64('pk-eminonu', 'assets/eminonu.bin'), b64('pk-life', 'assets/life.bin'), b64('pk-insan', 'assets/insan.bin'), b64('pk-kedi', 'assets/kedi.bin'), ...fs.readdirSync('assets/tex').filter(f => f.endsWith('.webp')).map(f => b64('tx-' + f.slice(0, -5), 'assets/tex/' + f)), ...sesler()].join('\n');
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
fs.writeFileSync('index.html', fs.readFileSync('src/index.html', 'utf8').replace('/*FONTS*/', () => css).replace('<!--ASSETS-->', () => assets).replace('/*APP*/', () => js)); console.log('index.html', (fs.statSync('index.html').size / 1024 | 0) + ' KB');
