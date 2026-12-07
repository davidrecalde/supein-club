// Formato y escalas del panel /jarvis/ (números a la española, fechas cortas, ejes «bonitos»).

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const utc = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);

/** 1234567 → «1.234.567» (agrupa también los números de cuatro cifras, para que las columnas cuadren). */
export const n = (v: number) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Decimal con coma. */
export const dec = (v: number, k = 1) => v.toFixed(k).replace('.', ',');

export const pct = (v: number, k = 1) => `${dec(v, k)} %`;

/** «2026-11-30» → «30 nov». */
export const fecha = (iso: string) => {
  const d = utc(iso);
  return `${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`;
};

/** «30 nov – 6 dic 2026». */
export const rango = (a: string, b: string) => `${fecha(a)} – ${fecha(b)} ${utc(b).getUTCFullYear()}`;

/** «2026-11» → «nov». */
export const mes = (ym: string) => MESES[Number(ym.slice(5, 7)) - 1];

export const variacion = (a: number, b: number) => (b ? ((a - b) / b) * 100 : null);

/** Segundos → «2 min 16 s». */
export const dur = (s: number) => `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`;

/** Número de semana ISO: «2026-W49» → 49. */
export const semana = (iso: string) => Number(iso.split('-W')[1]);

/** Eje con pasos de 1, 2, 2,5 o 5 × 10ⁿ. */
export function escala(min: number, max: number, pasos = 4) {
  const bruto = (max - min) / pasos || 1;
  const p = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => s >= bruto) ?? 10 * p;
  const lo = Math.floor(min / paso) * paso;
  const hi = Math.ceil(max / paso) * paso;
  const marcas: number[] = [];
  for (let v = lo; v <= hi + paso / 1000; v += paso) marcas.push(Math.round(v * 1000) / 1000);
  return { lo, hi, marcas };
}

/** Eje abreviado: 66105 → «66 mil», 1500 → «1.500». */
export const corto = (v: number) => (v >= 10000 ? `${n(v / 1000)} mil` : n(v));

/** Barra con las dos esquinas de arriba redondeadas, apoyada en la base. */
export function barra(x: number, y: number, w: number, h: number, r = 4) {
  if (h <= 0) return '';
  const rr = Math.min(r, h, w / 2);
  const f = (v: number) => v.toFixed(1);
  return `M${f(x)},${f(y + h)}V${f(y + rr)}Q${f(x)},${f(y)} ${f(x + rr)},${f(y)}H${f(x + w - rr)}Q${f(x + w)},${f(y)} ${f(x + w)},${f(y + rr)}V${f(y + h)}Z`;
}
