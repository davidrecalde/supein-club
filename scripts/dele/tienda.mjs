// Extrae de la tienda online del Instituto Cervantes (tienda.cervantes.org) las fichas de los
// diplomas DELE que vende el Instituto Cervantes de Tokio (todas sus sedes en Japón) y las guarda en
// src/data/dele-japan.json. La página /language/learn-spanish/dele/dates-and-fees/ se genera con ese JSON.
//
//   npm run dele:tienda              → actualiza src/data/dele-japan.json y muestra los cambios
//   npm run dele:tienda -- --dry     → solo muestra los cambios, sin escribir
//
// Se ejecuta a mano (una vez al mes o cuando el Cervantes publique convocatorias), nunca en el build:
// el build no debe depender de una web externa. Si algo no cuadra, el script falla y no toca el JSON.
//
// Cómo funciona: la tienda es un sitio de Salesforce Commerce (LWR). Su buscador llama, como invitado,
// a dos métodos Apex públicos:
//   - getProductList (GET): todas las fichas DELE del centro (examen, convocatoria, sede, escrita, cierre).
//   - getProductDetail (POST, una por ficha): precio, orales, periodo de matrícula y lugares de examen.
// Son APIs internas, sin documentar: si el Cervantes cambia la tienda, los nombres de clase (@udd/…) o los
// campos pueden cambiar. Para encontrarlos de nuevo: abrir la tienda en Chrome, buscar un DELE y mirar en
// la pestaña Red las llamadas a /webruntime/api/apex/execute.
//
// Una petición cada medio segundo (unas 65 en total). Solo datos públicos de la tienda; ningún dato personal.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const outFile = path.join(root, 'src/data/dele-japan.json');
const dry = process.argv.includes('--dry');

const BASE = 'https://tienda.cervantes.org';
const APEX = `${BASE}/webruntime/api/apex/execute`;
const CLASS = '@udd/01pVk000000yfHH';
const CENTER = 'Instituto Cervantes de Tokio';
const STORE_PAGE = `${BASE}/?tab=centro&center=${encodeURIComponent(CENTER)}&path=examenes%2Ccandidato%2CdiplomasDele`;
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (compatible; dele-schedule-check)', Accept: 'application/json' };
const DELAY_MS = 500;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (msg) => { console.error(`\n✗ ${msg}\n  No se ha modificado ${path.relative(root, outFile)}.`); process.exit(1); };

async function apexGet(method, params) {
  const qs = new URLSearchParams({
    cacheable: 'true', classname: CLASS, isContinuation: 'false', method, namespace: '',
    params: JSON.stringify(params), language: 'es', asGuest: 'true', htmlEncode: 'false',
  });
  const res = await fetch(`${APEX}?${qs}`, { headers: HEADERS });
  if (!res.ok) fail(`${method}: HTTP ${res.status}`);
  return (await res.json()).returnValue;
}

async function apexPost(method, params) {
  const res = await fetch(`${APEX}?language=es&asGuest=true&htmlEncode=false`, {
    method: 'POST',
    headers: { ...HEADERS, 'Content-Type': 'application/json' },
    body: JSON.stringify({ namespace: '', classname: CLASS, method, isContinuation: false, params, cacheable: false }),
  });
  if (!res.ok) fail(`${method}: HTTP ${res.status}`);
  return (await res.json()).returnValue;
}

const day = (v) => (v ? String(v).slice(0, 10) : null);
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v ?? '');

// ── 1. Lista de fichas ───────────────────────────────────────────────
const list = await apexGet('getProductList', {
  aveGlobalFilter: null, centerId: CENTER, lang: 'es', menuContext: 'Productos del centro',
  searchPath: 'IC_rt_evaluacionCertificacion,Candidato,DELE',
});
if (!Array.isArray(list) || list.length === 0) fail('getProductList no ha devuelto fichas.');
console.log(`Fichas en la tienda: ${list.length}. Leyendo el detalle de cada una…`);

// ── 2. Detalle de cada ficha ─────────────────────────────────────────
const products = [];
const problems = [];
for (const [i, item] of list.entries()) {
  await sleep(DELAY_MS);
  const detail = await apexPost('getProductDetail', { recordId: item.Id });
  const d = detail?.record;
  if (!d) { problems.push(`${item.Id}: sin detalle`); continue; }

  const centre = item.IC_fld_centro__r ?? {};
  const p = {
    id: item.Id,
    url: `${BASE}/productdetail?productId=${item.Id}`,
    exam: d.Name,
    schools: /escolares/i.test(d.Name),
    session: d.IC_fld_altaConvocatoria__r?.Name ?? null,
    written: day(d.IC_fld_fechaDeInicioParteEscrita__c),
    oralFrom: day(d.IC_fld_fechaPrevistaInicioPruebasOrales__c),
    oralTo: day(d.IC_fld_fechaFinPrevistaPruebasOrales__c),
    registrationFrom: day(d.IC_fld_fechaInicioPeriodoMatriculacion__c),
    registrationTo: day(d.IC_fld_fechaFinPeriodoMatriculacion__c),
    price: Number(d.IC_fld_precioFinalEnMoneda__c),
    currency: d.CurrencyIsoCode,
    centre: d.IC_fld_centro__r?.Name ?? centre.Name,
    region: centre.IC_fld_divisionTerritorial1__c ?? null,
    country: centre.IC_fld_pais__c ?? null,
    writtenVenue: d.IC_fld_lugarPrevistoPruebasEscritas__c ?? null,
    oralVenue: d.IC_fld_lugarPrevistoPruebasOrales__c ?? null,
    // Dirección del centro de examen tal como la muestra la ficha («calle, CP, ciudad, país»).
    venueAddress: (() => {
      const a = d.IC_fld_centro__r?.IC_fld_direccion__c;
      return a ? [a.street, a.postalCode, a.city, a.country].filter(Boolean).join(', ') : null;
    })(),
  };

  // Comprobaciones: la ficha detallada debe coincidir con la lista y tener todos los datos.
  const where = `${p.exam} · ${p.session} · ${p.centre}`;
  if (d.Name !== item.Name) problems.push(`${where}: nombre distinto en lista (${item.Name}) y detalle`);
  if (p.written !== day(item.IC_fld_fechaDeInicioParteEscrita__c)) problems.push(`${where}: fecha escrita distinta en lista y detalle`);
  if (p.registrationTo !== day(item.IC_fld_fechaFinPeriodoMatriculacion__c)) problems.push(`${where}: cierre de matrícula distinto en lista y detalle`);
  if (p.centre !== centre.Name) problems.push(`${where}: centro distinto en lista (${centre.Name}) y detalle`);
  for (const k of ['written', 'oralFrom', 'oralTo', 'registrationFrom', 'registrationTo']) {
    if (!isDate(p[k])) problems.push(`${where}: falta ${k}`);
  }
  if (!(p.price > 0)) problems.push(`${where}: precio no válido (${d.IC_fld_precioFinalEnMoneda__c})`);
  if (p.currency !== 'JPY') problems.push(`${where}: moneda ${p.currency}`);
  if (p.country !== 'Japón') problems.push(`${where}: país ${p.country}`);
  if (!p.session || !p.region || !p.venueAddress) problems.push(`${where}: falta convocatoria, región o dirección`);
  if (p.registrationTo && p.written && p.registrationTo >= p.written) problems.push(`${where}: el cierre de matrícula no es anterior a la escrita`);
  products.push(p);
  process.stdout.write(`\r  ${i + 1}/${list.length}`);
}
console.log('');
if (problems.length) fail(`La tienda devuelve datos incoherentes:\n  - ${problems.join('\n  - ')}`);

const levelOrder = ['DELE A1', 'DELE A2', 'DELE B1', 'DELE B2', 'DELE C1', 'DELE C2',
  'DELE A1 para escolares', 'DELE A2/B1 para escolares', 'DELE B2/C1 para escolares'];
const unknown = [...new Set(products.map((p) => p.exam))].filter((e) => !levelOrder.includes(e));
if (unknown.length) fail(`Examen desconocido: ${unknown.join(', ')}. Añádelo a levelOrder y al componente.`);
products.sort((a, b) => a.written.localeCompare(b.written) || a.centre.localeCompare(b.centre)
  || levelOrder.indexOf(a.exam) - levelOrder.indexOf(b.exam));

const centreContact = list.find((it) => it.IC_fld_centro__r?.Name === CENTER)?.IC_fld_centro__r;
const data = {
  source: STORE_PAGE,
  checkedAt: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' }),
  contact: {
    centre: CENTER,
    email: centreContact?.IC_fld_correoElectronico__c ?? null,
    phone: centreContact?.IC_fld_telefono__c ?? null,
  },
  products,
};
if (!data.contact.email) fail('No se encuentra el correo de contacto del Instituto Cervantes de Tokio.');

// ── 3. Cambios respecto al JSON anterior ─────────────────────────────
const key = (p) => `${p.exam} · ${p.session} (${p.written}) · ${p.centre}`;
if (existsSync(outFile)) {
  const prev = JSON.parse(readFileSync(outFile, 'utf8'));
  const before = new Map(prev.products.map((p) => [p.id, p]));
  const after = new Map(products.map((p) => [p.id, p]));
  const changes = [];
  for (const p of products) {
    const o = before.get(p.id);
    if (!o) { changes.push(`+ nueva: ${key(p)} — ${p.price} ${p.currency}`); continue; }
    for (const k of ['exam', 'session', 'written', 'oralFrom', 'oralTo', 'registrationFrom', 'registrationTo', 'price', 'centre', 'writtenVenue', 'oralVenue', 'venueAddress']) {
      if (o[k] !== p[k]) changes.push(`~ ${key(p)}: ${k} ${o[k]} → ${p[k]}`);
    }
  }
  for (const o of prev.products) if (!after.has(o.id)) changes.push(`- retirada: ${key(o)}`);
  if (prev.contact?.email !== data.contact.email) changes.push(`~ contacto: ${prev.contact?.email} → ${data.contact.email}`);
  console.log(changes.length ? `Cambios:\n  ${changes.join('\n  ')}` : 'Sin cambios en las fichas.');
  if (changes.some((c) => /price|nueva|retirada/.test(c))) {
    console.log('\n⚠ Han cambiado precios o fichas: revisa también el frontmatter de dates-and-fees.mdx (faq, quiz, description).');
  }
}

// ── 4. Resumen y escritura ───────────────────────────────────────────
const prices = {};
for (const p of products) (prices[p.exam] ??= new Set()).add(p.price);
console.log('\nPrecios por examen:');
for (const e of levelOrder) if (prices[e]) console.log(`  ${e}: ${[...prices[e]].join(' / ')} JPY`);
const sessions = {};
for (const p of products) (sessions[`${p.written} ${p.session}`] ??= new Set()).add(p.region);
console.log('Convocatorias:');
for (const [s, r] of Object.entries(sessions)) console.log(`  ${s}: ${[...r].join(', ')}`);

if (dry) { console.log('\n--dry: no se escribe el JSON.'); process.exit(0); }
writeFileSync(outFile, JSON.stringify(data, null, 2) + '\n', 'utf8');
console.log(`\n✓ ${products.length} fichas en ${path.relative(root, outFile)} (comprobado el ${data.checkedAt}).`);
