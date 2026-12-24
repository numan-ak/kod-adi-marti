// node build.mjs       web sürümü: küçük index.html, varlıklar assets ve ses klasörlerinden iner
// node build.mjs tek   her şeyi içinde taşıyan tek dosya: tek/index.html, çift tıklayınca açılır
import { build } from 'esbuild'; import fs from 'fs'; import { createHash } from 'crypto';
const tek = process.argv[2] === 'tek';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: !process.env.DEV, format: 'esm', write: false, target: 'es2022', loader: { '.json': 'json' }, legalComments: 'none' });
const F = [['sofia-sans-extra-condensed', 'Sofia Sans Extra Condensed Variable'], ['sofia-sans', 'Sofia Sans Variable']], R = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122', 'latin-ext': 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1EFF' };
const css = F.flatMap(([p, n]) => Object.keys(R).map(k => `@font-face{font-family:'${n}';font-weight:1 1000;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource-variable/${p}/files/${p}-${k}-wght-normal.woff2`).toString('base64')}) format('woff2');unicode-range:${R[k]}}`)).join('\n');
// kimlik, dosya. ses/konusma/tr ve en içine konan mp3'ler telsiz konuşmalarını seslendirir
const L = (d, p, u) => fs.existsSync(d) ? fs.readdirSync(d).filter(f => u.test(f)).map(f => [p + f.replace(/\.\w+$/, ''), d + '/' + f]) : [], S = /\.(mp3|m4a|wav)$/, W = /\.webp$/;
const A = [...['eminonu', 'life', 'insan', 'kedi'].map(k => ['pk-' + k, `assets/${k}.bin`]), ...L('assets/tex', 'tx-', W), ...(tek ? [] : L('assets/tex/k', 'tk-', W)), ...L('ses/muzik', 'sn-', S), ...L('ses/efekt', 'sn-', S), ...L('ses/konusma/tr', 'sn-k-tr-', S), ...L('ses/konusma/en', 'sn-k-en-', S)];
const url = f => f + '?' + createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8);
const assets = tek ? A.map(([id, f]) => `<script type="text/plain" id="${id}">${fs.readFileSync(f).toString('base64')}</script>`).join('\n') : `<script>window.VERI=${JSON.stringify(Object.fromEntries(A.map(([id, f]) => [id, [url(f), fs.statSync(f).size]])))}</script>`;
const on = tek ? '' : A.slice(0, 4).map(([, f]) => `<link rel="preload" as="fetch" crossorigin href="${url(f)}">`).join('');
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), out = tek ? 'tek/index.html' : 'index.html'; if (tek) fs.mkdirSync('tek', { recursive: true });
fs.writeFileSync(out, fs.readFileSync('src/index.html', 'utf8').replace('<!--ONCE-->', () => on).replace('/*FONTS*/', () => css).replace('<!--ASSETS-->', () => assets).replace('/*APP*/', () => js)); console.log(out, (fs.statSync(out).size / 1024 | 0) + ' KB');
