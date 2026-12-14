// Page titles and descriptions for in-app navigation.
// Keep in step with STATIC_PAGES in functions/_middleware.js, which serves the
// same tags in the HTML that search engines download.

export const PAGE_META: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'SKYY FC | Official Website of the Daboase Football Club, Ghana',
    description:
      'Official website of SKYY FC, Ghana Division One League club from Daboase in the Western Region. Latest news, match highlights, results, fixtures and squad.',
  },
  '/squad': {
    title: 'Squad | SKYY FC Players',
    description:
      'Meet the SKYY FC squad: goalkeepers, defenders, midfielders and forwards of the Daboase club in the Ghana Division One League.',
  },
  '/highlights': {
    title: 'Match Highlights | SKYY FC',
    description: 'Watch SKYY FC match highlights and full match videos from the Ghana Division One League.',
  },
  '/news': {
    title: 'News | SKYY FC',
    description:
      'Latest SKYY FC news from Daboase: match reports, player awards, signings and club updates from the Ghana Division One League.',
  },
  '/gallery': {
    title: 'Gallery | SKYY FC Photos',
    description: 'Photos of SKYY FC matches, players, fans and club events in Daboase, Ghana.',
  },
  '/about': {
    title: 'About SKYY FC | Daboase Football Club, Est. 2016',
    description:
      'About SKYY FC, the Pride of Wassa: a Ghana Division One League club founded in 2016 in Daboase, Western Region, developing the next generation of Ghanaian footballers.',
  },
  '/review': {
    title: 'Season Review | SKYY FC Performance 2016 to Present',
    description:
      'SKYY FC season by season: every Ghana Division One League campaign, trophy and result since 2016, including the 2022 DOL Super Cup win.',
  },
};

const SITE = 'https://skyyfc.com';

export function setPageMeta(title: string, description?: string, path?: string) {
  document.title = title;
  if (description) {
    let el = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.name = 'description';
      document.head.appendChild(el);
    }
    el.content = description;
  }
  if (path) {
    let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = SITE + path;
  }
}
