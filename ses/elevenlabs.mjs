// ElevenLabs ile seslendirme. Anahtar bu dosyaya yazılmaz, ortam değişkeninden okunur.
//   Windows PowerShell:  $env:ELEVENLABS_API_KEY="..."; node ses/elevenlabs.mjs
//   Sonra:               npm run build
// Var olan dosyalar atlanır; yeniden üretmek için o mp3'ü sil. Yalnız konuşma: --konusma  Yalnız efekt: --efekt
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const D = path.dirname(fileURLToPath(import.meta.url)), KEY = process.env.ELEVENLABS_API_KEY; if (!KEY) { console.error('ELEVENLABS_API_KEY yok'); process.exit(1); }
// Ses kitaplığından beğendiğin seslerin kimliğini (Voice ID) buraya yaz
const SES = {
  sen: '',   // Martı: 30'larında, kuru, yorgun, alaycı
  jon: '',   // Jonathan: 60'larında, tok, ağır, babacan ama tehditkâr
  nuri: '',  // Simitçi Nuri: 55, İstanbul esnafı, sıcak, kısık sesli
  kanca: '', // Kanca: kalın, hırıltılı, kabadayı
  poy: '', // Poyraz: genç, sert, içi kırık
  genc: ''   // Yavru: ince, çocuk tonunda, meraklı
};
const AYAR = { sen: .5, jon: .45, nuri: .4, kanca: .4, genc: .5, poy: .45 };
// ses/efekt içindeki kayıtların yerine geçer (dosya adı, tarif, süre)
const EFEKT = [
  ['tabanca', 'Small suppressed .22 pistol, single dry shot, close, outdoor, no music', 1], ['seri', 'Compact 9mm submachine gun, one single shot, punchy, close, outdoor', .6], ['roket', 'Shoulder rocket launcher firing, heavy whoosh with low thump, outdoor city square', 2],
  ['patlama', 'Medium grenade explosion in a stone city square, debris falling, distant echo', 2.6], ['marti1', 'Seagull long call over a harbour, natural recording, one bird', 2.5], ['marti2', 'Single angry seagull squawk, close', .9], ['marti3', 'Seagull short pained cry, close', .8],
  ['kanat1', 'One large bird wing flap, close, soft feathers and air', .5], ['karga', 'One hooded crow caw, close, outdoor', .7], ['tis1', 'Street cat aggressive hiss, close', 1], ['vapur', 'Istanbul ferry horn, deep, long, across the water', 3], ['doldur1', 'Small pistol magazine reload, crisp metal clicks', .8]
];
const post = async (url, body, out) => { if (fs.existsSync(out)) return; const r = await fetch('https://api.elevenlabs.io/v1/' + url, { method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) { console.error(path.basename(out), r.status, (await r.text()).slice(0, 200)); if (r.status === 401) process.exit(1); return; } fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(await r.arrayBuffer())); console.log('tamam', path.relative(D, out)); };
const only = process.argv[2];
if (only !== '--efekt') for (const q of JSON.parse(fs.readFileSync(path.join(D, 'replikler.json'), 'utf8'))) for (const dil of ['tr', 'en']) { const v = SES[q.kim]; if (!v) { console.log('ses kimliği boş, atlandı:', q.kim); continue; } await post(`text-to-speech/${v}?output_format=mp3_44100_64`, { text: q[dil], model_id: 'eleven_multilingual_v2', voice_settings: { stability: AYAR[q.kim], similarity_boost: .8, style: .35 } }, path.join(D, 'konusma', dil, q.id + '.mp3')); }
if (only !== '--konusma') { const yedek = path.join(D, 'efekt-kayit'); fs.mkdirSync(yedek, { recursive: true }); for (const [ad, text, duration_seconds] of EFEKT) { const f = path.join(D, 'efekt', ad + '.mp3'), y = path.join(yedek, ad + '.mp3'); if (fs.existsSync(y)) continue; const t = path.join(D, 'efekt', ad + '.yeni'); await post('sound-generation', { text, duration_seconds: Math.max(.5, duration_seconds), prompt_influence: .5 }, t); if (fs.existsSync(t)) { if (fs.existsSync(f)) fs.renameSync(f, y); else fs.writeFileSync(y, ''); fs.renameSync(t, f); } } }
