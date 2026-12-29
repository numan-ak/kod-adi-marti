// node build.mjs       web sürümü: küçük index.html, varlıklar assets ve ses klasörlerinden iner
// node build.mjs tek   her şeyi içinde taşıyan tek dosya: tek/index.html, çift tıklayınca açılır
import { build } from 'esbuild'; import fs from 'fs'; import { createHash } from 'crypto';
const tek = process.argv[2] === 'tek';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: !process.env.DEV, format: 'esm', write: false, target: 'es2022', loader: { '.json': 'json' }, legalComments: 'none' });
const F = [['sofia-sans-extra-condensed', 'Sofia Sans Extra Condensed Variable'], ['sofia-sans', 'Sofia Sans Variable']], R = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122', 'latin-ext': 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1EFF' };
const css = F.flatMap(([p, n]) => Object.keys(R).map(k => `@font-face{font-family:'${n}';font-weight:1 1000;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource-variable/${p}/files/${p}-${k}-wght-normal.woff2`).toString('base64')}) format('woff2');unicode-range:${R[k]}}`)).join('\n');
// kimlik, dosya. ses/konusma/tr içine konan mp3'ler konuşmaları seslendirir (iki dilde de ses Türkçe)
const L = (d, p, u) => fs.existsSync(d) ? fs.readdirSync(d).filter(f => u.test(f)).map(f => [p + f.replace(/\.\w+$/, ''), d + '/' + f]) : [], S = /\.(mp3|m4a|wav)$/, W = /\.webp$/;
const A = [...['eminonu', 'life', 'insan', 'kedi'].map(k => ['pk-' + k, `assets/${k}.bin`]), ...L('assets/tex', 'tx-', W), ...(tek ? [] : L('assets/tex/k', 'tk-', W)), ...L('ses/muzik', 'sn-', S), ...L('ses/efekt', 'sn-', S), ...L('ses/konusma/tr', 'sn-k-tr-', S)];
const url = f => f + '?' + createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8);
const assets = tek ? A.map(([id, f]) => `<script type="text/plain" id="${id}">${fs.readFileSync(f).toString('base64')}</script>`).join('\n') : `<script>window.VERI=${JSON.stringify(Object.fromEntries(A.map(([id, f]) => [id, [url(f), fs.statSync(f).size]])))}</script>`;
const on = tek ? '' : A.slice(0, 4).map(([, f]) => `<link rel="preload" as="fetch" crossorigin href="${url(f)}">`).join('');
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), out = tek ? 'tek/index.html' : 'index.html'; if (tek) fs.mkdirSync('tek', { recursive: true });
const html = fs.readFileSync('src/index.html', 'utf8').replace('<!--ONCE-->', () => on).replace('/*FONTS*/', () => css).replace('<!--ASSETS-->', () => assets).replace('/*APP*/', () => js); fs.writeFileSync(out, html);
// en/index.html: aynı oyun, İngilizce başlık ve paylaşım görseliyle. Dosyaları bir üst klasörden alır
if (!tek) {
  let e = html; const D = (a, b) => { if (!e.includes(a)) throw Error('en: ' + a); e = e.replaceAll(a, () => b); }, K = 'https://numanak.com/kod-adi-marti/';
  D('<html lang="tr">', '<html lang="en">'); D("<title>Kod Adı Martı · İstanbul'da geçen 3B ajan oyunu | Numan AK</title>", '<title>Code Name Gull · a 3D spy game set in Istanbul | Numan AK</title>\n<script>window.EN=1</script>');
  D("Kod Adı Martı: İstanbul'da geçen, tarayıcıda çalışan 3B ajan oyunu.", 'Code Name Gull: a 3D spy game set in Istanbul that runs in your browser.');
  D(`rel="canonical" href="${K}"`, `rel="canonical" href="${K}en/"`); D(`og:url" content="${K}"`, `og:url" content="${K}en/"><meta property="og:locale" content="en_US"><meta property="og:image:alt" content="A seagull in sunglasses on a mooring bollard in Istanbul. Title: Code Name Gull.`+'"');
  D("Kod Adı Martı · İstanbul'da geçen 3B ajan oyunu", 'Code Name Gull · a 3D spy game set in Istanbul'); D("Teşkilatın son ajanı bir martı. Uç, siper al, Jonathan'ı bul. Tarayıcıda oynanır, kurulum yok.", "The Agency's last agent is a gull. Fly, take cover, find Jonathan. Turkish voices, English subtitles. Plays in the browser.");
  D(K + 'og.jpg', K + 'og-en.jpg'); D('apple-mobile-web-app-title" content="Martı"', 'apple-mobile-web-app-title" content="Gull"'); D('href="simge-180.png"', 'href="../simge-180.png"'); D('href="simge-192.png"', 'href="../simge-192.png"'); D('src="welcome.js"', 'src="../welcome.js"');
  D('href="assets/', 'href="../assets/'); D('["assets/', '["../assets/'); D('["ses/', '["../ses/');
  fs.mkdirSync('en', { recursive: true }); fs.writeFileSync('en/index.html', e);
  const m = JSON.parse(fs.readFileSync('manifest.webmanifest')); fs.writeFileSync('en/manifest.webmanifest', JSON.stringify({ ...m, name: 'Code Name Gull', short_name: 'Gull', id: '/kod-adi-marti/en/', lang: 'en', scope: '../', icons: m.icons.map(q => ({ ...q, src: '../' + q.src })) }));
}
console.log(out, (fs.statSync(out).size / 1024 | 0) + ' KB');
