// functions/sitemap.xml.js → https://skyyfc.com/sitemap.xml
// Built from Sanity on each request (cached for an hour), so new stories and
// highlights show up without a redeploy.

const SITE = 'https://skyyfc.com';
const PROJECT_ID = 'qzvxb9vu';
const DATASET = 'production';
const API_VERSION = '2024-01-01';

const STATIC = [
  ['/', 'daily', '1.0'],
  ['/news', 'daily', '0.9'],
  ['/highlights', 'weekly', '0.8'],
  ['/squad', 'monthly', '0.7'],
  ['/review', 'monthly', '0.6'],
  ['/gallery', 'weekly', '0.5'],
  ['/about', 'yearly', '0.5'],
];

const xml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const day = (d) => {
  const t = d ? new Date(d) : null;
  return t && !isNaN(t) ? t.toISOString().slice(0, 10) : null;
};

export async function onRequest() {
  const query = `{
    "stories": *[_type == "stories"] | order(date desc){_id, "slug": slug.current, date, _updatedAt},
    "videos": *[_type == "news" && defined(slug.current)] | order(date desc){"slug": slug.current, date, _updatedAt}
  }`;
  let data = { stories: [], videos: [] };
  try {
    const res = await fetch(
      `https://${PROJECT_ID}.apicdn.sanity.io/v${API_VERSION}/data/query/${DATASET}?query=${encodeURIComponent(query)}`,
      { cf: { cacheTtl: 600 } }
    );
    if (res.ok) data = (await res.json()).result || data;
  } catch {
    // Sanity unreachable: still serve the static pages
  }

  const latest = day(data.stories?.[0]?._updatedAt || data.stories?.[0]?.date);
  const entries = [
    ...STATIC.map(([path, freq, prio]) => ({
      loc: `${SITE}${path}`,
      lastmod: path === '/' || path === '/news' ? latest : null,
      freq,
      prio,
    })),
    ...(data.stories || []).map((s) => ({
      loc: `${SITE}/news/${encodeURIComponent(s.slug || s._id)}`,
      lastmod: day(s._updatedAt || s.date),
      freq: 'monthly',
      prio: '0.7',
    })),
    ...(data.videos || []).map((v) => ({
      loc: `${SITE}/highlights/${encodeURIComponent(v.slug)}`,
      lastmod: day(v._updatedAt || v.date),
      freq: 'monthly',
      prio: '0.6',
    })),
  ];

  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    entries
      .map(
        (e) =>
          `  <url><loc>${xml(e.loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}` +
          `<changefreq>${e.freq}</changefreq><priority>${e.prio}</priority></url>`
      )
      .join('\n') +
    `\n</urlset>\n`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
