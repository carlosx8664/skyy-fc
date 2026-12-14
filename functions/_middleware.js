// functions/_middleware.js
//
// Search engines and link previews for a client-side React app.
// Every HTML page gets its own <title>, meta description, canonical link,
// Open Graph tags and JSON-LD. Crawlers (bots) also get the page's main
// content as plain HTML inside #root, read from Sanity, so they don't have to
// run JavaScript to see it. React replaces that HTML when the app starts.

const SITE = 'https://skyyfc.com';
const PRODUCTION_HOSTS = ['skyyfc.com', 'www.skyyfc.com'];
const PROJECT_ID = 'qzvxb9vu';
const DATASET = 'production';
const API_VERSION = '2024-01-01';

const BOT_REGEX = /(googlebot|google-inspectiontool|googleother|bingbot|bingpreview|yandex|duckduckbot|baiduspider|slurp|applebot|petalbot|facebookexternalhit|facebot|twitterbot|whatsapp|linkedinbot|slackbot|discordbot|telegrambot|pinterest|redditbot|embedly|quora|outbrain|vkshare|w3c_validator)/i;

const CLUB = 'SKYY FC';
const DEFAULT_IMAGE = `${SITE}/og-image.jpg`;
const LOGO = `${SITE}/logo.png`;
const FACEBOOK = 'https://www.facebook.com/skyyfcdaboase/';

// Static routes the React app knows about (see src/App.tsx and src/lib/seo.ts)
const STATIC_PAGES = {
  '/': {
    title: 'SKYY FC | Official Website of the Daboase Football Club, Ghana',
    description:
      'Official website of SKYY FC, Ghana Division One League club from Daboase in the Western Region. Latest news, match highlights, results, fixtures and squad.',
    h1: 'SKYY FC: The Pride of Daboase',
  },
  '/squad': {
    title: 'Squad | SKYY FC Players',
    description:
      'Meet the SKYY FC squad: goalkeepers, defenders, midfielders and forwards of the Daboase club in the Ghana Division One League.',
    h1: 'SKYY FC Squad',
  },
  '/highlights': {
    title: 'Match Highlights | SKYY FC',
    description:
      'Watch SKYY FC match highlights and full match videos from the Ghana Division One League.',
    h1: 'SKYY FC Match Highlights',
  },
  '/news': {
    title: 'News | SKYY FC',
    description:
      'Latest SKYY FC news from Daboase: match reports, player awards, signings and club updates from the Ghana Division One League.',
    h1: 'SKYY FC News',
  },
  '/gallery': {
    title: 'Gallery | SKYY FC Photos',
    description: 'Photos of SKYY FC matches, players, fans and club events in Daboase, Ghana.',
    h1: 'SKYY FC Gallery',
  },
  '/about': {
    title: 'About SKYY FC | Daboase Football Club, Est. 2016',
    description:
      'About SKYY FC, the Pride of Wassa: a Ghana Division One League club founded in 2016 in Daboase, Western Region, developing the next generation of Ghanaian footballers.',
    h1: 'About SKYY FC',
  },
  '/review': {
    title: 'Season Review | SKYY FC Performance 2016 to Present',
    description:
      'SKYY FC season by season: every Ghana Division One League campaign, trophy and result since 2016, including the 2022 DOL Super Cup win.',
    h1: 'SKYY FC Performance Review',
  },
};

const NAV = [
  ['/', 'Home'],
  ['/news', 'News'],
  ['/highlights', 'Highlights'],
  ['/squad', 'Squad'],
  ['/gallery', 'Gallery'],
  ['/review', 'Season Review'],
  ['/about', 'About'],
];

// Escape strings for HTML text and attributes
const esc = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

// JSON for <script type="application/ld+json">, safe against </script>
const jsonLd = (data) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

const clip = (text, max = 160) => {
  const t = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
};

// Extract YouTube video ID from various URL formats
const getYouTubeId = (url) => {
  if (!url) return null;
  const shortMatch = url.match(/youtu\.be\/([^?&/]+)/);
  const longMatch = url.match(/[?&]v=([^?&]+)/);
  const embedMatch = url.match(/youtube\.com\/(?:embed|live|shorts)\/([^?&/]+)/);
  return shortMatch?.[1] ?? longMatch?.[1] ?? embedMatch?.[1] ?? null;
};

const fmtDate = (d) => {
  if (!d) return '';
  const date = new Date(d);
  if (isNaN(date)) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
};

// Returns { ok, result }: ok is false when Sanity couldn't be reached,
// so a missing document is never confused with a failed request.
async function sanity(query, params = {}) {
  let url =
    `https://${PROJECT_ID}.apicdn.sanity.io/v${API_VERSION}/data/query/${DATASET}` +
    `?query=${encodeURIComponent(query)}`;
  for (const [k, v] of Object.entries(params)) {
    url += `&$${k}=${encodeURIComponent(JSON.stringify(v))}`;
  }
  try {
    const res = await fetch(url, { cf: { cacheTtl: 300 } });
    if (!res.ok) return { ok: false, result: null };
    return { ok: true, result: (await res.json()).result };
  } catch {
    return { ok: false, result: null };
  }
}

const teamLd = () => ({
  '@type': 'SportsTeam',
  '@id': `${SITE}/#team`,
  name: CLUB,
  alternateName: ['Skyy FC', 'SKYY Football Club', 'SKYY FC Daboase', 'Skyy FC Ghana'],
  sport: 'Soccer',
  url: `${SITE}/`,
  logo: LOGO,
  image: DEFAULT_IMAGE,
  slogan: 'The Pride of Daboase',
  foundingDate: '2016',
  location: {
    '@type': 'Place',
    name: 'Daboase',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Daboase',
      addressRegion: 'Western Region',
      addressCountry: 'GH',
    },
  },
  memberOf: { '@type': 'SportsOrganization', name: 'Ghana Division One League' },
  sameAs: [FACEBOOK],
});

const navHtml = () =>
  `<nav><ul>${NAV.map(([href, label]) => `<li><a href="${href}">${esc(label)}</a></li>`).join('')}</ul></nav>`;

function storyList(heading, stories) {
  if (!stories?.length) return '';
  return `<section><h2>${esc(heading)}</h2><ul>${stories
    .map(
      (s) =>
        `<li><a href="/news/${encodeURIComponent(s.slug || s._id)}">${esc(s.title)}</a>` +
        (s.date ? ` <time datetime="${esc(s.date)}">${esc(fmtDate(s.date))}</time>` : '') +
        (s.excerpt ? `<p>${esc(clip(s.excerpt, 200))}</p>` : '') +
        `</li>`
    )
    .join('')}</ul></section>`;
}

function videoList(heading, videos) {
  if (!videos?.length) return '';
  return `<section><h2>${esc(heading)}</h2><ul>${videos
    .map((v) => `<li><a href="/highlights/${encodeURIComponent(v.slug)}">${esc(v.title)}</a></li>`)
    .join('')}</ul></section>`;
}

// ── Page builders ────────────────────────────────────────────────────────────
// Each returns { title, description, canonical, image, imageSize, type, ld, body }
// or { notFound: true }. body (HTML for #root) is only built for bots.

async function homePage(withBody) {
  const p = STATIC_PAGES['/'];
  const page = {
    ...p,
    canonical: `${SITE}/`,
    ld: [
      { '@context': 'https://schema.org', ...teamLd() },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': `${SITE}/#website`,
        name: CLUB,
        alternateName: 'Skyy FC',
        url: `${SITE}/`,
        publisher: { '@id': `${SITE}/#team` },
      },
    ],
  };
  if (withBody) {
    const { result } = await sanity(`{
      "stories": *[_type == "stories"] | order(date desc)[0...10]{title, "slug": slug.current, _id, date, excerpt},
      "videos": *[_type == "news" && defined(slug.current)] | order(date desc)[0...6]{title, "slug": slug.current}
    }`);
    page.body = `<header>${navHtml()}<h1>${esc(p.h1)}</h1>
<p>${esc(p.description)}</p>
<p>SKYY FC was founded in 2016 and plays in the Ghana Division One League. Honours: 2022 DOL Super Cup winners, 2024 DOL Super Cup finalists, 2021 Zone 2B winners.</p></header>
${storyList('Latest news', result?.stories)}
${videoList('Latest highlights', result?.videos)}`;
  }
  return page;
}

async function staticPage(path, withBody) {
  const p = STATIC_PAGES[path];
  const page = {
    ...p,
    canonical: `${SITE}${path}`,
    ld: [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: CLUB, item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: p.h1, item: `${SITE}${path}` },
        ],
      },
    ],
  };
  if (!withBody) return page;

  let extra = '';
  if (path === '/news') {
    const { result } = await sanity(
      `*[_type == "stories"] | order(date desc)[0...60]{title, "slug": slug.current, _id, date, excerpt}`
    );
    extra = storyList('All stories', result);
  } else if (path === '/highlights') {
    const { result } = await sanity(
      `*[_type == "news" && defined(slug.current)] | order(date desc)[0...60]{title, "slug": slug.current}`
    );
    extra = videoList('All highlights', result);
  } else if (path === '/squad') {
    const { result } = await sanity(`*[_type == "player" && isArchived != true]{name, number, position, season}`);
    if (result?.length) {
      const seasons = [...new Set(result.map((r) => r.season).filter(Boolean))].sort();
      const season = seasons[seasons.length - 1];
      const players = result
        .filter((r) => !season || r.season === season)
        .sort((a, b) => (a.number ?? 99) - (b.number ?? 99));
      extra = `<section><h2>${esc(season ? `${season} squad` : 'Squad')}</h2><ul>${players
        .map(
          (pl) =>
            `<li>${pl.number != null ? `${esc(pl.number)}. ` : ''}${esc(pl.name)}${pl.position ? `, ${esc(pl.position)}` : ''}</li>`
        )
        .join('')}</ul></section>`;
    }
  }
  page.body = `<header>${navHtml()}<h1>${esc(p.h1)}</h1><p>${esc(p.description)}</p></header>${extra}`;
  return page;
}

// Story (Sanity type "stories") at /news/:id, id = slug or _id on old links
async function storyPage(id) {
  const { ok, result: doc } = await sanity(
    `*[_type == "stories" && (slug.current == $id || _id == $id)][0]{
      _id, title, "slug": slug.current, date, _updatedAt, excerpt, author,
      "imageUrl": image.asset->url, "text": pt::text(body)
    }`,
    { id }
  );
  if (!doc) return ok ? { notFound: true } : null;

  const canonical = `${SITE}/news/${encodeURIComponent(doc.slug || doc._id)}`;
  const description = clip(doc.excerpt || doc.text || 'Latest news from SKYY FC', 160);
  // 1200x630 JPG: WhatsApp skips large images (roughly over 600 KB)
  const image = doc.imageUrl ? `${doc.imageUrl}?w=1200&h=630&fit=crop&fm=jpg&q=80` : DEFAULT_IMAGE;
  const paragraphs = String(doc.text || '')
    .split(/\n+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => `<p>${esc(t)}</p>`)
    .join('');

  return {
    title: `${doc.title} | SKYY FC News`,
    description,
    canonical,
    image,
    imageSize: [1200, 630],
    type: 'article',
    published: doc.date,
    ld: [
      {
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        headline: clip(doc.title, 110),
        description,
        image: [image],
        datePublished: doc.date || undefined,
        dateModified: doc._updatedAt || doc.date || undefined,
        author: doc.author
          ? { '@type': 'Person', name: doc.author }
          : { '@type': 'Organization', name: CLUB, url: `${SITE}/` },
        publisher: { '@type': 'Organization', name: CLUB, logo: { '@type': 'ImageObject', url: LOGO } },
        mainEntityOfPage: canonical,
        about: { '@id': `${SITE}/#team` },
      },
    ],
    body: `<header>${navHtml()}</header><article><h1>${esc(doc.title)}</h1>${
      doc.date ? `<p><time datetime="${esc(doc.date)}">${esc(fmtDate(doc.date))}</time>${doc.author ? ` by ${esc(doc.author)}` : ''}</p>` : ''
    }${doc.imageUrl ? `<img src="${esc(image)}" alt="${esc(doc.title)}" width="1200" height="630">` : ''}${
      paragraphs || (doc.excerpt ? `<p>${esc(doc.excerpt)}</p>` : '')
    }</article><p><a href="/news">More SKYY FC news</a></p>`,
  };
}

// Highlight video (Sanity type "news") at /highlights/:slug
async function highlightPage(slug) {
  const { ok, result: doc } = await sanity(
    `*[_type == "news" && slug.current == $slug][0]{title, "slug": slug.current, videoUrl, date, season}`,
    { slug }
  );
  if (!doc) return ok ? { notFound: true } : null;

  const canonical = `${SITE}/highlights/${encodeURIComponent(doc.slug)}`;
  const videoId = getYouTubeId(doc.videoUrl);
  const image = videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : DEFAULT_IMAGE;
  const title = doc.title ? `${doc.title} | SKYY FC Highlights` : 'SKYY FC Highlights';
  const description = clip(
    doc.title
      ? `Watch the match highlights: ${doc.title}${doc.season ? `, ${doc.season} Ghana Division One League season` : ''}.`
      : 'Watch SKYY FC match highlights.',
    160
  );

  const ld = videoId
    ? [
        {
          '@context': 'https://schema.org',
          '@type': 'VideoObject',
          name: doc.title || 'SKYY FC highlights',
          description,
          thumbnailUrl: [image],
          uploadDate: doc.date || undefined,
          embedUrl: `https://www.youtube.com/embed/${videoId}`,
          contentUrl: `https://www.youtube.com/watch?v=${videoId}`,
          publisher: { '@type': 'Organization', name: CLUB, logo: { '@type': 'ImageObject', url: LOGO } },
        },
      ]
    : [];

  return {
    title,
    description,
    canonical,
    image,
    imageSize: videoId ? [1280, 720] : [1200, 630],
    type: 'video.other',
    ld,
    body: `<header>${navHtml()}</header><article><h1>${esc(doc.title)}</h1>${
      doc.date ? `<p><time datetime="${esc(doc.date)}">${esc(fmtDate(doc.date))}</time></p>` : ''
    }<p>${esc(description)}</p>${
      videoId ? `<p><a href="https://www.youtube.com/watch?v=${esc(videoId)}">Watch on YouTube</a></p>` : ''
    }</article><p><a href="/highlights">More SKYY FC highlights</a></p>`,
  };
}

// ── Head tags ────────────────────────────────────────────────────────────────

function headTags(page, noindex) {
  const image = page.image || DEFAULT_IMAGE;
  const [w, h] = page.imageSize || [1200, 630];
  const meta = [
    ['name', 'description', page.description],
    ['property', 'og:type', page.type || 'website'],
    ['property', 'og:site_name', CLUB],
    ['property', 'og:locale', 'en_GB'],
    ['property', 'og:title', page.title],
    ['property', 'og:description', page.description],
    ['property', 'og:url', page.canonical],
    ['property', 'og:image', image],
    ['property', 'og:image:secure_url', image],
    ['property', 'og:image:width', String(w)],
    ['property', 'og:image:height', String(h)],
    ['property', 'og:image:alt', page.title],
    ...(page.published ? [['property', 'article:published_time', page.published]] : []),
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:title', page.title],
    ['name', 'twitter:description', page.description],
    ['name', 'twitter:image', image],
    ...(noindex ? [['name', 'robots', 'noindex, nofollow']] : []),
  ];
  return [
    `<link rel="canonical" href="${esc(page.canonical)}" />`,
    ...meta.map(([attr, key, value]) => `<meta ${attr}="${key}" content="${esc(value)}" />`),
    ...(page.ld || []).map(jsonLd),
  ].join('\n');
}

// ── Entry point ──────────────────────────────────────────────────────────────

export async function onRequest(context) {
  const { request, next } = context;
  if (request.method !== 'GET' && request.method !== 'HEAD') return next();

  const url = new URL(request.url);
  const path = url.pathname;

  // One home for the site: www.skyyfc.com/* → skyyfc.com/* (every path, files included)
  if (url.hostname === 'www.skyyfc.com') {
    return Response.redirect(`${SITE}${path}${url.search}`, 301);
  }

  // Files (assets, sitemap.xml, robots.txt…) pass straight through
  if (path.startsWith('/assets/') || /\.[a-z0-9]{2,5}$/i.test(path)) return next();

  // One URL per page: /news/ → /news (keeps the query string)
  if (path.length > 1 && path.endsWith('/')) {
    return Response.redirect(`${url.origin}${path.replace(/\/+$/, '')}${url.search}`, 301);
  }

  const response = await next();
  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/html')) return response;

  const isBot = BOT_REGEX.test(request.headers.get('user-agent') || '');
  // Preview and *.pages.dev copies of the site must not compete with skyyfc.com
  const noindex = !PRODUCTION_HOSTS.includes(url.hostname);

  let page = null;
  let status = response.status;
  try {
    const story = path.match(/^\/news\/([^/]+)$/);
    const video = path.match(/^\/highlights\/([^/]+)$/);
    if (path === '/') {
      page = await homePage(isBot);
    } else if (STATIC_PAGES[path]) {
      page = await staticPage(path, isBot);
    } else if (story) {
      // Stories need Sanity; only crawlers wait for it, people get the app straight away
      page = isBot ? await storyPage(decodeURIComponent(story[1])) : null;
    } else if (video) {
      page = isBot ? await highlightPage(decodeURIComponent(video[1])) : null;
    } else {
      // Not a page of the site: tell crawlers it doesn't exist
      status = 404;
    }
  } catch {
    page = null;
  }

  if (page?.notFound) {
    page = null;
    status = 404;
  }

  const headers = new Headers(response.headers);
  if (noindex) headers.set('X-Robots-Tag', 'noindex, nofollow');
  const base = new Response(response.body, {
    status,
    statusText: status === 404 ? 'Not Found' : response.statusText,
    headers,
  });

  let rewriter = new HTMLRewriter();
  if (page) {
    rewriter = rewriter
      // index.html's generic tags give way to this page's own
      .on('[data-seo-default]', { element(el) { el.remove(); } })
      .on('title', { element(el) { el.setInnerContent(page.title); } })
      .on('head', { element(el) { el.append(headTags(page, noindex), { html: true }); } });
    if (isBot && page.body) {
      rewriter = rewriter.on('div#root', { element(el) { el.setInnerContent(page.body, { html: true }); } });
    }
  } else if (status === 404 || noindex) {
    rewriter = rewriter.on('head', {
      element(el) { el.append('<meta name="robots" content="noindex" />', { html: true }); },
    });
  }

  return rewriter.transform(base);
}
