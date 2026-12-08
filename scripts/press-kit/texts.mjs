// Textos del press kit de supein.club en japonés, español e inglés.
// Las cifras salen de src/data/press-kit.json; aquí solo va el texto.

const MONTHS = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

/** Número con el separador de cada idioma (en español, punto también en cifras de cuatro dígitos, como en el resto del sitio). */
export const num = (lang, v) =>
  lang === 'es' ? String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : v.toLocaleString('en-US');
const pct = (lang, v) => (lang === 'es' ? `${v} %` : `${v}%`);
const ym = (lang, s) => {
  const [y, m] = s.split('-').map(Number);
  if (lang === 'ja') return `${y}年${m}月`;
  return lang === 'es' ? `${MONTHS.es[m - 1]} de ${y}` : `${MONTHS.en[m - 1]} ${y}`;
};
const ymd = (lang, s) => {
  const [y, m, d] = s.split('-').map(Number);
  if (lang === 'ja') return `${y}年${m}月${d}日`;
  return lang === 'es' ? `${d} de ${MONTHS.es[m - 1]} de ${y}` : `${d} ${MONTHS.en[m - 1]} ${y}`;
};

export function texts(lang, k) {
  const n = (v) => num(lang, v);
  const p = (v) => pct(lang, v);
  const edition = ym(lang, k.updated.slice(0, 7));

  const t = {
    ja: {
      htmlLang: 'ja',
      docTitle: 'スペイン倶楽部 プレスキット',
      kit: 'プレスキット',
      cover: {
        eyebrow: 'PRESS KIT 2026',
        title: 'スペインのすべてが、<br>ここに。',
        subtitle: 'スペインを日本語で伝えるメディア',
        meta: `東京 · ${edition}`,
      },
      about: {
        title: 'スペイン倶楽部について',
        body: [
          `スペイン倶楽部（supein.club）は、スペインに関心の高い日本の読者に向けて、日本語で発信するメディアです。${k.founded}年に東京で生まれ、2026年に本格的なメディアとして生まれ変わりました。`,
          'ウェブサイト、SNS、コミュニティイベントを通じて、スペインと日本をつないでいます。',
        ],
        hubsTitle: '6つのハブ',
        hubs: [
          ['スペイン旅行', '都市ガイド、モデルコース、月別のベストシーズン、旅の予算'],
          ['スペイン料理', `${k.content.provinces}県の美食ガイド、${k.content.creRankings}のCREランキング、美食ルート`],
          ['スペイン語', `A1からC2まで${k.content.courseUnits}ユニットの無料講座、レベルチェック、動詞の活用`],
          ['スペインに住む', '留学、仕事、ビザ、スペインで暮らす日本人の体験談'],
          ['スペイン文化', '12か月の祭りカレンダー、歴史、フラメンコ'],
          ['スペインサッカー', 'ラ・リーガとクラブ、代表チーム、日本人選手'],
        ],
        figures: [
          [`${n(k.content.pages)}+`, 'ページ'],
          [String(k.content.provinces), '県の美食ガイド'],
          [String(k.content.creRankings), 'CREランキング'],
          [String(k.content.courseUnits), 'ユニットの講座'],
        ],
        imageAlt: 'スペイン美食マップのページをパソコンで表示した画面',
      },
      audience: {
        title: '読者とフォロワー',
        stats: [
          [n(k.web.users), '月間ユーザー数（ウェブ）'],
          [n(k.web.pageViews), '月間ページビュー'],
          [n(k.web.gscImpressions), 'Google検索での月間表示回数'],
          [n(k.web.gscClicks), `Google検索からの月間クリック数（${ym(lang, k.web.gscBaselinePeriod)}は${n(k.web.gscClicksBaseline)}）`],
          [n(k.social.instagram), 'Instagramフォロワー'],
          [n(k.social.facebook), 'Facebookフォロワー'],
        ],
        profileTitle: 'どんな人に届くか',
        profile: [
          `ウェブのユーザーの${p(k.web.japanShare)}が日本から、${p(k.web.mobileShare)}がスマートフォンから訪れています。`,
          `Instagramフォロワーの${p(k.social.igJapanShare)}が日本、${p(k.social.igSpainShare)}がスペインのユーザーです。`,
          `Instagramフォロワーの${p(k.social.igAge35to64Share)}が35〜64歳です。`,
        ],
        channels: 'X、Threads、LINE、YouTube、ニュースレターでも発信しています。',
        source: `出典：Google Analytics 4、Google Search Console（${ym(lang, k.web.period)}）、Metricool（Instagram・Facebook、${ymd(lang, k.social.date)}）`,
        imageAlt: 'スペイン旅行のハブをスマートフォンで表示した3つの画面',
      },
      formats: {
        title: '広告掲載・タイアップ',
        items: [
          ['タイアップ記事', '編集チームが日本の読者に向けて記事を制作し、ウェブサイトに掲載します。記事には「PR」と表示します。'],
          ['Instagram・SNS', 'Instagramのカルーセル投稿やストーリーズで紹介し、Facebook、Threads、Xにも展開します。'],
          ['LINE・ニュースレター', 'LINE公式アカウントとニュースレターで、コミュニティに直接お届けします。'],
          ['コミュニティイベント', 'イベントへの協力や告知を通じて、スペイン好きのコミュニティと直接つながります。'],
          ['その他のご提案', '上記以外の企画も歓迎します。目的やご予算に合わせて、一緒に考えます。'],
        ],
        pricing: '料金は、内容に応じてお見積もりします。',
        imageAlt: 'バルセロナの高級レストランのCREランキングをパソコンとスマートフォンで表示した画面',
        policyTitle: '編集方針とPR表記',
        policy: [
          '広告・タイアップのコンテンツには、景品表示法のステルスマーケティング規制に沿って、必ず「PR」と表示します。',
          'ウェブサイトの広告リンクには rel="sponsored" を設定します。',
          'CREランキングやおすすめガイドなどの編集コンテンツは、販売していません。',
        ],
        collabTitle: 'これまでの協力',
        collabs: [
          ['フィエスタ・デ・エスパーニャ（東京・代々木公園）', '2023年から4年連続で、協力ブランドとして応援'],
          ['第11回パエリア＆タパスフェスティバル（東京・日比谷公園）', '2026年、開催に協力'],
          ['セルバンテス文化センター東京', '2020年、ウェビナー「スペインでの私の経験」を共催'],
        ],
      },
      team: {
        title: '運営チーム',
        name: 'ダビッド・レカルデ（David Recalde）',
        role: 'スペイン倶楽部 創設者・編集責任者',
        bio: 'デザイナー、コミュニケーションコンサルタント。マドリード出身、東京在住10年以上。セルバンテス文化センター東京で5年間、広報・プレス担当アドバイザーを務め、現在はNODAのStudio Lead。2018年にスペイン倶楽部を創設し、編集を統括しています。',
        noda: 'スペイン倶楽部は、東京のデジタルコミュニケーションエージェンシー NODA（noda.tokyo）が運営しています。',
        contactTitle: 'お問い合わせ',
        contactLead: '広告掲載・タイアップのご相談、取材のご依頼は、お問い合わせフォームまたはメールでご連絡ください。日本語・スペイン語・英語で対応します。',
        contact: [
          ['フォーム', 'supein.club/contact/'],
          ['メール', 'clubsupein@gmail.com'],
          ['Instagram', '@supeinclub'],
          ['ウェブ', 'supein.club/sponsors/'],
        ],
        logoTitle: 'ロゴのご利用',
        logo: 'ロゴデータ（PNG）は supein.club/sponsors/ からダウンロードできます。紺色または濃い色の背景でお使いください。縦横比の変更や加工はご遠慮ください。',
        photoAlt: 'ダビッド・レカルデ',
      },
    },

    es: {
      htmlLang: 'es',
      docTitle: 'supein.club · Press kit',
      kit: 'Press kit',
      cover: {
        eyebrow: 'PRESS KIT 2026',
        title: 'Todo sobre España,<br>en japonés.',
        subtitle: 'El medio que cuenta España al público japonés',
        meta: `Tokio · ${edition}`,
      },
      about: {
        title: 'Quiénes somos',
        body: [
          `supein.club (スペイン倶楽部, Club Español en Japón) es un medio de comunicación en japonés para el público japonés con especial interés en España. Nació en Tokio en ${k.founded} y en 2026 se relanzó como medio profesional.`,
          'Une España y Japón a través de su web, las redes sociales y los eventos de su comunidad.',
        ],
        hubsTitle: 'Seis hubs',
        hubs: [
          ['Viajar por España', 'Guías de ciudades, itinerarios, la mejor época mes a mes y presupuestos'],
          ['Gastronomía', `Guías de ${k.content.provinces} provincias, ${k.content.creRankings} rankings CRE y rutas gastronómicas`],
          ['Español', `Curso gratuito de ${k.content.courseUnits} unidades (A1–C2), prueba de nivel y conjugador`],
          ['Vivir en España', 'Estudiar, trabajar, visados y testimonios de japoneses que viven allí'],
          ['Cultura', 'Calendario de fiestas de los 12 meses, historia y flamenco'],
          ['Fútbol español', 'LaLiga y sus clubes, la selección y los jugadores japoneses'],
        ],
        figures: [
          [`${n(k.content.pages)}+`, 'páginas'],
          [String(k.content.provinces), 'guías de provincia'],
          [String(k.content.creRankings), 'rankings CRE'],
          [String(k.content.courseUnits), 'unidades del curso'],
        ],
        imageAlt: 'El mapa gastronómico de España en un portátil',
      },
      audience: {
        title: 'Audiencia',
        stats: [
          [n(k.web.users), 'usuarios al mes en la web'],
          [n(k.web.pageViews), 'páginas vistas al mes'],
          [n(k.web.gscImpressions), 'impresiones al mes en la búsqueda de Google'],
          [n(k.web.gscClicks), `clics al mes desde Google (${n(k.web.gscClicksBaseline)} en ${ym(lang, k.web.gscBaselinePeriod)})`],
          [n(k.social.instagram), 'seguidores en Instagram'],
          [n(k.social.facebook), 'seguidores en Facebook'],
        ],
        profileTitle: 'A quién llegamos',
        profile: [
          `El ${p(k.web.japanShare)} de los usuarios de la web está en Japón y el ${p(k.web.mobileShare)} la visita desde el móvil.`,
          `El ${p(k.social.igJapanShare)} de los seguidores de Instagram está en Japón y el ${p(k.social.igSpainShare)}, en España.`,
          `El ${p(k.social.igAge35to64Share)} de los seguidores de Instagram tiene entre 35 y 64 años.`,
        ],
        channels: 'También publicamos en X, Threads, LINE, YouTube y una newsletter.',
        source: `Fuentes: Google Analytics 4 y Google Search Console (${ym(lang, k.web.period)}); Metricool (Instagram y Facebook, ${ymd(lang, k.social.date)}).`,
        imageAlt: 'Tres pantallas de móvil con el hub de viajes',
      },
      formats: {
        title: 'Publicidad y colaboraciones',
        items: [
          ['Artículo patrocinado', 'Nuestro equipo escribe un artículo en japonés para los lectores de supein.club y lo publica en la web, marcado como PR.'],
          ['Instagram y redes', 'Carrusel y stories en Instagram, con difusión en Facebook, Threads y X.'],
          ['LINE y newsletter', 'Un mensaje a nuestra comunidad de LINE y una mención en la newsletter.'],
          ['Eventos de comunidad', 'Colaboración en eventos o difusión del suyo, para llegar directamente a la comunidad.'],
          ['Otras propuestas', 'Estamos abiertos a otras ideas: las adaptamos a sus objetivos y a su presupuesto.'],
        ],
        pricing: 'Sin tarifas cerradas: cada propuesta se presupuesta según su contenido.',
        imageAlt: 'Ranking CRE de restaurantes de alta cocina de Barcelona en un portátil y un móvil',
        policyTitle: 'Línea editorial y publicidad',
        policy: [
          'Todo contenido patrocinado se identifica como PR, como exige la normativa japonesa contra la publicidad encubierta (en vigor desde octubre de 2023).',
          'Los enlaces patrocinados de la web llevan el atributo rel="sponsored".',
          'Los rankings CRE y las guías de recomendación no se venden.',
        ],
        collabTitle: 'Colaboraciones',
        collabs: [
          ['Fiesta de España (parque Yoyogi, Tokio)', 'Marca colaboradora desde 2023, cuatro ediciones seguidas'],
          ['11.º Paella & Tapas Festival (parque Hibiya, Tokio)', 'Colaboración en la edición de 2026'],
          ['Instituto Cervantes de Tokio', 'Webinar «Mi experiencia en España», organizado juntos en 2020'],
        ],
      },
      team: {
        title: 'Equipo',
        name: 'David Recalde',
        role: 'Fundador y responsable editorial de supein.club',
        bio: 'Diseñador y consultor de comunicación, nacido en Madrid y residente en Tokio desde hace más de diez años. Fue asesor de comunicación y prensa del Instituto Cervantes de Tokio durante cinco años y hoy es Studio Lead de NODA. Fundó supein.club en 2018 y dirige su línea editorial.',
        noda: 'supein.club está gestionado por NODA (noda.tokyo), agencia de comunicación digital de Tokio.',
        contactTitle: 'Contacto',
        contactLead: 'Para publicidad, colaboraciones o entrevistas, escríbanos por el formulario o por correo. Atendemos en japonés, español e inglés.',
        contact: [
          ['Formulario', 'supein.club/contact/'],
          ['Correo', 'clubsupein@gmail.com'],
          ['Instagram', '@supeinclub'],
          ['Web', 'supein.club/sponsors/'],
        ],
        logoTitle: 'Uso del logotipo',
        logo: 'Los logotipos (PNG) se descargan en supein.club/sponsors/. Úselos sobre azul marino o fondos oscuros, sin deformarlos ni modificarlos.',
        photoAlt: 'David Recalde',
      },
    },

    en: {
      htmlLang: 'en',
      docTitle: 'supein.club · Press kit',
      kit: 'Press kit',
      cover: {
        eyebrow: 'PRESS KIT 2026',
        title: 'Everything about Spain,<br>in Japanese.',
        subtitle: 'The media outlet that brings Spain to Japanese readers',
        meta: `Tokyo · ${edition}`,
      },
      about: {
        title: 'About us',
        body: [
          `supein.club (スペイン倶楽部, Club Español en Japón) is a Japanese-language media outlet for Japanese readers with a special interest in Spain. Founded in Tokyo in ${k.founded}, it was relaunched in 2026 as a professional media outlet.`,
          'It connects Spain and Japan through its website, social media and community events.',
        ],
        hubsTitle: 'Six hubs',
        hubs: [
          ['Travel in Spain', 'City guides, itineraries, the best time to travel month by month, and budgets'],
          ['Food', `Guides to ${k.content.provinces} provinces, ${k.content.creRankings} CRE rankings and food routes`],
          ['Spanish', `A free ${k.content.courseUnits}-unit course (A1–C2), a level test and a verb conjugator`],
          ['Living in Spain', 'Study, work, visas and stories of Japanese people living there'],
          ['Culture', 'A 12-month festival calendar, history and flamenco'],
          ['Spanish football', 'LaLiga and its clubs, the national team and Japanese players'],
        ],
        figures: [
          [`${n(k.content.pages)}+`, 'pages'],
          [String(k.content.provinces), 'province guides'],
          [String(k.content.creRankings), 'CRE rankings'],
          [String(k.content.courseUnits), 'course units'],
        ],
        imageAlt: 'The Spain food map on a laptop',
      },
      audience: {
        title: 'Audience',
        stats: [
          [n(k.web.users), 'monthly website users'],
          [n(k.web.pageViews), 'monthly page views'],
          [n(k.web.gscImpressions), 'monthly impressions in Google Search'],
          [n(k.web.gscClicks), `monthly clicks from Google (${n(k.web.gscClicksBaseline)} in ${ym(lang, k.web.gscBaselinePeriod)})`],
          [n(k.social.instagram), 'Instagram followers'],
          [n(k.social.facebook), 'Facebook followers'],
        ],
        profileTitle: 'Who we reach',
        profile: [
          `${p(k.web.japanShare)} of website users are in Japan, and ${p(k.web.mobileShare)} visit on mobile.`,
          `${p(k.social.igJapanShare)} of Instagram followers are in Japan, and ${p(k.social.igSpainShare)} in Spain.`,
          `${p(k.social.igAge35to64Share)} of Instagram followers are aged 35 to 64.`,
        ],
        channels: 'We also publish on X, Threads, LINE, YouTube and a newsletter.',
        source: `Sources: Google Analytics 4 and Google Search Console (${ym(lang, k.web.period)}); Metricool (Instagram and Facebook, ${ymd(lang, k.social.date)}).`,
        imageAlt: 'Three phone screens showing the travel hub',
      },
      formats: {
        title: 'Advertising and partnerships',
        items: [
          ['Sponsored article', 'Our team writes a Japanese-language article for supein.club readers and publishes it on the site, labelled PR.'],
          ['Instagram and social media', 'Instagram carousel and stories, shared on Facebook, Threads and X.'],
          ['LINE and newsletter', 'A message to our LINE community and a mention in our newsletter.'],
          ['Community events', 'Collaboration at events, or promotion of yours, to reach the community directly.'],
          ['Other proposals', 'We are open to other ideas, shaped around your goals and budget.'],
        ],
        pricing: 'No fixed rate card: each proposal is quoted on its own.',
        imageAlt: 'CRE ranking of fine-dining restaurants in Barcelona on a laptop and a phone',
        policyTitle: 'Editorial policy and advertising',
        policy: [
          'All sponsored content is labelled PR, as required by Japan’s rules on stealth marketing (in force since October 2023).',
          'Sponsored links on the site carry the rel="sponsored" attribute.',
          'CRE rankings and recommendation guides are not for sale.',
        ],
        collabTitle: 'Partnerships so far',
        collabs: [
          ['Fiesta de España (Yoyogi Park, Tokyo)', 'Collaborating brand since 2023, four editions in a row'],
          ['11th Paella & Tapas Festival (Hibiya Park, Tokyo)', 'Collaboration on the 2026 edition'],
          ['Instituto Cervantes Tokyo', 'Webinar “My experience in Spain”, co-hosted in 2020'],
        ],
      },
      team: {
        title: 'Team',
        name: 'David Recalde',
        role: 'Founder and editorial lead, supein.club',
        bio: 'Designer and communication consultant, born in Madrid and based in Tokyo for more than ten years. Five years as communication and press adviser at Instituto Cervantes Tokyo; now Studio Lead at NODA. Founder of supein.club (2018) and head of its editorial work.',
        noda: 'supein.club is run by NODA (noda.tokyo), a digital communication agency in Tokyo.',
        contactTitle: 'Contact',
        contactLead: 'For advertising, partnerships or interviews, write to us through the form or by email. We work in Japanese, Spanish and English.',
        contact: [
          ['Form', 'supein.club/contact/'],
          ['Email', 'clubsupein@gmail.com'],
          ['Instagram', '@supeinclub'],
          ['Web', 'supein.club/sponsors/'],
        ],
        logoTitle: 'Using our logo',
        logo: 'Logo files (PNG) can be downloaded at supein.club/sponsors/. Use them on navy or dark backgrounds, without distorting or altering them.',
        photoAlt: 'David Recalde',
      },
    },
  };
  return t[lang];
}
