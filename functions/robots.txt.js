// functions/robots.txt.js → https://skyyfc.com/robots.txt
// Only skyyfc.com should be indexed; *.pages.dev previews are kept out.

const PRODUCTION_HOSTS = ['skyyfc.com', 'www.skyyfc.com'];

export function onRequest({ request }) {
  const { hostname } = new URL(request.url);
  const body = PRODUCTION_HOSTS.includes(hostname)
    ? 'User-agent: *\nAllow: /\n\nSitemap: https://skyyfc.com/sitemap.xml\n'
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
