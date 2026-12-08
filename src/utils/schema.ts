import type { CollectionEntry } from 'astro:content';

const SITE_URL = 'https://supein.club';
const absolute = (raw: string | undefined, base: string) => (raw ? (raw.startsWith('http') ? raw : `${base}${raw}`) : undefined);

/**
 * Nodo schema.org Person de un autor, igual en todas las páginas que firma (artículos, unidades,
 * páginas de verbo…): bio, temas, perfiles y trayectoria (worksFor con EmployeeRole) salen de su ficha
 * en src/content/authors/. Así el E-E-A-T del autor acompaña a cada página, no solo a su perfil.
 */
export function buildAuthorPerson(author: CollectionEntry<'authors'>, authorUrl: string): Record<string, unknown> {
  const d = author.data;
  const sameAs = [absolute(d.linkedin, 'https://linkedin.com/in/'), absolute(d.instagram, 'https://instagram.com/'), d.website, d.website2].filter(Boolean);
  const topics = d.specialties ?? d.knowsAbout;
  const node: Record<string, unknown> = { '@type': 'Person', '@id': `${authorUrl}#person`, name: d.name, url: authorUrl };
  if (d.nameJa) node.alternateName = d.nameJa;
  if (d.avatar) node.image = `${SITE_URL}${d.avatar}`;
  if (d.jobTitle ?? d.role) node.jobTitle = d.jobTitle ?? d.role;
  if (d.bio) node.description = d.bio;
  if (topics?.length) node.knowsAbout = topics;
  if (sameAs.length) node.sameAs = sameAs;
  node.worksFor = buildAuthorWorksFor(author);
  return node;
}

/**
 * Person.worksFor: スペイン倶楽部 + la trayectoria de la ficha del autor (campo employment).
 * Cada puesto va como EmployeeRole (cargo y fechas); con endDate es un empleo anterior.
 */
export function buildAuthorWorksFor(author: CollectionEntry<'authors'>): Record<string, unknown>[] {
  const roles = (author.data.employment ?? []).map((e) => {
    const org = {
      '@type': 'Organization',
      name: e.organization,
      ...(e.alternateName && { alternateName: e.alternateName }),
      ...(e.url && { url: e.url }),
    };
    if (!e.roleName && !e.startDate && !e.endDate) return org;
    return {
      '@type': 'EmployeeRole',
      ...(e.roleName && { roleName: e.roleName }),
      ...(e.startDate && { startDate: e.startDate }),
      ...(e.endDate && { endDate: e.endDate }),
      worksFor: org,
    };
  });
  return [{ '@id': `${SITE_URL}/#organization` }, ...roles];
}

interface QuizItem {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

interface QuizOptions {
  /** Título visible del cuestionario (el de QuizCard: 「理解度チェック」, 「ミニテスト」…). */
  name: string;
  /** Nivel MCER visible en la página (solo unidades del curso: "A1"…"C2"). */
  level?: string;
}

/**
 * Nodo schema.org Quiz (datos estructurados «Ejercicios para practicar» de Google) para artículos, unidades
 * y páginas de verbo. Solo lleva lo que se ve en la página (9-12-2026): título del cuestionario, preguntas,
 * opciones en su orden, respuesta correcta y la explicación que QuizCard muestra al responder. No lleva
 * edad del público (typicalAgeRange), competencias (assesses) ni pistas (comment), porque la página no las
 * muestra: Search Console seguirá avisando de esos campos opcionales, sin efecto en la indexación.
 * El nivel (educationalLevel/educationalAlignment) solo en las unidades, que muestran su nivel.
 */
export function buildQuizNode(canonical: string, title: string, items: QuizItem[], opts: QuizOptions): Record<string, unknown> {
  const answer = (text: string, position: number) => ({ '@type': 'Answer', position, encodingFormat: 'text/html', text });
  return {
    '@type': 'Quiz',
    '@id': `${canonical}#quiz`,
    name: opts.name,
    about: { '@type': 'Thing', name: title },
    inLanguage: 'ja',
    ...(opts.level && {
      educationalLevel: opts.level,
      educationalAlignment: {
        '@type': 'AlignmentObject',
        alignmentType: 'educationalLevel',
        educationalFramework: 'Common European Framework of Reference for Languages (CEFR)',
        targetName: opts.level,
      },
    }),
    hasPart: items.map((q, i) => ({
      '@type': 'Question',
      '@id': `${canonical}#quiz-${i + 1}`,
      position: i + 1,
      name: q.question,
      eduQuestionType: 'Multiple choice',
      learningResourceType: 'Practice problem',
      encodingFormat: 'text/html',
      text: q.question,
      // Opciones incorrectas en suggestedAnswer y la correcta en acceptedAnswer; `position` = orden en pantalla.
      suggestedAnswer: q.options.flatMap((opt, j) => (j === q.correctIndex ? [] : [answer(opt, j)])),
      acceptedAnswer: {
        ...answer(q.options[q.correctIndex], q.correctIndex),
        ...(q.explanation && {
          answerExplanation: { '@type': 'Comment', encodingFormat: 'text/html', text: q.explanation },
        }),
      },
    })),
  };
}
