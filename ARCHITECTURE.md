# Arquitectura SEO — supein.club

> Snapshot: 2026-09-16 (pillars food, football y culture actualizados;
> travel/living recibieron solo un fix de rutas compartido, sin cambio
> de contenido; language conserva el snapshot 2026-09-09 original — ver
> notas de cada sección). Los volúmenes de búsqueda son rangos redondeados
> del Keyword Planner de Google Ads. Tres fuentes, ninguna trackeada en
> git (viven sueltas en la raíz del repo):
> - `SupeinClub_Arquitectura_SEO.xlsx` — árbol maestro Nivel 1/2/3 por
>   keyword, fuente principal de este documento.
> - `supeinclub_50_articulos_SEO.docx` — plan editorial de 50 artículos
>   "basado en" el xlsx anterior; usado como confirmación secundaria.
> - `Keywords_Fútbol.csv` — único research dedicado al pillar football,
>   no cubierto por el xlsx maestro.
>
> No son cifras exactas ni en tiempo real — revisar periódicamente. Donde
> no existe research documentado, la celda dice explícitamente **N/D**,
> nunca una cifra inventada.
>
> Este inventario es el estado REAL construido (rutas verificadas contra
> `src/pages/` y las colecciones `articles`/`spain-map`), no el plan. Las
> tres fuentes usan **tres esquemas de slugs distintos entre sí y
> distintos del sitio real** (p. ej. el xlsx llama al pillar language
> `/spanish-language/`, el docx lo llama `/language/lessons/...`, el
> sitio real lo sirve en `/language/`). El cruce entre fuentes y URLs
> reales se hizo por **coincidencia de keyword/intención**, no de ruta.
> Donde hay divergencia relevante, se anota bajo la tabla del pillar.

## Auditoría SEO y correcciones técnicas (2026-10-21/22)

Dos auditorías SEO externas (datos de GSC + inspección de URLs) detectaron varios problemas; se verificó cada hallazgo contra el código antes de tocar nada, y varios resultaron ya resueltos o estar basados en rastreos antiguos de Google (no eran bugs reales). Lo que sí era real y se corrigió:

- **156 URLs duplicadas `/food/spain-map-{provincia}/{article}/`** (con guion): la ruta genérica `src/pages/food/[cluster]/[article]/index.astro` generaba por accidente una segunda URL para los 52 provincias × 3 rankings CRE, duplicando `/food/spain-map/{provincia}/{article}/` (con barra, la indexada). Causa raíz: el `cluster` de esos artículos es literalmente `"spain-map-{provincia}"`, y la ruta genérica solo excluía los insignia (`article === cluster`), no este patrón. Fix: se excluyen los clusters `spain-map-*` de esa ruta + 52 redirecciones 301 en `public/_redirects`. Verificado con diff del sitemap: 389→233 URLs en `/food/`, exactamente las 156 duplicadas, 0 URLs nuevas o afectadas.
- **Enlaces LinkedIn/Instagram duplicados** en `AuthorBox.astro` (la caja de autor dentro de cada artículo): construía la URL como `https://linkedin.com/in/${linkedin}` cuando el campo `linkedin` ya era la URL completa. Mismo fix que ya tenía `team/[slug].astro`.
- **8 rutas con contenido real excluidas del sitemap** por una `NOINDEX_PATHS` desactualizada (`/culture/flamenco/`, `/culture/history/`, `/culture/traditions/`, `/food/olive-oil/`, `/food/paella/`, `/food/souvenirs/`, `/food/spanish-wine/`, `/food/tapas/`).
- **Schema `Review` de terceros en `CRECard.astro`**: marcaba hasta 3 reseñas por restaurante en JSON-LD con texto de Google Maps (confirmado con David), lo que viola las políticas de Google y conlleva riesgo de acción manual. Se quita el bloque `review`, se mantiene `aggregateRating`.
- **`max-image-preview:large` ausente** en el meta `robots` de todo el sitio — limita el tamaño de miniatura en resultados y excluye al sitio de Google Discover (imagen grande es casi un requisito ahí). Añadido en `SEO.astro` a cualquier valor de `robots` recibido.
- **`/food/index.astro` duplicaba las 52 provincias** (tarjeta de provincia + sus 3 rankings) directamente en el hub principal, además de la tarjeta que ya enlaza a `/food/spain-map/`. `/food/index.html`: 486 KB → 103 KB (-79%).
- **CTR bajo con buenas posiciones**: títulos/descripciones reescritos en `/football/`, `el-clasico`, `valencia-cf` y `real-betis`, con nombres propios reconocibles (久保建英, 佐藤龍之介, レアル・マドリード) en vez de ganchos genéricos u opacos (ej. 「マンケ・ピエルダ」).
- **`NOINDEX_PATHS` duplicada en dos sitios**: existía a mano tanto en `astro.config.mjs` (para el sitemap XML) como enlazada manualmente en `src/pages/sitemap/index.astro` (página HTML de usuario) — esta última llevaba 13 enlaces a páginas vacías en noindex, desincronizada. Extraída a `src/config/noindexPaths.ts`, fuente única que importan ambos.

**Verificado y descartado (hallazgos ya resueltos o basados en rastreos antiguos, no se tocó nada)**: slug duplicado `/food/jamon-iberico/jamon-iberico/` (ya no existe, redirect ya en `_redirects`), `/terms/` y `/privacy/` "soft 404" (ambas tienen contenido real completo, el rastreo citado era de junio), `sitemap-club.xml`/`sitemap-food.xml`/`sitemap-football.xml` "huérfanos" (GSC solo tiene `sitemap-index.xml` registrado, confirmado en captura de pantalla), 3 enlaces internos rotos del Grupo D del informe (ya no existen en el código actual), `/travel/souvenirs/` vs `/food/souvenirs/` "duplicados" (son dos guías distintas con canonical propio, no se solapan).

**Segunda ronda, auditoría GSC de inspección de URLs (2026-10-26) — hallazgo crítico sobre `_redirects`:** las 52 reglas dinámicas `spain-map-{provincia}/*` del punto anterior **no funcionaban en producción** salvo para las 5 primeras del archivo (alava→asturias). Causa: Cloudflare Pages solo aplica, en la práctica, las primeras ~7 reglas dinámicas (`*`/`:splat`) de todo `_redirects`, sin avisar — confirmado empíricamente con `curl` (301 hasta la regla #7, 404 desde la #8 en adelante, `cf-cache-status: DYNAMIC` descarta que fuera caché). **Fix**: las 52 reglas `*` se sustituyeron por 156 reglas estáticas explícitas (3 subpáginas × 52 provincias, sin comodín), fuera del límite de reglas dinámicas — mismo patrón ya usado en el resto de `_redirects`. **Lección para cualquier redirect futuro con comodín**: evitar añadir más de un puñado de reglas `*`/`:splat` en este archivo; preferir siempre rutas estáticas explícitas cuando el número de variantes es conocido y manejable (como aquí, 3 por provincia).

Mismo PR: `/food/pais-vasco-restaurants/` pasa de redirigir al hub genérico `/food/spain-map/` a `/food/food-routes/rioja-pais-vasco-vino-pintxos/` (único artículo que trata la gastronomía vasca específicamente) — decisión de David tras explicación de por qué una redirección a contenido genérico pierde relevancia temática frente al original. Se añadieron también 4 enlaces contextuales nuevos dentro de ese artículo (Guipúzcoa día 2, Vizcaya día 3, Álava día 5, La Rioja día 6), antes solo enlazados desde el bloque de botones genérico al final.

Además, la canonical de `/404.astro` apuntaba a `https://supein.club/page-not-found/`, una URL que nunca existió como página real (resto muerto, detectado en la auditoría de canónicas de ese mismo PR) — cambiada a autorreferencia `/404/`.

## Próximos contenidos prioritarios (desde 2026-10-22)

David empieza a escribir contenido nuevo centrado en rellenar los stubs vacíos existentes (ver tablas de pillar abajo para el detalle de keyword/volumen de cada uno) — no crear nuevos clusters. Prioridad por valor SEO + encaje editorial, según el análisis del informe "Páginas no indexadas" (Grupo C, páginas en `noindex` con impresiones reales en GSC):

**Alta prioridad** (tema de alto volumen y/o encaja directamente con la misión del club):
- `/travel/andalusia/` — Sevilla/Granada/Córdoba/Alhambra, de los temas de turismo español más buscados.
- `/travel/best-season/` y `/travel/itineraries/` — intención informacional evergreen clásica de viaje.
- `/living/work-in-spain/`, `/living/work-visa/`, `/living/student-visa/`, `/living/study-cost/`, `/living/language-school/` — visados/trabajo/estudios, encaja directo con la misión del club (ayudar a japoneses a venir a España) y el pilar スペインに住む.
- `/language/lesson-price/` — coherente con el pilar de idioma.

**Baja prioridad / evaluar antes de escribir** (más débil o ya cubierto desde otro ángulo):
- `/travel/spain-flights/` — muy competido contra agregadores de vuelos, difícil de rankear, bajo encaje editorial.
- `/travel/canarias/`, `/travel/ibiza/` — ya hay cobertura gastronómica de esas islas (`/food/spain-map/las-palmas/`, etc.); un ángulo "viaje" aparte solo vale la pena con capacidad real de escribirlo pronto.

El resto de stubs (`/culture/facts/`, `/culture/history/`, `/food/restaurants-osaka/`, `/food/restaurants-tokyo/`, `/language/online-lessons/`, `/language/pronunciation/`, `/language/self-study/`, `/language/spanish-books/`, `/language/spanish-phrases/`, `/living/spain-visa/`, `/living/study-spain/`, `/living/university/`, `/living/working-holiday/`, `/travel/spain-hotels/`) siguen documentados en las tablas de pillar de abajo con su keyword/volumen, sin priorización explícita todavía.

**Página `/sitemap/` (HTML, para usuarios)**: desde el 2026-10-22 filtra automáticamente cualquier enlace a una ruta en `NOINDEX_PATHS` — al publicar contenido real en cualquiera de los stubs de arriba y quitarla de esa lista, su enlace reaparece solo en `/sitemap/` sin tocar ese archivo. La sección "スペインに住む" del sitemap desapareció por completo (los 9 enlaces que tenía eran todos stubs) hasta que se publique el primero de esos artículos.

## Por pillar: URLs reales vs. planificadas

### travel

| URL real | Estado | Keyword principal | Volumen (bucket) | Fuente del volumen |
|---|---|---|---|---|
| `/travel/` | publicado (hub) | スペイン 旅行 | 5k | xlsx (HOME) |
| `/travel/barcelona/` | publicado (artículo, insignia) — colapsada 2026-10-09, antes listado de clúster + `/barcelona-travel-guide/` separado | バルセロナ 観光 | 5k (nodo Nivel3 `/barcelona/`: 15k) | xlsx |
| `/travel/barcelona/sagrada-familia-guide/` | publicado (sub-artículo del mismo clúster) | — | N/D | N/D |
| `/travel/barcelona/sagrada-familia-jesus-tower-completed/` | publicado (sub-artículo del mismo clúster) | — | N/D | N/D |
| `/travel/madrid/` | publicado (artículo, insignia) — colapsada 2026-10-09, antes listado de clúster + `/madrid-travel-guide/` separado | マドリード 観光 | 5k (nodo Nivel3 `/madrid/`: 15k) | xlsx. Ampliado 2026-09-16 con 2 museos secundarios (Sorolla, Cerralbo) y el Barrio de Salamanca, a partir del análisis de una guía turística comercial escaneada (`Escaneo/informe_completo_Madrid.md`). **Regla aplicada**: los restaurantes con nombre propio de esa fuente NO se añadieron aquí — fueron a `/food/spain-map/madrid/` (travel=qué visitar, food=dónde comer, regla ya documentada abajo); los tablaos concretos fueron a `/culture/flamenco/` (concentra la autoridad temática "フラメンコ" en una sola página en vez de fragmentarla) |
| `/travel/segovia/` | publicado (artículo, insignia) — creado 2026-10-09 | セゴビア 観光 | N/D | N/D — cluster nuevo, no existe en xlsx/docx. Datos (Acueducto Romano, Alcázar, Catedral, La Granja) verificados contra UNESCO/turismodesegovia.com/spain.info/turismocastillayleon.com, no contra la guía turística comercial escaneada (`Escaneo/Segovia.pdf`) que motivó la investigación. Interlinking cruzado con `/food/spain-map/segovia/` (gastronomía) y `/food/food-routes/centro-asado-vino-tinto/` (ruta regional), sin solape de keyword (travel=qué visitar, food=dónde comer) |
| `/travel/spain-tours/` | publicado (listado de clúster, no artículo dedicado) | スペイン ツアー | **500k** (nodo `/tours/` ★: 515k) | xlsx + docx (ambos coinciden) — pilar obligatorio del plan, nunca se escribió como artículo dedicado |
| `/travel/spain-tours/budget-spain-tours/` | publicado (artículo) | — | N/D | N/D |
| `/travel/spain-tours/spain-tour-1week/` | publicado (artículo, con CRE Rankings) | — | N/D | N/D |
| `/travel/travel-cost/` | publicado (listado de clúster, no artículo dedicado) | スペイン 旅行 費用 | 5k (nodo Nivel3 `/travel-cost/`: 15k) | xlsx |
| `/travel/travel-cost/spain-budget-solo/` | publicado (artículo) | — | N/D | N/D |
| `/travel/andalusia/` | stub, sin contenido | アンダルシア 観光 | 5k (nodo Nivel3 `/andalusia/`: 15k) | xlsx |
| `/travel/best-season/` | stub, sin contenido | スペイン 旅行 ベストシーズン | 5k (nodo Nivel3 `/best-time-to-visit/`: 10k) | xlsx |
| `/travel/canarias/` | stub, sin contenido | — | N/D | N/D — no aparece en ninguna de las 3 fuentes |
| `/travel/ibiza/` | stub, sin contenido | スペイン イビサ 島 ★NEW | 500 (nodo Nivel3 `/ibiza/`: 1.5k) | xlsx |
| `/travel/itineraries/` | stub, sin contenido | スペイン 旅行 日程 | 5k (nodo Nivel3 `/itineraries/`: 15k) | xlsx |
| `/travel/spain-flights/` | stub, sin contenido | スペイン 航空券 | 5k (nodo Nivel3 `/flights/`: 15k) | xlsx |
| `/travel/spain-hotels/` | stub, sin contenido | スペイン ホテル | 5k (nodo Nivel3 `/hotels/`: 15k) | xlsx |
| `/travel/souvenirs/` | publicado (artículo, insignia) — 2026-09-16 | スペイン お土産 | 5k (nodo Nivel2 `/spanish-food/souvenirs/` ★NUEVA: 20k, originalmente planificado bajo food) | xlsx (reubicado) — artesanía y marcas por región (Lladró/Valencia, damasquinado/Toledo, abanicos/Sevilla, Loewe, Camper y Carmina/Mallorca, El Caganer/Cataluña) a partir del análisis de una revista escaneada. Sin `region` (multi-regional); `relatedFood` en Toledo, Sevilla, Valencia, Islas Baleares, Barcelona y Guipúzcoa. Sustituye y elimina el antiguo stub `/food/souvenirs/` — ver nota en la tabla food |

**Nota travel:** el nodo `/travel-spain/booking/` (★PRIORITARIA en el xlsx, 515k agregado) agrupa tours+vuelos+hoteles como intención transaccional — hoy repartido en 3 stubs vacíos (`spain-flights`, `spain-hotels`) más el clúster `spain-tours` con 2 artículos reales. De los 4 "pilares obligatorios" que el plan quería como artículos dedicados, `/travel/barcelona/` y `/travel/madrid/` ya colapsan a su artículo insignia (2026-10-09); `/travel/spain-tours/` sigue sirviendo un listado de clúster (sin insignia claro entre sus 2 artículos — ninguno es un overview general); `/travel/andalusia/` sigue vacío. `/travel/travel-cost/` tiene el mismo patrón pendiente de corregir que tenían madrid/barcelona (1 solo artículo, `spain-budget-solo.mdx`, con nombre distinto al cluster) — queda documentado pero no se ha tocado todavía.

### food

| URL real | Estado | Keyword principal | Volumen (bucket) | Fuente del volumen |
|---|---|---|---|---|
| `/food/` | publicado (hub) | スペイン 料理 | 5k | xlsx (HOME) + docx — categorías reorganizadas 2026-09-16: 地方グルメルート (food-routes), 名物料理・食材ガイド (paella, jamon-iberico), スペインワイン (spanish-wine), バル・レストラン文化 (tapas, spain-bar-restaurant, spain-dining-times), グルメ語彙 (spanish-vocabulary). Antes solo existía 1 categoría y 13 de los 14 artículos caían en un cajón "その他"; ahora el cajón queda vacío. Al añadir un cluster nuevo, decidir si encaja en una categoría existente o necesita una nueva |
| `/food/food-routes/{7 rutas}/` | publicado (7 artículos) | — | N/D | N/D — keywords propios de esta sesión (combos región+plato), sin research de Keyword Planner. Enriquecidos 2026-09-16 con menciones a rabo de toro/Córdoba (`sur-fritos-flamenco`) y butifarra/zarzuela (`este-paella-tapas`), huecos detectados al analizar el informe de bar/restaurante |
| `/food/seasonal-dishes/` + `winter/`, `spring/`, `summer/`, `autumn/` | publicado (hub insignia + 4 artículos) — creado 2026-12-02 | スペイン 季節 料理 / スペイン 冬・春・夏・秋 料理 | N/D | N/D — serie pedida por David para el carrusel «Cocina de invierno» (15 dic). Ver sección «Serie «季節の料理»» |
| `/food/jamon-iberico/` | publicado (artículo, insignia) | ハモン・イベリコ | N/D | N/D — creado 2026-09-14 a partir de material promocional de ASICI (evento sectorial en Tokio); no aparece en xlsx/docx. `region: "extremadura"` en frontmatter → aparece en `/regions/extremadura/`; `relatedFood` en Cáceres y Badajoz → tarjeta relacionada en ambas páginas de provincia |
| `/food/paella/` | publicado (artículo, insignia) | パエリア | 5k (nodo Nivel3 `/paella/`: 15k) | xlsx — coincide con el nodo planificado, pero el ángulo real cubre historia+格付け+técnica+レシピ, más una sección de E-E-A-T sobre el jurado del concurso nacional de paella de Japón (no solo "レシピ" como decía el título del stub original). `region: "comunidad-valenciana"` → `/regions/comunidad-valenciana/`; `relatedFood` en Valencia |
| `/food/spanish-wine/` | publicado (artículo, insignia) | スペインワイン | 5k (nodo Nivel3 `/wine/`: 15k) | xlsx — historia, clasificación DO/DOCa/crianza, 11 regiones, turismo enológico. Sin `region` (multi-regional por naturaleza, ninguna de las 8 regiones de `/regions/` domina); `relatedFood` en La Rioja, Barcelona y Cádiz (sedes del turismo enológico cubierto) |
| `/food/tapas/` | publicado (artículo, insignia) | タパス とは（文化・使い方） | 5k (nodo Nivel3 `/tapas/`: 15k) | xlsx — **divergencia de ángulo**: el nodo planificado era "タパス レシピ" (recetas); el artículo real cubre cultura del tapeo, tapa/ración/pincho y una selección curada de 10 tapas, para no competir con el glosario exhaustivo de `spanish-vocabulary` |
| `/food/spain-bar-restaurant/` | publicado (artículo, insignia) | スペイン バル レストラン マナー | N/D | N/D — cluster nuevo, no existe en xlsx/docx/csv; nace del análisis de una revista escaneada (bar/restaurante, etiqueta). **No confundir con el hueco `spanish-bars` de la nota food de abajo** — ese es バル東京 (bares españoles EN Japón, intención local); este es la etiqueta de bares EN España (intención de viajero), sin solapamiento |
| `/food/spain-dining-times/` | publicado (artículo, insignia) | — | N/D | N/D |
| `/food/spanish-vocabulary/` | publicado (artículo, insignia) | — | N/D | N/D — ampliado 2026-09-16 de ~180 a ~200 términos (café, sumiller, mosto, calimocho, butifarra, zarzuela, etc.) |
| `/food/spain-map/` | publicado (hub bespoke, no colección `articles`) | スペイン 地図 / 県別レストラン (concepto interno de esta sesión) | N/D | N/D — sin Keyword Planner |
| `/food/spain-map/{53 provincias}/` | publicado (colección `spain-map`, 53 páginas) | ver caso especial abajo | N/D | N/D |
| `/food/spain-map/[province]/[article]/` | ruta preparada, **0 páginas generadas hoy** | — | — | — |
| `/food/japan-map/` | publicado (hub bespoke, no colección `articles`) | — | N/D | N/D |
| `/food/olive-oil/` | stub, sin contenido | スペイン オリーブオイル | 5k (nodo Nivel3 `/olive-oil/`: 10k) | xlsx |
| `/food/restaurants-osaka/` | stub, sin contenido | スペイン レストラン 大阪 | 5k (nodo Nivel3 `/osaka/`: 10k) | xlsx |
| `/food/restaurants-tokyo/` | stub, sin contenido | スペイン レストラン 東京 | 5k (nodo Nivel3 `/tokyo/`: 15k, incluye バル東京) | xlsx |
| `/food/souvenirs/` | **eliminado 2026-09-16** — ver `/travel/souvenirs/` | — | — | El xlsx lo situaba bajo food, pero David decidió que el contenido de souvenirs encaja mejor en travel (intención de compra/viaje, no gastronómica). El stub (sin contenido, noindex) se borró en vez de dejarlo huérfano; no había nada indexado que redirigir |

**Nota food:** el nodo `/restaurants-in-japan/` del xlsx incluye スペイン バル 東京 (5k) dentro del mismo total que レストラン東京 — el plan docx lo separaba en un satélite propio (`spanish-bars`) que nunca se construyó como stub independiente.

**Interlinking hub-and-spoke (food, 2026-09-16):** los artículos insignia recientes (`jamon-iberico`, `paella`, `spanish-wine`, `spain-bar-restaurant`, `tapas`) están enlazados entre sí y con los 7 `food-routes` en ambas direcciones, evitando duplicar contenido: cada insignia cubre el ángulo profundo/técnico de su tema, mientras que los `food-routes` mantienen su ángulo regional/de maridaje y enlazan de vuelta al insignia correspondiente para quien quiera profundizar. `spanish-vocabulary` funciona como glosario exhaustivo al que todos enlazan en vez de repetir listas de vocabulario.

**Asociación a provincia y a `/regions/` (mecanismo, no solo food):** dos piezas de datos independientes conectan un artículo con la geografía:
1. `region: "<slug>"` en el frontmatter del artículo (slugs en `src/config/regions.ts`) → el artículo aparece automáticamente en el bloque "料理" de `/regions/{slug}/`. Solo se define si el artículo tiene una región dominante clara (paella→comunidad-valenciana, jamón ibérico→extremadura); se deja sin definir si es multi-regional (spanish-wine).
2. `relatedFood: ["/food/..."]` en el frontmatter de una entrada de la colección `spain-map` → hace aparecer una tarjeta con título/descripción reales en `/food/spain-map/{provincia}/`, resuelta dinámicamente contra la colección `articles` en `ProvinceRelated.astro`. **Este mecanismo llevaba tiempo roto** (el prop se recibía pero nunca se renderizaba, por colisión entre el icono `Map` de lucide-astro y el `Map` nativo de JS) — corregido 2026-09-15.
Desde el 2026-09-15, toda creación de artículo de food pregunta explícitamente si debe vincularse a alguna provincia/región concreta (ver memoria de sesión `feedback_ask_province_linking`).

### language

> **Replanteamiento (2026-11-02):** /language/ pasa de 36 STEP a un curso de 62 unidades A1-C2. La especificación, la semilla de unidades y la unidad modelo están en [`docs/language/`](docs/language/) (`curso-paso-a-paso.md`, `estrategia.md`, `units.json`, `examples/`); las reglas de trabajo, en la sección «Reglas de /language/» del CLAUDE.md. Esta tabla describe el estado previo al curso.
>
> **Prompt 1 (2026-11-02):** `dele-b1-tips` fusionada en `/dele/b1/` (sección 「合格のコツ」) con 301; DELE pasa a 9 páginas (1/9-9/9) en `course-sequence.ts`. 23 títulos y descriptions reescritos (tabla en el PR). Eliminado el H1 duplicado del cuerpo MDX en las 61 páginas de /language/ que lo tenían (el H1 visible es el del layout: `h1` del frontmatter o `title`). Las fichas de /language/ muestran siempre 「最終更新日」 (`updatedDate ?? pubDate`, igual que `dateModified`).
>
> **Prompt 2 (2026-11-02), infraestructura del curso:**
> - Colección `units` (loader `glob` en `src/content/units/<nivel>/<slug>.mdx`, id = ruta del archivo). Esquema zod en `src/content/config.ts`: los campos de contenido solo son obligatorios con `draft: false`.
> - Las unidades las genera el mismo catch-all `src/pages/language/[cluster]/[...article].astro`, con `src/layouts/UnitLayout.astro` y los componentes de `src/components/course/`. El cuerpo MDX usa `<VocabList>`, `<MiniQuiz>` y `<CultureNote>` sin `import` (los pasa el layout), con datos de `frontmatter`.
> - Borradores: no se generan en producción. En `astro dev` y en los previews de Cloudflare (rama ≠ main, vía `__SHOW_COURSE_DRAFTS__` en `astro.config.mjs`) sí, con `noindex` y aviso. Una unidad `existing` en borrador nunca se genera: su URL la sirve el artículo.
> - El build falla si una unidad publicada contiene `TODO:`, si una URL la generan a la vez una unidad y un artículo, o si una unidad publicada tiene menos de 5 enlaces internos entrantes (integración `course-link-check`).
> - Progreso sin cuenta en localStorage (`supein.course.v1`, `src/utils/courseProgress.ts`). Se ve en la cabecera de unidad, en las páginas de nivel (`LevelUnits`, 「続きから」) y en el hub (`CourseLevels`). Schema: `LearningResource` + `Quiz` por unidad, `ItemList` por nivel (solo publicadas) y `Course` en el hub.
> - Migas de /language/learn-spanish/: ホーム › スペイン語 › コース › nivel › página.
> - En producción, `CourseLevels`, `LevelUnits` y el `Course` del hub no se muestran hasta que las 62 unidades estén publicadas (`isCourseVisible()` en `src/utils/units.ts`); los previews los muestran siempre. El curso se publica entero o nada: `course-link-check` hace fallar el build si solo una parte de las unidades tiene `draft: false`.
> - `docs/language/` incluye también `cast.json` (reparto) y `prompts-claude-code.md` (prompts 0-9).
>
> **Prompt 9 (2026-11-02), reparto, preferencias y transparencia:**
> - Colección `cast` con el loader `file('docs/language/cast.json')`; las unidades la referencian en `cast`. `CastBadge` (retrato en `/images/course/cast/<id>-96.webp` desde el 4 de noviembre de 2026; antes, iniciales sobre color) va en la cabecera de cada unidad. `cast.json` lleva también `profile` (出身・仕事・趣味・目標…), que muestra /language/cast/ junto al retrato.
> - Fase A del plan del hub (`docs/language/plan-hub-embudo.md`, 4 de noviembre de 2026): 301 de `spanish-for-beginners`, de las seis páginas antiguas con `noindex` (`self-study`, `pronunciation`, `spanish-phrases`, `online-lessons`, `lesson-price`, `spanish-books`, borradas de `src/pages/language/`) y de la pronunciación por nivel A2-C1; las escuelas por ciudad cuelgan en las migas de `spanish-schools-in-japan` (`SCHOOL_CITIES` en `src/utils/articles.ts`). Eventos de GA4: `line_clicked` (el bloque se marca con `data-line-source`), `newsletter_signup` y `level_test_completed`.
> - Ilustraciones del curso (4 de noviembre de 2026): una escena por unidad en acuarela («Variante A», ver `docs/language/personajes.md`). Los originales están en `Imágenes/personajes/` (local, fuera de git); `npm run course:images` (`scripts/course/images.mjs`) los convierte a WebP de menos de 100 KB en `public/images/course/units/uNN.webp` y `public/images/course/cast/`, y escribe `image` (src, width, height) en cada unidad; el `alt` japonés se redacta a mano. `UnitLayout` muestra la escena antes del cuerpo con la nota de imagen generada por IA y la usa como `og:image` e `image` del JSON-LD.
> - Preferencias en localStorage (`supein.prefs.v1`, `src/utils/coursePrefs.ts`): variedad, ritmo, ejemplos y audio. `applyPrefs()` actúa sobre `html[data-variety]`, las filas de vosotros, `VocabList` (campo `la`) y los bloques `<Examples>`.
> - Páginas nuevas, generadas solo cuando el curso es visible (`[...index].astro` + `getStaticPaths` condicional): /language/cast/ (ItemList, sin Person), /language/learn-spanish/welcome/ (noindex) y /language/about-this-course/ (Article de David Recalde).
> - Test de nivel v2 (9 de noviembre de 2026, `level-test.mdx` + `LevelTestCard.astro`): 36 preguntas en seis bloques A1-C2 (3 de gramática, 2 de vocabulario y 1 de lectura; campos `skill`, `unit` y `passage` en el schema `levelTest` de `articles`). Un bloque se aprueba con 4 de 6 y el test se detiene en el primero no aprobado. El resultado da el nivel, las destrezas, los puntos que repasar y la unidad de inicio (la primera con error del bloque no aprobado, o el principio del nivel si hubo 2 aciertos o menos); con el curso oculto enlaza a la página del nivel en lugar de a la unidad. Guarda el resultado en localStorage (`supein.levelTest.v2`), envía `level_test_completed` con `level` y `start_unit`, y muestra una tarjeta de LINE (`data-line-source="level-test"`) que se cierra y no vuelve (`supein.lineCard.levelTest`).
> - Test de nivel v3 (16 de noviembre de 2026, decisión de David; sustituye a la v2): 60 preguntas, 10 por nivel (4 de gramática, 3 de vocabulario, 1 de lectura y 2 de comprensión auditiva), de menos a más difíciles y sin mostrar el nivel de cada una. Se responden todas, sin corrección durante el test; 「わからない」 cuenta como fallo. Fichas de una en una (la respondida sale por la izquierda), barra de 0 a 60 con hitos en 15/30/45, 「戻る」 y 「最初からやり直す」 con confirmación. El progreso se guarda en localStorage (`supein.levelTest.v3.progress`, con la huella de las preguntas: si cambian, se descarta) y se ofrece 「続きから」. Audio: dos reproducciones por pregunta y 「最後に回す」 (cuando vuelve, la ficha lo avisa y el botón pasa a 「今も聞けないので飛ばす（不正解になります）」). Desde el 18 de noviembre de 2026 (comentario de una usuaria que no pudo volver atrás), al responder la última pregunta no sale el resultado sino una pantalla de confirmación: cuántas respondió, 「わからない」 y audios saltados, con 「結果を見る」, 「飛ばした音声問題に答える」 y 「前の問題に戻って見直す」; el progreso se conserva hasta pulsar 「結果を見る」 (al recargar: 「全60問に回答済み」). Un nivel se alcanza con el 70 % (7 de 10) y el nivel estimado es el último alcanzado de forma consecutiva; si el siguiente tiene 5-6 aciertos, 「〜に近づいています」. El resultado (barras por nivel con sus colores, nivel en grande, aviso de que es un目安, destrezas, unidad de inicio, comparación con el intento anterior, LINE) se guarda en `supein.levelTest.v2` (mismo nombre: lo lee `CourseContinue`) con las respuestas. Página de soluciones `/language/learn-spanish/level-test/kaisetsu/`: noindex,follow, en `NOINDEX_PATHS` (fuera del sitemap), fuera de Pagefind (`BaseLayout searchable={false}`) y enlazada solo desde el resultado; marca las respuestas guardadas si coincide la huella. Preguntas y explicaciones en el frontmatter (`levelTest`, `skill: listening` + `audio`); utilidades en `src/utils/level-test.ts`. Audio: pistas en `src/data/level-test-audio.json` (voces fijas de `tts-voices.json`), `npm run tts:level-test` (genera, y con `--encode` publica los MP3 en `public/audio/level-test/` y escribe `src/data/level-test-audio-files.json`); una pregunta de audio solo aparece si su MP3 existe. `scripts/tts/gemini.mjs` reúne la sesión de Gemini (cuota, ritmo y gasto) que comparten `exam.mjs` y `level-test.mjs`. El artículo ya no lleva el nodo `Quiz` (las respuestas no se ven en la página) y en móvil no muestra el índice desplegable delante del test (`articleRole: diagnostico`). Eventos GA4: `level_test_start`, `level_test_progress` (cada 10), `level_test_audio_deferred`, `level_test_completed` (`level`, `start_unit`, `correct`, `unknown`) y `level_test_solutions_opened`. El aviso 「はじめる」 de `/language/` y `/learn-spanish/` (`CourseContinue`, que lee ese resultado o el progreso) lleva un botón × desde el 17 de noviembre de 2026: lo oculta en el navegador (`supein.courseContinue.dismissed`) hasta que cambia la recomendación (resultado nuevo del test u otra unidad completada) y envía `course_continue_dismissed`.
> - Test de nivel, palabras clave (8 de diciembre de 2026): título 「スペイン語レベルチェック無料テスト（A1〜C2）｜DELE・検定の前に実力診断」 y sección 「DELEなどの検定を受ける前のレベルチェック」, por 「スペイン語 検定 レベルチェック」 y 「スペイン語 レベル」 (muchas impresiones y casi sin clics). 「スペイン語検定 レベル」 y 「過去問」 siguen siendo del hub DELE, dele-vs-seiken y dele-self-study, a los que el test enlaza. Las tablas de resultados nombran cada nivel 「スペイン語A2レベル」 en lugar de 「A2ハブ」. Reparto en `docs/language/curso-paso-a-paso.md`. «HAZ FRESHNESS»: `updatedDate` 2026-12-08.
> - Colores de nivel (8 de noviembre de 2026): clases `.lv-A1` … `.lv-C2` en `global.css` (variables `--level` y `--level-ink`, tomadas de la imagen de la hoja de ruta A1→C2) y `.level-chip`. Se usan en la cabecera de la unidad (chip «A1 Acceso»), en la まとめ y en los botones 前のユニット／次のユニットへ (`UnitNav`, con el nivel de la unidad de destino). La まとめ la envuelve `src/plugins/rehypeUnitSummary.mjs` (rehype, solo en `src/content/units/`): desde el `## まとめ` hasta el final, en `<section class="unit-summary lv-XX">` con una línea de nivel y unidad; no hace falta tocar las unidades.
> - Hub del curso, fase B del plan (10 de noviembre de 2026, rama `launch/curso-completo`, se publica con el curso completo): `/language/` reescrito como guía de 勉強法 (arriba solo test de nivel, hoja de ruta y los seis niveles; comparación de cuatro formas de estudiar, 5 pasos, herramientas, DELE, recursos y escuelas; CollectionPage + ItemList con lo que enlaza). Componentes nuevos en `src/components/course/`: `CourseContinue` (「続きから」 según el progreso o la unidad de inicio del test, en el hub y la hoja de ruta), `RoadmapUnits` (unidades de cada nivel con 完了 en `/learn-spanish/`) y `LevelGrammarTable` (tabla 「文法の一覧（ユニット別）」 de los resúmenes de gramática, desde `canDo`). `CourseLevels` lleva el color del nivel y enlaces a 文法まとめ, 単語, 学習計画 y DELE; `LevelUnits`, el «仕上げ» (unidad de cierre + guía DELE). Se retiran los 36 STEP (`course-sequence.ts` solo conserva DELE y las series de /living/); el ItemList de la hoja de ruta pasa a las unidades publicadas. Páginas de nivel, resúmenes de gramática, vocabulario, planes de estudio (calendario de unidades por semanas), guías DELE y recursos enlazan a sus unidades.
> - Lanzamiento del curso (13 de noviembre de 2026, fase C): las 62 unidades publicadas a la vez; las unidades 1, 25, 37, 49 y 57 sirven las URL de sus antiguos artículos (retirados de `articles`). `LineCard.astro` (tarjeta pequeña de LINE que se cierra y no vuelve; `trigger` load o minitest, evento `minitestpassed` desde MiniQuiz). Simulacros: `ExamAudio.astro` lee `src/data/exam-audio.json`, que escribe `node scripts/tts/exam.mjs --encode` a partir de `docs/language/simulacros-audio.json`; sin archivo muestra 「音声準備中」.
> - Rediseño del hub /language/ (13 de noviembre de 2026, petición de David): tres bloques separados por el fondo — 01 無料コース, 02 DELE対策, 03 補助教材 (herramientas, recursos y escuelas) — y debajo el 勉強法 (comparativa y 5 pasos). `CourseLevels.astro` muestra una fila por nivel: tarjeta 「A1レベルの目次」 en el color del nivel (enlaza a la página del nivel) y las miniaturas numeradas de todas sus unidades (`uNN-480.webp`); marca las completadas y la última abierta (`courseProgress.lastVisited`, lo escribe `recordVisit` desde UnitLayout). `HubCard.astro`: tarjeta compacta (miniatura y título hasta 「｜」). Unidades: envoltorio `.unit-page.lv-XX` (franja de la cabecera, H2 y TOC en el color del nivel) y `TOC` con la prop `unit` (「ユニット16の目次」).
> - Ajustes del hub /language/ (13 de noviembre de 2026, David): los botones de はじめる (レベルチェック y ロードマップ) llevan la imagen de su artículo (getImage 480/800); los seis simulacros pasan al bloque 01, debajo del índice, en 3 + 3; el bloque 02 DELE対策 es un único botón (`.hub-feature`, imagen de dele-difficulty-guide) al hub DELE, que David decide mover a `/language/dele/` (archivo `src/content/articles/language/dele/index.mdx`, cluster `dele`; 301 desde `/language/learn-spanish/dele/` en `src/data/redirects.txt`; ver «Redirecciones» abajo). Las guías por nivel y de estudio conservan sus URL bajo `/language/learn-spanish/` y su miga pasa a ser ホーム › スペイン語 › DELE (`getArticleBreadcrumbs`). El cluster `dele` se trata como el curso en ArticleLayout, ArticleCard y la etiqueta de categoría. El hub DELE tiene la misma organización que /language/ (`DeleHub.astro`, que ArticleLayout pone a todo el ancho entre la cabecera y el texto cuando `articleRole: hub-dele`): はじめる (レベルチェック y curso, en azul con botón rojo), 01 guías A1-C2 en el color de cada nivel, 02 los seis simulacros (3 + 3), 03 guías de estudio y 04 el botón grande de fechas y precios; debajo, el texto 「DELEとは」. Sustituye a `DeleIndex.astro`. El ItemList de /language/ ya no lista las guías DELE, solo el hub.
> - Hub DELE como hub de pilar (14 de noviembre de 2026, David): `/language/dele/` deja de ser un artículo y pasa a `src/pages/language/dele/index.astro`, con la organización de /food/ (PillarHero con migas visibles, intro, カテゴリ y tarjetas `ArticleCard` por grupos: レベル別の試験対策, 難易度・試験の選び方, 勉強法・面接対策, 日程・費用・申込方法; un artículo DELE nuevo sin grupo cae en 「その他のDELEガイド」). Solo contenidos DELE: sin simulacros del curso, sin レベルチェック y sin enlaces al curso. Debajo, el texto de 「DELEとは」 (6 niveles, estructura, preparación), FAQ, fuentes y autor. Schema: CollectionPage + ItemList de las guías, FAQPage e imágenes 16:9/4:3/1:1 de `hero-dele-index.webp` (og:image de 1200). Se eliminan `language/dele/index.mdx`, `DeleHub.astro`, el `articleRole` `hub-dele`, el cluster `dele` en ArticleCard/ArticleLayout/articleCategory y su CSS; la secuencia DELE de course-sequence.ts empieza en `dele-vs-seiken`. Fechas del hub: publicado 2026-08-23, actualizado 2026-11-04 (constantes en la página).
> - URL del hub DELE (15 de noviembre de 2026, David): vuelve a `/language/learn-spanish/dele/` (`src/pages/language/learn-spanish/dele/index.astro`). Es la URL indexada desde agosto y la madre de las guías por nivel (`/language/learn-spanish/dele/a1/`…), así la jerarquía de URL coincide con la miga ホーム › スペイン語 › DELE. `/language/dele/` (solo 2 días en producción) pasa a 301 hacia la nueva y se elimina la regla inversa de `src/data/redirects.txt`. Las guías de estudio (`dele-*`) conservan su URL.
> - Auditoría de /language/ (15 de noviembre de 2026, David): (1) el hub muestra 「更新日」 y `dateModified` (constante `UPDATED` en `src/pages/language/index.astro`, solo cambia con «HAZ FRESHNESS») y migas visibles (PillarHero `breadcrumbs`); (2) enlaces internos: la guía de dificultad DELE desde las guías por nivel y los seis simulacros; los consejos de lectura y escucha desde los simulacros y la unidad de textos especializados; películas desde la unidad de registro coloquial; frases de viaje desde dos unidades A1; entrevistas desde la unidad de registro (B2); cómo memorizar vocabulario desde los seis vocabularios por nivel; (3) `npm run review:due [días]` (`scripts/check-review-dates.mjs`) lista los artículos con `contentReview.nextReviewDate` vencido o próximo. **En pausa** (marcados con `nextReviewDate` y la nota 【保留中】 en `reason`): DELE 2027 en `dele/dates-and-fees` (hecho el 2026-11-15 con el calendario general de cervantes.org, sedes de Japón, inscripción y oral; falta lo que publique el Cervantes de Tokio para 2027: convocatorias en Japón, cierre propio y tarifas, revisión 2026-12-01; resuelto el 2026-12-08 con la tienda online del Instituto Cervantes, ver «DELE en Japón: datos de la tienda online del Instituto Cervantes») y las cinco páginas de escuelas (2027-01-05: datos CRE y título 2027). Pendientes de datos de Search Console: fusionar `how-to-make-study-plan` con la hoja de ruta, unir las dos páginas de entrevistas, FAQ del hub con consultas reales y nuevas páginas por demanda.
> - Contenido de la auditoría (15 de noviembre de 2026): las guías DELE A2, B2, C1 y C2 se amplían con la estructura oficial (pruebas, tiempos, tareas, ítems, palabras y criterio de Apto) tomada de las guías de examen del Instituto Cervantes (A2 2020, B2 2014, C1 2024, C2 2024; examenes.cervantes.es está en mantenimiento y redirige a cervantes.org, así que se leyeron las copias del Internet Archive). C1 y C2 tienen desde 2024 tareas de mediación: se corrigen las descripciones antiguas («B2と似た構造», «統合課題») en las guías, el hub DELE, dele-difficulty-guide, c2/index y c1/study-plan, y los tiempos del oral A1/A2 en dele-oral-interview-guide. about-this-course explica el formato de las unidades, CORPES XXI, los audios y las ilustraciones con IA (el audio ya no figura como «準備中»). El bloque 03 del hub agrupa pronunciación, vocabulario, escucha y lectura en 「技能別の勉強法」. Las fechas visibles no cambian (necesitan «HAZ FRESHNESS»).
> - Hubs 勉強法 y スペイン語学校 (15 de noviembre de 2026, David): `/language/learn-spanish/study-methods/` reúne 技能別の勉強法, 学習ガイドとツール (conjugador incluido) y 学習リソース, con la comparativa de los 4 modos de aprender y los 5 pasos del autodidacta (antes en /language/); es la canónica de 「スペイン語 勉強法」. `/language/spanish-schools/` reúne la guía de Japón y las 4 ciudades, y enlaza /living/language-school/ como «スペインで学ぶ（留学）» (las escuelas en España irán aquí). Fuente única de grupos: `src/data/language-hubs.ts` (páginas de los hubs, banners de /language/ y migas: ホーム › スペイン語 › 勉強法 / スペイン語学校 › …). /language/ queda en bloques con banner (01 curso, 02 DELE, 03 conjugador + 勉強法, 04 escuelas), con título 「スペイン語を学ぶ｜無料コース（A1〜C2）・DELE対策・スペイン語学校」 y FAQ centrada en el curso para no competir con los hubs. Imagen nueva `hero-study-methods.webp` (1344×752) con recortes de schema; también recortes de schema para `spanish-schools-in-japan`. El 「更新日」 de /language/ sigue en el 14 de noviembre (cambiarlo necesita «HAZ FRESHNESS»).
> - Orden de /language/ (16 de noviembre de 2026, David): 01 無料コース, 02 スペイン語 動詞の活用ツール (bloque propio), 03 補助教材 (banner del hub 勉強法), 04 スペイン語学校, 05 DELE対策. Fondos alternos: 02 y 04 en azul claro (`.is-tools`, `.is-schools`); anclas e ItemList en el mismo orden.
> - Palabras clave y FAQ de los hubs de /language/ (16 de noviembre de 2026, David): mapa de búsquedas por hub en docs/language/curso-paso-a-paso.md («Mapa de palabras clave de los hubs»). /language/ pasa a «スペイン語学習サイト｜無料・登録不要の入門〜上級コース（A1〜C2）» con la sección 「スペイン倶楽部のスペイン語学習サイトの特徴」 y FAQ sobre la web y el curso; el hub 勉強法 gana 「勉強法で大切な3つのこと」 y 8 FAQ de 勉強法・独学; el hub DELE quita 「難易度」 y 「日程」 del título, convierte 「準備の始め方」 en 「DELE対策の進め方」 (4 pasos) y suma FAQ de nota de corte, fechas y estudio por libre; el hub de escuelas añade 「スペイン語学校を選ぶときのポイント」 y 5 FAQ sin repetir las de sus artículos. La hoja de ruta cambia la FAQ 「DELEと西検の違い」 por la correspondencia nivel ↔ DELE y la guía B2 reformula su pregunta de シャドーイング.
> - Redirecciones (13 de noviembre de 2026): fuente única `src/data/redirects.txt` (antes `public/_redirects`). `src/integrations/redirects.mjs` (última integración del build) escribe `dist/_redirects` con las reglas de comodín y las 100 más recientes (Cloudflare Pages solo aplicaba ~105: las reglas 106-113 daban 404 en producción, entre ellas las guías de viaje de Madrid, Segovia y Barcelona) y una página de respaldo en la URL de origen de todas las reglas sin comodín (meta refresh 0 + canonical + noindex; fuera del sitemap y de Pagefind). Valida destinos, orígenes que tapen páginas reales, repetidos y cadenas. `npm run redirects:check [url]` comprueba en vivo cada regla (301 en el borde o página de respaldo). El 301 del hub DELE pasa a ser una regla más (se retira la ruta del worker y su entrada en `_routes.json`). Si algún día hacen falta 301 reales para más de 100 reglas, la siguiente etapa es Bulk Redirects de Cloudflare (hasta 10.000 URL en el plan gratuito) sincronizado desde este mismo archivo.
> - Formularios (13 de noviembre de 2026): la CSP de `public/_headers` (desde el 9 de septiembre de 2026) no permitía `https://api.web3forms.com`, así que el formulario de contacto y 「間違いを報告」 fallaban sin llegar a enviarse (el último mensaje recibido es del 7 de septiembre). Se añade a `connect-src` (envío con fetch) y a `form-action` (envío sin JavaScript). Cualquier servicio externo nuevo al que se envíen datos desde el navegador tiene que entrar en la CSP.
> - Cloudflare Web Analytics (13 de noviembre de 2026): Cloudflare inserta su script de analítica (`static.cloudflareinsights.com/beacon.min.js`, que envía los datos a `cloudflareinsights.com`) y la misma CSP lo bloqueaba en todas las páginas desde el 9 de septiembre. Se añade `https://static.cloudflareinsights.com` a `script-src` y `https://cloudflareinsights.com` a `connect-src`, como indica la referencia de CSP de Cloudflare. Es gratuito, sin cookies y no toca el sitemap ni el schema; Google Analytics sigue siendo la analítica principal.
> - Tráfico interno en GA4 (17 de noviembre de 2026): abrir cualquier página con `?internal=1` marca ese navegador (`localStorage` → `supein.internal`) y `BaseLayout` envía sus visitas con `traffic_type: 'internal'`; `?internal=0` quita la marca. En GA4, el filtro de datos «Internal Traffic» (Administrar → Recopilación y modificación de datos → Filtros de datos) las excluye cuando está activo. Se usa marca por navegador y no por IP porque la IP de David cambia (casa, móvil).
> - Control de la CSP en el build (13 de noviembre de 2026): `src/integrations/csp-check.mjs` (`astro:build:done`, sobre `dist/_headers`) hace fallar el build si alguna `Content-Security-Policy` de `_headers` deja de permitir un servicio externo de la web: Web3Forms (`connect-src` y `form-action`, con el origen de `WEB3FORMS_ENDPOINT`), Google Analytics 4, Cloudflare Web Analytics, Metricool y YouTube (`frame-src`). Tiene en cuenta las directivas de reserva (`default-src`, `child-src`), los comodines y que haya varias CSP por ruta. Sin build: `npm run csp:check`. Con la CSP del 9 de septiembre habría fallado con los cuatro orígenes bloqueados.
> - Audio del curso (4 de noviembre de 2026): Gemini TTS con las voces fijas de `docs/language/tts-voices.json`. Desde el 12 de noviembre de 2026, Nivel 1 de pago con saldo prepago (10 peticiones por minuto, 100 al día); `scripts/tts/billing.mjs` marca el ritmo y lleva el gasto estimado en `audio-src/manifest.json` → `spend`, y los scripts se detienen antes de `billing.maxSpendJpy`. `npm run tts:generate` (`scripts/tts/generate.mjs`) genera los WAV en `audio-src/` (fuera de git); David escucha y aprueba por unidades (`npm run tts:encode -- --approve 2-5`), y `npm run tts:encode` (`scripts/tts/encode.mjs`, ffmpeg) los convierte a MP3 mono de 48 kbps, natural y lento (×0,8), en `public/audio/units/uNN/` y escribe `src/data/course-audio.json`. `UnitAudio` (después de la escena de la unidad) lista solo las frases con archivo, con 「ふつう／ゆっくり」 y `AiAudioLabel`; sin archivos no se muestra. El texto está en el HTML; el JavaScript solo reproduce (evento GA4 `audio_played`).
>
> **Prompt 3 (2026-11-02), conjugador (primer lote, 10 verbos):**
> - Motor de reglas en `scripts/conjugation/engine.ts`, tabla manual en `specs.ts` y tests con `node --test`. El generador (`npm run conjugation:generate`) escribe `src/data/conjugation/verbs/*.json`, `models.json` y `search-index.json`, además del CSV de irregulares en `docs/language/review/`.
> - Frecuencia del vocabulario de las unidades: `npm run vocab:rank` (`scripts/vocab/rank.ts`) toma el «Rango frec.» del diccionario de frecuencias del CORPES XXI (TSV local de 35 MB, fuera del repo por `.gitignore`) y lo escribe como `rank`. `VocabList` explica el orden y `UnitLayout` cita la fuente (`VOCAB_FREQUENCY_SOURCE` en `src/data/course.ts`) solo cuando la unidad tiene `rank`.
> - Páginas de verbo en `src/pages/language/learn-spanish/verb-conjugation/[verb].astro` (LearningResource + Quiz; 17 tablas de tiempo, con el imperfecto y el pluscuamperfecto de subjuntivo en -ra y en -se, y los irregulares resaltados). La página central sigue siendo el artículo `verb-conjugation.mdx`, con los componentes de `src/components/conjugation/` (buscador como isla con el índice cargado bajo demanda, tablas modelo, mapa de tiempos, 50 verbos).
> - Páginas de verbo con 目次 y botones flotantes (10 de noviembre de 2026): `[verb].astro` usa `content-grid` con `TOC` en la barra lateral (los H2 se listan a mano en `headings`, porque la página no es MDX), el 目次 plegable de móvil y `FloatingActions`. 「ほかの動詞の活用」 va dentro de `.prose` para que el TOC lo numere antes de la quiz y 出典.
> - Cabecera azul `CoursePageHeader` (10 de noviembre de 2026): las páginas de verbo, /language/cast/, /language/about-this-course/ y /language/learn-spanish/welcome/ pasan de la cabecera clara a la azul de las unidades (migas en blanco, título, datos y fecha). Ojo: `.page-container` fija `padding: 0 24px` y anula los `py-*` de Tailwind; el espacio bajo la cabecera lo da `.course-page-header + .page-container`.
> - Segundo lote del conjugador (10 de noviembre de 2026, rama `content/verbos-lote-2`): los 50 verbos tienen especificación, JSON y contenido editorial; las páginas de verbo salen de `VERB_CONTENT` y el índice del buscador marca con página todos los de `VERB_SPECS`, así que un verbo nuevo necesita las dos cosas en el mismo cambio.
> - Las unidades enlazan a las páginas de los verbos de su campo `verbs` (bloque 「このユニットの動詞」 en `UnitLayout`).

| URL real | Estado | Keyword principal | Volumen (bucket) | Fuente del volumen |
|---|---|---|---|---|
| `/language/` | publicado (hub) | スペイン語 | 5k | xlsx (HOME) |
| `/language/learn-spanish/` | publicado (artículo, insignia) | スペイン語学習 ロードマップ; 習得時間・勉強時間・何から始める (desde el 8 de diciembre de 2026; antes スペイン語 勉強, que es del hub 勉強法 y de /language/; reparto en `docs/language/curso-paso-a-paso.md`, «Mapa de palabras clave»; `updatedDate` 2026-12-08 con «HAZ FRESHNESS», también en las escuelas de Tokio y Osaka, cuya FAQ de tiempo se corrigió) | 5k (nodo Nivel2 `/learn-spanish/`: 25k) | xlsx + docx (única coincidencia exacta de ruta plan↔real entre las 3 fuentes) |
| `/language/learn-spanish/{A1–C2, DELE, guías}/` (52 páginas) | publicado (artículos) | — | **N/D — construido desde PCIC, no desde keyword research** | — |
| `/language/learn-spanish/dele-vs-seiken/` | publicado (artículo) | DELE 西検 違い / どちら | N/D | N/D — ver nota DELE abajo |
| `/language/learn-spanish/dele-oral-interview-guide/` | publicado (artículo) | DELE面接 / 口頭試験対策 | N/D | N/D — ver nota DELE abajo |
| `/language/learn-spanish/spanish-interview-questions-self-pr/` | publicado (artículo) | スペイン語面接 質問 / 自己PR | N/D | N/D — ver nota DELE abajo |
| `/language/learn-spanish/spanish-interview-practice/` | publicado (artículo) | スペイン語 模擬面接 | N/D | N/D — ver nota DELE abajo |
| `/language/learn-spanish/dele-difficulty-guide/` | publicado (artículo) | DELE 難易度 | N/D | N/D — ver nota DELE abajo |
| `/language/tokyo-spanish-schools/` | publicado (artículo, insignia) | スペイン語 教室 東京 | 5k (nodo Nivel3 `/schools-in-japan/`: 15k) | xlsx |
| `/language/osaka-spanish-schools/` | publicado (artículo) | 大阪 スペイン語 教室 | N/D | N/D — ranking CRE, no keyword research |
| `/language/yokohama-spanish-schools/` | publicado (artículo) | 横浜 スペイン語 教室 | N/D | N/D — ranking CRE, no keyword research |
| `/language/kyoto-spanish-schools/` | publicado (artículo) | 京都 スペイン語 教室 | N/D | N/D — ranking CRE, no keyword research |
| `/language/lesson-price/` | stub, sin contenido | スペイン語 レッスン 料金 | 5k (nodo Nivel3 `/pricing/`: 15k) | xlsx |
| `/language/online-lessons/` | stub, sin contenido | スペイン語 オンライン レッスン | 5k (nodo Nivel3 `/online-lessons/`: 15k) | xlsx |
| `/language/pronunciation/` | stub, sin contenido | スペイン語 発音 | 5k (nodo Nivel3 `/pronunciation/`: 15k) | xlsx (ruta exacta) |
| `/language/self-study/` | stub, sin contenido | スペイン語 独学 | 5k (nodo Nivel3 `/self-study/`: 15k) | xlsx |
| `/language/spanish-apps/` | stub, sin contenido | スペイン語 アプリ | 5k (nodo Nivel3 `/apps/`: 15k) | xlsx |
| `/language/spanish-books/` | stub, sin contenido | スペイン語 本 | 5k (nodo Nivel3 `/books/`: 15k) | xlsx |
| `/language/spanish-phrases/` | stub, sin contenido | スペイン語 フレーズ | 5k (nodo Nivel3 `/phrases/`: 15k, incluye 挨拶+旅行フレーズ) | xlsx |

**Nota DELE (silo面接/難易度, 2026-09-09):** `dele-vs-seiken`, `dele-oral-interview-guide`, `spanish-interview-questions-self-pr`, `spanish-interview-practice` y `dele-difficulty-guide` no vienen de ninguna de las 3 fuentes de este documento (xlsx/docx/csv) ni de PCIC — nacen de un análisis competitivo ad-hoc sobre Instituto Cervantes Tokio y de un listado de preguntas japonesas frecuentes en buscadores, ambos aportados fuera del flujo de Keyword Planner. Se enlazan entre sí y con `dele/index` para formar un silo interno sin solapar intención (examen DELE vs. entrevista de trabajo general vs. dónde practicar vs. dificultad por nivel). **`dele-difficulty-guide` reemplaza la idea original de un "hub de tasas de aprobación"**: se descartó tras verificar que ni el Instituto Cervantes ni el organismo del 西検 (公益財団法人日本スペイン協会) publican 合格率 oficiales por nivel — el artículo lo declara explícitamente en vez de estimar cifras. Por el mismo motivo, `dele-vs-seiken` tuvo sus cifras de precio (ya publicadas, no verificables) retiradas y sustituidas por enlaces a las webs oficiales.

### living

| URL real | Estado | Keyword principal | Volumen (bucket) | Fuente del volumen |
|---|---|---|---|---|
| `/living/` | publicado (hub) | スペイン 生活 | 5k | xlsx (HOME) |
| `/living/cervantes-webinar-experiencias-espana/` | publicado (artículo, insignia) | — | N/D | N/D |
| `/living/i-need-spain/{8 episodios}/` | publicado (artículos) | — | N/D | N/D — serie de entrevistas, no formaba parte de ningún plan de keywords |
| `/living/language-school/` | publicado (artículo, insignia) | スペイン 語学学校 | 5k (nodo Nivel3 `/language-schools/`: 15k) | xlsx |
| `/living/spain-visa/` | publicado (artículo, insignia — hub de visados) | スペイン ビザ | 5k (nodo Nivel2 `/visa/`: 15k) | xlsx |
| `/living/student-visa/` | publicado (artículo, insignia) | スペイン 学生ビザ | 5k (nodo Nivel3 `/student-visa/`: 15k) | xlsx |
| `/living/study-cost/` | publicado (artículo, insignia) | スペイン 留学 費用 | 5k (nodo Nivel3 `/cost/`: 15k) | xlsx |
| `/living/study-spain/` | publicado (artículo, insignia — hub de estudios) | スペイン 留学 | 5k (nodo Nivel2 `/study/`: 20k) | xlsx |
| `/living/university/` | publicado (artículo, insignia) | スペイン 大学 | 5k (nodo Nivel3 `/universities/`: 15k) | xlsx |
| `/living/work-in-spain/` | publicado (artículo, insignia — hub de trabajo) | スペイン 就職 | 5k (nodo Nivel3 `/jobs/`: 15k) | xlsx |
| `/living/work-in-spain/internship-spain/` | publicado (artículo, sub de work-in-spain) | スペイン インターンシップ | N/D | N/D — cluster nuevo, no existe en xlsx; nace de investigación ad-hoc sobre prácticas/visado (2026-10-28) |
| `/living/work-visa/` | publicado (artículo, insignia) | スペイン 就労ビザ | 5k (nodo Nivel3 `/work-visa/`: 15k) | xlsx |
| `/living/working-holiday/` | publicado (artículo, insignia) | スペイン ワーホリ | 5k (nodo Nivel3 `/working-holiday/`: 15k) | xlsx |

**Nota arquitectura living — de hand-coded a MDX real + secuencia numerada (2026-10-28):** estos 9 stubs se publicaron primero como páginas `.astro` con contenido escrito a mano (ver historial de PRs), pero quedaban fuera del sistema de カテゴリ/numeración del hub y sin `heroImage`. Se migraron al mismo patrón que `cervantes-webinar-experiencias-espana`: artículo real en `src/content/articles/living/{cluster}/{cluster}.mdx` + `src/pages/living/{cluster}/index.astro` reducido a 12 líneas (`getCollection` por cluster + `<ArticleLayout entry={entry} />`). El catch-all `src/pages/living/[cluster]/[article]/index.astro` sigue excluyendo los artículos cuyo slug coincide con el cluster (`article !== cluster`), así que esa ruta dedicada sigue siendo necesaria — lo que cambió es que ahora SÍ existe el `.mdx` insignia correspondiente (antes no existía ninguno, el contenido vivía solo en el `.astro`). `work-in-spain/index.astro` es la única de las 9 que no usa `articles[0]` a secas — busca explícitamente el archivo `work-in-spain.mdx` (`articles.find(...)`) porque ese cluster ya tiene 2 artículos (el insignia + `internship-spain.mdx`, sub-artículo).

El hub `/living/index.astro` agrupa las 9 + `internship-spain` (10 en total) bajo una única categoría "ガイド" — `categories` ahora admite un `clusterIds: string[]` opcional (en vez de un único `id` de cluster) para agrupar varios clusters bajo una misma etiqueta/ancla. El orden de visualización y el badge `GUIDE X / 10` salen de una nueva secuencia `livingGuides` en `src/data/course-sequence.ts` (mismo mecanismo que `step`/`dele` de スペイン語 — ver `src/utils/courseSequence.ts` y `StepIndicator.astro`, que ahora distingue 3 etiquetas: STEP/DELE/GUIDE). `PrevNextNav.astro` no necesitó cambios — ya es agnóstico al tipo de secuencia. Cada una de las 10 tiene su propia `heroImage` (Adobe Stock, recorte 2:1, <100KB).

Todo el contenido legal (tipos de visado, duración, requisitos, plazos de resolución) está sourceado a texto oficial: BOE (王令1155/2024号, en vigor desde 2025-05-20, sustituye al 557/2011; y Ley 14/2013 para el régimen de prácticas y el visado de búsqueda de empleo post-estudios), MOFA Japón (Working Holiday: edad 18-30, 1 año, cupo 700/año), y fedele.org/tokio.cervantes.es (FEDELE/DELE). Los precios de cursos de idiomas y coste de vida (`study-cost`) se marcan explícitamente como estimación de mercado, no dato oficial, al no existir estadística pública que los cubra.

### culture

| URL real | Estado | Keyword principal | Volumen (bucket) | Fuente del volumen |
|---|---|---|---|---|
| `/culture/` | publicado (hub) | スペイン 文化 | 500 | xlsx (HOME) |
| `/culture/facts/` | stub, sin contenido | スペイン 基本情報 | 500 (nodo Nivel2 `/about-spain/facts/`: 1.5k) | xlsx |
| `/culture/flamenco/` | publicado (artículo, insignia) — 2026-09-16 | フラメンコ | 500 (dentro del nodo `/about-spain/culture/`: 1.5k) | xlsx — coincide con el nodo planificado, pero **el ángulo real es distinto al título SEO original del shell**: el shell prometía "東京で見られる公演情報・教室情報" (dónde verlo/aprenderlo en Tokio); el artículo real se centra en España (historia, 3 pilares cante/guitarra/baile, tablao vs. teatro, etiqueta de observación), por no disponer de fuente fiable sobre la oferta en Tokio — título/descripción del shell ajustados para no prometer ese ángulo. `region: "andalucia"`; `relatedFood` en Sevilla, Granada y Cádiz |
| `/culture/history/` | stub, sin contenido | スペイン 歴史 | 500 (nodo Nivel2 `/about-spain/history/`: 1k) | xlsx + docx |
| `/culture/traditions/` | publicado (artículo, insignia) — 2026-09-16 | スペインの祭り | 500 (nodo Nivel2 `/about-spain/traditions/`: 1.5k, incluye お祭り+トマティーナ) | xlsx — coincide con el nodo planificado. Calendario de 18 fiestas (Fallas, San Fermín, La Tomatina, etc.) a partir del análisis de una revista escaneada. Sin `region` (multi-regional); `relatedFood` en las 17 provincias directamente implicadas (guipuzcoa, cadiz, santa-cruz-de-tenerife, valencia, alicante, cordoba, madrid, toledo, granada, navarra, la-coruna, malaga, la-rioja, barcelona, zaragoza, sevilla, cuenca) |

**Culture pasa de 0 a 2 páginas publicadas (2026-09-16)** — `/culture/traditions/` y `/culture/flamenco/` son los dos primeros artículos reales del pillar; `facts` e `history` siguen siendo stubs. Es también el pillar de menor volumen agregado de las 3 fuentes (~3k total vs. 500k+ de travel/football) — coherente con ser contenido de refuerzo de marca, no de captación.

**Guardrail a futuro (`/culture/history/`):** `traditions.mdx` menciona de pasada una recreación histórica (Moros y Cristianos) y `flamenco.mdx` cubre su propia historia (origen s. XV, cafés cantantes, etc.) sin invadir el terreno de una futura guía general de historia de España. Cuando `/culture/history/` se desarrolle, mantener esas menciones existentes breves y enlazar hacia él en vez de profundizar ahí.

**Ampliación 2026-09-16 — tablaos concretos:** a partir del mismo análisis de la guía de Madrid, se añadió una sección "マドリードのおすすめタブラオ" (Corral de la Morería, Tablao Flamenco 1911, Torres Bermejas) a `flamenco.mdx`, en vez de a `madrid-travel-guide.mdx` — decisión deliberada para concentrar toda la intención de búsqueda "フラメンコ" (incluida "マドリード フラメンコ タブラオ") en la página que ya es la autoridad temática del sitio, en lugar de fragmentarla entre pillars. `region: "andalucia"` se mantiene (representa la cuna cultural, no una limitación del contenido práctico) — mismo criterio que `spanish-wine.mdx` sin `region` pese a cubrir 11 regiones.

**Estudio de canibalización previo a `flamenco.mdx` (2026-09-16):** de las 13 menciones de "flamenco" en el sitio, ninguna era un desarrollo real — factor de precio/reserva en 4 artículos de `travel` (madrid-travel-guide, spain-tour-1week, budget-spain-tours, spain-budget-solo), FAQ práctica de `spain-map/sevilla`, ejemplo cultural suelto en 2 artículos de `language`, y color de entrevista en 3 artículos de `living` (incluida una sección propia en `chizuyo-in-sevilla.mdx` sobre japonesas que aprenden flamenco en Sevilla — angle de comunidad, no informativo). Se añadieron enlaces recíprocos hacia `flamenco.mdx` en todos esos puntos en vez de expandirlos ahí.

**Estudio de canibalización previo a `traditions.mdx` (2026-09-16):** de las 18 fiestas, 6 ya tenían alguna mención en el sitio (Fallas en `spain-map/valencia` FAQ + `budget-spain-tours` + una entrevista de `living`; Feria de Abril en `spain-map/sevilla` FAQ + `spain-tour-1week`; San Fermín y Semana Santa en `budget-spain-tours`/`spain-tour-1week`/`spanish-vocabulary`). Ninguna era un desarrollo real — todas eran factor de precio, aviso logístico, anécdota personal o contexto de vocabulario. Se añadieron enlaces recíprocos hacia `traditions.mdx` en esos puntos en vez de expandirlos ahí, dejando a `traditions.mdx` como único dueño de la intención informativa "qué es / cuándo es / qué pasa" para cada fiesta.

**Bug de rutas corregido en el mismo cambio:** los catch-all `[cluster]/[article]` de `culture`, `living` y `travel` no excluían los artículos insignia (slug === cluster) — el mismo bug ya corregido antes en `food` y `language`. En `culture` y `travel` era latente (sin insignia activo aún); en `living` **era un duplicado real en producción** (`/living/cervantes-webinar-experiencias-espana/cervantes-webinar-experiencias-espana/`), aunque ya mitigado con una lista hardcodeada — se generalizó al mismo patrón genérico `article !== cluster` que usan food/language.

**`ProvinceRelated.astro` generalizado:** el campo `relatedFood` resolvía solo contra artículos del pillar `food`; ahora resuelve contra toda la colección `articles` (cualquier pillar), con icono por pillar (`food`→UtensilsCrossed, `culture`→PartyPopper, resto→BookOpen) — necesario para que las tarjetas de provincia puedan enlazar a `/culture/traditions/`.

### football

| URL real | Estado | Keyword principal | Volumen (bucket) | Fuente del volumen |
|---|---|---|---|---|
| `/football/` | publicado (hub) | スペイン サッカー | 50k (150k agregando 2 KW secundarias) | `Keywords_Fútbol.csv` |
| `/football/el-clasico/` | publicado (artículo, insignia) | レアル マドリード バルセロナ | 5k (nodo: 22k) | `Keywords_Fútbol.csv` |
| `/football/fcbarcelona/` | publicado (artículo, insignia) | fc バルセロナ | 500k (nodo: 566k) | `Keywords_Fútbol.csv` |
| `/football/real-madrid/` | publicado (artículo, insignia) | レアル マドリード リーグ | 5k (nodo: 15k) | `Keywords_Fútbol.csv` |
| `/football/la-liga/` | publicado (artículo, insignia) | ラ リーガ | 500k (nodo: 505.5k) | `Keywords_Fútbol.csv` |
| `/football/spain-national-team/` | publicado (artículo, insignia) | スペイン 代表 | 500k (nodo: 555.5k) | `Keywords_Fútbol.csv` |
| `/football/japan-vs-spain/` | publicado (artículo, insignia) ★prioritaria en el plan | スペイン 日本 サッカー | 5k (nodo: 6k) | `Keywords_Fútbol.csv` |
| `/football/laliga-master/` | publicado (artículo, insignia) | サッカー 大学 | 5k (nodo: 10k) | `Keywords_Fútbol.csv` |
| `/football/spanish-vocabulary/` | publicado (artículo, insignia) | スペイン 語 サッカー 用語 | 500 (nodo: 2k) | `Keywords_Fútbol.csv` (bajo el nombre plan `spanish-football-terms`) |
| `/football/ferran-torres/` | publicado (artículo, insignia) | — | N/D | N/D — no aparece en `Keywords_Fútbol.csv` |
| `/football/japanese-players-laliga/` | publicado (artículo, insignia) | — | N/D | N/D |
| `/football/liga-f-women/` | publicado (artículo, insignia) | — | N/D | N/D |
| `/football/valencia-cf/` | publicado (artículo, insignia) | — | N/D | N/D |
| `/football/world-cup-2026/` | publicado (artículo, insignia) | — | N/D | N/D |
| `/football/football-coach-license/` | publicado (artículo, insignia) | — | N/D | N/D |
| `/football/lamine-yamal/` | publicado (artículo, insignia) | — | N/D | N/D |

**Football es el único pillar sin stubs** — los 15 clústeres tienen artículo publicado. También es el único pillar **ausente por completo del xlsx maestro** (que solo cubre language/travel/living/food/culture) — su research vive aparte en `Keywords_Fútbol.csv`, y solo cubre 9 de los 15 artículos reales; el resto se creó sin research documentado.

**Ampliación 2026-09-16 — sección "現地観戦ガイド" de `/football/la-liga/`:** a partir del análisis de una guía turística escaneada (`Escaneo/informe_completo_LaLiga.md`), se amplió esta sección (antes 3 párrafos breves) con: cómo comprar entrada (web oficial/taquilla/agencia-hotel), compra de merchandising antes del día del partido, logística del día (llegar con tiempo, comida limitada dentro del estadio, equipaje mínimo, ropa según clima) y etiqueta/seguridad (evitar colores del rival, respetar a la afición local). **Datos del informe descartados por obsoletos y NO usados**: lista de 20 clubes de temporada 2023-24 (el artículo ya tenía la lista real 2026-27), aforos de Bernabéu/Camp Nou (~75k/~98k en el informe vs. ~83.186 actual y ~62.600→105.000 en obras, ya documentados correctamente en `real-madrid.mdx` y `fcbarcelona.mdx`), y el rango de precios €20-170. Ningún artículo nuevo — el hueco era de profundidad dentro de una sección ya existente con la misma intención de búsqueda, no de cobertura ausente.

### Páginas de conversión — `/services/`

El xlsx maestro define un nodo `/services/` explícitamente marcado "SEO対象外" (no compite por keywords propias, recibe tráfico desde los clusters informativos): `/services/spanish-lessons/`, `/services/travel-consulting/`, `/services/study-abroad-support/`. **Actualización 2026-10-22: las tres SÍ existen hoy** (`src/pages/services/{spanish-lessons,travel-consulting,study-abroad-support}/index.astro`) — esta nota decía lo contrario y estaba desactualizada; se construyeron en algún momento entre el snapshot original y ahora sin registrarlo aquí. `robots.txt` bloquea `/services/` a propósito (coherente con "SEO対象外"), así que no indexan pese a existir.

## Imágenes para Google Discover (2026-11-10)

Google Discover exige imágenes de al menos 1200 px de ancho (con `max-image-preview:large`, que ya se añade en `SEO.astro`). Antes, el 88 % de los artículos tenía la imagen principal por debajo de 1200 px por la regla de WebP < 100 KB.

- **Varios tamaños de cada imagen:** el adaptador usa `imageService: 'compile'` (`astro.config.mjs`), así que Astro genera en el build los tamaños del `srcset`. Constantes y helper en `src/utils/images.ts` (`HERO_WIDTHS` 480/800/1200, `HERO_SIZES`, `discoverImage()`).
- **Hero de artículos** (`ArticleLayout`): `srcset` 480/800/1200 (y 1600 a sangre completa). Las provincias de spain-map ya no llevan foto de cabecera (desde el 17 de noviembre de 2026, minimapa): su `heroImage` se ve en la primera tarjeta de 「エリア別」 (o en 「食文化」) a 480/800 px y sigue siendo el og:image y el schema. El móvil carga 480-800 px (unos 20-40 KB); el escritorio y las pantallas de alta densidad, 1200 px.
- **og:image:** `discoverImage()` genera la versión de 1200 px (WebP q82), con `og:image:width`, `og:image:height` y `og:image:alt` reales. Nunca amplía: si el original mide menos, se queda en su tamaño.
- **Tarjetas** (`ArticleCard`): miniatura de 480/800 px por `srcset`; ya no cargan el original. Los llamadores pasan el `ImageMetadata` (`heroImage={a.data.heroImage}`), no `.src`.
- **Originales en `src/assets/hero/`:** al menos 1200×675 (WebP q85), para que quepa el recorte 16:9 a 1200×675; mismo encuadre que antes. No se sirven directamente. La regla de 100 KB se aplica a lo que carga el navegador en móvil, no a estos originales.
- **Curso:** `npm run course:images` escribe además `uNN-480.webp` y `uNN-1200.webp` (esta sin límite de 100 KB). `UnitLayout` los usa en el `srcset` y como `og:image`.
- **Originales locales:** la mayoría está en `Artículos/` (fuera de git). Se emparejaron con las imágenes publicadas por similitud visual (dHash + diferencia de píxeles) y se recortaron igual (125 imágenes, incluidas las 52 provincias).
- **Sin original en alta resolución (69):**
  - 42 cabeceras tipográficas del curso (niveles A1–C2 y DELE): se redibujaron a 1200 px con el mismo diseño (Noto Sans JP, mismo color y posición, `palt` en las de DELE con puntuación).
  - 27 fotos e infografías: se ampliaron a 1200 px (Lanczos + enfoque suave). Conviene sustituirlas por un original de ≥1200 px cuando lo haya: fútbol (Athletic, Atlético, El Clásico ×2, La Liga, Liga F, Messi vs Ronaldo, LaLiga Master, licencia de entrenador), Barcelona (Casa Batlló, Casa Milà, Palau Güell, Palau de la Música, Park Güell, Sagrada Familia ×3), comida (aceite de oliva, dulces, vocabulario de comida, provincia de Cádiz), Alhambra, calle de Madrid, banner vertical de regiones e infografías (ロードマップ, test de nivel, ley de Zipf).
- **Resultado (2026-11-10):** 332 de 332 páginas indexables de tipo artículo tienen la imagen principal a ≥1200 px (antes, 40).
- **Imágenes nuevas (regla de David, 2026-11-10): cada imagen nueva sale en 1200, 800 y 480 px.**
  - Imagen principal de un artículo: guardar el original a ≥1200 px en `src/assets/hero/`; Astro genera los tres tamaños.
  - Imágenes de `public/` (notas de prensa, cuerpo del artículo, home): `npm run images:variants -- <original> <destino-sin-extensión>` escribe `-1200.webp`, `-800.webp` y `-480.webp` (las de 480 y 800 px, por debajo de 100 KB). Usarlas con `srcset` (480w, 800w, 1200w).

## Schema de imágenes (2026-11-10)

El `srcset` (480/800/1200) es para el navegador; el schema es para Google y no lista los tamaños pequeños (podría elegir uno). Google recomienda en `image` varias versiones en alta resolución con proporciones 16:9, 4:3 y 1:1 (mínimo 50.000 píxeles; la principal, ≥1200 px de ancho para Discover).

- **`SEO.astro`** recibe `schemaImages` (y `imageWidth`, `imageHeight`, `imageAlt` para el og) y emite un `ImageObject` por proporción: `#primaryimage` (16:9, 1200×675), `#image-4x3` y `#image-1x1`, con medidas reales, `caption`, `creditText`, `copyrightNotice`, `license` y `acquireLicensePage`. El `WebPage` lleva `primaryImageOfPage` y `thumbnailUrl`; el `Article`/`NewsArticle`/`LearningResource` (y `Recipe`, etc.) lleva `image` con los tres `@id`, la principal primero.
- **Recortes** (`src/utils/images.ts`): `schemaImages()` para imágenes de `src/assets` (recorte sharp «attention», sin ampliar, 1200 px como máximo); `publicSchemaImages()` lee los archivos `-16x9`/`-1200`, `-4x3` y `-1x1` de `public/`.
- **Cabeceras tipográficas** (42 del curso + 3 infografías): no se recortan, porque se cortaría el texto. `src/assets/hero/schema/<nombre>-4x3.webp` y `-1x1.webp` amplían el fondo con el mismo color; `schemaImages()` los usa si existen.
- **Dónde:** artículos (`ArticleLayout`), guías de provincia (`ProvinceGuideLayout`), unidades (`UnitLayout`; `npm run course:images` escribe `uNN-4x3` y `uNN-1x1`) y notas de prensa (`newsroom/[slug].astro`; `npm run images:variants -- <original> <destino> --schema`; el 16:9 siempre sale a 1200×675).
- **Notas de prensa:** antes su og:image era el logo de la web; ahora es su imagen a 1200 px, con `srcset` en la página. El aniversario (2026-05-30) y el jurado de la paella (2026-06-07) no tienen original grande: su 16:9 es una ampliación.
- **Verificación (2026-11-10):** 430 páginas con imagen, 1290 `ImageObject` con medidas iguales a las del archivo, imagen principal siempre 16:9 y ≥1200 px, ningún 1:1 por debajo de 50.000 píxeles.

## Serie «ベストシーズン» (/travel/best-season/, 2026-11-30)

- **Hub** `src/pages/travel/best-season/index.astro`: gráfica de máximas por mes (`ClimateChart.astro`, 4 ciudades, paleta validada con el validador de dataviz; etiquetas directas, tooltip y tabla), resumen por estaciones y rejilla de los 12 meses (enlazada solo cuando el mes existe). Pasa a `index, follow` en cuanto hay un artículo; ya no está en `noindexPaths.ts`.
- **Meses**: `src/content/articles/travel/best-season/<mes>.mdx` (`cluster: best-season`) → `/travel/best-season/<mes>/` (slugs en inglés: `january` … `december`, en `MONTH_SLUGS`).
- **Datos**: `src/data/climate.ts`, normales de la AEMET 1981-2010 de 6 estaciones (Madrid Retiro, Barcelona Aeropuerto, Sevilla Aeropuerto, Granada Aeropuerto, Bilbao Aeropuerto, Santa Cruz de Tenerife) y salida/puesta de sol en Madrid el día 15. `ClimateTable.astro` (`month={n}`) pinta la tabla de cada mes. Fuente única: si cambian los datos, cambian a la vez el hub y los 12 meses.
- **Intenciones**: hub = «スペイン ベストシーズン»; mes = «スペイン X月 旅行/気温/服装»; las guías `/culture/<mes>-festivals/` se quedan con los festivales (sin clima) y se enlazan en ambos sentidos. Los festivos de cada mes cambian cada año: revisarlos al empezar el año.

## Serie «季節の料理» (/food/seasonal-dishes/, 2026-12-02)

- **Páginas**: insignia `src/content/articles/food/seasonal-dishes/seasonal-dishes.mdx` (ruta propia `src/pages/food/seasonal-dishes/index.astro`, como `spanish-desserts`) y `winter.mdx`, `spring.mdx`, `summer.mdx`, `autumn.mdx` (ruta genérica `/food/[cluster]/[article]/`). Cluster `seasonal-dishes`: en `slugToJapanese` (「季節の料理」), en `articleCategory.ts` y en el bloque 名物料理・食材 de `/food/` (más una pregunta en su FAQ).
- **Intenciones**: insignia = «スペイン 季節 料理» (resumen por estación + calendario mensual de fiestas y platos, sin repetir las fichas); estación = «スペイン 冬/春/夏/秋 料理». Estaciones meteorológicas: invierno dic–feb, primavera mar–may, verano jun–ago, otoño sep–nov.
- **Regla anticanibalización (David, 2026-12-02)**: cada plato o dulce tiene **una sola página de referencia**. Si ya lo explica otra página (las 10 rutas de `food-routes`, `spanish-desserts`, `paella`, `november-festivals`…), el artículo de temporada lo resume en dos o tres líneas y enlaza a su sección; solo los platos sin página propia se explican a fondo aquí (p. ej., roscón de Reyes, filloas, torrijas, mona, horchata, huesos de santo, membrillo). Polvorón y mazapán: mención breve hasta que exista el artículo de Nochebuena (pendiente del 22 dic), que será su referencia.
- **Interlinking**: cada estación enlaza a las otras tres y a la insignia; enlaces de entrada desde las 12 guías mensuales de ベストシーズン (párrafo «X月ならではの楽しみ»; diciembre, en la cosa n.º 7), 13 secciones de `food-routes`, 5 dulces de `spanish-desserts`, `november-festivals` y `december-festivals`. Botones `ProvinceLinkButton` en los platos ligados a una provincia. Sin campo `region` (los artículos son de varias regiones) y sin `relatedFood`: las páginas de provincia actuales (`ProvinceGuideLayout.astro`) ya no pintan `relatedFood` (`ProvinceRelated.astro` no lo usa ninguna página); muestran los artículos por el campo `region`.
- **Imágenes**: fotos de Wikimedia Commons con crédito en cada `figcaption` (autor enlazado + licencia), en `public/images/seasonal-dishes/<estación>-<plato>-{1200,800,480}.webp`; principales en `src/assets/hero/hero-seasonal-dishes-<estación>.webp` (1920×1080 o el mayor 16:9 posible) con `heroImageCredit`. La de la insignia es un mosaico 2×2 de cuatro fotos en dominio público o CC0 (lacón con grelos, rosquillas de San Isidro, salmorejo, huesos de santo).
- **Mantenimiento**: las fechas de fiestas (Fiestas de la Verdura, Aplec del Caragol, Festa do Marisco, temporada de sidrerías) y de Semana Santa/Lunes de Aguas son de 2026-2027: revisarlas cada año. Al crear el artículo de Nochebuena, enlazar desde «このほかの冬の甘いもの» (polvorón, mazapán).

## Indexación: auditoría de Search Console (2026-12-02)

Informe de páginas no indexadas (7 exportaciones «Coverage Drilldown», en `SEO/GSC/`) contrastado con el estado real de cada URL (curl) y con la inspección de URL de la API:

- **Página con redirección (66):** todas redirigen en un salto a una página 200 (spain-map-{provincia}, URL sin barra final, www/http, slugs antiguos). Es lo esperado; no se tocan.
- **Excluida por noindex (47):** paginación `/articles/N` (noindex,follow a propósito), hubs vacíos de `NOINDEX_PATHS`, y páginas de respaldo de redirecciones antiguas (noindex + canonical al destino). Las que ya tienen contenido o redirigen (`/travel/best-season/`, `/culture/history/`, `/language/spanish-apps/`…) se reindexarán solas.
- **Descubierta sin indexar (53):** 52 páginas de verbos del conjugador (Google rastrea el hub `/language/learn-spanish/verb-conjugation/` pero no entra en los verbos; solo `tomar` está indexado) y `/regions/canarias/`. Cambios: lista de los 53 verbos (componente `src/components/course/VerbIndex.astro`, por frecuencia del CORPES XXI) en la portada del curso `/language/learn-spanish/`, para que tengan enlaces desde una página fuerte además del hub; y `lastmod` en el sitemap.
  - **Seguimiento (2026-12-08):** 7 verbos con impresiones en 3 meses (tomar, hacer, estar, ser, haber, poder, tener); `ir` sigue «desconocida para Google» y `hablar`, «descubierta sin indexar». Por eso el conjugador recibe búsquedas como 「ir 活用」 o 「estar 点過去」. Cambios: título de las páginas de verbo con 「点過去・線過去など全時制」, enlaces del conjugador con el texto 「\<verbo> の点過去」/「\<verbo> の活用」 (hablar, comer, vivir, trabajar, volver, ser, estar, tener, ir, hacer), envío de los 53 verbos a Bing y solicitud de indexación en GSC de los más buscados. «HAZ FRESHNESS»: fecha 2026-12-08 en el conjugador (`updatedDate`) y en la unidad 14 (`updated`); las páginas de verbo conservan la suya (solo cambió el título). Reparto de búsquedas del conjugador: `docs/language/curso-paso-a-paso.md`.
- **`lastmod` en el sitemap** (`astro.config.mjs`, `buildLastmod()` + `serialize`): artículos = `updatedDate` o `pubDate` (misma URL que `getArticleUrl`); unidades = `updated`; verbos = `updated` de `src/data/conjugation/content.ts`. Hubs y páginas estáticas, sin fecha. Recordar: `pubDate`/`updatedDate` solo cambian con «HAZ FRESHNESS», así que el lastmod no refleja ediciones menores.
- **Bloqueada por robots.txt (3, `/services/*`):** el grupo `User-agent: Googlebot / Allow: /` anulaba el `Disallow: /services/` del grupo `*` (Google solo aplica el grupo más específico). Las tres pasan a `noindex,follow` (siguen «SEO対象外») y a `NOINDEX_PATHS`; se quita el bloqueo para que Google vea el noindex. (robots.txt se simplificó después a un solo grupo: ver «robots.txt y bots de IA».)
- **Página alternativa con canonical (1, `/?s={search_term_string}`):** venía de la `SearchAction` del schema `WebSite`, cuya URL no existe (el buscador es Pagefind) y cuyo resultado retiró Google en 2024. Se quita `potentialAction` de `SEO.astro`.
- **404 (67):** las de spain-map, guías antiguas y páginas de la web anterior ya redirigían (301). Se añaden 301 para las 7 que quedaban (`/food/spain-map-avila/`, `/living/study/`, `/living/student-visa/student-visa-application/`, `/living/working-holiday/working-holiday-conditions/`, `/language/learn-spanish/start-here/`, `/b1/subjunctive/`, `/travel/barcelona/gaudi-hidden-`). Se dejan en 404: `/upload/*.m3u8` (no son nuestras), `/api/subscribe` y `/cdn-cgi/l/email-protection`.
- **Rastreada sin indexar (2):** `/terms/` y `/rss.xml`, normal.
- **Revisión del 2026-12-03:** el 301 de `/food/spain-map-avila/` añadido en `redirects.txt` no funcionaba y daba 404. Lo mismo pasaba con cualquier `/food/spain-map-{provincia}/` de un solo segmento.
  - **Por qué:** `public/_routes.json` envía `/food/spain-map-*` al worker, y en esas rutas Cloudflare no aplica `_redirects`.
  - **Arreglo:** `src/pages/food/[...oldSpainMap].astro` redirige también las URL de un segmento, solo si la provincia está en `PROVINCES`, y se quita la regla inútil de `redirects.txt`.
  - **Regla general:** las redirecciones bajo `/food/spain-map-*` van en esa ruta, nunca en `redirects.txt`.

### robots.txt y bots de IA (2026-12-02)

Decisión de David: todos los rastreadores son bienvenidos, también los bots de IA de búsqueda, de agentes y de entrenamiento (GPTBot, ClaudeBot, Google-Extended, CCBot…).

- **Cloudflare:** en AI Crawl Control, Search, Agent y Training están en «Allow» y «Bot Preference Sync» está desactivado. Antes, Cloudflare servía su propio robots.txt gestionado, que añadía delante del nuestro `Content-Signal: ai-train=no` y unos 30 `Disallow` para bots de entrenamiento. Desde el cambio, el robots.txt servido es idéntico a `public/robots.txt`. Markdown for Agents requiere el plan Pro.
- **`public/robots.txt`:** un solo grupo `User-agent: *`. Un grupo con nombre anula por completo el grupo `*`; así se perdieron los `Disallow` de Googlebot (ver arriba). No se añaden grupos con nombre salvo que haya que tratar a un bot de forma distinta.
  - `Content-Signal: search=yes, ai-input=yes, ai-train=yes` declara los usos permitidos (contentsignals.org). Google ignora la línea.
  - `Disallow: /api/` (formulario de suscripción) y `Disallow: /cdn-cgi/` (rutas internas de Cloudflare que salían como 404 en GSC; ninguna página las carga).
  - Sin `Allow: /`: es redundante y, en los lectores que aplican la primera regla que coincide (como `urllib.robotparser`), anulaba los `Disallow`.
  - Dos `Sitemap`: `sitemap-index.xml`, con todas las URL indexables, y `rss.xml`, con todos los artículos ordenados por `pubDate`. Google recomienda combinar sitemap y feed, porque el feed le avisa antes de lo nuevo, que es lo que cuenta para Discover. Todas las URL del feed están también en el sitemap; si algún día el feed incluye páginas noindex, hay que filtrarlas en `src/pages/rss.xml.js`. El feed también se envió como sitemap en Search Console.
- **Comprobación tras cada cambio:** `curl https://supein.club/robots.txt` debe coincidir con el archivo del repo. Si aparecen líneas que no están en él, Cloudflare ha vuelto a activar el robots.txt gestionado.

## Crédito de la imagen principal (2026-11-30)

Si la imagen principal de un artículo es de terceros con licencia libre (Wikimedia Commons…), el frontmatter lleva `heroImageCredit` («Autor / CC BY-SA 4.0»), `heroImageCreditUrl` (página de la obra) y `heroImageLicenseUrl`. `ArticleLayout` muestra «写真：…» bajo la imagen y `SEO.astro` pone ese crédito y esa licencia en los `ImageObject` en vez del «© supein.club» por defecto (que solo vale para imágenes propias).

## Pie de la imagen principal (2026-12-09)

Bajo la imagen principal del artículo, `ArticleLayout` pone un solo pie, como en un periódico (decisión de David). Por orden de prioridad:

1. **`heroImageCredit`** (foto de terceros con licencia libre): «写真：Autor / licencia» (ver la sección anterior).
2. **`heroImageAi: true`** (generada con IA): «AIで生成した画像». Solo con IA confirmada: metadatos del original en `Artículos/` (C2PA / IPTC `trainedAlgorithmicMedia` / SynthID; las versiones `.webp` de `src/assets/hero/` los pierden) o confirmación de David.
3. **`heroImageDesign: true`** (gráfica, texto o ilustración hecha por el equipo, como las cabeceras de `/language/` o las miniaturas de 「在スペイン日本人」): «デザイン：スペイン倶楽部編集部».
4. **Sin licencia conocida:** nada.

Marcados el 2026-12-09: 186 artículos con `heroImageAi` y 64 con `heroImageDesign`. Las ilustraciones de `/language/` son diseño del equipo aunque su original lleve marca de IA (decisión de David): van con `heroImageDesign`. Pendientes de confirmar con David (sin pie): Cádiz, la Sagrada Familia terminada y las 12 de «mejor época» (`travel/best-season`). Las tarjetas y miniaturas no llevan pie; solo la cabecera del artículo.

## Casos especiales a documentar explícitamente

**`/food/spain-map/[province]/` — colección aparte, no artículos.** Vive en la colección `spain-map` (`src/content/spain-map/`, schema propio en `content/config.ts`), no en `articles`. 53 páginas. Confirmado archivo por archivo (ver `barcelona.mdx` como referencia completa): en general **no contienen nombres de restaurantes ni negocios concretos** — es overview editorial genérico (platos típicos, barrios, FAQ) más un botón de salida (`ProvinceMapEmbed.astro`, `<a href={mapUrl} target="_blank">`, **no es un iframe embebido**) hacia un mapa de Google Maps que el copy del propio sitio describe como "curado por スペイン倶楽部" — 5 de las 53 provincias (madrid, barcelona, sevilla, valencia, pais-vasco) son guías editoriales completas creadas el 2026-05-24 en una sesión anterior con Claude; las otras 48 son entradas ligeras creadas el 2026-09-07 en esta sesión. **Diferénciar claramente esta página de cualquier futura página de rankings de restaurantes reales** (el artefacto CRE — `<CRECard>`, ver sección CRECard de `CLAUDE.md` — sí muestra negocios con nombre, rating y reseñas; `spain-map` no).

**Primera excepción (2026-09-16):** `madrid.mdx` ahora sí nombra 3 restaurantes reales (Botín, La Bola, Lhardy) en una sección "歴史あるレストランを訪れる", a partir del análisis de una guía turística escaneada. Es una mención editorial de establecimientos históricos con contexto (no un ranking con rating/reseñas como el artefacto CRE), y encaja con la regla food=dónde comer — se decidió aquí en vez de en `madrid-travel-guide.mdx` (travel=qué visitar) precisamente por esa regla. Si se repite este patrón en más provincias, actualizar esta nota para reflejar que ya no es una excepción aislada.

**`/travel/barcelona/` vs `/food/spain-map/barcelona/`** (y el mismo patrón para cualquier otra ciudad): mismo nombre de ciudad, dos pillars distintos con intención distinta — `travel` = turismo/qué visitar/sitios; `food` = dónde comer. **Nunca fusionar ni compartir keyword principal entre ambos.**

**Estrategia SEO para los rankings CRE de restaurantes por provincia (`/food/spain-map/{provincia}/{especialidad}/`) — definida 2026-10-15, piloto Ávila:**

Arquitectura de 2 niveles ya prevista en el schema (`cluster: "spain-map-{provincia}"`, ruta `src/pages/food/spain-map/[province]/[article]/index.astro`, ver más arriba): la página madre de la colección `spain-map` se mantiene como overview genérico (nunca lista rankings de restaurantes con nombre propio salvo la excepción documentada arriba de Madrid), y cada "especialidad" vive en su propia página dentro de la colección `articles` (`src/content/articles/food/spain-map-{provincia}/{slug}.mdx`), con `<CRECard>`.

*Matriz de keywords (evita canibalización entre madre e hijas, y entre hijas entre sí):*

| Página | Keyword objetivo | Intención |
|---|---|---|
| madre `/food/spain-map/{provincia}/` | `{provincia} グルメ` | informativa general, sin rankings |
| `the-best-restaurants` | `{provincia} レストラン` / `高級` | comercial, ocasión especial |
| `cheap-restaurants` | `{provincia} 安い レストラン` | comercial, presupuesto |
| `tapas-bars` | `{provincia} タパス` / `バル` | comercial, cultura de bar |
| `places-to-discover-outside-the-city` (solo provincias grandes, si hay volumen) | `{provincia} 郊外 穴場` | long-tail, descubrimiento |

*Regla de decisión:* antes de crear sub-páginas en una provincia nueva, comprobar volumen de búsqueda real. Sin señal de búsqueda específica por categoría, un único ranking general en la página madre es preferible a desdoblar sin motivo.

*Plantilla de contenido por sub-página (evita thin content — no publicar nunca solo el `<CRECard>` pelado):* intro de 150-250 caracteres específico de esa categoría y provincia (no genérico) → `<CRECard>` → sección de 3-4 criterios/consejos en H3 propios de la categoría (ej. `the-best-restaurants`: cuándo reservar, rango de precio, ocasión; `cheap-restaurants`: rango de precio real, menú del día vs. carta; `tapas-bars`: diferencia tapa/pincho/ración, mejores horas, zona de bares) → FAQ de 3-4 preguntas únicas de esa categoría (nunca repetidas entre hijas ni con la madre) → bloque de provincias cercanas → enlace a `/food/spain-map/`.

*Interlinking (4 capas fijas):* (1) madre → cada hija existente, 1 enlace desde la sección `content` de `{provincia}.mdx`; (2) cada hija → madre, vía breadcrumb automático + 1 mención en el lead; (3) cada hija → `/food/spain-map/` (hub general); (4) cada hija → 3-4 "provincias cercanas" al cierre. **Nunca** enlazar las hijas de una misma provincia entre sí (evita inflar relevancia cruzada artificialmente).

*"Provincias cercanas" — curado manual, no el campo `region`:* se evaluó usar el campo `region` (agrupa por comunidad autónoma) como proxy de cercanía geográfica, pero se descartó por impreciso — Castilla y León agrupa 9 provincias que no son todas vecinas reales entre sí (ej. Burgos/León/Zamora/Soria no son vecinas de Ávila aunque compartan `region`). En su lugar, cada sub-página cita a mano sus 3-4 provincias **geográficamente colindantes reales** enlazando a `/food/spain-map/{provincia-vecina}/` (la página madre de esa provincia, nunca sus sub-páginas, para no sobrecargar). No existe campo de adyacencia geográfica en el schema — si se repite esto en muchas provincias, considerar añadir un campo `neighboringProvinces: string[]` a la colección `spain-map` en vez de hardcodearlo en cada artículo de `articles`.

*`itemType` del `<CRECard>`:* `["LocalBusiness", "Restaurant"]` para las 3 categorías (restaurantes y bares de tapas) — nunca el default `TouristAttraction` (Google no valida Review/AggregateRating sobre ese tipo, ver regla ya documentada en `CLAUDE.md`).

**Deuda técnica conocida:** `author: supeinclub-henshubu` en las 53 entradas de `spain-map` referencia un autor que **no existe** en `src/content/authors/` (verificado: no hay ningún archivo con ese slug). Inofensivo hoy porque `ProvinceGuideLayout.astro` nunca llama a `entry.data.author` para renderizarlo — pero pendiente de limpiar (apuntar a `david-recalde`, el autor real usado en el resto del pillar food) la próxima vez que se toque `spain-map`.

**`/articles/[...page]` reposicionada como hub de "novedades" (2026-09-16):** antes era un volcado cronológico genérico ("すべての記事") con las 6 páginas indexadas y la misma meta description duplicada en todas — sin enlace desde ningún nav/footer, solo descubierta vía sitemap XML, aunque sí enlazada desde la sección "新着" del home. Se realinea con esa etiqueta del home: título "新着記事一覧｜スペイン倶楽部", H1 y descripción propios, `dateModified` en el schema `CollectionPage` (fecha del artículo más reciente de todo el sitio, no solo de la página actual). Solo la **página 1 queda `index, follow`** — es la única con valor real de freshness; páginas 2+ pasan a `noindex, follow` (siguen paginando/enlazando, pero no compiten en el índice con contenido ya viejo). No se solapa con `/sitemap/` (esa es navegación curada por categoría; `/articles/` es el feed cronológico de novedades) ni con los hubs de pillar (esos targetean su propia keyword de categoría). Pendiente si se retoma: añadir un feed RSS (`/rss.xml`) como mecanismo complementario de freshness — no se implementó en este cambio.

**Feed RSS añadido (2026-09-17):** `src/pages/rss.xml.js` (paquete `@astrojs/rss`, ya instalado) genera `/rss.xml` como archivo estático en el build (site en `output: 'static'`, sin coste de rendimiento en runtime) — mismo criterio de ordenación que `/articles/` (todos los artículos no-draft, por `pubDate` descendente). Enlazado como metadato puro (`<link rel="alternate" type="application/rss+xml">` en `BaseLayout.astro`, sin botón visible en la UI — decisión explícita: la audiencia humana del sitio no usa lectores RSS, el objetivo es exclusivamente facilitar el descubrimiento de contenido nuevo a crawlers/agregadores/sistemas de IA) y referenciado también en `public/llms.txt`. Complementa (no sustituye) a `sitemap-index.xml`: el sitemap lista todas las URLs, el RSS destaca específicamente qué es nuevo y cuándo.

**Imágenes añadidas a los 6 artículos sin imagen del 2026-09-16 (2026-09-18):** `traditions.mdx`, `flamenco.mdx` y `souvenirs.mdx` recibieron su `heroImage` (generadas por IA, fotorrealistas, 1.91:1 salvo `hero-flamenco.webp`/`hero-souvenirs.webp` que salieron en 4:3 por defecto del generador — visualmente correcto igualmente, el ratio exacto no es estricto en el sitio); además 12 imágenes de cuerpo repartidas entre esos 3 artículos más `madrid-travel-guide.mdx` y `spain-map/madrid.mdx` (2 y 1 respectivamente). Convención confirmada al implementar: `heroImage` vive en `src/assets/hero/` (import de Astro, se re-optimiza en build), las imágenes de cuerpo van sueltas en `public/` (referenciadas con `<img src="/nombre.webp">`, sin procesar por Astro) — mismo patrón que `jamon-iberico.mdx`. `la-liga.mdx` recibió sus 2 imágenes de cuerpo (`grada-metropolitano.webp`, `merchandising-fc-barcelona.webp`) en un cambio previo del mismo lote.

**`souvenirs.mdx` ampliado + convenciones de marca y de imágenes IA (2026-09-18):** copy ampliado con historia/fundación de cada marca (Lladró 1953, Loewe 1846, Carmina 1866, Camper 1975, Pretty Ballerinas 2005/Mascaró 1918, Nanos 1963, Boinas Elosegui 1858 — verificado por búsqueda web antes de escribir, no inventado) y enlaces a sus webs oficiales; nueva sección "免税（タックスフリー）ショッピングについて" (sin solapamiento con ningún otro artículo del sitio, primera vez que se cubre el tema), verificada exhaustivamente contra fuentes oficiales (Agencia Tributaria, BOE) el mismo día tras detectar que el borrador inicial no mencionaba que el umbral mínimo histórico de 90,15€ fue **eliminado** por la Ley 6/2018 (en vigor desde el 5 de julio de 2018) — el folleto PDF oficial de la propia Agencia Tributaria sigue online desactualizado citando ese umbral, así que no basta con una sola fuente oficial si es un documento antiguo; contrastado también con la página web oficial vigente y con una ficha práctica del funcionamiento de los terminales DIVA (deben validarse con la mercancía en mano antes de facturar el equipaje). Enlace a la página oficial de Agencia Tributaria añadido en el cuerpo y en `sources`. **Convención nueva confirmada — enlaces a marcas comerciales**: `rehypeExternalLinks` en `astro.config.mjs` ya aplica `target="_blank"` + `rel="nofollow noopener noreferrer"` a **todo** enlace externo en el cuerpo markdown automáticamente (no requiere sintaxis especial, solo escribir el link markdown normal `[texto](url)`) — verificado en `dist/`. **Convención nueva confirmada — aviso de imagen generada por IA**: `ArticleLayout.astro` ya envuelve automáticamente cualquier `<img>` suelto en un `<figure>` con `<figcaption>` usando el `alt` como texto (ver script al final del layout) — para un aviso de IA explícito (distinto del alt descriptivo), envolver manualmente en `<figure><img alt="..."/><figcaption>※この画像はAIで生成したイメージです。記事内容を分かりやすく伝えるための参考画像としてご覧ください。</figcaption></figure>` (el script detecta el `<figure>` ya existente y no lo duplica). Aplicado a los 3 body-images de `souvenirs.mdx`; pendiente aplicar retroactivamente a las imágenes IA de `traditions.mdx`/`flamenco.mdx`/`madrid-travel-guide.mdx`/`spain-map/madrid.mdx`/`la-liga.mdx` si se retoma. **Regla de fuentes (aplicada retroactivamente a 9 artículos)**: nunca describir el origen de una fuente como "escaneada" (`スキャン`/`提供資料のスキャン`) — usar en su lugar `複数の文献資料を基にした編集部のまとめ` (equivalente a "recopilación de varias fuentes bibliográficas").

**`souvenirs.mdx` reposicionado como "souvenirs deluxe" (2026-09-18):** a petición de David, tras analizar 6 artículos externos sobre souvenirs españoles (hiddengem.guide, souvenirspain.com, spain.info, forbes.es, hola.com, yourfamilyinmadrid.com — filtrando solo ítems premium/artesanales, descartando imanes/llaveros/figuritas kitsch por no encajar en el posicionamiento deluxe): eliminada la sección "エル・カガネル" (no encajaba con souvenirs de gama alta) y eliminada por completo la sección "食べ物のお土産について" (el artículo ya no cubre souvenirs alimenticios — ese terreno queda para `spanish-wine.mdx`/`jamon-iberico.mdx`, sin necesidad de un enlace recíproco desde aquí). "革手袋" sustituido por "エスパドリーユ（高級仕立て）" (Castañer, 1927, inventora de la cuña de alpargata junto a Yves Saint Laurent en los 70 — dato verificado, no inventado). Añadidas 2 secciones nuevas en 伝統工芸: "トレドの刃物・剣" (forja Mariano Zamorano, 1951) y "マントン・デ・マニラ" (chal de seda bordada, origen Manila-Cantón-Sevilla). El hueco de エル・カガネル en ファッション・その他の逸品 se cubre con "モード・イビセンカ「アドリブ」" (Ibiza, única moda con denominación de origen de España). Todos los datos históricos verificados por búsqueda web antes de escribir.

**Nuevo artículo `food/souvenirs/souvenirs.mdx` — souvenirs alimenticios (2026-09-18):** creado para recuperar tráfico de `/food/souvenirs/spain-chocolate-gifts/` (artículo eliminado en `1ab2ac8`, redirigía a `/food/` genérico pese a tener impresiones/clics reales en GSC). Reparto de pilares resultante, limpio y sin solapamiento: `travel/souvenirs/` = deluxe/no alimenticio (artesanía, moda, marcas), `food/souvenirs/` = alimenticio (chocolate, turrón, mazapán, azafrán, aceite de oliva premium) — mismo patrón de bifurcación por intención que `/travel/{ciudad}/` vs `/food/spain-map/{ciudad}/`. **Colisión de slug evitada**: ambos artículos usan `cluster: "souvenirs"` (uno en pillar `travel`, otro en `food`) — como `ArticleLayout.astro` resuelve `relatedArticles` por `a.id.includes(slug)` (substring, no exact-match — ver línea ~49), un `relatedArticles: ["souvenirs"]` a secas matchearía ambos artículos; la convención usada (ya existente en el código, ver `jamon-iberico.mdx` → `"food/spanish-vocabulary"`) es cualificar con el pillar cuando el cluster es ambiguo: `"food/souvenirs"` / `"travel/souvenirs"`. **Redirect actualizado**: `/food/souvenirs/spain-chocolate-gifts/` en `public/_redirects` ahora apunta a `/food/souvenirs/` (antes a `/food/`) para no desperdiciar el tráfico. **Interlinking recíproco añadido**: `travel/souvenirs/` ↔ `food/souvenirs/` (intro de ambos + `relatedArticles`), `food/jamon-iberico/` y `food/spanish-wine/` → `food/souvenirs/` (cierre + `relatedArticles`), `spain-map/alicante.mdx` (turrón) y `spain-map/toledo.mdx` (mazapán) → `relatedFood` añadido. Cluster `souvenirs` añadido a la categoría "名物料理・食材ガイド" de `/food/index.astro`. Todos los datos de marca (Cacao Sampaka 2000, Enric Rovira 1993, Chocolates Valor 1881, Torrons Vicens 1775, Mazapán Santo Tomé 1856, Castillo de Canena 1780, D.O./IGP de Turrón de Jijona-Alicante y Azafrán de la Mancha) verificados por búsqueda web antes de escribir. **Pendiente detectado (no resuelto en este cambio)**: existe un hub vacío y noindexado en `/food/olive-oil/` (`src/pages/food/olive-oil/index.astro`, cluster `olive-oil` sin ningún artículo aún) pensado para una futura guía general de tipos/selección de aceite de oliva — distinto en ángulo del nuevo apartado "プレミアムオリーブオイル" de `food/souvenirs.mdx` (que es sobre marcas premium para regalo), pero mismo campo semántico: cuando se cree contenido en `food/olive-oil/`, diferenciar claramente el enfoque (selección/uso vs. marcas/regalo) y enlazar entre ambos.

**Sección "SNS" en la home (2026-09-17):** nueva sección 03 en `src/pages/index.astro` (特集 pasa de 03 a 04), muestra el artículo destacado en la última publicación de Instagram/X/Facebook (@supeinclub) — resuelve el problema de "link in bio" de Instagram, donde no se puede enlazar directamente a un artículo. Mecanismo: campo `socialFeatured: z.boolean().default(false)` en el schema de `articles` (paralelo al ya existente `featured` que alimenta 特集); se selecciona el artículo más reciente con `socialFeatured: true` (`allArticles.filter(...).sort(...)[0]`). Actualización manual por artículo cada vez que se publica un carrusel — David indica qué artículo, se le pone `socialFeatured: true` en su frontmatter (y se retira del anterior; invariante: solo uno activo a la vez). Mismo layout de card que 特集 (hero a sangre completa + resumen) para consistencia visual, pero diferenciado con eyebrow propio: número "03" + "@supeinclub" + iconos de Instagram/X/Facebook (mismos SVG que `Footer.astro`) en color de marca de Instagram (#C13584), sin botón de "seguir" (la card entera enlaza al artículo, no al perfil). Ejemplo usado en el primer despliegue: `food/jamon-iberico`.

**Sección "NEXT EVENT" en la home (2026-11-06):** sin número, entre 01 (categorías) y 02 (新着) en `src/pages/index.astro`. Muestra el próximo evento en el que participa スペイン倶楽部 a partir del campo opcional `event` (`name`, `startDate`, `endDate`, `hours`, `venue`) del schema de `press-releases`: se elige la nota cuyo evento aún no ha terminado (hasta el día siguiente a `endDate`, 0:00 UTC), por fecha de inicio más próxima, y la card (imagen de la nota, fechas, horario, recinto y resumen) enlaza a `/newsroom/<slug>/`. Si no hay ninguna, la sección no se genera; un script inline la oculta si el evento termina antes de la siguiente compilación. Para anunciar un evento basta con publicar su nota de prensa con `event`. Primer uso: Fiesta de España 2026 (14-15 de noviembre).

**Pie de la imagen principal de una nota de prensa (2026-11-10):** campo opcional `imageCaption` en el schema de `press-releases`; `src/pages/newsroom/[slug].astro` lo muestra bajo la imagen principal. Se usa para avisar de que una ilustración es una imagen generada (p. ej. 「※イラストはイメージです」), igual que en la versión .docx de la nota.

**`travel/souvenirs.mdx` ampliado — tejas/azulejos, cerámica regional y taracea (2026-09-18):** a petición de David, con 4 URLs externas como referencia (artesur.es, amazon.es, realfabrica.com, ceramicaramblena.com). Nueva sección "装飾タイル（アスレホ）" bajo リヤドロ, sobre azulejos pintados a mano de estilo sevillano y tejas conmemorativas personalizadas (nombres, aniversarios, profesiones) — conectada con la tradición granadina de placas de nombres de calle en cerámica Fajalauza. "地域ごとの陶器" ampliada con datos verificados por región (Fajalauza/Granada, Muel/Zaragoza, La Rambla/Córdoba, Manises/Valencia) y enlace a Real Fábrica como tienda que cura piezas de varias regiones a la vez. **Corrección de un error previo**: la sección decía "フォルニェス焼" para Granada — no existe tal nombre; el término correcto, verificado, es **Fajalauza** (esmalte azul cobalto y blanco predominante, no verde como se había escrito). "タラセア" ampliada con productos concretos (joyeros, tableros de ajedrez, bandejas, marcos), maderas nobles usadas (palosanto, sicomoro, nogal) y enlace a TaraceaGranada como tienda de referencia. Eliminada de `sources` la entrada "「¡Paraíso de las compras en España!」特集ページ" a petición de David — ya no debe aparecer como fuente en este artículo (verificar que no reaparezca en futuras ediciones).

**`travel/souvenirs.mdx` — más referencias y 7 imágenes (2026-09-18):** añadidas menciones a Art Escudellers (tienda de Barcelona en la histórica Carrer Escudellers, fundada en 1997 — año verificado por búsqueda web tras detectar y corregir un dato inventado en el primer borrador, "1941", nunca publicado), Aceros de Toletum (cuchillería/espadas de Toledo) y las abarcas menorquinas (calzado tradicional de Menorca, distinto de la alpargata — cuero + suela de goma en vez de esparto), con enlace a la ficha de producto de Real Fábrica. 7 imágenes IA añadidas (con figcaption de aviso): `fabrica-lladro-valencia.webp`, `azulejos-en-sevilla-plaza-espana.webp`, `acero-toledano.webp`, `manton-de-manila.webp`, `taracea-granada.webp`, `boinas-elosegui.webp`, `abarcas-menorquinas.webp` — quedan sin imagen únicamente ダマスキナード y カルミナ/ロエベ/カンペール/プリティ・バレリーナス/エスパドリーユ (comparten la imagen de cabecera de 革製品・シューズ).

**Corrección de atribución de imágenes en `travel/souvenirs.mdx` (2026-09-18):** David señaló que 3 de las 7 imágenes añadidas ese día (`boinas-elosegui.webp`, `taracea-granada.webp`, `abarcas-menorquinas.webp`) no eran generadas por IA sino extraídas directamente de las webs de terceros mencionadas en el artículo (Boinas Elosegui, TaraceaGranada, Real Fábrica) — riesgo real de copyright de fotografía de producto ajena, no solo una etiqueta incorrecta. Consultado con David, decisión: mantenerlas con atribución explícita ("画像提供：[marca]" en `alt` y `figcaption`, sustituyendo el aviso de IA que no aplicaba) en vez de sustituirlas por versiones generadas por IA. **Regla derivada — antes de aplicar la convención de figcaption de aviso de IA a una imagen nueva, confirmar primero si es realmente generada por IA o si procede de una fuente externa** (en cuyo caso corresponde atribución, no el aviso de IA). También se redujo el tamaño de 3 imágenes (`acero-toledano.webp`, `boinas-elosegui.webp`, `abarcas-menorquinas.webp`) con la clase `.img-vertical` (`max-width: 45%`, centrada) ya existente en `global.css` — no todas las imágenes de un artículo necesitan ir a ancho completo.

**`travel/souvenirs.mdx` — 7 imágenes más + romaji bajo las imágenes (2026-09-18):** confirmado con David antes de implementar (siguiendo la regla derivada del incidente anterior) el origen exacto de cada imagen: `camper.webp`, `carmina.webp`, `loewe.webp`, `nanos.webp`, `adlib-ibiza.webp` son fotos reales de las webs de esas marcas (atribución `画像提供：[marca]`, sin aviso de IA); `damasquinado.webp` es una foto real pero de origen no recordado por David (sin atribución de marca ni aviso de IA — se usa solo como imagen ilustrativa, caption neutro); `souvenirs-flamenco.webp` sí es generada por IA (aviso estándar). Todas las nuevas en tamaño reducido (`.img-vertical`) salvo indicación contraria. **Nueva convención — romaji bajo las imágenes**: a petición de David, cada `figcaption` incluye ahora el término original en español entre paréntesis (p. ej. `（azulejo）`, `（mantón de Manila）`, `（damasquinado）`) para que el lector japonés sepa escribir el término en el alfabeto latino — aplicado retroactivamente a todas las imágenes ya existentes del artículo. Cuando el caption ya es una marca en alfabeto latino (LOEWE, Camper, Carmina, Nanos) no hace falta duplicarlo. **Imagen agrandada**: `acero-toledano.webp` (sección トレドの刃物・剣) vuelve a ancho completo (sin `.img-vertical`) a petición de David.

**Nueva clase `.img-medium` (2026-09-18):** David consideró que el contraste entre imágenes a ancho completo y `.img-vertical` (45%) resultaba demasiado brusco/aleatorio visualmente en `souvenirs.mdx`, con 9 imágenes pequeñas. En vez de subir el `max-width` de `.img-vertical` (usada también en `jamon-iberico.mdx` y 6 artículos de fútbol, para fotos de retrato — cambiarlo ahí habría alterado su composición sin que se pidiera), se creó una clase hermana `.img-medium` (`max-width: 65%`, mismo comportamiento responsive) en `global.css`, y se migraron las 9 imágenes pequeñas de `souvenirs.mdx` a esa clase. Usar `.img-medium` por defecto para imágenes que deban verse más pequeñas sin resultar diminutas en el resto del sitio; reservar `.img-vertical` (45%) para fotos claramente verticales/retrato.

**FAQ añadidas a partir de un mapa de "preguntas relacionadas" (2026-09-18):** David compartió una captura de un árbol de preguntas relacionadas (tipo AlsoAsked) con raíz en "スペインお土産完全ガイド" — coincide con el título de nuestros artículos, señal directa de intención de búsqueda real. Del análisis: "スペインで買うべきブランドは？" aparecía repetida 3 veces (la señal más fuerte) → nueva FAQ en `travel/souvenirs.mdx` resumiendo las marcas del artículo; "スペインでしか買えないお土産のお菓子は？" → nueva FAQ en `food/souvenirs.mdx` sobre turrón/mazapán/chocolate como exclusivos de España. Descartadas por fuera de alcance: "スペインのお土産を日本で買うなら何がいい？" (compra en Japón, no en España — intención distinta a la de estos artículos) y la rama de "スペインに行くときの必需品は？" (NG conductas, palabras a evitar, sanitarios — posible artículo futuro de consejos de viaje, no una mejora de souvenirs).

**Roadmap SEO basado en GSC — Prioridades 1-4 ejecutadas, 5 replanteada (2026-09-20):** a partir de un informe SEO externo, contrastado contra el export real de Google Search Console (`SEO/supein.club-Performance-on-Search-2026-09-20.xlsx`) antes de actuar.

- **P1 — Anclas de El Clásico**: Google indexaba 6 H2 del artículo `el-clasico.mdx` como resultados de búsqueda independientes (anchor fragments `#...`), sumando 15.789 impresiones y 0 clics. Extraídos "歴代対戦成績" → `football/el-clasico/head-to-head.mdx` y "メッシ対ロナウド" → `football/el-clasico/messi-vs-ronaldo.mdx` (nuevos sub-artículos, mismo patrón que `schedule.mdx`, que ya demuestra que la extracción funciona: 2,75% CTR / posición 3.2 frente al 0% de las anclas). En el artículo principal, esas dos secciones quedan como teaser corto + enlace (mismo patrón ya usado para "次のエル・クラシコはいつ？" → `schedule.mdx`). Las secciones "起源" y "政治的・文化的背景" se dejan igual — no tienen cluster de búsqueda propio en GSC, forzarlas a página aparte sería fragmentación sin demanda real. **Corrección tras pregunta de David sobre canibalización**: el title/description originales de `el-clasico.mdx` reutilizaban literalmente la misma frase que `head-to-head.mdx` ("通算264試合は106勝106敗52分の完全な互角") — duplicado real detectado antes de publicar. Reescrito el title/description de `el-clasico.mdx` para enfocarse en su ángulo propio (origen, contexto político-cultural, nombres 名勝負), dejando la cifra exacta de récord como propiedad exclusiva de `head-to-head.mdx`.
- **P2 — Desambiguación de marca**: auditado todo `src/` y `public/` en busca de スペインクラブ (katakana) — no se encontró ningún uso, ya estaba limpio. Añadido `Organization` schema en la home (`@id: https://supein.club/#organization`, `alternateName: ["Club Español en Japón", "supein.club"]`, `sameAs` a las 5 redes sociales) — antes no existía y el `AboutPage` schema de `/about-us/` ya referenciaba ese `@id` sin que existiera, quedando huérfano. Añadida nueva sección "スペイン倶楽部とは？" al principio de `/about-us/` con respuesta directa (patrón `〜とは？` ya usado en el resto del sitio).
- **P3 — Páginas de club**: investigadas las conexiones con jugadores japoneses de los 3 clubs con impresiones significativas en GSC (Villarreal, Valencia, Sevilla). Villarreal (久保建英, cesión 2020-21) y Valencia (佐藤龍之介 primer japonés en el primer equipo, academia VCF Japón, Peña VCF Nippon) **ya tenían esta cobertura de forma completa** — no se tocaron. Sevilla no tenía ninguna mención; añadida sección "日本人選手との関わり" con 指宿洋史 (2011, debut en el derbi sevillano) y 清武弘嗣 (2016, fichado del Hannover 96, debut en la Supercopa de Europa vs Real Madrid) — todo verificado por búsqueda web antes de escribir. No se tocaron los títulos (D1): los 3 ya tienen un ángulo diferenciador propio y forzar "日本人選手" en el título habría sido keyword stuffing sin necesidad real.
- **P4 — Cluster La Liga**: `la-liga-guide` no es un cluster duplicado — es una URL antigua que ya redirige a `/football/la-liga/` (mismo patrón que `food/souvenirs/spain-chocolate-gifts`), su rendimiento en GSC es señal heredada en consolidación. Añadida FAQ "ラリーガ（ラ・リーガ）とは何ですか？" con respuesta directa a la query exacta.
- **P5 — Hub `/football/`** (replanteada, no ejecutada como se pedía originalmente): el informe externo pedía "ejecutar el pillar de 2.500-3.000 palabras" asumiendo que no existía — en realidad `/football/index.astro` ya es un hub completo: título ya alineado (`スペインサッカー入門｜リーグ・代表・クラブ解説`), `CollectionPage`+`ItemList` schema, `FAQPage` schema con 7 preguntas, tabla de 20 clubes, y 8 secciones H2 que resumen y enlazan a los artículos flagship correspondientes. Forzar 2.500-3.000 palabras de prosa original aquí duplicaría contenido ya cubierto en profundidad en `la-liga.mdx`, `el-clasico.mdx`, `spain-national-team.mdx`, etc. — rompería el patrón hub-and-spoke usado en todo el sitio. La posición baja (10.0) para una keyword tan competida como「スペインサッカー」probablemente responde a autoridad de dominio/enlaces, no a falta de contenido. No se tocó; recomendación pendiente de discutir con David antes de invertir más aquí.

**`messi-vs-ronaldo.mdx` — corrección de dato y datos nuevos (2026-09-20):** a petición de David, contrastado contra michelacosta.com/messi-vs-cristiano/el-clasico/ (sitio especializado en estadísticas comparativas). Corregido: la asistencia de Ronaldo en el Clásico eran 3 según la fuente inicial, pero michelacosta.com y una segunda búsqueda de verificación coinciden en **1 asistencia** — corregido antes de publicar (el dato de 3 no llegó a estar en producción). Añadido dato nuevo verificado: récord en finales (Messi 5 finales/3 victorias/6 goles/2 asistencias; Ronaldo 4 finales/1 victoria/5 goles/0 asistencias).

**Segunda revisión de canibalización el-clasico/head-to-head (2026-09-20):** David pidió una revisión más exhaustiva (no solo title/description) tras la corrección anterior. Encontrado un duplicado exacto de pregunta+respuesta en el `faq` frontmatter de ambos artículos ("エル・クラシコの対戦成績はどちらが上ですか？" con la misma respuesta palabra por palabra) — eliminada esa entrada de `el-clasico.mdx` (el teaser del cuerpo ya cubre el dato y enlaza a `head-to-head.mdx`, así que era redundante incluso dentro de la propia página). Revisadas también las FAQ de `messi-vs-ronaldo.mdx` y `schedule.mdx` contra las otras dos: las cifras que se repiten (Messi 26/Ronaldo 18 goles) son una restatement natural en preguntas distintas con redacción distinta, no copia literal — no requieren cambio.

**Tercera revisión de canibalización: H1 duplicado (2026-09-20):** David seguía preocupado por que Google no distinga las 3 páginas. Encontrado: `el-clasico.mdx` y `head-to-head.mdx` usaban literalmente la misma palabra "全記録" en su H1 (`h1` del frontmatter). Corregido el H1 de `el-clasico.mdx` a "エル・クラシコの歴史｜起源・背景・名勝負" (ya no reclama ser "el registro completo", que ahora es territorio exclusivo de `head-to-head.mdx`). De paso, se detectó que `el-clasico.mdx` tiene una línea `# ...` suelta al inicio del cuerpo del artículo (fuera del frontmatter `h1`) que duplicaba el H1 antiguo — actualizada para que coincida con el nuevo. **Hallazgo más amplio, no resuelto en este cambio**: esta línea `# ` suelta que repite el H1 en el cuerpo es un patrón preexistente en **82 archivos** del sitio (football, language/learn-spanish, travel/barcelona, travel/madrid) — no es un bug introducido en esta sesión, es una convención ya establecida de antes. Generaría técnicamente 2 elementos `<h1>` por página en todos esos artículos. No se ha tocado por ser un cambio de gran alcance fuera del pedido puntual de hoy — pendiente de decidir con David si merece una limpieza site-wide en otra sesión.

**Reversión de `head-to-head.mdx` (2026-09-20):** tras tres rondas de revisión de canibalización, David siguió sin ver claro el caso de negocio de esta página separada — con razón: a diferencia de `schedule.mdx` (fecha del próximo partido, intención claramente distinta y sensible al tiempo) o `messi-vs-ronaldo.mdx` (tema con identidad propia, la rivalidad de dos jugadores), el historial de resultados es simplemente un dato dentro de "qué es El Clásico", no una intención de búsqueda suficientemente diferenciada. Decisión: fusionar `head-to-head.mdx` de vuelta en `el-clasico.mdx` como sección completa (tabla de récord, desglose por competición, máximos goleadores) — el artículo principal vuelve a reclamar el título/H1 "全記録" (registro completo) al ser de nuevo su único dueño. Eliminado `head-to-head.mdx`, añadido redirect 301 `/football/el-clasico/head-to-head/` → `/football/el-clasico/` (la página había llegado a estar en producción brevemente). `messi-vs-ronaldo.mdx` se mantiene como página separada — su caso sigue siendo sólido y no se ha cuestionado. Lección para el futuro: antes de extraer una sección a página propia, comprobar que la intención de búsqueda es genuinamente distinta (como fecha vs. historia), no solo que Google la esté indexando como anchor fragment — eso último puede pasar con cualquier H2 sustancial, no implica automáticamente que merezca URL propia.

**Corrección: `head-to-head.mdx` no se había eliminado realmente de Git (2026-09-20):** al hacer el commit de reversión (`c5a433d`), el `git add` con lista explícita de archivos no incluyó la ruta del archivo eliminado — el `rm` fue solo a nivel de disco, nunca se comiteó como `git rm`. Resultado: el commit fusionado en el PR #315 seguía teniendo `head-to-head.mdx` (con su contenido antiguo) en el árbol de Git, aunque ausente en el disco local por una peculiaridad de `git checkout` (no restaura un archivo borrado sin comitear si el contenido del blob no cambia entre ramas). **Impacto real verificado: ninguno** — Astro construye desde el sistema de archivos, no desde Git, así que la página nunca se generó en ningún build; y en producción, la regla de `_redirects` intercepta la petición en el borde de Cloudflare antes de que importe el estado del archivo (confirmado con `curl -I` contra supein.club: 301, no la página). Corregido con un `git add` explícito de la ruta eliminada en este mismo commit. **Lección**: al eliminar un archivo, usar `git rm` o `git add -A`/`git add <ruta-borrada>` explícitamente — un `git add` con lista de archivos que omite una ruta borrada no la comitea como eliminada, se queda en un estado fantasma.

**`messi-vs-ronaldo.mdx` — imagen movida a hero + 2 fotos de prensa (2026-09-20):** la imagen que estaba suelta en el cuerpo (`/messi-cristiano.webp`) se movió a `src/assets/hero/hero-messi-vs-ronaldo.webp` y pasó a ser el `heroImage` del artículo (antes reutilizaba el hero genérico de `el-clasico.mdx`). Añadidas 2 fotos de prensa reales con crédito explícito (no generadas por IA, confirmado por David antes de implementar): `messi-cristiano-2010.webp` (SIU WU/AFP/Getty Images) y `messi-cristiano-saludo.webp` (Shutterstock), ambas en tamaño `.img-medium` con `figcaption` de crédito fotográfico en vez del aviso de IA.

**`food/souvenirs.mdx` — imagen hero + 6 imágenes de cuerpo (2026-09-20):** hero sustituido por `food-souvenirs-hero.webp` (David proporcionó dos candidatas de portada; se descartó la primera, `food-souvenirs.webp`, ya implementada un commit antes). 6 imágenes de cuerpo, todas reales (ninguna generada por IA, confirmado con David antes de implementar): `cacao-sampaka-bombones.webp`, `enric-rovira-chocolate.webp`, `chocolate-valor-edicion-limitada.webp` (extraídas de las webs oficiales de cada marca, sufijo `-website` en el archivo original), `turron-artesano-vicens.webp` y `mazapanes-santo-tome.webp` (también de las webs oficiales de Torrons Vicens y Santo Tomé) — todas con `figcaption` de atribución `画像提供：[marca]`, sin romaji porque el nombre ya está en alfabeto latino. `azafran.webp` y `aceite-de-oliva.webp` son fotos de banco de imágenes (no de marca, no IA) — caption neutro solo con el término en español, sin atribución de marca ni aviso de IA (mismo criterio que `damasquinado.webp` en `travel/souvenirs.mdx`).

**Enlaces de Google Maps en `spain-map/*.mdx` — bug de "Unsupported link" en la app de iOS (2026-09-20):** David reportó que al pulsar el botón de Google Maps de `/food/spain-map/asturias/` en el móvil (iOS), la app nativa de Google Maps mostraba "El vínculo no es compatible". Diagnóstico: los 53 `mapUrl` son enlaces cortos `maps.app.goo.gl` que apuntan a una **Google Maps "List"** (colección de sitios guardados, formato `/maps/@/data=!3m1!4b1!4m3!11m2!2s<id>!3e3`) — bug documentado en la comunidad oficial de Google Maps: los short-links a "Lists" fallan al entregarse a la app nativa en iOS con ese mismo mensaje, aunque el enlace resuelve correctamente en navegador. No es un problema de nuestro código (`HeroProvince.astro` y `ProvinceMapEmbed.astro` usan `<a href={mapUrl} target="_blank">` normal). **Fix aplicado**: resueltos los 51 short-links funcionales a su URL larga (`https://www.google.com/maps/@/data=...` o `.es` según el caso) vía `curl`/redirect, sustituyendo el `mapUrl` en cada `.mdx` — reduce un salto de redirección, mitigación documentada oficialmente (no elimina garantizado el bug de "List" en todas las versiones de la app, es un problema del lado de Google con ese formato). **Hallazgo colateral, no resuelto**: los short-links de `ceuta.mdx` y `melilla.mdx` devuelven **404** — están rotos, no solo incompatibles con la app, ni siquiera resuelven en navegador de escritorio. David confirmó que no tiene listas creadas para esas dos provincias — se dejan sin `mapUrl` funcional por ahora, pendiente de crear las listas y actualizar cuando estén disponibles.

**Hub /food/spain-map/ (17 de noviembre de 2026, mockup aprobado por David):** `src/pages/food/spain-map/index.astro` reescrito, primero para el móvil (en GA4 el móvil se iba a los 26 s y la página medía 12.700 px). Mapa arriba (`communityMap()` de `src/utils/spainMap.ts`: cada provincia con el `mapColor` de su comunidad y envuelta en un enlace a su guía; con JavaScript, el toque muestra antes una tarjeta con el nombre y 「ガイドを見る」, para no saltar de página por un toque impreciso). Accesos rápidos fijos y bloques: 01 las 17 comunidades (más Ceuta y Melilla) en banners horizontales con foto, bandera, frase gastronómica y botones de sus provincias (`src/data/spainMapCommunities.ts`: provincias, foto = `heroImage` de una provincia representativa, frase); 02 las 10 zonas de food-routes con la foto de su artículo (`Rail` con `desktopColumns={2}`: carrusel con flechas en el móvil, 2 columnas en escritorio); 03 banner a `/regions/` (las imágenes `banner-regiones-espana` de la home); FAQ (3 preguntas, `FAQPage`) y `CollectionPage` con `ItemList` de las 52 guías. Fuera la leyenda de 18 comunidades, la lista de 52 botones sin imagen y el índice lateral. `SpainMapSVG.astro` ya no lo usa ninguna página (se conserva como referencia del sistema de coordenadas que citan `FestivalMap` y `RegionHighlightMap`).

**Hub /food/ (18 de noviembre de 2026, mockup aprobado por David):** `src/pages/food/index.astro` reescrito con el patrón de hub (primero el móvil) para dar protagonismo a la スペイン美食マップ, que antes quedaba muy abajo. Cabecera navy compacta (migas, h1, 3 cifras: guías de provincia, zonas, artículos) y, justo debajo, 01 el mapa: `communityMap(..., { links: false })` (mismo dibujo por comunidades que /food/spain-map/, sin enlaces por provincia; el bloque entero es un único enlace al mapa, sin `<a>` anidados), botón 「美食マップを開く」 y 8 provincias populares. Accesos rápidos fijos (`top: 67px`) y bloques en `Rail` (flechas en el móvil, rejilla en escritorio): 02 名物料理・食材 (orden de visitas en GA4: spanish-desserts, paella, souvenirs, jamon-iberico, olive-oil; 3 columnas), 03 バル・レストラン文化 (tapas, spain-bar-restaurant, spain-dining-times), 04 las 10 zonas de food-routes en el orden de /food/spain-map/ (5 columnas, título corto antes de 「｜」) y 05 ワイン・歴史・語彙 + `RegionsBanner`. Los artículos salen de la colección por `cluster`; un cluster de comida sin bloque cae al final de 05. Debajo, 「目的別の読み方」 (los 4 párrafos de siempre), FAQ (6, `FAQPage`; la respuesta del mapa ya no habla de 「7つの美食ゾーン」), boletín, aviso, autor y otros pilares. Schema: `CollectionPage` + `ItemList` (mapa + 21 artículos). Componentes compartidos nuevos o ampliados: `src/components/RegionsBanner.astro` (banner a /regions/ con la panorámica de la home, prop `eyebrow`; lo usan /food/ y /food/spain-map/), `Rail.astro` con `desktopColumns?: number` (antes solo 2) y `communityMap()` con la opción `links`.

**Hubs /travel/ y /culture/ (18 de noviembre de 2026, mockup aprobado por David):** mismo sistema que /food/ (bloques numerados, accesos rápidos fijos a `top: 67px`, `Rail` con flechas en el móvil y rejilla en escritorio, guía de lectura + FAQ + autor abajo) pero con personalidad propia, pensados para que el lector siga leyendo. **/travel/ — «planifica tu viaje»** (`src/pages/travel/index.astro`): cabecera con foto (`vista-aerea-sagrada-familia`, LCP con `fetchpriority="high"`) y tarjeta 「目的から探す」 (行き先, 見どころ, モデルコース, 予算, 準備); 01 TOP5 de GA4; 02 destinos (Barcelona, Madrid, Segovia: guía + restaurantes de su provincia en /food/spain-map/ + su región en /regions/, y una tarjeta a /regions/); 03 ruta Gaudí numerada (8 guías en orden de lectura; otro artículo de Barcelona se añade al final); 04 「初めてのスペイン旅行」 en 4 pasos (incluye la お土産 de comida); 05 mapa gastronómico (`foodMapPreview()` de `src/utils/foodMap.ts`, compartido con /food/) y /regions/. **/culture/ — «la España del año»** (`src/pages/culture/index.astro`): cabecera con 「今月のスペイン」 (el HTML sale con el mes de la compilación en hora de Japón; un script con los datos de los 12 meses en `#cu-months` pone el mes real del lector, la imagen, el titular y el 「来月」); 01 calendario de 12 meses (artículo principal de cada cluster `*-festivals`; en el móvil arranca en el mes actual, marcado 「今月」); 02 revista (artículo que más retiene en grande + フラメンコ, 歴史年表, 祭り); 03 línea de 9 épocas que enlaza a cada capítulo `## ` del 歴史年表 (ids calculados como github-slugger); 04 días autonómicos (tag 自治州の日) + /regions/. En los dos, un artículo sin bloque cae en 「その他の…ガイド」, el tiempo de lectura sale de `readingTime` del frontmatter y los schemas son `CollectionPage` + `ItemList` y `FAQPage`. Las selecciones de GA4 (TOP5 de /travel/, artículo destacado de /culture/) están en `src/data/hubPicks.ts`: actualizarlas a mano cada pocos meses. Componentes nuevos: `HubCrossCard.astro` (tarjeta grande navy/white con foto o ilustración), `HubFaq.astro` y `HubClickTracking.astro` (evento GA4 `hub_card_click` con `hub`, `block` = `data-hub-block` de la sección, `position` y `link_url`; usar `data-hub-block` en cualquier hub nuevo). Fuera `PillarHero`, `RegionCTA` y las rejillas de `ArticleCard` por tags en estos dos hubs.

**Nombre del sitio en Google (18 de noviembre de 2026):** el schema `WebSite` (`SEO.astro`) dice `name: 'スペイン倶楽部'` y `og:site_name` decía «supein.club»; Google mostraba el dominio (por ejemplo, en 優先ソース). Ahora las dos señales dicen 「スペイン倶楽部」 y el `WebSite` lleva `alternateName: ['supein.club', 'Supein Club']`. Google decide el nombre que muestra y tarda semanas en actualizarlo.

**「優先ソース」 de Google (18 de noviembre de 2026):** `PreferredSourceCTA.astro` rediseñado: pregunta (「この記事は役に立ちましたか？」, configurable con `eyebrow`), título 「Googleでスペイン倶楽部を「優先ソース」に追加」, explicación fiel a la guía de Google (más presencia en 「トップニュース」 para quien elige el sitio; no cambia el posicionamiento normal) y botón 「Googleで追加する」. Enlace directo `https://www.google.com/preferences/source?q=supein.club` con diseño propio, sin el JavaScript de Google (sin cambios en la CSP). Ubicación: artículos, justo después del contenido (antes, al final de la página); unidades del curso, antes de la navegación; páginas de verbo, tras la quiz; provincias, tras el FAQ. Clics en GA4: `preferred_source_clicked` (`page`), desde `BaseLayout` con `a[data-preferred-source]`.

**「お気に入り」 (Favorites) de Google (2 de diciembre de 2026):**
- **Qué cambió:** desde el 1 de diciembre de 2026, Favorites sustituye a Preferred Sources y a las Discover Follows. El sitio favorito sale con la etiqueta 「お気に入り」 en 「トップニュース」 y tiene más opciones de aparecer como enlace de apoyo en AIモード y AIによる概要.
- **Qué pide Google:** cambiar el texto de los botones propios a 「お気に入りに追加」 ([guía](https://developers.google.com/search/docs/appearance/favorites?hl=ja)).
- **Cambios en `PreferredSourceCTA.astro`:**
  - Enlace nuevo: `https://www.google.com/preferences/favorites?q=supein.club`.
  - Título 「Googleでスペイン倶楽部を「お気に入り」に追加」 y botón 「お気に入りに追加」.
  - El texto explica Top Stories, AIモード y AIによる概要.
- **Qué no cambia:**
  - Se mantienen el diseño propio y la ausencia de JavaScript externo, así que la CSP no cambia.
  - Se conservan el nombre del componente, el atributo `data-preferred-source` y el evento de GA4 `preferred_source_clicked`, para no romper la serie de datos.
- **Botón oficial:** el de `publisher.js` (comprobado el 2 de diciembre) aún dice 「優先するニュース提供元に追加」 / «Add to Preferred Sources». Google no lo ha actualizado todavía; no se usa.
- **Requisito de Google:** el sitio debe estar incluido en las funciones de IA generativa de la Búsqueda (ajuste de Search Console).

**supein.club como proyecto de NODA (20 de noviembre de 2026, decisión de David):** supein.club es un proyecto de NODA (agencia de Tokio, noda.tokyo) y su herramienta de marketing. Cambios:
- **Pie (`Footer.astro`):** «© 2018–{año}» en lugar del año actual solo; el proyecto empezó en 2018. El enlace «by NODA» deja de llevar `nofollow` y `noreferrer` (`rel="noopener"`): transmite autoridad y NODA verá la procedencia de las visitas.
- **Schema (`SEO.astro`):** la `Organization` lleva `parentOrganization` con NODA (`@id: https://noda.tokyo/#organization`, con su LinkedIn e Instagram en `sameAs`). La web nueva de noda.tokyo debe usar ese mismo `@id` en su schema.

**Regiones (18 de noviembre de 2026):** las tarjetas de `/regions/` llevan la foto de su comunidad (la misma que el hub `/food/spain-map/`: `photo` de `src/data/spainMapCommunities.ts`, buscada por `communitySlug`), en horizontal en el móvil y con la foto arriba desde 640 px. Cada `/regions/{slug}/` tiene, bajo la cabecera, cinco botones a sus secciones (「{地方}の料理・サッカー・暮らし・旅行・文化」, con icono y número de artículos o 「準備中」); las secciones llevan `id` (`food`, `football`, `living`, `travel`, `culture`).

**Accesos rápidos fijos de los hubs de spain-map:** `top: 67px`, justo debajo de la cabecera fija de la web (`Navigation`, 64 px + 3 px de borde); con `top: 0` quedaban tapados al hacer scroll.

**Hub de cada provincia de spain-map (17 de noviembre de 2026, mockup aprobado por David):** `ProvinceGuideLayout.astro` deja de parecer un artículo y pasa a ser un hub, pensado primero para el móvil. Cabecera azul marino con minimapa de España (`src/utils/spainMap.ts`: el SVG de `public/spain-provinces.svg` con la provincia en rojo, las vecinas más claras y una etiqueta calculada con la caja del trazado, incluidos los recuadros con `transform` de Canarias, Ceuta y Melilla), enlace a `/regions/{comunidad}/` y fila deslizable de datos (名物, ベストシーズン, 予算, 県都). Accesos rápidos fijos y bloques numerados como `/language/` (clases `hub-block-*`): 01 rankings CRE en el orden de demanda de GA4 (コスパ → バル → デラックス), con el top 3 y la nota máxima sacados del cuerpo del propio artículo (`src/utils/cre.ts`); 02 名物料理 y 03 エリア en carrusel; 04 enlace a la lista de Google Maps; 05 artículos de la comunidad (campo `region` = slug de `src/config/regions.ts`, fuera los `spain-map-*`); 06 vecinas (lista 「近隣県のグルメガイド」 de los rankings); luego el texto MDX como 「{県}の食文化」, la guía práctica (enlace a `/food/spain-bar-restaurant/` y `/food/spain-dining-times/`, en lugar de las 6 tarjetas genéricas que se repetían en las 52 páginas) y el FAQ. Los bloques sin datos no se pintan y la numeración se ajusta. Schema: `CollectionPage` (con `AdministrativeArea` e `ItemList` de los 3 rankings) + `FAQPage`; se retira el `LocalBusiness`/`Restaurant` que no correspondía a la página. Carruseles con `src/components/Rail.astro` (flechas, aviso 「スワイプ」 y degradado; solo aparecen si hay algo que desplazar). Datos auxiliares en `src/data/provinces.ts` (código ISO y nombre en español). Retirados `HeroProvince`, `ProvinceQuickGuide`, `ProvinceSpecialties` y `ProvinceNeighborhoods`, y de 48 cuerpos el párrafo 「上部の地図から…」 (el mapa ya no está arriba).

**名物料理 y エリア別 de Castilla y León (19 de noviembre de 2026):** las 9 provincias pasan de 1 plato y 1 zona a 3–5 platos y 2–4 zonas (32 y 29 en total), todos con foto. Solo datos contrastados: los platos salen de las fichas oficiales de platos típicos de turismocastillayleon.com y los sellos (DOP, IGP, Marca de Garantía) de los pliegos o de los consejos reguladores. Los platos sin una foto fiable se dejaron fuera (sopas de trucha, guiso de cangrejos, chanfaina, mantequilla de Soria, tarta costrada, pichón estofado, bacalao a la tranca, cañas zamoranas). Zamora tenía como plato principal las judías del Barco de Ávila; ahora es el arroz a la zamorana (también en `mainDish`, `description`, `lead`, `tags` y `entities`) y las judías pasan a Ávila. Esquema: `neighborhoods` admite `image`/`imageAlt`, y los dos arrays admiten `imageCredit` («autor / licencia») e `imageCreditUrl` (ficha de Commons), que `ProvinceGuideLayout` pinta bajo la foto como 「写真：…」. Cada zona usa su foto; la primera sin foto propia hereda la de cabecera, como antes. Fotos: 45 de Wikimedia Commons (CC0, dominio público, CC BY o CC BY-SA) y 1 de Adobe Stock, en `src/assets/specialties/` (platos) y `src/assets/areas/` (zonas, carpeta nueva), recortadas a 16:10 y en WebP de menos de 100 KB (800–1200 px; las tarjetas cargan 480/800). Para el resto de provincias: mismo método (ficha oficial de la comunidad + foto con licencia y crédito).

**`culture/traditions.mdx` — 13 imágenes nuevas + sustitución de la de Fallas (2026-09-21):** completadas 13 secciones de fiestas que no tenían imagen de cuerpo (タンボラーダ, カーニバル, モロス・イ・クリスティアノス, パティオ祭り, 聖体祭, サン・フアンの火祭り, サンティアゴ祭, フェリア・デ・マラガ, ラ・トマティーナ, リオハの収穫祭, ラ・メルセ祭, エル・ピラール祭, サフラン祭り) — queda sin imagen únicamente サン・イシドロ祭 (Madrid, no se proporcionó archivo). Sustituida además la imagen de ファジャス（バレンシア）por una nueva (`fallas-valencia.webp`, mismo nombre de archivo en `public/`, contenido reemplazado) — no confundir con el `heroImage` del artículo (`hero-traditions.webp`, archivo distinto, no tocado). **Nueva variante de caption para imágenes IA**: a petición de David, las 14 imágenes de este lote llevan `画像はAIで生成した概念的なイメージです。祭りならではの雰囲気を表現するための参考画像としてご覧ください` en vez del aviso estándar usado en otros artículos — mismo propósito (avisar que es IA), redacción ligeramente distinta para enfatizar que son imágenes conceptuales/idiosincráticas de cada fiesta, no fotos documentales. Todas en `.img-medium`. Las 3 imágenes preexistentes del artículo (セマナ・サンタ, フェリア・デ・アブリル, サン・フェルミン祭) no se tocaron — siguen como `<img>` suelto sin `<figure>`/aviso, fuera del alcance de este cambio.

**Nueva clase `.img-rounded-80` — solo para las 14 imágenes de `traditions.mdx` (2026-09-21):** David pidió poner "todas las imágenes" al 80% de ancho con esquinas redondeadas; confirmado con él que se refería únicamente a las 14 imágenes recién añadidas en `culture/traditions.mdx`, no un cambio global. En vez de modificar `.img-medium` (usada en muchos otros artículos ya revisados), se creó una clase hermana `.img-rounded-80` (`max-width: 80%`, `border-radius: 12px`, mismo comportamiento responsive) en `global.css`, y se migraron las 14 imágenes de `traditions.mdx` a esa clase. **Extendido a las 3 imágenes restantes (2026-09-21, mismo día)**: David señaló que quedaban 3 imágenes preexistentes sin tocar (セマナ・サンタ, フェリア・デ・アブリル, サン・フェルミン祭) — se les añadió también `class="img-rounded-80"`. Ahora las 17 imágenes de cuerpo del artículo usan la misma clase; las 3 preexistentes siguen sin `<figure>`/caption manual (el script de auto-wrap de `ArticleLayout.astro` les sigue generando el `<figcaption>` a partir del `alt`).

**Píxel de Metricool sin trackear el sitio desde hacía días — causa: `loading="lazy"` (2026-09-21):** David recibió un aviso de Metricool de que no detectaban la web desde hacía días. El píxel (`<img>` de 1×1, `display:none`, en `BaseLayout.astro` justo antes de `</body>`) ya estaba instalado con el hash correcto — el problema era que el commit `161a875` (2026-09-09, auditoría de rendimiento) le había añadido `loading="lazy"`. Al no tener caja en el layout (`display:none`), el navegador nunca lo considera "cerca del viewport", así que con lazy loading la petición de red nunca llega a dispararse — coincide con los ~12 días transcurridos desde ese commit. **Fix**: quitado `loading="lazy"` solo de este `<img>` (el del logo del footer, que sí es visible, se queda igual). **Lección**: nunca aplicar `loading="lazy"` a una imagen de 1×1/`display:none` (píxeles de tracking) — solo tiene sentido en imágenes con caja real en el layout.

**`football/real-sociedad.mdx` — ampliación con datos verificados + 16 imágenes + sección Reala Nippon (2026-09-21):** a petición de David, contrastado contra 3 fuentes (web oficial `realsociedad.eus/es/club/historia`, Wikipedia "Real Sociedad de Fútbol" y "Historia de la Real Sociedad de Fútbol") antes de escribir. **Corrección de un dato erróneo**: el artículo decía que el título de "Real" se concedió el 10 de febrero de 1910 — las 3 fuentes más una búsqueda de verificación independiente coinciden en **11 de febrero de 1910**; corregido en el cuerpo y en la FAQ. **Sección nueva**: el origen del primer título de la historia del club (Copa del Rey 1909), jugado bajo el nombre prestado "Club Ciclista de San Sebastián" por no tener aún el registro legal a tiempo — dato que ya estaba en la FAQ preexistente pero nunca explicado en el cuerpo; ahora tiene su propia subsección con imagen de época. **Sección de Copa del Rey reestructurada**: antes solo cubría 2019-20 y 2025-26 en el cuerpo (1986-87 solo aparecía en la FAQ) — ahora las 3 conquistas "oficiales" (1986-87, 2019-20, 2025-26) tienen su propio párrafo e imagen, dejando 1909 en la sección de fundación por su naturaleza de origen distinta. Añadido dato verificado sobre Luis Arconada (portero icónico de la era 1980-82) y detalle del partido de cada título de liga (fechas, marcadores, alineación). **Nueva sección "日本の公認サポーターズクラブ「Reala Nippon」"**: verificado que es la primera peña oficial de la Real Sociedad en el continente asiático, fundada en 2020 por 7 jóvenes de Tokio/Yokohama, primera presidenta Mio Ortiz (mujer que vivió en Donostia) — fuente: euskalkultura.eus. Su 5º aniversario (2025) coincidió con la gira de la Real por Japón (V-Varen Nagasaki y Yokohama FC, junio 2025) — fuente: búsqueda cruzada de noticiasdegipuzkoa.eus. Enlazada su cuenta de X oficial (@Reala_Nippon, proporcionada por David). **Imágenes**: 16 fotos reales/de archivo (confirmado con David, ninguna generada por IA) — heroImage nuevo (escudo), fundador, foto de época 1909, 3 de la era 80-82, 1 de Xabi Alonso 2002-03, 1 de Griezmann cantera, 3 de las 3 Copas del Rey "oficiales", 2 de Kubo, logo + foto de grupo de Reala Nippon, y el escudo del club en la introducción — captions descriptivos neutros (sin atribución de fuente ni aviso de IA, ya que son fotos de archivo reales sin crédito de fotógrafo conocido). **Corrección adicional tras pregunta de David sobre canibalización con `kubo-takefusa.mdx`**: el párrafo sobre el fichaje de Kubo y la pregunta de FAQ "久保建英はいつレアル・ソシエダに加入しましたか？" eran casi idénticos palabra por palabra en ambos artículos (preexistente, no introducido en este cambio, pero corregido ahora). Acortado el párrafo de `real-sociedad.mdx` a un resumen desde la perspectiva del club con enlace explícito a la guía dedicada, y eliminada la FAQ duplicada de `real-sociedad.mdx` (se mantiene solo en `kubo-takefusa.mdx`, la página dedicada) — mismo criterio que la desduplicación de El Clásico. De paso, corregido el dato del título de 2019-20: la final se disputó en realidad el 3 de abril de **2021** (aplazada por la pandemia), no en 2020 — "34年ぶり" (no "33年ぶり" como se había escrito primero) es la cifra correcta respecto a 1987, y coincide con la FAQ preexistente que ya lo decía bien.

**`football/athletic-club.mdx` — sección "Tokiotarrak" + detalle de fundación (2026-09-21):** a petición de David, verificado antes de escribir (web oficial `athletic-club.eus` bloqueó el fetch directo con 403, así que se verificó vía búsqueda cruzada con múltiples fuentes: aupaathletic.com, Facebook oficial de la peña, YouTube oficial del club). **Enriquecido, no corregido**: la fecha de fundación 5 de abril de 1901 que ya tenía el artículo es correcta (asamblea constituyente en el Café García con 33 socios fundadores) — se añadió el matiz de que el registro legal de estatutos fue posterior, el 28 de agosto de 1901, con la primera asamblea oficial el 5 de septiembre (dos trámites distintos, ambos de 1901, no una contradicción). **Nueva sección**: "Tokiotarrak", la peña oficial de Japón — verificado que fue fundada en 2014 por Masami Murakami tras un viaje de negocios a Bilbao en el que descubrió San Mamés y la cultura vasca; es la peña oficial más alejada de Bilbao del mundo. 2 imágenes reales (confirmado con David, sin aviso de IA). Sin riesgo de canibalización: no existe ningún otro artículo del sitio sobre la afición japonesa del Athletic.

**Nueva clase `.img-80` — imágenes horizontales de `athletic-club.mdx` (2026-09-21):** David pidió poner "todas las imágenes horizontales" de este artículo al 80% para lograr coherencia de tamaños. A diferencia de `.img-rounded-80` (usada solo en `traditions.mdx`, con `border-radius: 12px` propio), aquí se creó `.img-80` (mismo `max-width: 80%`, sin forzar radio de esquina) para no desentonar con el radio por defecto de 8px que ya aplica `.prose figure img` a las imágenes `.img-vertical` que conviven en el mismo artículo. Aplicada a las 11 imágenes horizontales que no tenían clase (ancho completo antes) y a la de Murakami (`tokiotarrak-masami-murakami.webp`), que pasó de `.img-medium` (65%) a `.img-80` para no ser la única discordante. Las 5 imágenes verticales/logo (`img-vertical`) no se tocaron.

**`football/valencia-cf.mdx` — 2 fotos + enlace X en la sección de Peña VCF Nippon (2026-09-21):** a petición de David, añadidas fotos del fundador (Takatoshi/Taka Okuyama) y de una reunión de miembros, más el enlace a la cuenta oficial de X (@PenyaVCFNippon) junto al ya existente vcfjapan.org. También se pidió explícitamente acortar el texto — la sección pasó de 5 párrafos a 4 más cortos, eliminando detalles secundarios (anécdota personal de cómo Okuyama se hizo aficionado, cifra exacta de nacionalidades de los miembros) que no aportaban al propósito de la sección, manteniendo los datos verificados esenciales (fecha de fundación, cifra de miembros fundadores, crecimiento hasta ser de los mayores clubs de fans oficiales de fútbol español en Japón).

**`athletic-club.mdx` — 2 esculturas pasadas de `.img-vertical` a `.img-80` (2026-09-21):** David pidió ampliar las imágenes de la escultura de Pichichi y la de Iribar para que coincidan con el ancho de las demás imágenes horizontales del artículo (80%). Cambiadas de `.img-vertical` (45%) a `.img-80`.

**Clase `.img-80` extendida a todo el clúster `/football/` (2026-09-21):** David pidió que todas las imágenes horizontales de todos los artículos de football tuvieran el mismo 80% ya aplicado en `athletic-club.mdx`. Auditadas las 22 páginas `.mdx` del clúster con un script (`PIL` para leer dimensiones reales de cada `public/*.webp` referenciado): 146 imágenes en 16 archivos pasaron a `.img-80` — las que no tenían clase (ancho completo), las que estaban en sintaxis Markdown `![alt](src)` (convertidas a `<img>` HTML para poder llevar `class`), y las que ya estaban en `.img-medium`. **No se tocó ninguna imagen ya marcada `.img-vertical`** — esa clase se trata como una decisión editorial de "mantener pequeña" (retratos, escudos, logos), no una descripción literal de su orientación en píxeles; varias de las `.img-vertical` existentes son técnicamente apaisadas (p. ej. escudos) pero se respetó el criterio ya establecido en el trabajo de `athletic-club.mdx`. Tampoco se tocaron imágenes sin clase que resultaron ser verticales (quedan como estaban, a ancho completo — fuera del alcance de "imágenes horizontales").

**`fcbarcelona.mdx` — nueva sección "PENYA F.C.BARCELONA JAPAN" (2026-09-21):** verificado antes de escribir (web oficial de la peña + búsqueda cruzada): única peña de FCB con reconocimiento oficial en Japón, fundada el 13 de marzo de 2003, presidente Hiroki Nakano (中野洋樹), 4 delegaciones (Hokkaido, Shizuoka, Kobe, Barcelona), placa de reconocimiento en el Camp Nou, 20º aniversario en 2023 con camiseta conmemorativa del club. 3 imágenes reales (confirmado con David, sin aviso de IA) — las 2 cuadradas (fundador y reunión) en `.img-vertical`, la panorámica de miembros en `.img-80`. Enlaces a la web oficial y a X (@f_penya). Sin riesgo de canibalización: no existe ningún otro artículo del sitio sobre la afición japonesa del FC Barcelona.

**`real-madrid.mdx` — nueva sección "ペーニャ・マドリディスタ・ニッポナ" (2026-09-21):** la web oficial de Real Madrid (`realmadrid.com/.../penas-real-madrid/japon--nipona`) devolvió error 500 de forma persistente en varios intentos de fetch, así que se verificó vía búsqueda cruzada con múltiples resultados independientes que citaban el mismo contenido oficial. Verificado: única peña oficial del Real Madrid en Japón (y la única compuesta mayoritariamente por socios japoneses), fundada en julio de 1998 a raíz de la 7ª Copa de Europa del club (mayo de 1998); muchos socios se unieron después, en diciembre de 1998, cuando el Real Madrid disputó y ganó la Copa Intercontinental en el Estadio Nacional de Tokio ante el Vasco da Gama. Presidente: Shigeki Kubota (久保田茂樹). 3 imágenes reales (confirmado con David, sin aviso de IA). Enlaces a la página oficial, X (@PMNipona) y Facebook. Sin riesgo de canibalización: no existe ningún otro artículo del sitio sobre la afición japonesa del Real Madrid.

**Bug real en la conversión masiva a `.img-80`: 105 imágenes sin `<figure>`/caption/espaciado (2026-09-21):** David reportó que las imágenes al 80% no tenían ni esquinas redondeadas ni texto descriptivo ni espacio respecto a los párrafos. Causa raíz: el script de auto-wrap de `ArticleLayout.astro` solo envuelve una `<img>` suelta en `<figure>` (generando `<figcaption>` desde el `alt`) si su elemento padre es un `<p>` — eso es cierto para la sintaxis Markdown `![alt](src)` (MDX la compila dentro de un `<p>`), pero al convertir esas imágenes a `<img class="img-80" />` en HTML (para la migración al 80%, ver entrada anterior), MDX las trata como elemento de bloque fuera de cualquier `<p>`, y el script de auto-wrap nunca se dispara: sin `<figure>` no hay ni el `border-radius: 8px` ni el `margin: 32px 0` de `.prose figure`, ni el `<figcaption>`. Las imágenes que ya usaban sintaxis HTML `<img>` desde antes (como en `athletic-club.mdx`, la referencia que dio David) ya estaban envueltas manualmente en `<figure>` en el propio archivo fuente, por eso no mostraban el problema. **Fix**: envueltas explícitamente en `<figure><img/><figcaption>{alt}</figcaption></figure>` las 105 imágenes afectadas en 10 archivos (`el-clasico.mdx`, `fcbarcelona.mdx`, `japan-vs-spain.mdx`, `japanese-players-laliga.mdx`, `la-liga.mdx` —este último con un bug preexistente de una sesión anterior, no de hoy—, `lamine-yamal.mdx`, `real-madrid.mdx`, `spain-national-team.mdx`, `valencia-cf.mdx`, `world-cup-2026.mdx`), incluidas las 2 imágenes que yo mismo había añadido sin envolver en las nuevas secciones de Penya FCB Japan y Peña Madridista Nipona. **Lección**: cualquier `<img>` HTML añadida a un `.mdx` debe envolverse explícitamente en `<figure>...<figcaption>...</figcaption></figure>` en el propio archivo — nunca depender de que el script de auto-wrap la detecte, ya que solo cubre el caso de imágenes en sintaxis Markdown dentro de un `<p>`.

**Imágenes verticales y cuadradas del clúster `/football/` — nueva clase `.img-70` + criterio de clasificación (2026-09-21):** David pidió que todas las imágenes verticales y cuadradas tuvieran también esquinas redondeadas y caption (mismo bug del `<figure>` que las horizontales), que las cuadradas de buena resolución igualaran el ancho de las horizontales (80%) salvo casos como fotos de presidentes de peñas (deliberadamente pequeñas), y que las verticales tuvieran un ancho "proporcionado" respecto a las horizontales. Criterio aplicado (documentado aquí porque implica varias decisiones de diseño no explícitas en la petición):
- **Nueva clase `.img-70`** (`max-width: 70%`, mismo patrón que `.img-80`): para fotos verticales (retrato) que son contenido protagonista — jugadores, momentos históricos, objetos — ni tan pequeñas como `.img-vertical` (45%) ni tan anchas como las horizontales.
- **`.img-80`**: además de horizontales, ahora también para imágenes cuadradas de buena resolución (≥450px) que son "contenido" (fotos de grupo, objetos temáticos) — no retratos de una sola persona en rol administrativo.
- **`.img-vertical` (45%, sin cambios)**: reservada para logos/escudos (detectados por nombre de archivo), fotos de presidentes/fundadores de peñas (a petición expresa de David — "no queremos destacarlos demasiado"), y cualquier imagen que ya estuviera clasificada así con orientación apaisada (se respetó como decisión editorial previa, fuera de alcance de este cambio).
- Todas las imágenes que estaban sueltas (sin `<figure>`, incluyendo las que aún usaban sintaxis Markdown) se envolvieron explícitamente, aplicando el mismo criterio de la entrada anterior sobre el bug del auto-wrap.
- Afecta a 9 artículos: `athletic-club.mdx`, `atletico-madrid.mdx`, `el-clasico.mdx`, `fcbarcelona.mdx`, `ferran-torres.mdx`, `japanese-players-laliga.mdx`, `kubo-takefusa.mdx`, `lamine-yamal.mdx`, `real-madrid.mdx`, `real-sociedad.mdx`, `valencia-cf.mdx`.

**`/football/` — columna "エリア" de la tabla de 20 clubes ahora enlaza a `/regions/` (2026-09-21):** antes enlazaba a `/food/spain-map/{provincia}/` (guía gastronómica de la provincia). David pidió que enlazara a la página general de la región (`/regions/{slug}/`, con contenido de varios pilares) para que el lector vea información completa de la comunidad autónoma, no solo restaurantes. Solo existen 8 páginas de región (`src/config/regions.ts`): andalucia, cataluna, pais-vasco, comunidad-valenciana, madrid, castilla-y-leon, extremadura, galicia. De los 20 clubes, 18 mapean a una de esas 8 regiones (añadido campo `regionSlug` por club); **Osasuna (Navarra) y Racing Santander (Cantabria) no tienen región propia aún** — confirmado con David mantener para esos 2 el enlace anterior a `food/spain-map/` en vez de dejarlo sin enlazar o enlazar a un `/regions/` inexistente. Si se añade región para Navarra o Cantabria en el futuro, actualizar `regionSlug: null` → el slug correspondiente en `src/pages/football/index.astro`.

**`football/sevilla-fc.mdx` — ampliación con Biris Norte, Antonio Puerta, Unai Emery + 19 imágenes (2026-09-21):** a petición de David, verificado antes de escribir contra `sevillafc.es`, Wikipedia (ES/EN) y una búsqueda cruzada para el artículo de ABC (bloqueado por fetch). **Nueva sección "ビリス・ノルテとビリ・ビリ"**: primera grada "ultras" organizada de España, fundada 1974-75 como "Peña Biri Biri" en honor al extremo gambiano Alhaji Momodo Njie (109 partidos/34 goles, 1973-78) — grupo antirracista/antifascista, ~1.200 miembros. **Nueva sección "悲劇：アントニオ・プエルタの死"**: colapso cardíaco el 25/8/2007 (min. 28, Sevilla-Getafe), fallecimiento el 28/8/2007 a las 14:30, 22 años, dorsal 16 retirado, estatua en la ciudad deportiva (2010), y su fallecimiento motivó que la FIFA exigiera salas de reanimación en sedes de clasificatorios mundialistas. **Unai Emery**: añadida frase explícita situándolo como uno de los entrenadores más importantes de la historia del club (3 Europa League consecutivas 2013-16, récord histórico de 4 títulos del torneo entre Sevilla y Villarreal) — el dato ya estaba en el cuerpo pero sin esa valoración explícita que pidió David. **Nueva subsección "エンブレムの変遙"** en la sección de fundación: primer escudo de Juan Lafita (1905), rediseño de Pablo Rodríguez (16/10/1921, vigente hoy con variaciones), santos patronos, 11 franjas rojiblancas, cambio de color de las iniciales en 1982 (accidental, durante el mosaico del estadio) — verificado que el escudo NO incluye la Giralda ni la Virgen de los Reyes, pese a que la fuente que dio David sugería lo contrario; no se inventó esa asociación. **Corrección descartada**: se verificó la fecha de fundación (25 de enero de 1890, coincide con "Burns Night" escocés) y el palmarés de Copa del Rey (1935/1939/1948/2007/2010) — ambos ya estaban correctos en el artículo, una fuente de verificación cruzada daba datos erróneos (21 de enero; 1953/1969) que se descartaron tras contrastar con múltiples fuentes independientes. 19 imágenes reales (confirmado con David, sin aviso de IA), repartidas en `.img-80`/`.img-70` según orientación.

**Nuevo artículo `football/real-betis.mdx` (2026-09-22):** club que en el hub `/football/` figuraba como "近日公開予定" (sin `href`). Creado tomando `sevilla-fc.mdx` como referencia de estructura (David lo pidió explícitamente), verificado contra `realbetisbalompie.es`, Wikipedia y 3 búsquedas de verificación cruzada antes de escribir. **Datos clave verificados**: fundación como "Sevilla Balompié" (12/9/1907) + "Betis FC" (1909), fusión aprobada 6-8/12/1914, título "Real" concedido el 17/8/1914 (antes de la fusión, no después), origen del término "Balompié" (Mariano de Cavia, 1/8/1908). **Corrección de un dato erróneo encontrado en una fuente de verificación**: la final de Copa del Rey 2004-05 fue contra Osasuna (2-1 tras prórroga, 11/6/2005, Vicente Calderón) — una fuente decía erróneamente "vs Athletic Club"; confirmado con la página dedicada de Wikipedia a esa final antes de escribir. **Interlinking**: `relatedArticles` → `sevilla-fc`, `la-liga`, `spain-national-team`; sección de derbi enlaza a `sevilla-fc.mdx` en vez de duplicar su historia completa (evita canibalización — el derbi ya está desarrollado allí). Actualizado recíprocamente: `sevilla-fc.mdx` ahora enlaza "レアル・ベティス" a `/football/real-betis/` y lo añade a su `relatedArticles`. Actualizada la tabla de 20 clubes de `/football/index.astro` (`href: null` → `/football/real-betis/`). **Peña Beticos Nippon**: datos limitados disponibles (sede Fuchu-shi, Tokio; cuenta oficial de X desde 2018; eventos "Betis Week" en Tokio) — no se encontró fecha de fundación ni presidente verificables, así que la sección se mantuvo deliberadamente breve para no inventar datos. 2 imágenes reales (hero + evolución del escudo) — confirmado con David que son reales, sin aviso de IA.

**`real-betis.mdx` — Alfonso/Finidi/Jarni + sección de Ruiz de Lopera + 14 imágenes (2026-09-22):** a petición de David, verificado antes de escribir (búsquedas cruzadas específicas por jugador, más `en.wikipedia.org/wiki/Manuel_Ruiz_de_Lopera`). **Nueva sección "マヌエル・ルイス・デ・ロペラ"**: rescató al club de la desaparición en 1992 (2 días antes del plazo de conversión a SAD), presidente 1996-2006, impulsó el fichaje récord de Denílson, la Copa del Rey de 2005 y el debut en Champions League 2005-06 — el estadio llevó su nombre 2000-2010. Presentado con matiz: también se menciona el deterioro financiero posterior y su salida en 2010, ya cubierta en la sección de la crisis de 2009 (sin duplicar esa narrativa, solo enlazando ambas). **Trío del 96-97 añadido a 歴代の名選手**: Alfonso Pérez (235 partidos/80 goles en 2 etapas, 2º máximo goleador histórico), Finidi George (ala nigeriano ex-Ajax, fichaje de 1996) y Robert Jarni (lateral croata ex-Juventus, 82 partidos en 2 temporadas) — generación de la final de Copa del Rey de 1997 bajo Lorenzo Serra Ferrer. 14 imágenes reales (confirmado con David, sin aviso de IA) repartidas por todo el artículo.

**Auditoría de internal linking a partir de GSC (2026-09-22):** David compartió un análisis externo de canibalización/oportunidades basado en Search Console. Verificación contra el código real: de 5 "duplicados" señalados, 4 ya estaban resueltos con `_redirects` desde trabajo de consolidación previo (el dato de GSC era ranking residual de la URL vieja, no una página viva compitiendo) — `lessons-tokyo/tokyo-spanish-schools`, `spanish-grammar/verb-conjugation` (2 variantes). `food/spanish-vocabulary` vs `football/spanish-vocabulary` es un falso positivo: son dos artículos reales y distintos (vocabulario de restaurante vs. vocabulario futbolístico), no canibalización. **Hallazgo importante**: dos de las URLs que el análisis marcaba como "reforzar, no crear contenido nuevo" (`/football/la-liga/la-liga-guide/`, `/food/barcelona-restaurants/`) son en realidad redirects 301, no páginas vivas — el refuerzo de enlaces debe apuntar a sus destinos reales (`/football/la-liga/`, `/food/spain-map/barcelona/`). Añadida la única línea de redirect que faltaba: `/living/study/cervantes-webinar-experiencias-espana/` → `/living/cervantes-webinar-experiencias-espana/` (confirmado 404 en vivo antes del fix; solo 1 impresión en GSC, prioridad mínima).

**2 enlaces internos añadidos tras la auditoría de GSC (2026-09-22):** `el-clasico.mdx` → `/football/` (frase añadida al final de la intro, cerrando el enlace unidireccional que ya existía en sentido contrario desde el hub) y `food/souvenirs.mdx` → `/food/spain-map/barcelona/` (frase añadida tras la sección de Enric Rovira, aprovechando que ambas marcas de chocolate mencionadas justo antes — Cacao Sampaka y Enric Rovira — son de Barcelona, en vez de forzar el enlace en un punto sin relación temática). Sin cambios de título/H1/FAQ en ninguno de los dos artículos, así que no hay vector nuevo de canibalización — son enlaces contextuales puntuales, no contenido nuevo compitiendo por keywords.

**"公開日 / 更新日" visible en la cabecera del artículo (2026-09-22):** David auditó el sistema de fechas para señales de "freshness". Diagnóstico: `updatedDate` ya existía en el schema (`content/config.ts`) y `SEO.astro` ya lo usaba correctamente para `dateModified` en el JSON-LD (con fallback a `pubDate` si no está presente) — 8 artículos ya lo usaban. Lo único que faltaba era mostrarlo en la UI: `ArticleLayout.astro` destructuraba `updatedDate` pero nunca lo pintaba. Añadido: la cabecera ahora muestra "更新日：{fecha}" junto a "公開日：{fecha}" cuando `updatedDate` existe y difiere de `pubDate` (si son iguales o `updatedDate` no está, solo se ve "公開日"). **Regla operativa nueva (memoria: `feedback_haz_freshness.md`)**: nunca tocar `pubDate`/`updatedDate` al editar un artículo salvo que David escriba explícitamente "HAZ FRESHNESS" en la misma tarea — evita que la señal de frescura se infle con ediciones menores y pierda credibilidad.

**`villarreal-cf.mdx` — historia de "CA Foghetecaz" añadida a la fundación (2026-09-22):** a petición de David, verificado contra `villarrealcf.es/es/decada-a-decada/`, la ficha oficial de José Calduch y Wikipedia antes de escribir. Ampliada la sección de fundación con datos que ya estaban implícitos pero sin desarrollar: José Calduch Almela (9/3/1900–23/10/1996), fundó el CD Villarreal el 10/3/1923 en la trastienda de la farmacia familiar; el campo (hoy Estadio de la Cerámica) se inauguró el 17/6/1923. **Dato nuevo verificado**: tras desaparecer el CD Villarreal en la Guerra Civil, en 1942 un grupo de 6 jóvenes (Font, Gil, Herrero, Teulet, Catalá, Zaragozá) fundó el "Club Atlético Foghetecaz" — nombre formado con las iniciales de sus apellidos —, rebautizado "CAF Villarreal" en 1950 y finalmente "Villarreal CF" en junio de 1954. Verificado por dos fuentes independientes (web oficial del club + búsqueda cruzada) al detectar que un primer fetch daba una fecha de fundación distinta y claramente errónea (1942 como fundación original) — descartada tras contrastar. No se tocó `pubDate`/`updatedDate` (sin "HAZ FRESHNESS" en la petición).

## Mantenimiento

Este archivo se actualiza en el mismo commit que crea o mueve contenido
real — no es un plan aparte que se pueda desincronizar. Antes de crear
cualquier URL nueva, consúltalo primero para evitar duplicar intención de
búsqueda con algo que ya existe.

### Buscador en móvil: icono agrupado con el menú + refuerzo del botón de cerrar

David reportó dos problemas en móvil: (1) el icono de búsqueda quedaba
lejos del hamburger, casi centrado en el header; (2) al abrir el
buscador, no aparecía el botón de cerrar (X) arriba a la derecha como
en escritorio.

- **(1) Confirmado y corregido**: `<nav>` es un flex container con
  `justify-between`; el trigger de búsqueda (móvil) y el hamburger eran
  dos hijos directos SEPARADOS, así que `justify-between` repartía el
  espacio sobrante entre los 3 elementos visibles (logo, lupa,
  hamburger) en vez de agrupar lupa+hamburger a la derecha. Solución:
  envolver ambos en un único `<div class="lg:hidden flex items-center">`
  para que `justify-between` los trate como un solo bloque. Verificado
  con Playwright: antes x=211 (lupa) vs. x=334 (hamburger, hueco de
  ~90px); después x=298 vs. x=334 (contiguos).
- **(2) No reproducido pese a probarlo en Chromium y en el motor WebKit
  de Playwright (más cercano a Safari real) a 390px de ancho — en
  ambos el botón de cerrar aparecía visible y en su sitio**. Es posible
  que sea un problema específico de Safari en un iPhone real (barra de
  URL dinámica, notch/Dynamic Island) que estas herramientas no
  replican exactamente, o un caché de despliegue anterior. Aplicado de
  todos modos un refuerzo defensivo en `SearchOverlay.astro` sin
  esperar a confirmarlo: `min-width: 0` en `.search-input` (bug de
  flexbox real y conocido — sin esto, algunos navegadores no encogen
  un `<input>` por debajo de su ancho intrínseco, lo que podría empujar
  el botón de cerrar fuera del área visible en pantallas estrechas),
  `z-index`/`min-width` explícitos en `.search-close`, y `padding` del
  panel con `max(..., env(safe-area-inset-*) + ...)` para evitar
  colisión con el notch (sin efecto real todavía: el `<meta
  name="viewport">` de `BaseLayout.astro` no incluye
  `viewport-fit=cover`, así que `env()` resuelve a 0px hoy — añadirlo
  es un cambio de mayor alcance, afecta a todo el sitio, no solo al
  buscador, así que se deja fuera de este fix a la espera de que David
  lo pida explícitamente si el problema persiste). Pendiente de que
  David confirme en su dispositivo real tras el despliegue.

### Buscador: foto de autor en fichas de equipo + recorte correcto de miniaturas

David detectó que en `/about-us/team/[slug]/` (ej. Raquel Simancas) la
miniatura de búsqueda no mostraba la foto de la autora, sino el logo
genérico de la primera `ArticleCard` sin imagen propia de la página —
esa página usa `BaseLayout` directamente (nunca pasa por
`ArticleLayout.astro`), así que nunca tuvo el `data-pagefind-meta` que
sí tienen los artículos. Añadido a la foto de perfil en
`src/pages/about-us/team/[slug].astro`.

### Buscador: peso extra para el artículo pilar de cada cluster/subtema

David preguntó por qué, al buscar "Dele", el orden de resultados no
priorizaba el artículo principal (`.../learn-spanish/dele/`) sobre los
sub-artículos long-tail (`dele-b1-tips`, `dele-difficulty-guide`, etc.) —
Pagefind rankea solo por relevancia textual (frecuencia/densidad del
término, con más peso por defecto en encabezados que en párrafos), sin
noción de "qué página es más importante para el tema".

Solución: atributo `data-pagefind-weight="2"` en el `<h1>` de
`ArticleLayout.astro` cuando el artículo es el "pilar" de su propia
carpeta — detectado con el nuevo helper `isPillarArticle()` en
`src/utils/articles.ts` (archivo `index.mdx`, o archivo cuyo nombre
coincide con el de su carpeta contenedora, ej.
`fcbarcelona/fcbarcelona.mdx`). Este helper es deliberadamente distinto
de `isFlagshipArticle()` (que ya existía, ahora extraído de
`getArticleBreadcrumbs` sin cambiar su comportamiento): `isFlagshipArticle`
solo detecta el pilar de un cluster completo (URL colapsa a
`/pillar/cluster/`), mientras que `isPillarArticle` también cubre
pilares de subtemas dentro de un cluster (ej. `learn-spanish/dele/index.mdx`,
que NO colapsa a `/language/learn-spanish/` porque el cluster es
`learn-spanish`, no `dele` — su URL real es
`/language/learn-spanish/dele/`). Verificado tras build que el atributo
aparece solo en los `index.mdx`/artículos-carpeta y no en sus
sub-artículos (`dele/a1`, `dele-b1-tips`, etc.).

### Buscador: miniaturas cuadradas — favicon en vez de logo cortado o foto de autor

David reportó dos problemas de thumbnail en el buscador: (1) algunas
tarjetas mostraban el logo del sitio recortado de forma incompleta
(solo el círculo rojo, sin el resto del isotipo); (2) varios artículos
mostraban su propia cara (foto de autor) en la miniatura, algo que no
quería repetir en tantos resultados.

Causa raíz (misma para ambos síntomas): cuando una página no declara su
propio `data-pagefind-meta="image..."` (artículos sin `heroImage`, y
todas las páginas de `/food/spain-map/{provincia}/`, que nunca tuvieron
esta metadata), Pagefind auto-detecta la primera imagen "razonable" de
**toda la página**, no solo del contenido indexado — en la práctica
elegía el logo de `Footer.astro` (`/logo-footer.png`, fuera de
`data-pagefind-body`) o el avatar de `AuthorBox.astro`, según cuál
apareciera primero en el DOM de cada página. El logo del footer, al no
ser cuadrado, se recortaba mal (`object-fit: cover` en la miniatura de
84×84 solo dejaba ver el círculo rojo central).

Solución: declarar explícitamente `data-pagefind-meta="image:/favicon-192.png"`
+ `image_alt:スペイン倶楽部` (ya cuadrado, encaja perfecto en 84×84) como
fallback:
- En `ArticleLayout.astro`, solo cuando `!heroImage` (los artículos con
  imagen propia no se tocan — probado que su `image[src]` real sigue
  ganando).
- En `ProvinceGuideLayout.astro`, siempre (esta colección nunca tuvo
  concepto de hero image).

Nota técnica descartada: se probó primero un fallback único a nivel de
`BaseLayout.astro` (`<main data-pagefind-body data-pagefind-meta="image:...">`),
pero Pagefind usa la PRIMERA declaración de una misma clave de meta que
encuentra en el DOM — al estar `<main>` antes que el `<Image>` real del
artículo en el árbol, el fallback global se comía también las imágenes
hero reales. Por eso el fallback va condicionado por layout, nunca a
nivel global. Verificado con Playwright contra un servidor local con la
CSP real (`csp_server.py`) que las miniaturas se ven correctamente en
ambos casos.

De paso, pedido explícito de mostrar "la parte más descriptiva y útil"
de las imágenes hero en las miniaturas: añadido un
`data-pagefind-meta="image_position:..."` en `ArticleLayout.astro`
(mismo valor que ya calcula `isBottomCrestHero`/`isLearnSpanishHero`
para la cabecera del propio artículo — ninguna lógica nueva, solo
reutilizada) y aplicado en `SearchOverlay.astro` vía
`img.style.objectPosition`. Antes del cambio, el recorte de la
miniatura (cuadrada, 84×84) siempre usaba `center`, así que en clubes
como Espanyol o Real Sociedad —con el escudo pegado abajo de la foto—
la miniatura de búsqueda lo cortaba, aunque la cabecera del artículo ya
lo mostrara bien. Verificado con Playwright: `getComputedStyle` de la
miniatura de un resultado de Espanyol da `object-position: 50% 100%`
(equivalente a `center bottom`).

### Buscador del sitio (Pagefind)

A petición de David. Elegido **Pagefind** (`pagefind`, devDependency) por
encajar con el stack: sitio 100% estático (`output: 'static'` +
adaptador Cloudflare), sin backend — Pagefind genera su índice de
búsqueda en el propio build y corre entero en el navegador (WASM +
fetch de fragmentos estáticos), sin servicio ni coste externo.

- **`astro.config.mjs`**: integración local `pagefindIntegration()` que
  ejecuta la CLI de Pagefind en el hook `astro:build:done` (no en
  `package.json`, ver más abajo por qué). Indexa `dist/`
  **después** de que Astro lo genere, y escribe el índice en
  `dist/pagefind/`.
- **`src/layouts/BaseLayout.astro`**: `<main>` marcado con
  `data-pagefind-body` — Pagefind solo indexa el contenido dentro de
  ese atributo (excluye header/nav/footer, que se repiten en cada
  página).
- **`src/layouts/ArticleLayout.astro`**: añadidos metadatos Pagefind
  a la imagen hero (`data-pagefind-meta="image[src], image_alt[alt]"`)
  y un `<span data-pagefind-meta="pillar" hidden>` con la etiqueta del
  pilar en japonés (reutilizando `pillarLabels`, exportado desde
  `src/utils/articles.ts` para no duplicarlo una 4ª vez) — así cada
  resultado de búsqueda puede mostrar miniatura + badge de categoría.
  También marcados con `data-pagefind-ignore` los bloques de
  AdSlot/NewsletterForm/"こちらの記事もおすすめ", idénticos o
  semi-idénticos en cada artículo, para no ensuciar los resultados.
- **`src/components/SearchOverlay.astro`** (nuevo, montado una vez en
  `BaseLayout`): overlay a pantalla completa con input y resultados en
  tarjetas (imagen, badge de pilar, título, extracto con el término
  resaltado en `<mark>`), animaciones de entrada, atajo de teclado
  (`/`, `Cmd/Ctrl+K`, `Escape`). Usa la API JS "cruda" de Pagefind
  (`pagefind.search()`), no el widget `PagefindUI` prefabricado, para
  poder diseñar las tarjetas a medida.
- **`src/components/Navigation.astro`**: botón de lupa (`data-search-trigger`)
  en el header, versión escritorio y móvil.
- **Bug de compatibilidad real (nº1), encontrado probando bajo la CSP
  de producción (no solo con un servidor estático simple, que no
  aplica `_headers`)**: el WASM de Pagefind fallaba con
  `WebAssembly.instantiate(): ... violates ... script-src`, porque
  `public/_headers` no incluía `'wasm-unsafe-eval'` en `script-src`.
  Añadido ese único token (no `'unsafe-eval'`, mucho más permisivo) —
  verificado con Playwright que la búsqueda funciona correctamente bajo
  la CSP real tras el cambio.
- **Bug real (nº2), encontrado ya con el PR abierto y el check de
  Cloudflare en verde**: pasar el check de Cloudflare Pages NO
  garantiza que el paso de Pagefind se haya ejecutado — comprobado
  con `curl` contra el propio preview del PR que `/pagefind/pagefind.js`
  daba 404 pese al check en verde. Causa: el comando de build
  configurado en el panel de Cloudflare Pages no es necesariamente
  `npm run build` (no está versionado en el repo, así que no hay forma
  de saberlo desde el código) — pudo ignorar por completo el paso
  `&& pagefind ...` encadenado en `package.json`. Solución más robusta:
  mover la indexación al hook `astro:build:done` vía una integración
  local en `astro.config.mjs`, que se ejecuta siempre que corra
  `astro build`, sea cual sea el comando externo que lo invoque —
  verificado ejecutando `npx astro build` directamente (sin pasar por
  `npm run build`) y confirmando que el índice se genera igual.
  `package.json` simplificado de vuelta a `"build": "astro build"`.
- **Cierra un hueco preexistente**: el `SearchAction` del JSON-LD en
  `SEO.astro` (`urlTemplate: {siteUrl}/?s={search_term_string}`) le
  prometía a Google una caja de búsqueda desde hace tiempo sin que
  existiera ninguna implementación real. El script de `SearchOverlay`
  ahora lee `?s=` de la URL en cualquier página al cargar y abre el
  overlay con esa búsqueda ya ejecutada, dejando esa promesa cumplida.
- El script en sí usa `is:inline` a propósito (JS plano, sin TypeScript):
  contiene `import('/pagefind/pagefind.js')`, una ruta que solo existe
  tras el build — si Astro/Vite lo procesara intentaría resolverla en
  tiempo de build y el build fallaría.

### Ampliación de `/about-us/` (EEAT/AI-crawlability) — sin canibalizar la home

A petición de David, siguiendo el framework de un hilo sobre páginas
"About Us" optimizadas para IA (datos clave en `<dl>` rastreable,
FAQ, secciones de "qué hacemos"/"qué nos diferencia"/"a quién nos
dirigimos"), con tono institucional y mención explícita de que
supein.club es un medio de comunicación.

**Riesgo de canibalización identificado y evitado**: la home
(`src/pages/index.astro`) ya posee la keyword de "medio de información"
(`title`/`description` dicen explícitamente "日本人向けスペイン情報・
旅行・文化メディア"). Si `/about-us/` copiaba ese mismo ángulo en su
`title`/`description`/H1, competiría con la home por la misma consulta.
Decisión: `/about-us/` mantiene su intención de búsqueda de **entidad/
marca** ("スペイン倶楽部とは", "quién está detrás de la marca"); dentro
del cuerpo sí se menciona que opera supein.club como medio (relevante
para EEAT), pero como un hecho más sobre la organización, no como el
ángulo SEO principal de la página. El `description` nuevo evita repetir
literalmente la lista "旅行・料理・語学・生活・文化・サッカー" que ya es
la meta de la home.

**Nuevas secciones** (`src/pages/about-us/index.astro`): "私たちについて"
(qué hacemos: actividad comunitaria, alianzas con Instituto Cervantes de
Tokio/Embajada de España/ICEX/Jリーグ/LaLiga/NHK, operación del medio),
"スペイン倶楽部の特徴" (reescrita, énfasis en la red institucional en vez
de diferenciadores genéricos), "対象読者・参加者" (perfiles de
lector/participante), "団体概要" (tabla `<dl>` de datos clave —
nombre, medio, fundación, fundador, sede, actividad, alianzas, web,
redes — reutilizando datos ya existentes en el `Organization` de
`SEO.astro`, sin inventar nada nuevo), "よくある質問" (6 preguntas, con
su propio `FAQPage` JSON-LD independiente del `AboutPage` existente), y
un párrafo de invitación a unirse a la comunidad justo antes del
`LineBanner`. A petición explícita de David, ninguna de estas secciones
menciona el número exacto de eventos realizados (el dato "46+ イベント/年"
del hero y el timeline existente no se tocaron, por no formar parte de
lo pedido).

### Aclaración Trofeo Zarra vs. Trofeo Zamora, y contradicción encontrada en la relectura

David confundió el Trofeo Zarra (goleador español, el que gana Aspas)
con el Trofeo Zamora (portero menos goleado) — comprensible por el
parecido de nombres. Verificado con una tercera fuente (Wikipedia
Trofeo Zarra + biografía de Telmo Zarra, delantero histórico del
Athletic y la selección, nunca portero) y añadida al propio artículo
una aclaración explícita de la diferencia entre ambos trofeos, con
enlace cruzado al artículo del Espanyol donde se explica el Trofeo
Zamora — para que el lector no cometa el mismo error.

Al releer el artículo completo para confirmar que no había más errores
(pedido explícito de David antes de fusionar), apareció una
contradicción real introducida en el PR anterior: la sección de
Zamora/Pahiño decía que la final de 1948 fue "la única final de Copa
del Rey de la historia del club", pero la sección de Gudelj ya mencionaba
una final de 1994, y la nueva sección de Karpin añadía una de 2001
etiquetada "2ª vez" — en realidad son 3 finales (1948, 1994, 2001),
todas perdidas, y el club ostenta el récord de más finales de Copa del
Rey perdidas sin ganar ninguna. Corregido en los 3 sitios (incluida la
FAQ, que repetía el mismo error de "única final").

### Segunda verificación de los datos de Iago Aspas (celta-de-vigo.mdx)

David pidió comprobar mejor la sección de Aspas y aclarar si "得点王"
se refería al Pichichi general o al goleador español. Al cruzar varias
fuentes para el total de partidos/goles, aparecieron cifras claramente
contradictorias entre sí (425, 545, 571, 578, 610 partidos según la
fuente) — síntoma de que los resúmenes automáticos de Wikipedia/fichas
mezclan a veces solo la segunda etapa del jugador, o su carrera
completa incluyendo Liverpool/Sevilla, con la carrera solo-Celta.
Resuelto así:

- **Aclarado explícitamente**: el trofeo que gana Aspas 4 veces
  (2016-17, 2017-18, 2018-19, 2021-22) es el **Trofeo Zarra**
  (máximo goleador **español**), no el Pichichi (máximo goleador de la
  liga sin distinción de nacionalidad, que Aspas nunca ha ganado) —
  ahora el texto lo dice de forma explícita, con las cifras exactas de
  gol por temporada y la mención de que empata con David Villa en
  total de Zarras.
- **Cifra de partidos**: en vez de un número exacto que discrepaba
  entre fuentes, se ancla en el hecho mejor verificado y con fecha
  exacta (23 de octubre de 2025, vs. Niza en la Europa League, superó
  el récord de Manolo de 533 partidos) y se deja claro que sigue
  activo y el número sigue subiendo.
- **Cifra de goles**: se suaviza a "más de 220 goles" en vez de un
  222/223 exacto que tampoco coincidía entre fuentes.
- **Asistencias**: eliminada la cifra de "90 asistencias" — la fuente
  más fiable (Wikipedia ES) daba 86, otra fuente 69; ante un desacuerdo
  de casi 20 unidades entre fuentes, mejor no afirmar un número
  concreto que quitarlo.

### 12 imágenes y 3 nuevos jugadores históricos en celta-de-vigo.mdx

A petición de David: **Vlado Gudelj** (delantero 1991-99, 113 goles
totales/68 en Liga, clave en el ascenso 1991-92) como nueva sección
propia antes de la época dorada; **Valeri Karpin** añadido junto a
Mostovoi en la sección que antes solo hablaba de este último (ahora
"モストボイとカルピン", con el dato verificado de que Karpin marcó los 2
goles de la final de la Intertoto 2000 y hoy es seleccionador de
Rusia — buen dato de cierre); **Gustavo López** (extremo argentino
1999-2007, Mundial 2002) como sección nueva tras la de Mostovoi/Karpin.
Datos cruzados con Wikipedia y fuentes especializadas.

De paso, la foto de Balaídos aportada por David resultó ser un render
de un proyecto de reforma real y verificable (ampliación a ~43.000
asientos, cubierta retráctil, obra en marcha desde 2015 con fin previsto
en 2027, ligada a una candidatura fallida de Vigo para el Mundial 2030)
— añadido como párrafo nuevo con fuente, dejando claro en el pie de
foto que es una imagen del proyecto, no del estadio actual.

Resto de fotos (fundación 1923, evolución del escudo, inauguración de
Balaídos 1928, Pahiño, Manolo, Iago Aspas, derbi gallego
Mostovoi/Mauro Silva, Marián Mouriño) repartidas por las secciones ya
existentes que hasta ahora no tenían imagen propia.

### Auditoría de 404 de Search Console: 4 arreglos reales de 17 URLs reportadas

David compartió el informe de indexación de GSC (148 indexadas / 152 sin
indexar) y la lista de 17 URLs marcadas "No se ha encontrado (404)".
Verificado con `curl -I` contra producción, no solo confiando en el
informe (que tiene retraso de rastreo): 9 de las 17 ya redirigen
correctamente en vivo (el informe estaba desactualizado, se limpiará
solo), 1 es `/cdn-cgi/l/email-protection` (endpoint interno de
Cloudflare, no una página real, ignorar siempre). De las 6 restantes,
solo 4 eran arreglables:

- `/food/jamon-iberico/jamon-iberico/` y
  `/language/tokyo-spanish-schools/tokyo-spanish-schools/` — URLs
  heredadas de antes de que `getArticleUrl()` colapsara a `/pillar/cluster/`
  cuando el slug coincide con el cluster (mismo patrón que las entradas
  ya existentes para `la-liga`/`spain-national-team`). Añadidas a
  `public/_redirects`.
- `src/content/articles/language/learn-spanish/how-to-make-study-plan.mdx`
  tenía `draft: true` pese a que `dele-self-study.mdx` ya lo enlazaba
  dos veces en producción (enlace interno roto real). Contenido
  completo (76 líneas, 5 pasos), publicado (`draft: false`) en vez de
  quitar los enlaces — no se tocó `pubDate` (regla HAZ FRESHNESS: solo
  se cambian fechas si David lo pide explícitamente con esa frase).
- `verb-conjugation.mdx` enlazaba en `relatedPages` a
  `/language/learn-spanish/spanish-for-beginners/`, que no existe ni
  como borrador — enlace eliminado en vez de inventar un destino.

**No tocado, sin impacto verificado**: `/language/learn-spanish/start-here/`
y `/living/working-holiday/working-holiday-conditions/` no tienen
ningún enlace interno apuntándolos — residuos de rastreo antiguo que se
autolimpiarán en GSC.

### `cluster` faltante en más llamadas a `ArticleCard` (mismo bug, otras páginas)

El fix anterior de `ArticleCard.astro` (recorte del escudo) solo
funciona si la página que lo invoca pasa el prop `cluster` — David
detectó que en `/articles/` (listado "新着記事一覧") el escudo de
Espanyol seguía cortado a pesar del PR anterior. Revisadas las ~46
páginas que usan `ArticleCard`; de las que pueden mostrar tarjetas de
fútbol mezcladas con otros pilares (las que hard-codean su propio
`pillar` nunca lo necesitan), faltaba `cluster` en 4: `src/pages/articles/[...page].astro`,
`src/pages/index.astro`, `src/pages/404.astro`,
`src/pages/about-us/team/[slug].astro`. También en
`src/pages/regions/[region]/index.astro` — aquí el problema era más
profundo: el `items.map()` de la sección de fútbol ni siquiera incluía
`cluster` al construir los objetos, así que hubo que añadirlo ahí
primero y luego pasarlo a `ArticleCard` (con guard `'cluster' in item`
porque las demás secciones de esa misma página, food/travel/etc., no
tienen esa propiedad en su tipo).

### Nuevo artículo insignia: Celta de Vigo (`celta-de-vigo.mdx`)

Nuevo clúster de fútbol `celta-de-vigo` (mismo patrón de archivos que
espanyol/villarreal-cf: `src/content/articles/football/celta-de-vigo/celta-de-vigo.mdx`
+ `src/pages/football/celta-de-vigo/index.astro`). Actualizado el `href:
null` → `href: '/football/celta-de-vigo/'` de la fila "セルタ・デ・ビーゴ"
en la tabla de 20 clubes de `/football/`. Con `heroImage` desde el primer
PR (4 fotos reales confirmadas, incluida la bandera del club como hero).

Fuentes: web oficial del RC Celta + Wikipedia (fundación, fusión
Vigo Sporting/Fortuna de Vigo), y varias búsquedas cruzadas para hechos
puntuales (etapa de Ricardo Zamora como entrenador 1946-48 y la única
final de Copa del Rey de la historia del club en 1948, el peor/mejor
resultado europeo con Mostovoi, el registro exacto de Iago Aspas como
máximo goleador y más partidos, la sucesión de Marián Mouriño como
primera presidenta en 2023, y el resultado real de cuartos de Europa
League 2025-26 vs. Friburgo).

**Peña oficial "Afouteza Nipón"**: fecha de fundación exacta
(2022-07-14) verificada directamente en el propio logo de la peña
aportado por David — más fiable que la búsqueda web, que no daba una
fecha concreta. Presidente Shimpei Shimada, con su historia verificada
(afición nacida con el anime *Campeones*/Capitán Tsubasa y el gol de
Mostovoi al Real Madrid en 1998) por un artículo de Atlántico.

**Colaboración con Japón, distinta de la peña**: la Fundación Celta
colabora desde 2017 con la empresa japonesa Wakatake Group en programas
de fútbol base (más de 500 jóvenes japoneses beneficiados) — mencionada
como dato aparte de la peña de aficionados, dejando explícito que
ningún jugador japonés ha vestido la camiseta del primer equipo (a
diferencia de otros clubes del sitio como el Espanyol).

### Recorte del escudo en las tarjetas (`ArticleCard.astro`) + corrección de real-sociedad

David detectó que en las tarjetas de vista previa (hub de fútbol,
artículos relacionados, etc.) el escudo de Real Sociedad y de Espanyol
también quedaba cortado, aunque el header del propio artículo ya se
había corregido. Causa: el fix anterior (`isEspanyolHero`/
`isRealSociedadHero`) solo tocaba `ArticleLayout.astro` (la cabecera
grande del artículo) — `ArticleCard.astro`, usado en 46 archivos del
sitio para las miniaturas, no tenía ningún `object-position`
condicional salvo para `learn-spanish`, así que siempre recortaba con
`center` por defecto.

De paso, al recomprobar con recortes simulados en Python (`PIL`), se
descubrió que el valor `'center top'` que llevaba real-sociedad desde
el PR #345 era **incorrecto para la foto actualmente guardada**
(`hero-real-sociedad.webp`, 800×600): con `aspect-ratio: 2/1` en la
cabecera, `'top'` recorta exactamente la franja inferior donde está el
escudo, ocultándolo por completo — verificado generando ambos recortes
y comparándolos visualmente antes de tocar el código.

Solución: array compartido `bottomCrestClusters = ['real-sociedad',
'espanyol']` (mismo criterio, mismo nombre en ambos componentes) →
`object-position: center bottom` tanto en `ArticleLayout.astro` (ya
existía, ahora corregido y también cubre real-sociedad) como en
`ArticleCard.astro` (nuevo). Al añadir un futuro club cuyo escudo esté
sobre el césped, basta con añadirlo a ese array en los dos archivos.

### Recorte de la imagen hero de espanyol.mdx

La imagen hero (`hero-espanyol.webp`) es una foto cuadrada con el escudo
del club apoyado en el suelo, en la parte inferior del encuadre. Como el
contenedor de la cabecera fuerza `aspect-ratio: 2/1`, el recorte por
defecto (`object-position: center`) cortaba buena parte de esa zona
inferior. Añadido `isEspanyolHero` en `ArticleLayout.astro` (mismo
patrón que `isRealSociedadHero`/`isLearnSpanishHero`) → `object-position:
center bottom`, para priorizar la parte baja de la imagen donde está el
escudo.

### 22 imágenes añadidas a espanyol.mdx (fotos reales confirmadas)

David aportó 22 fotos reales (confirmado, no IA), incluida `espanyol-hero.webp`
como nueva `heroImage` del frontmatter (`src/assets/hero/hero-espanyol.webp`,
antes el artículo no tenía imagen hero). Las 21 restantes en `public/*.webp`,
repartidas por sección con el mismo criterio de tamaño ya establecido
(`img-80` horizontales/cuadradas de buena resolución, `img-70` verticales
destacadas, `img-vertical` el retrato pequeño del presidente de la peña).

De paso, las fotos motivaron 2 añadidos de contenido nuevo (verificados
antes de escribir, no solo ilustrados):
- **Trofeo Zamora**: se amplió la mención de Ricardo Zamora con el dato
  de que el trofeo al portero menos goleado de LaLiga (desde 1958-59)
  lleva su nombre — verificado en Wikipedia.
- **Iniesta y Dani Jarque**: se añadió que Andrés Iniesta, al marcar el
  gol de la final del Mundial 2010 (11 de julio, no en octubre como
  redacté en un primer borrador — corregido tras detectar el error yo
  mismo antes de publicar), mostró una camiseta interior con el mensaje
  "Dani Jarque siempre con nosotros", y que después donó esa camiseta al
  club — ambos hechos confirmados por la propia foto aportada y
  verificados por búsqueda.

Corregido también el nombre del presidente de "Perico Nippon": el primer
borrador usaba 中林信孝 (una transliteración aproximada desde el romaji
"Nobutaka Nakabayashi"); una fuente japonesa directa (entrevista de
Number/Bunshun) da el kanji real, 中林伸高, y precisa que la peña fue
reconocida oficialmente por el club en **2006** (no 2005, como sugería
una búsqueda anterior menos fiable) — coincide con el "2006" del
identificador de su Facebook, corroborando la cifra correcta.

### Nuevo artículo insignia: RCD Espanyol (`espanyol.mdx`)

Nuevo clúster de fútbol `espanyol` (`src/content/articles/football/espanyol/espanyol.mdx`
+ `src/pages/football/espanyol/index.astro`, mismo patrón que
villarreal-cf/fcbarcelona/etc.). Actualizado el `href: null` → `href:
'/football/espanyol/'` de la fila "エスパニョール" en la tabla de 20
clubes de `/football/`. Fuentes: web oficial del RCD Espanyol +
Wikipedia (fundación, época de Sarrià), y varias búsquedas cruzadas para
hechos puntuales (final Copa del Rey 2006 vs. Zaragoza 4-1, final UEFA
Cup 2007 vs. Sevilla en penales, la "Tragedia de Sarrià" Mundial 1982,
muerte de Dani Jarque 2009-08-08, compra de Alan Pace/Velocity Sports
Limited el 2025-10-09, entrenador Manolo González).

**Nueva sección "歴代の名選手"** (pedida por David tras el primer
borrador, junto con la petición explícita de vigilar canibalizaciones):
Javier Clemente (entrenador 1986-89, integrado en el párrafo de la final
de la UEFA Cup 1988 — comprobado que sus otras dos menciones en el sitio,
en `athletic-club.mdx` y `spain-national-team.mdx`, cubren su etapa en
el Athletic y la selección, no su paso por el Espanyol, así que no hay
solapamiento), Thomas N'Kono (portero, 1982-91), Raúl Tamudo (máximo
goleador histórico, 140 goles en 389 partidos, 1997-2010), Iván de la
Peña (centrocampista, 2002-11) y Mauricio Pochettino — como jugador
(1994-2001, capitán, título de Copa del Rey 2000) y luego como
entrenador (2009-12), lo que permitió enlazar directamente con la
mención de 中村俊輔 (fue precisamente Pochettino quien lo dirigió en
2009-10). Ninguno de estos 5 nombres tenía ya un tratamiento propio en
el sitio — verificado por grep antes de escribir.

**Reutilización de contenido existente, sin duplicar**: el artículo
`japanese-players-laliga.mdx` ya cubre en detalle a los 2 jugadores
japoneses que han vestido de blanquiazul (西澤明訓 2000-01, 中村俊輔
2009) — la sección de este artículo nuevo usa las MISMAS cifras ya
publicadas (evita introducir una contradicción entre dos artículos del
sitio) y reutiliza las imágenes ya existentes en `public/` (
`akinori-nishizawa.webp`, `shunsuke-nakamura.webp`) en vez de pedir
fotos nuevas, enlazando al artículo largo para el detalle completo — el
mismo patrón "resumen + enlace" ya usado en otros artículos de club para
evitar canibalización de intención de búsqueda.

**Peña oficial "Perico Nippon"**: sección dedicada con enlaces a su X y
Facebook oficiales (aportados por David), siguiendo el mismo patrón que
Peña VCF Nippon, Reala Nippon, PENYA F.C.BARCELONA JAPAN, etc.

**Sin imágenes propias del club todavía**: a diferencia de Villarreal,
Sevilla o Betis, este artículo se publica sin `heroImage` ni fotos
propias del Espanyol (solo las 2 reutilizadas de jugadores japoneses) —
David no aportó fotos en esta tarea; mismo patrón que villarreal-cf al
crearse (texto primero, imágenes en un PR posterior).

### Santi Cazorla como jugador más importante de villarreal-cf.mdx

A petición de David, la sección "歴代の名選手" ahora presenta a **Santi
Cazorla** como el jugador más importante de la historia del club (antes
solo aparecía de pasada, y con un dato erróneo: el texto decía "récord
de asistencias 57" cuando en realidad son sus 57 goles — corregido).
Datos verificados por búsqueda cruzando varias fuentes (web oficial del
Villarreal, Wikipedia ES/EN, UEFA.com), con dos correcciones detectadas
en una segunda pasada de verificación pedida explícitamente por David:
(1) una primera búsqueda sugería que jugó la final de la Europa League
2021 — descartado tras contrastar: salió del club en julio de 2020,
antes del título; (2) el borrador inicial decía que el Villarreal llegó
a la "final" de la Europa League 2010-11 y perdió ajustadamente ante el
Porto — en realidad fue una **semifinal** (5-1 y 3-2, 6-4 global),
corregido en el texto publicado. Datos finales: 3 etapas y 9 temporadas
totales (2003-06, 2007-11, 2018-20 — cifra de temporadas confirmada de
forma cruzada con el propio club), 334 partidos y 57 goles (5º de la
historia del club en ambas categorías), subcampeonato de Liga 2007-08 y
semifinal de Europa League 2010-11 (eliminado por el Porto) en su etapa
como jugador clave, ingreso en el salón de la fama "Passeig Groc" en
2020, retirado en julio de 2026 tras su etapa en el Real Oviedo. Foto
real (confirmada) añadida con `class="img-80"`.

### 13 imágenes añadidas a villarreal-cf.mdx (fotos reales confirmadas)

El artículo no tenía ninguna imagen en el cuerpo (solo el `heroImage` del
frontmatter). Añadidas 13 fotos reales de archivo/prensa (confirmado con
David, no son IA), en `public/*.webp`, con `class="img-80"` (horizontales
y la cuadrada `submarino-amarillo.webp`), `class="img-70"` (Forlán, foto
de cuerpo entero) o `class="img-vertical"` (retrato pequeño del fundador
José Calduch, mismo criterio que las fotos de presidente/peña en otros
artículos del clúster). Repartidas por sección: fundación (Calduch, foto
de equipo de 1947 como CA Foghetecaz), ciudad/apodo (2 vistas aéreas del
estadio), era Roig (compra de acciones 1997), era Pellegrini (Riquelme
2006, subcampeonato 2008, Forlán), título de 2021 (celebración UEFA
Europa League), etapa de Kubo, Gerard Moreno como máximo goleador, y
actualidad (Roig hoy, estadio con grada llena).

**No usada**: `villarreal-hero.webp`, entregada en el mismo lote, llevaba
el texto de campaña "#UnitsMésQueMai" incrustado en la propia imagen —
no encaja como imagen de cuerpo de artículo (ningún otro artículo del
sitio lleva texto de marca incrustado) ni se sustituyó el `heroImage`
actual del frontmatter sin que David lo pida explícitamente. Queda sin
usar en `Artículos/football_villarreal/webp/` por si se quiere para otro
uso (redes sociales, etc.).

### Limpieza del grafo JSON-LD (`SEO.astro` / `SportsTeamSchema.astro`)

Auditoría de schema.org con una herramienta externa de visualización de
grafo sobre `villarreal-cf.mdx` detectó varios problemas reales en el
`@graph` central (`src/components/SEO.astro`), corregidos en este PR:

- `foundingDate` de la Organization no era ISO 8601 (`'2018'`) → ahora
  `'2018-01-01'` (solo se conoce el año exacto; día/mes puestos a 1 de
  enero por convención).
- Faltaba `contactPoint` en la Organization → añadido con
  `info@supein.club` (cuenta corporativa nueva, creada en Cloudflare
  Email Routing → reenvía a `clubsupein@gmail.com`).
- `articleImage.creator` y `articleAuthor.worksFor` duplicaban un stub
  suelto de Organization (`name`+`url`) en vez de referenciar el `@id`
  de la Organization principal — causaba nodos "Organization" casi
  duplicados en el grafo. Ahora ambos usan `{'@id': siteUrl + '/#organization'}`.
- `BreadcrumbList.itemListElement[].item` era un string de URL plano →
  ahora es un objeto `{'@id', 'name'}`, mejora la conectividad del grafo
  sin afectar la validez para Google Rich Results (que ya aceptaba el
  string).
- La entidad "LaLiga" (`SportsOrganization`) solo tenía `name` en dos
  sitios distintos: el `about` de `schemaType: 'sports'` en `SEO.astro`
  (solo usado por `la-liga.mdx`) y el `memberOf` de
  `SportsTeamSchema.astro` (usado por cada artículo de club, ej.
  Villarreal). Ambos ahora incluyen `url` (laliga.com) y `sameAs`
  (Wikidata Q324867), verificados por búsqueda — no se añadió `logo`
  por no poder verificar una URL de asset real.

**Descartado como falso positivo**: la herramienta marcó `width`/`height`
de los `ImageObject` como "debería ser numérico" — se comprobó contra el
HTML compilado real (`dist/football/villarreal-cf/index.html`) y ya se
sirven como números JSON sin comillas. No se tocó nada por este punto.

### Fusión del grafo JSON-LD: fin de los `<script>` sueltos (2ª fase)

Seguimiento de la auditoría anterior. `SportsTeamSchema.astro` y
`AuthorBox.astro` emitían cada uno su propio `<script
type="application/ld+json">` con su propio `@context`, desconectado del
`@graph` principal de `SEO.astro` — por eso el grafo visual mostraba un
nodo "SportsTeam" y un "Person David Recalde" duplicado/aislado.
Verificado tras el cambio: cada página del sitio ahora emite un único
`<script type="application/ld+json">` (antes 2-3 sueltos).

- **`SportsTeamSchema.astro` eliminado.** Sus datos (`name`,
  `alternateName`, `foundingDate`, `city`, `memberOf`) pasan a un nuevo
  campo `sportsTeam` en el frontmatter de `articles` (`src/content/config.ts`),
  con `url` derivada automáticamente del `canonical` de la página (ya no
  hace falta repetirla). Migrados los 10 artículos que lo usaban:
  villarreal-cf, sevilla-fc, real-betis, valencia-cf, real-sociedad,
  real-madrid, fcbarcelona, atletico-madrid, athletic-club,
  spain-national-team. `SEO.astro` construye el nodo `SportsTeam` (con
  `@id: {canonical}#team`) directamente dentro de su `@graph`, y lo
  referencia desde `Article.about` — antes apuntaba genéricamente a
  `{'@type':'Thing', name:'スペイン'}`.
  De paso, `foundingDate: "1920"` de la selección española (dato ya
  existente, no ISO 8601) se corrigió a `"1920-01-01"` por consistencia
  con el mismo criterio aplicado a la Organization.
- **`AuthorBox.astro`**: se quitó su `<script>`/`personSchema` propio.
  `SEO.astro` ya recibe el mismo `CollectionEntry<'authors'>` completo,
  así que su `articleAuthor` (Person) ahora incluye también
  `description` (bio) y `knowsAbout` (specialties/knowsAbout) —
  igualando los datos que antes solo tenía la versión duplicada de
  AuthorBox — y un `@id` estable (`{authorUrl}#person`), referenciado
  desde `Article.author` en vez de duplicar el objeto completo cada vez.
- **Nodo Quiz («Ejercicios para practicar», 2026-12-09):** `buildQuizNode()` en `src/utils/schema.ts` (artículos con `quiz`, unidades y páginas de verbo) lleva solo lo que se ve: `name` (título visible del cuestionario: 「理解度チェック」, 「ミニテスト」 o 「<verbo> の活用クイズ」), `position` y `name` de cada pregunta, `learningResourceType: 'Practice problem'`, `encodingFormat`, las opciones incorrectas en `suggestedAnswer` y la correcta en `acceptedAnswer` (con `position` = orden en pantalla) y la explicación que QuizCard muestra al responder como `answerExplanation`. Las unidades añaden `educationalLevel` y `educationalAlignment` (MCER) con su nivel visible. Sin `typicalAgeRange`, `assesses` ni `comment` (la página no los muestra): Search Console seguirá avisando de esos campos opcionales, sin efecto en la indexación.
- **Nodo Person del autor único (2026-11-10):** `buildAuthorPerson()` en
  `src/utils/schema.ts` construye el mismo Person (nombre, `alternateName`,
  imagen, `jobTitle`, bio como `description`, `knowsAbout`, `sameAs`,
  `worksFor`) para todas las páginas que firma un autor:
  artículos (`SEO.astro`), unidades del curso (`UnitLayout.astro`), páginas
  de verbo y /language/about-this-course/. Antes las unidades, los verbos y
  about-this-course solo llevaban nombre y URL. Nuevo campo opcional
  `employment` en el schema de `authors` (trayectoria): cada puesto sale en
  `worksFor` como `EmployeeRole` con `roleName`, `startDate` y `endDate`
  (con `endDate` = empleo anterior), además de スペイン倶楽部. No se usa
  `alumniOf`, que es para antiguos alumnos. David Recalde: NODA (Studio
  Lead, actual) e Instituto Cervantes de Tokio (Asesor de Comunicación y
  Prensa, 2019-01 a 2024-01). Su `jobTitle` en el schema es
  「スペイン倶楽部 創設者」 (el `role` visible no cambia).
- **Entidad "LaLiga" unificada**: antes se definía por separado en
  `SEO.astro` (rama `schemaType: 'sports'`, solo para `la-liga.mdx`) y en
  `SportsTeamSchema.astro` (`memberOf`, en cada club). Ahora un único
  mapa `memberOfOrgs` en `SEO.astro` la define una vez por página donde
  se referencia (`@id: {siteUrl}/#laliga`), reutilizado tanto por
  `Article.about` (la-liga.mdx) como por `SportsTeam.memberOf` (clubes).
  Se añadió la misma entidad para "RFEF" (selección española), con `url`
  (rfef.es) y `sameAs` (Wikidata Q207615), verificados por búsqueda.
- **ImageObject de la imagen hero unificado**: antes existían dos
  representaciones distintas de la misma imagen — `articleImage` (usada
  en `Article.image`, sin `@id`) y un nodo `#heroimage` separado (con
  `@id` pero sin ninguna referencia entrante, por eso aparecía
  "desconectado" en el grafo). Ahora es un único nodo con
  `@id: {canonical}#primaryimage`, definido una vez y referenciado por
  `@id` desde `Article.image`.
- `FAQPage` ahora también tiene `@id` (`{canonical}#faq`).

No se tocó (deliberadamente fuera de alcance, requiere datos reales por
club que no se pueden derivar del código): `logo`/`sameAs`/`address`
propios de cada `SportsTeam` (ej. escudo oficial y redes sociales del
Villarreal, del Sevilla, etc.) — el nodo `SportsTeam` de cada club solo
lleva los datos que ya existían en el frontmatter.

### Breadcrumb en inglés + nuevo componente `<RegionHighlightMap>`

David detectó que el breadcrumb de `centro-asado-vino-tinto.mdx` (cluster
`food-routes`) mostraba "Food Routes" en inglés en vez de japonés —
causa: `food-routes` no estaba en el mapa `slugToJapanese` de
`src/config/breadcrumbs.ts`, así que `slugToJa()` caía al fallback que
capitaliza el slug tal cual. Afecta a los 7 artículos del cluster, no
solo a este. Añadida la entrada `'food-routes': 'グルメルート'`.

También pidió un mapa de España que resaltara solo las provincias que
trata el artículo (Madrid + las 9 de Castilla y León), sin el color por
comunidad autónoma de `/food/spain-map/`. Nuevo componente
`src/components/RegionHighlightMap.astro`: reutiliza el mismo
`public/spain-provinces.svg` y el mismo recorte de viewBox que
`SpainMapSVG.astro`, pero en vez de colorear por comunidad (paleta de
`spainCommunities.ts` + leyenda), recibe una prop `provinces` (lista de
`{code, slug, label}`) y solo pinta esas provincias en rojo corporativo
(`#C8102E`) sobre gris — sin leyenda, con tooltip simple y clic para ir
a la guía de esa provincia en `/food/spain-map/{slug}/`. Pensado para
reutilizarse en el resto de artículos de `food-routes` (cada uno cubre
un grupo de provincias distinto) sin duplicar la lógica de recorte del
SVG.

### 404 en /food/food-routes/: faltaba la página hub del cluster

David reportó 404 en `/food/food-routes/` — probablemente al hacer clic
en el breadcrumb "グルメルート" recién corregido (ver entrada anterior).
Causa: a diferencia de clusters con artículo insignia (ej. `paella`,
donde `paella.mdx` colapsa su URL a `/food/paella/`), `food-routes`
tiene 7 artículos sin ningún `food-routes.mdx` insignia, así que nunca
existió una página para la URL "pelada" del cluster — solo
`src/pages/food/[cluster]/[article]/index.astro` (catch-all por
artículo), sin `[cluster]/index.astro`. El patrón correcto, ya usado en
otros clusters multi-artículo sin insignia (ej.
`src/pages/travel/spain-tours/index.astro`), es una página hub dedicada
por cluster. Añadida `src/pages/food/food-routes/index.astro` siguiendo
ese mismo patrón: lista los 7 artículos vía `getCollection` +
`ArticleCard`, con su propio SEO/breadcrumb.

### Identidad visual de las 7 zonas de food-routes en cada artículo

David pidió reutilizar en los propios artículos de `food-routes` el
color+icono que ya identifica a cada una de las "7 zonas" en
`/food/spain-map/index.astro` (array `zones`, ej. 北部 `#2D6A4F` +
`Waves`), para que el lector reconozca la misma zona al pasar de la
vista general al artículo.

- `RegionHighlightMap.astro`: nuevo prop opcional `color` (por defecto
  `#C8102E`, sin cambio de comportamiento en artículos que no lo pasan).
  Se propaga como variable CSS `--zone-color` en el `<div>` contenedor
  (no se puede interpolar directamente dentro de un `<style is:global>`
  de Astro) y el CSS global de relleno de provincias resaltadas usa
  `var(--zone-color, #C8102E)`.
- Nuevo componente `FoodRouteZoneBadge.astro`: insignia con icono lucide
  + color + texto, mismo patrón visual que las tarjetas de zona de
  `/food/spain-map/`. Colocado justo después del import, antes del
  primer `##`, en los 7 artículos de `food-routes`.
- Los 7 `<RegionHighlightMap>` ahora reciben el `color` de su zona
  correspondiente (mismo valor hexadecimal que en `spain-map`).
- El texto "地図で赤く示した..." / caption "赤く示した...県が..." se
  cambió a "色付けした" en los 7 artículos, ya que tras este cambio el
  color del mapa ya no es siempre rojo.

### Reestructuración de los 7 artículos food-routes: mapa arriba + botones de provincia

David pidió repensar el orden de secciones de los artículos de
`food-routes`, tomando `/food/spain-map/` como referencia: el mapa debe
ir arriba del todo (no al final), la insignia de zona justo encima del
mapa, y las provincias también en formato botón (bandera + color de la
comunidad) en vez de solo una lista markdown de enlaces. El color del
propio mapa SVG se mantiene igual (color de zona introducido en el
commit anterior, no rojo fijo).

- Nuevo componente `FoodRouteProvinceButtons.astro`: agrupa las
  provincias por comunidad autónoma, mostrando la bandera
  (`/images/flags/{slug}.webp`) y usando `communityColorMap[slug].flagColor`
  para el borde izquierdo de cada botón — mismo patrón visual y misma
  fuente de datos que `.community-block`/`.province-button` en
  `spain-map/index.astro` (por eso Andalucía sale en verde: es el color
  real de su bandera en `spainCommunities.ts`, no un verde hardcodeado).
- En los 7 artículos: el bloque "## エリア別レストランマップ" (intro +
  `<FoodRouteZoneBadge>` + `<RegionHighlightMap>` + `<FoodRouteProvinceButtons>`)
  se movió al principio del cuerpo, justo tras los imports, en vez de
  quedar al final antes de "## まとめ". Se eliminó la lista markdown
  plana de enlaces por provincia (sustituida por los botones).
- Contenido descriptivo de cada artículo (los `##` con la historia/
  platos típicos) sin cambios, solo desplazado después del bloque de
  mapa. Pendiente: David planea ampliar este contenido "poco a poco" en
  próximas iteraciones — no se ha tocado en este cambio.

### oeste-jamon-iberico.mdx: La Rioja → Castilla-La Mancha

David señaló que no tenía sentido juntar La Rioja con Extremadura en
esta ruta (no son contiguas ni comparten identidad gastronómica clara)
y propuso Castilla-La Mancha en su lugar — geográficamente contigua a
Extremadura y con fuerte identidad propia (queso manchego, azafrán, DO
La Mancha). Reescrito el artículo: se quita la sección de La Rioja y se
añaden dos secciones nuevas sobre Castilla-La Mancha (queso
manchego DOP + azafrán DOP; DO La Mancha + Valdepeñas), verificadas por
búsqueda — dato clave: La Mancha concentra ~90% de la producción
mundial de azafrán y tiene la mayor superficie de viñedo por DO de
España. Mapa/botones actualizados a las 7 provincias reales (Badajoz,
Cáceres + Albacete, Ciudad Real, Cuenca, Guadalajara, Toledo). Se quita
también `region: "extremadura"` del frontmatter (ya no es de una sola
comunidad, igual que el resto de artículos multi-comunidad del cluster).

Efecto colateral corregido: `spanish-wine.mdx` tenía un enlace cruzado
a este artículo desde el párrafo de Rioja ("生ハムとあわせて楽しむ地元の
文化については..."), que quedó obsoleto al quitar esa sección — se
elimina la frase del enlace, dejando la descripción de Rioja intacta.

### food-routes: de 7 a 10 zonas — reagrupación norte + islas separadas

David decidió repensar el agrupamiento de varias zonas del cluster
`food-routes`:

- **`norte-pinchos-sidra.mdx`**: pasa de 5 provincias (País Vasco 3 +
  Cantabria + Asturias) a solo 2 (Asturias + Cantabria). Se quita todo
  el contenido vasco (pintxos de San Sebastián, chacolí, idiazábal) y
  se amplía el contenido de Cantabria (anchoas de Santoña, rabas,
  sobaos/quesada pasiega) para compensar. Título/FAQ/entities
  actualizados en consecuencia.
- **Nuevo `rioja-pais-vasco-vino-pintxos.mdx`**: recibe el contenido
  vasco quitado de `norte-pinchos-sidra.mdx` (pintxos, chacolí,
  idiazábal, bacalao al pil-pil) + Rioja (DOCa, Calle Laurel de
  Logroño, patatas a la riojana). 4 provincias (País Vasco 3 + Rioja).
- **Nuevo `aragon-navarra-cordero-esparragos.mdx`**: contenido nuevo
  verificado — Ternasco de Aragón (IGP), Jamón de Teruel (DOP, primera
  DO de jamón de España, 1984), espárrago blanco y pimiento del
  piquillo de Navarra (DOP, Lodosa), pochas. 4 provincias (Aragón 3 +
  Navarra).
- **`islas-volcan-mediterraneo.mdx` dividido en dos artículos
  independientes**: `canarias-volcan.mdx` (hereda el contenido y la
  imagen hero existente, que ya era específicamente de Tenerife — solo
  se renombra el asset a `hero-canarias-volcan.webp`) y
  `baleares-mediterraneo.mdx` (hereda su contenido, sin imagen hero
  todavía — pendiente de que David la proporcione). El archivo
  combinado original se elimina; añadido un 301 en `public/_redirects`
  de la URL vieja hacia `canarias-volcan/`.
- **`src/pages/food/spain-map/index.astro`**: el array `zones` pasa de
  7 a 10 entradas (nuevos iconos `Wine`, `Mountain`, `Sailboat` de
  lucide-astro; colores nuevos sin colisión con los 7 ya usados).
  Actualizadas todas las menciones de "7つの美食ゾーン" → "10の美食
  ゾーン" en el H1, meta description, TOC, FAQ y hero de esa página.
- Enlaces cruzados corregidos: `tapas.mdx` apuntaba a
  `norte-pinchos-sidra` para el contenido de pintxos de San Sebastián
  (ahora movido) — actualizado a `rioja-pais-vasco-vino-pintxos`.
  `spanish-wine.mdx` (párrafo de Rioja) recupera un enlace cruzado,
  ahora hacia el nuevo artículo.
- Sin imagen hero todavía: `rioja-pais-vasco-vino-pintxos.mdx`,
  `aragon-navarra-cordero-esparragos.mdx` y `baleares-mediterraneo.mdx`
  — David no proporcionó imágenes para estos en este cambio; añadir
  cuando las facilite, siguiendo el mismo patrón que el resto del
  cluster.

### Renombrado de 4 URLs de food-routes por SEO

David pidió mejorar 4 slugs recién creados en el cambio anterior,
señalando que no atacaban bien las keywords reales del contenido:

- `canarias-volcan` → **`islas-canarias-atlantico`**
- `baleares-mediterraneo` → **`islas-baleares-mediterraneo`**
- `norte-pinchos-sidra` → **`asturias-cantabria-mar-cantabrico`** (ya
  no menciona "pinchos" — ese contenido se movió a
  `rioja-pais-vasco-vino-pintxos.mdx` en el cambio anterior; David pidió
  explícitamente que el slug reflejara Asturias/Cantabria/Mar Cantábrico)
- `aragon-navarra-cordero-esparragos` → **`aragon-navarra-jamon-esparragos`**
  → **`aragon-navarra-ternasco-esparragos`** (versión final). Primer
  intento propuesto por Claude ("jamón") fue un error de canibalización
  señalado por David: "jamón"/生ハム ya es la keyword central de
  `jamon-iberico.mdx` (guía completa) y de `oeste-jamon-iberico.mdx`
  (Extremadura+Castilla-La Mancha) — meter la misma keyword aquí
  competiría con ambas. Las keywords realmente distintivas de este
  artículo, sin solapar con ninguna otra página, son el Ternasco de
  Aragón (cordero IGP) y los espárragos de Navarra; "ternasco" además es
  el nombre real del producto, más específico que el genérico "cordero".
  El Jamón de Teruel se sigue mencionando en el contenido (es real y
  relevante) pero no protagoniza la URL.

Cambios: archivos renombrados (`git mv`, preserva historial), `href` de
sus 4 tarjetas en `spain-map/index.astro` actualizados, y 4 nuevas
reglas 301 en `public/_redirects` apuntando directo al destino final
(incluida una actualización del redirect ya existente de
`islas-volcan-mediterraneo` → ahora apunta a `islas-canarias-atlantico`
en vez de al slug intermedio `canarias-volcan`, para evitar encadenar
redirects). Verificado que no había más enlaces cruzados a estas 4 URLs
en el resto del sitio (solo se referenciaban a sí mismas vía el nombre
del archivo de imagen hero, sin relación con la URL).

### Nueva plantilla de contenido para food-routes: itinerario por días

David pidió repensar el contenido (no solo la estructura visual) de los
10 artículos de `food-routes`, inspirándose en el formato de rutas
temáticas de spain.info (ej. Ruta de Don Quijote): narrativa por etapa +
lógica de desplazamiento, en vez de secciones temáticas sueltas.
Iteración del formato en 3 pasos con David antes de fijar la plantilla:
1º) "paradas" temáticas sin días; 2º) "días" pero solo con las 4
provincias ya cubiertas (3 días); 3º) versión final con **7 días**,
añadiendo paradas intermedias reales dentro de esas mismas 4 provincias
para que el recorrido tenga lógica geográfica de avance continuo (como
el Camino de Santiago: sin retrocesos), en vez de saltar directamente
entre las 4 capitales.

**Plantilla fijada** (piloto implementado en
`rioja-pais-vasco-vino-pintxos.mdx`, pendiente de replicar en los otros
9 tras validación de David):
1. Bloque de mapa (igual que antes: insignia de zona + `RegionHighlightMap`
   + `FoodRouteProvinceButtons`) — sin cambios.
2. `## {Por qué esta ruta une X e Y}` — párrafo narrativo de apertura
   con el hilo geográfico/histórico que justifica el recorrido.
3. Un `## {N}日目：{lugar}——{gancho}` por cada parada, en orden de
   avance geográfico real, con negrita `**移動時間：**` indicando tiempo
   aproximado desde la parada anterior (excepto el día 1, sin traslado
   previo) — párrafo con historia/producto distintivo, dato verificable
   (DOP/IGP, festividad, hito histórico).
4. `## このルートに出かけるベストシーズン` — sección nueva: mejor época,
   festividades relevantes, y remite a `/food/spain-map/` para
   restaurantes concretos por provincia.
5. `## まとめ` — cierre, sin cambios de formato respecto a antes.
6. FAQ ampliado con 1-2 preguntas nuevas sobre la duración del
   itinerario y algún dato curioso mencionado en el recorrido.

Caso piloto (`rioja-pais-vasco-vino-pintxos.mdx`): las 4 provincias ya
cubiertas (Álava, Guipúzcoa, Vizcaya, La Rioja) se expandieron a 9
paradas reales para llenar 7 días con lógica de avance —de este a
oeste por la costa vasca, luego sur hacia Álava, luego La Rioja—: San
Sebastián → Getaria/Zarautz → Mundaka/Gernika → Bilbao →
Vitoria-Gasteiz → Haro → Logroño. Datos nuevos verificados por
conocimiento general contrastable: Getariako Txakolina DO (Getaria +
Zarautz), Pimiento de Gernika (IGP), Mercado de la Ribera de Bilbao
(mayor mercado cubierto de Europa), Barrio de la Estación de Haro
(bodegas históricas junto a la vía del tren), Batalla del Vino de Haro
(29 de junio). El mapa/botones de provincia no cambiaron: todas las
paradas nuevas caen dentro de las 4 provincias ya resaltadas.

### Plantilla de 7 días aplicada a los 9 artículos food-routes restantes

Tras validar el piloto, David pidió aplicar la misma plantilla al resto
del cluster. Reescritos los 9 artículos con la misma estructura
(narrativa de apertura + N días con `**移動時間：**` + sección de
temporada + FAQ ampliado), añadiendo paradas reales dentro de las
provincias ya cubiertas por cada uno para llegar a 7 días con lógica
geográfica de avance (sin retrocesos, salvo el cierre natural de un
bucle cuando el número de provincias lo exige). Mapa/botones sin
cambios en ningún caso — todas las paradas nuevas caen dentro de las
provincias ya resaltadas.

- **`asturias-cantabria-mar-cantabrico`**: Cudillero → Villaviciosa →
  Oviedo → Ribadesella/Cabrales → Santillana del Mar → Santander →
  Santoña. Dato nuevo: Queso Cabrales (DOP).
- **`noroeste-marisco-albarino`**: Vigo → Cambados → O Grove → Santiago
  de Compostela → A Coruña → Lugo → Ourense (bucle por las 4 provincias
  gallegas). Datos nuevos: Festa do Marisco (O Grove), Tarta de
  Santiago, Estrella Galicia (A Coruña, 1906), murallas romanas y
  tapeo gratis de Lugo (Patrimonio de la Humanidad), termas de As
  Burgas y DO Ribeiro (Ourense).
- **`aragon-navarra-ternasco-esparragos`**: Pamplona → Tudela → Huesca
  → Barbastro → Zaragoza → Sarrión → Teruel. Datos nuevos: Tudela como
  huerta de Navarra, DO Somontano (Barbastro), El Tubo de Zaragoza,
  Trufa Negra de Teruel y feria FiTruf (Sarrión).
- **`sur-fritos-flamenco`**: Huelva (Jabugo) → Sevilla → Jerez →
  Málaga → Granada → Almería → Jaén+Córdoba (último día combina 2
  provincias para cerrar las 8 en 7 días). Dato nuevo: Espeto de
  sardinas (Málaga).
- **`centro-asado-vino-tinto`** (el más grande, 10 provincias): Madrid
  → Segovia → Ávila → Valladolid (+ mención Palencia) → Burgos (+
  mención Soria) → León → Salamanca+Zamora (último día combina 2 para
  cerrar 10 provincias en 7 días). Datos nuevos: Ternera de Ávila
  (IGP), Morcilla de Burgos, Torrezno de Soria (IGP), Cecina de León
  (DOP), Botillo del Bierzo.
- **`este-paella-tapas`**: Alicante → Valencia → Castellón → Tarragona
  (Valls) → Barcelona → Girona → Lleida. Datos nuevos: Turrón de
  Jijona/Alicante (DOP), calçotada de Valls, alta cocina de Girona +
  anchoa de l'Escala, Aplec del Caragol y Pera de Lleida (DOP).
- **`oeste-jamon-iberico`**: Badajoz → Cáceres → Toledo → Ciudad Real
  → Albacete → Cuenca → Guadalajara. Datos nuevos: Queso de la Serena
  (DOP, Badajoz), Torta del Casar (DOP, Cáceres), berenjena de Almagro,
  atascaburras (Albacete), morteruelo (Cuenca).
- **`islas-canarias-atlantico`**: reformulado como 1 isla por día — La
  Palma → El Hierro → La Gomera → Tenerife → Gran Canaria →
  Fuerteventura → Lanzarote (barrido oeste→este de las 7 islas dentro
  de las 2 provincias ya cubiertas). Datos nuevos: Queso Palmero (DOP),
  Miel de Palma de La Gomera (DOP), Queso de Flor de Guía (DOP), Queso
  Majorero (DOP), viticultura volcánica de La Geria (Lanzarote).
- **`islas-baleares-mediterraneo`**: 4 días en Mallorca (Palma, Sóller,
  Sa Pobla, Binissalem) + Menorca + Ibiza + Formentera. Datos nuevos:
  Queso Mahón-Menorca (DOP), ginebra de Menorca, salinas de Ibiza
  (Patrimonio de la Humanidad).

### RouteMap: mapa de ruta de los artículos food-routes

`src/components/RouteMap.astro` dibuja el mapa de cada artículo de `food-routes`: colorea las provincias de la ruta y superpone solo los números de cada parada (clicables a `#day-N`). Los nombres van en una leyenda clicable bajo el mapa. Props: `provinces`, `stops` (`{ day, nameJa, nameRoman, x, y }`), `caption`, `color`, `zoomOnly` (sin mapa de España completo en escritorio), `stripToRegion` (elimina provincias no resaltadas; necesario en Baleares y Canarias) y `mobilePad` (margen del recorte móvil, por defecto 0.2).

**Coordenadas de las paradas** (sistema del SVG `public/spain-provinces.svg`). La fórmula lineal basada en `geoViewBox` desplaza el norte ~8 unidades hacia arriba; hay que aplicar la corrección calibrada con las 47 capitales peninsulares (todas quedan dentro de su provincia):

```
x0 = (lon + 9.30318) / 13.615692 * 418.45123
y0 = (43.793001 - lat) / 12.060425 * 468.63733
x  = 0.97  * x0 + 6.25
y  = 0.966 * y0 + 9.5
```

Excepciones: las islas Canarias están dibujadas en un recuadro aparte (con `transform`), así que sus puntos se colocan en el centroide de cada isla dentro del SVG; en Baleares se usa también la forma real de cada isla. Los pueblos costeros pueden caer en el mar por la simplificación de la costa: hay que desplazarlos al punto de tierra más cercano. Antes de publicar, verificar con un test punto-en-polígono que cada parada cae dentro de **su** provincia o isla, no solo dentro de alguna provincia resaltada.

## Citas en IA generativa y un solo h1 (2026-12-03)

En el informe «Funciones de IA generativa» de Search Console (del 31/08 al 30/11/2026), las páginas de fútbol tenían la mayoría de las impresiones con un CTR del 0,4–1,3 %. Las búsquedas concretas con datos («歴代 結果», «日程», «何部まで») convierten mucho mejor. El plan está en Obsidian: `05 Contenidos/Plan IA generativa (fútbol y gastronomía)`.

- **`src/components/KeyFacts.astro`:** bloque 「要点（YYYY年M月D日時点）」 con 3–6 datos clave y su fecha, al principio del artículo. Se importa en el MDX; `value` admite HTML sencillo. Sin schema propio.
  - **Dónde está:** El Clásico, su calendario, La Liga, FC Barcelona, Real Sociedad, Lamine Yamal, paella y la portada `/football/`.
  - **Mantenimiento:** al cambiar un dato hay que cambiar también `asOf`. Las fechas del frontmatter solo cambian con «HAZ FRESHNESS».
- **Respuesta directa** al principio de cada página: blockquote 「結論」 en el calendario del Clásico y en Messi contra Ronaldo; primera línea con la liga en la Real Sociedad.
- **Tablas:**
  - los 10 últimos Clásicos en `/football/el-clasico/`;
  - los cuatro partidos de la Supercopa 2027 (Estambul, del 2 al 6 de febrero de 2027) en el calendario;
  - las categorías de la liga española en `/football/la-liga/#スペインのリーグは何部まで`;
  - los 10 dulces de `/food/spanish-desserts/`.
- **Para no canibalizar:**
  - `/football/el-clasico/` es la página del historial y de los resultados; «次はいつ» enlaza al calendario.
  - El calendario no repite el historial.
  - La estructura de categorías vive en La Liga; la portada `/football/` solo la resume y enlaza.
- **Corregido:** la fecha de fundación del Barça era el 29 de noviembre de 1899, en el Gimnàs Solé, no el 29 de octubre. En La Liga se quitó un `## よくある質問` vacío que duplicaba el FAQ del layout.
- **Un solo h1:** 23 MDX repetían el título con `# …` además del `<h1>` del layout; Bing Webmaster Tools lo marcó como error grave. El título lo pinta siempre el layout y en el MDX los encabezados empiezan en `##`. `src/integrations/h1-check.mjs` hace fallar el build si alguna página tiene más de un `<h1>`.

## Panel interno `/jarvis/` (2026-12-07)

Panel de audiencia semanal (web y redes) para enseñar a clientes de NODA, con estética HUD en cian sobre negro. Decisión de David: sin contraseña, pero oculto.

- **Oculto:**
  - no se enlaza desde ningún menú ni página;
  - `noindex, nofollow` en la meta y en `X-Robots-Tag` (`public/_headers`, `/jarvis` y `/jarvis/*`);
  - `Disallow: /jarvis/` en `public/robots.txt`;
  - en `NOINDEX_PATHS`, así que queda fuera del sitemap;
  - sin `data-pagefind-body`, así que queda fuera del buscador;
  - no usa `BaseLayout`, así que no carga GA4 y las visitas de clientes no ensucian las métricas.
- **Página:** `src/pages/jarvis.astro`. Componentes en `src/components/jarvis/`:
  - `Linea` y `Columnas`: gráficos SVG con capa de hover y rótulos selectivos;
  - `Barras`: barras HTML;
  - `Mini`: minigráfico de 24 semanas;
  - `Chip`: variación con flecha y signo;
  - `formato.ts`: números a la española y ejes.
  - La «Lectura de la semana» se genera con los datos.
  - Paleta de series validada para fondo oscuro: `#0DAFCF`, `#D2892A`, `#9575F0`.
- **Datos:** inline en el build, sin llamadas desde el navegador.
  - `src/data/jarvis/web.json` lo genera `python -P scripts/jarvis/actualizar.py [--semana 2026-W49]`:
    - GA4: semana ISO;
    - Search Console y Bing: los 7 últimos días con datos;
    - tendencias: `GetKeywordStats` y `GetRelatedKeywords` de Bing para Japón.
    - Necesita `GOOGLE_APPLICATION_CREDENTIALS` (clave de la cuenta de servicio, nunca en el repo) y `BING_WEBMASTER_API_KEY`.
  - `src/data/jarvis/redes.json` lo rellena Claude desde Metricool (marca SupeinClub). X y LINE no están en Metricool.
  - El repo es público: estos JSON solo llevan cifras agregadas, nunca claves ni datos personales.
- **Traducciones (2026-12-07):** David no habla japonés, así que cada keyword, consulta y título en japonés lleva debajo, en pequeño, su traducción al español.
  - Diccionario: `src/data/jarvis/traducciones.json` (texto japonés → español). `src/components/jarvis/traduccion.ts` lo consulta con `es()` y `conTraduccion()`; ignora espacios y mayúsculas.
  - Las keywords se traducen tal cual se buscan («スペイン 時差» → «España diferencia horaria»), sin convertirlas en frases.
  - Al final, `actualizar.py` lista los textos japoneses sin traducción. Solo la comprobación: `python -P scripts/jarvis/actualizar.py --traducciones`. En `astro dev`, la consola avisa con `[jarvis] Falta traducir`.
  - Las páginas más leídas desde Japón enlazan a la página en una ventana nueva (↗).
- **Notas explicativas (2026-12-07):** el panel lo leen clientes sin conocimientos de analítica, así que cada cifra y cada gráfico lleva una nota en pequeño que dice qué significa.
  - Clases: `.guia` (cómo leer el panel, arriba), `.kpi-nota` (cifras del resumen) y `.explica` (paneles, con el icono «i»).
  - Lenguaje llano, sin siglas sin explicar. Al añadir un gráfico o una cifra, añadir también su nota.
- **Actualizar:** cada lunes, con las métricas de la semana. Se ejecuta el script, se traducen los textos japoneses nuevos, se actualiza `redes.json` y se abre un PR.

## Página `/sponsors/` y press kit (2026-12-08)

- **Una sola página** para publicidad, colaboraciones y prensa, tomando como referencia la de Japonismo: quiénes somos, equipo (solo David), cifras, press kit, formatos de colaboración, línea editorial y PR, colaboraciones y contacto. Sin sección de apariciones en medios por ahora (decisión de David).
- **Redirecciones 301:** `/about/sponsorship/` («準備中») y `/newsroom/press-kit/` → `/sponsors/`. La newsroom mantiene su sección «プレスキット» con las descargas y un enlace a `/sponsors/`.
- **Cifras:** `src/data/press-kit.json`, la única fuente para la página, la newsroom y los PDF. Solo datos medibles, con fuente y fecha: GA4 y Search Console a mes vencido; Instagram y Facebook en Metricool (seguidores, país y edad). X, LINE y la newsletter salen como canales, sin número.
- **Press kit:** `npm run press-kit` genera `public/press-kit/supein-club-press-kit-{ja,es,en}.pdf` (A4, 5 páginas) y `supein-club-logos.zip`. Textos en `scripts/press-kit/texts.mjs`, maquetación en `scripts/press-kit/build.mjs`, imágenes en `scripts/press-kit/assets/` y logotipos en `scripts/press-kit/logos/`. Necesita Chrome, Playwright (global vale) y conexión para las fuentes de Google; `-- --png` deja una vista previa por página en `scripts/press-kit/preview/` (ignorada por git).
- **Al actualizar las cifras:** editar el JSON, ejecutar `npm run press-kit` y subir los PDF en el mismo PR.
- **Logotipo:** solo existe en PNG de alta resolución (color para fondos oscuros y blanco). No hay versión vectorial ni para fondo claro.
- **Línea editorial:** el contenido patrocinado se marca como 「PR」 (ステマ規制) y lleva `rel="sponsored"`; los rankings CRE y las guías de recomendación no se venden.

## DELE en Japón: datos de la tienda online del Instituto Cervantes (2026-12-08)

`/language/learn-spanish/dele/dates-and-fees/` muestra las convocatorias DELE de 2027 en Japón con un botón por nivel y sede que abre la ficha de compra de la tienda (`tienda.cervantes.org/productdetail?productId=…`), para evitar el formulario de desplegables de la tienda.

- **Única fuente (decisión de David, 2026-12-08):** la tienda online del Instituto Cervantes. Fechas, tasas, sedes y periodos de matrícula no se toman de la web del Cervantes de Tokio (sigue con 2026) ni del calendario general de cervantes.org (incluye marzo y septiembre, que no se celebran en Japón).
- **Aviso visible:** al principio del artículo, `part="notice"`: no somos una institución oficial ni tenemos relación con el Instituto Cervantes; solo ordenamos la información pública de la tienda para que los estudiantes la encuentren; las dudas, al Cervantes de Tokio (correo de contacto que da la propia tienda).
- **Datos:** `npm run dele:tienda` (`scripts/dele/tienda.mjs`) escribe `src/data/dele-japan.json`. Llama como invitado a dos métodos Apex públicos de la tienda (Salesforce Commerce LWR): `getProductList` (todas las fichas DELE del Instituto Cervantes de Tokio, una petición) y `getProductDetail` (precio, orales, matrícula y dirección; una petición por ficha, cada 0,5 s). Comprueba que lista y detalle coinciden y que no falta ningún dato; si algo falla, no toca el JSON. Muestra los cambios respecto al JSON anterior. `-- --dry` no escribe.
- **Cuándo:** a mano, una vez al mes (o cuando el Cervantes publique o cambie convocatorias). Nunca en el build. Si cambian precios, fichas o convocatorias, actualizar también el frontmatter del artículo (`faq`, `quiz`, `description`), que lleva las cifras escritas.
- **Si la tienda cambia:** las APIs no están documentadas; si el script falla, abrir la tienda en Chrome, buscar un DELE y ver en la pestaña Red las llamadas a `/webruntime/api/apex/execute` (nombre de clase `@udd/…` y método).
- **Componente:** `src/components/DeleJapanSchedule.astro`, con `part` = `notice`, `summary` (tabla 回・筆記試験・申込締切・会場), `sessions` (tarjeta por convocatoria con orales, matrícula y botones por sede y nivel), `fees` y `venues` (dirección tal como la da la ficha). Los H2 van en el `.mdx` para que salgan en el índice. Todo en el HTML inicial; enlaces a la tienda con `target="_blank"` y `nofollow`, como el resto de enlaces externos.
- **Anticanibalización:** dates-and-fees es la única página con fechas, tasas e inscripción. El hub DELE, dele-vs-seiken y las seis guías `/dele/<nivel>/` enlazan con ella («DELE 2027年日程・受験料») sin repetir fechas ni precios.
- **Hubs y enlazado (2026-12-08, David):**
  - Hub DELE: recuadro `part="next"` después de la entradilla, con el próximo cierre de inscripción de las convocatorias generales y un botón «DELE 2027年日程・受験料を見る» (el año sale del JSON). Una sola fecha, sin tabla ni precios; ni «2027» ni 「日程」「受験料」 en el título, los H2 ni la FAQ del hub. La fecha va en el HTML; si pasa sin que se vuelva a generar la web, un script muestra el cierre siguiente o quita la línea.
  - /language/: el bloque 05 (DELE) gana entradilla y un enlace secundario «DELE 2027年日程・受験料» bajo la tarjeta del hub DELE (no es la parte alta del hub).
  - Enlazan a dates-and-fees, siempre con «DELE 2027年日程・受験料»: los dos hubs, las seis guías por nivel, dele-vs-seiken, dele-difficulty-guide, dele-self-study, dele-oral-interview-guide y la hoja de ruta (13 páginas de contenido). dele-vs-seiken pierde 「5月、7月、11月など」 (no venía de la tienda).
  - Desde dates-and-fees: la tabla de tasas enlaza cada nivel general a su guía `/dele/<nivel>/`; la sección de convocatorias, a la guía del oral; el cierre, al test de nivel, a la guía de dificultad y al hub DELE.
  - Sin enlaces a dates-and-fees desde las unidades del curso (solo las de cierre empujan al examen, hacia `/dele/<nivel>/` y dele-self-study), las páginas de nivel, el test de nivel ni la portada (decisión de David).
