// Comprueba que cada página generada tiene como mucho un <h1>.
//
// Motivo: 23 artículos (fútbol, Barcelona, Madrid) repetían el título con «# …» en el MDX además del <h1>
// del layout. Bing Webmaster Tools lo marcó como error grave (diciembre de 2026). El título de un artículo
// lo pinta siempre el layout: en el cuerpo del MDX los encabezados empiezan en «##».
//
// Va en astro.config.mjs (astro:build:done, sobre dist/). Si alguna página tiene más de un <h1>, el build falla.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function* htmlFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(full);
    else if (entry.name.endsWith('.html')) yield full;
  }
}

export function findMultipleH1(distDir) {
  const problems = [];
  for (const file of htmlFiles(distDir)) {
    const count = (readFileSync(file, 'utf8').match(/<h1[\s>]/gi) || []).length;
    if (count > 1) problems.push(`${count} <h1> en /${path.relative(distDir, file).replace(/\\/g, '/').replace(/index\.html$/, '')}`);
  }
  return problems;
}

export default function h1CheckIntegration() {
  return {
    name: 'supein-h1-check',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const problems = findMultipleH1(fileURLToPath(dir));
        if (problems.length) {
          throw new Error(
            `Páginas con más de un <h1> (el título lo pinta el layout; en el MDX los encabezados empiezan en «##»):\n${problems.join('\n')}`,
          );
        }
        logger.info('h1: ninguna página tiene más de un <h1>.');
      },
    },
  };
}
