// Traducción al español de los textos en japonés del panel /jarvis/ (David no habla japonés).
// Diccionario: src/data/jarvis/traducciones.json. Las claves se comparan sin distinguir espacios
// (también el espacio japonés) ni mayúsculas. Lo que falte lo lista scripts/jarvis/actualizar.py.
import diccionario from '../../data/jarvis/traducciones.json';

const JAPONES = /[぀-ヿ㐀-鿿]/;
const normal = (s: string) => s.replace(/[\s　]+/g, ' ').trim().toLowerCase();
const mapa = new Map(Object.entries(diccionario as Record<string, string>).map(([k, v]) => [normal(k), v]));

/** Traducción de un texto con japonés; `undefined` si no lleva japonés o aún no está traducido. */
export function es(texto: string): string | undefined {
  if (!JAPONES.test(texto)) return undefined;
  const t = mapa.get(normal(texto));
  if (!t && import.meta.env.DEV) console.warn(`[jarvis] Falta traducir: ${texto}`);
  return t;
}

/** «「アルハンブラ宮殿」 (la Alhambra)». */
export const conTraduccion = (texto: string) => {
  const t = es(texto);
  return t ? `「${texto}」 («${t}»)` : `「${texto}」`;
};
