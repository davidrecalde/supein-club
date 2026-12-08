// Genera el press kit de supein.club en PDF (ja, es, en) y el ZIP de logotipos.
//   npm run press-kit            → public/press-kit/*.pdf + supein-club-logos.zip
//   npm run press-kit -- --png   → además, una PNG por página en scripts/press-kit/preview/ (para revisar)
// Cifras: src/data/press-kit.json · Textos: scripts/press-kit/texts.mjs
// Necesita Chrome y Playwright (global o local) y conexión para las fuentes de Google.
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { texts } from './texts.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const out = path.join(root, 'public/press-kit');
const kit = JSON.parse(readFileSync(path.join(root, 'src/data/press-kit.json'), 'utf8'));
const png = process.argv.includes('--png');

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }

const sharp = require('sharp');
/** Imagen reducida a JPEG (o PNG si tiene transparencia) en base64, para que los PDF pesen poco. */
async function data(file, width, keepAlpha = false) {
  const im = sharp(file).resize({ width, withoutEnlargement: true });
  const buf = keepAlpha ? await im.png({ palette: true }).toBuffer() : await im.flatten({ background: '#FAFAF8' }).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
  return `data:image/${keepAlpha ? 'png' : 'jpeg'};base64,${buf.toString('base64')}`;
}
const asset = (f) => path.join(here, 'assets', f);
const img = {
  logo: await data(asset('logo-color.png'), 1100, true),
  map: await data(asset('mapa-pc.webp'), 1500),
  travel: await data(asset('viajes-moviles.webp'), 1500),
  cre: await data(asset('cre-pc.webp'), 1500),
  david: await data(path.join(root, 'public/David-Recalde.webp'), 420),
};

const css = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: 'Noto Sans JP', system-ui, sans-serif; color: #1A1A1A; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.page { width: 210mm; height: 297mm; position: relative; overflow: hidden; page-break-after: always; padding: 20mm 18mm 22mm; background: #FAFAF8; }
.page:last-child { page-break-after: auto; }
h1, h2, h3 { margin: 0; }
h2 { font-family: 'Noto Serif JP', serif; font-weight: 700; color: #002147; font-size: 23pt; line-height: 1.25; }
h2::after { content: ''; display: block; width: 14mm; height: 1.2mm; background: #C8102E; margin-top: 5mm; }
h3 { font-size: 11.5pt; color: #002147; font-weight: 700; }
p { margin: 0; }
.lead { font-size: 11.5pt; line-height: 1.75; margin-top: 7mm; }
.lead + .lead { margin-top: 3mm; }
.eyebrow { font-size: 9pt; letter-spacing: .2em; color: #C8102E; font-weight: 700; text-transform: uppercase; }
.foot { position: absolute; left: 18mm; right: 18mm; bottom: 10mm; display: flex; justify-content: space-between; align-items: center; font-size: 8pt; color: #6b7280; border-top: .3mm solid #E8E8E6; padding-top: 3mm; }
.foot b { color: #002147; }
.dot { display: inline-block; width: 2mm; height: 2mm; border-radius: 50%; background: #C8102E; margin-right: 2mm; vertical-align: middle; }

/* Portada */
.cover { background: #002147; color: #fff; padding: 22mm 20mm; background-image: radial-gradient(circle, rgba(255,255,255,0.07) 1.1px, transparent 1.2px), radial-gradient(circle, rgba(200,16,46,0.14) 1.1px, transparent 1.2px); background-size: 7mm 7mm, 16mm 16mm; background-position: 0 0, 3.5mm 3.5mm; }
.cover .logo { width: 92mm; display: block; }
.cover .mid { position: absolute; left: 20mm; right: 20mm; top: 112mm; }
.cover h1 { font-family: 'Noto Serif JP', serif; font-size: 34pt; line-height: 1.25; font-weight: 700; margin-top: 7mm; }
.cover .sub { font-size: 13pt; color: rgba(255,255,255,.78); margin-top: 8mm; line-height: 1.6; }
.cover .bottom { position: absolute; left: 20mm; right: 20mm; bottom: 20mm; display: flex; justify-content: space-between; align-items: flex-end; font-size: 11pt; border-top: .3mm solid rgba(255,255,255,.25); padding-top: 6mm; }
.cover .bottom b { font-size: 14pt; }
.cover .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 2.2mm; background: #C8102E; }

/* Quiénes somos */
.hubs { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm 7mm; margin-top: 4mm; }
.hub { border-top: .3mm solid #d9d9d6; padding-top: 2.6mm; }
.hub p { font-size: 9pt; line-height: 1.55; color: #4b5563; margin-top: 1mm; }
.figs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4mm; margin-top: 8mm; }
.fig { background: #002147; color: #fff; border-radius: 3mm; padding: 4mm 4mm 3.5mm; }
.fig b { display: block; font-size: 19pt; line-height: 1.1; }
.fig span { font-size: 8.5pt; color: rgba(255,255,255,.75); }
.shot { width: 100%; border-radius: 3mm; display: block; margin-top: 7mm; }
.sec { margin-top: 8mm; }

/* Audiencia */
.band { background: #002147; color: #fff; border-radius: 4mm; padding: 7mm 7mm 6mm; margin-top: 7mm; display: grid; grid-template-columns: repeat(3, 1fr); gap: 6mm 6mm; }
.stat { border-top: .3mm solid rgba(255,255,255,.2); padding-top: 2.5mm; }
.stat b { display: block; font-size: 21pt; line-height: 1.1; font-variant-numeric: tabular-nums; }
.stat span { display: block; font-size: 8.5pt; color: rgba(255,255,255,.75); line-height: 1.45; margin-top: 1.5mm; }
ul.list { list-style: none; padding: 0; margin: 3mm 0 0; }
ul.list li { position: relative; padding-left: 5mm; font-size: 10.5pt; line-height: 1.65; margin-top: 1.6mm; }
ul.list li::before { content: ''; position: absolute; left: 0; top: 2.6mm; width: 1.8mm; height: 1.8mm; border-radius: 50%; background: #C8102E; }
.note { font-size: 10pt; line-height: 1.6; margin-top: 3mm; }
.source { font-size: 8pt; color: #6b7280; line-height: 1.5; margin-top: 3mm; }

/* Formatos */
.cards { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; margin-top: 7mm; }
.card { background: #fff; border: .3mm solid #E8E8E6; border-radius: 3mm; padding: 4mm 4.5mm; }
.card h3 { font-size: 11pt; }
.card h3 i { display: inline-block; width: 2mm; height: 2mm; border-radius: 50%; background: #C8102E; margin-right: 2mm; vertical-align: middle; }
.card p { font-size: 9pt; line-height: 1.6; color: #4b5563; margin-top: 1.5mm; }
.pricing { font-size: 10pt; font-weight: 700; color: #002147; margin-top: 4mm; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 7mm; margin-top: 8mm; }
.collab { border-top: .3mm solid #d9d9d6; padding-top: 2.4mm; margin-top: 2.6mm; }
.collab b { display: block; font-size: 9.5pt; color: #002147; line-height: 1.45; }
.collab span { font-size: 8.8pt; color: #4b5563; line-height: 1.5; }
.two ul.list li { font-size: 9.2pt; line-height: 1.6; }

/* Equipo y contacto */
.logouse { display: grid; grid-template-columns: 62mm 1fr; gap: 7mm; align-items: center; margin-top: 10mm; }
.logobox { background: #002147; border-radius: 3mm; height: 34mm; display: flex; align-items: center; justify-content: center; }
.logobox img { width: 44mm; }
.person { display: flex; gap: 7mm; margin-top: 7mm; align-items: flex-start; }
.person img { width: 34mm; height: 34mm; border-radius: 50%; object-fit: cover; flex: none; }
.person .name { font-size: 13pt; font-weight: 700; color: #002147; }
.person .role { font-size: 9.5pt; color: #C8102E; font-weight: 700; margin-top: 1mm; }
.person .bio { font-size: 10pt; line-height: 1.7; margin-top: 3mm; }
.contact { background: #002147; color: #fff; border-radius: 4mm; padding: 8mm; margin-top: 10mm; }
.contact h3 { color: #fff; font-family: 'Noto Serif JP', serif; font-size: 16pt; }
.contact p { font-size: 10pt; line-height: 1.7; color: rgba(255,255,255,.82); margin-top: 3mm; }
.contact dl { display: grid; grid-template-columns: auto 1fr; gap: 2.4mm 6mm; margin: 6mm 0 0; font-size: 11pt; }
.contact dt { color: rgba(255,255,255,.6); font-size: 9pt; padding-top: .8mm; }
.contact dd { margin: 0; font-weight: 700; }
`;

const foot = (t, i) => `<div class="foot"><span><span class="dot"></span><b>supein.club</b> · ${t.kit} 2026</span><span>${String(i).padStart(2, '0')} / 05</span></div>`;

function html(lang) {
  const t = texts(lang, kit);
  const a = t.about, au = t.audience, f = t.formats, tm = t.team;
  return `<!doctype html><html lang="${t.htmlLang}"><head><meta charset="utf-8"><title>${t.docTitle}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&family=Noto+Serif+JP:wght@700&display=block" rel="stylesheet">
<style>${css}</style></head><body>

<section class="page cover">
  <img class="logo" src="${img.logo}" alt="supein.club">
  <div class="mid">
    <p class="eyebrow">${t.cover.eyebrow}</p>
    <h1>${t.cover.title}</h1>
    <p class="sub">${t.cover.subtitle}</p>
  </div>
  <div class="bottom"><b>supein.club</b><span>${t.cover.meta}</span></div>
  <div class="bar"></div>
</section>

<section class="page">
  <h2>${a.title}</h2>
  ${a.body.map((b) => `<p class="lead">${b}</p>`).join('')}
  <div class="figs">${a.figures.map(([v, l]) => `<div class="fig"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
  <div class="sec"><p class="eyebrow">${a.hubsTitle}</p>
  <div class="hubs">${a.hubs.map(([h, d]) => `<div class="hub"><h3>${h}</h3><p>${d}</p></div>`).join('')}</div></div>
  <img class="shot" src="${img.map}" alt="${a.imageAlt}" style="height:62mm;object-fit:cover;object-position:top">
  ${foot(t, 2)}
</section>

<section class="page">
  <h2>${au.title}</h2>
  <div class="band">${au.stats.map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
  <div class="sec"><p class="eyebrow">${au.profileTitle}</p>
  <ul class="list">${au.profile.map((x) => `<li>${x}</li>`).join('')}</ul>
  <p class="note">${au.channels}</p></div>
  <img class="shot" src="${img.travel}" alt="${au.imageAlt}" style="height:78mm;object-fit:cover">
  <p class="source">${au.source}</p>
  ${foot(t, 3)}
</section>

<section class="page">
  <h2>${f.title}</h2>
  <div class="cards">${f.items.map(([h, d]) => `<div class="card"><h3><i></i>${h}</h3><p>${d}</p></div>`).join('')}</div>
  <p class="pricing">${f.pricing}</p>
  <div class="two">
    <div><p class="eyebrow">${f.policyTitle}</p><ul class="list">${f.policy.map((x) => `<li>${x}</li>`).join('')}</ul></div>
    <div><p class="eyebrow">${f.collabTitle}</p>${f.collabs.map(([h, d]) => `<div class="collab"><b>${h}</b><span>${d}</span></div>`).join('')}</div>
  </div>
  <img class="shot" src="${img.cre}" alt="${f.imageAlt}" style="height:66mm;object-fit:cover">
  ${foot(t, 4)}
</section>

<section class="page">
  <h2>${tm.title}</h2>
  <div class="person"><img src="${img.david}" alt="${tm.photoAlt}">
    <div><p class="name">${tm.name}</p><p class="role">${tm.role}</p><p class="bio">${tm.bio}</p></div></div>
  <p class="lead">${tm.noda}</p>
  <div class="contact"><h3>${tm.contactTitle}</h3><p>${tm.contactLead}</p>
    <dl>${tm.contact.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div>
  <div class="logouse"><div class="logobox"><img src="${img.logo}" alt="supein.club"></div>
    <div><p class="eyebrow">${tm.logoTitle}</p><p class="note">${tm.logo}</p></div></div>
  ${foot(t, 5)}
</section>
</body></html>`;
}

mkdirSync(out, { recursive: true });
const browser = await playwright.chromium.launch({ channel: 'chrome' });
for (const lang of ['ja', 'es', 'en']) {
  const page = await browser.newPage();
  await page.setContent(html(lang), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const file = path.join(root, 'public', kit.files[lang]);
  await page.pdf({ path: file, format: 'A4', printBackground: true, preferCSSPageSize: true });
  console.log(path.relative(root, file), Math.round(statSync(file).size / 1024), 'KB');
  if (png) {
    const dir = path.join(here, 'preview');
    mkdirSync(dir, { recursive: true });
    await page.setViewportSize({ width: 794, height: 1123 });
    await page.emulateMedia({ media: 'print' });
    const pages = await page.$$('.page');
    for (let i = 0; i < pages.length; i++) await pages[i].screenshot({ path: path.join(dir, `${lang}-${i + 1}.png`) });
  }
  await page.close();
}
await browser.close();

// ZIP de logotipos (PNG + instrucciones de uso)
const logos = path.join(here, 'logos');
writeFileSync(path.join(logos, 'README.txt'), [
  'supein.club / スペイン倶楽部 — logo files',
  '',
  'supein-club-logo-color.png   ロゴ（カラー）· Logotipo en color · Colour logo — 紺色・濃い色の背景用 / para fondos azul marino u oscuros / for navy or dark backgrounds',
  'supein-club-logo-white.png   ロゴ（白）· Logotipo en blanco · White logo',
  'supein-club-logo-on-navy.png 紺色の背景つき · Sobre fondo azul marino · On navy background (#002147)',
  '',
  'JA: 縦横比の変更や加工はご遠慮ください。',
  'ES: No deforme ni modifique el logotipo.',
  'EN: Please do not distort or alter the logo.',
  '',
  'Navy #002147 · Red #C8102E · https://supein.club/sponsors/',
  '',
].join('\r\n'));
const zip = path.join(root, 'public', kit.files.logos);
if (existsSync(zip)) rmSync(zip);
// bsdtar crea ZIP con -a (en Windows, el de System32; el tar de Git Bash es GNU y no sirve)
const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'bsdtar';
execSync(`"${tar}" -a -c -f "${zip}" -C "${logos}" supein-club-logo-color.png supein-club-logo-white.png supein-club-logo-on-navy.png README.txt`);
console.log(path.relative(root, zip), Math.round(statSync(zip).size / 1024), 'KB');
