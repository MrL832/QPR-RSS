// ---------------------------------------------------------------------------
// QPR Feed Hub — feed source configuration
// ---------------------------------------------------------------------------
// Every source below is fetched directly in the browser (GitHub Pages has no
// backend). Broad feeds carry a `filterKeywords` array so that only QPR
// relevant items survive the client-side keyword filter.
// ---------------------------------------------------------------------------

/** Shared keyword list used to keep only QPR-relevant items on broad feeds. */
export const QPR_FILTER_KEYWORDS = [
  'QPR',
  'Queens Park Rangers',
  'Loftus Road',
  "R's",
  'Hoops',
];

/**
 * Stricter list for the Google News bridges.
 *
 * Google News RSS ignores the `site:` operator when combined with a keyword —
 * e.g. `q=site:skysports.com QPR` returns Sky Sports' *entire* latest feed
 * rather than QPR-only articles. We therefore filter those results client-side.
 * "Hoops" is dropped here because it is also Celtic's nickname and would let
 * unrelated Scottish Premiership articles through; QPR items almost always
 * name the club as "QPR" or "Queens Park Rangers".
 */
export const QPR_GN_KEYWORDS = ['QPR', 'Queens Park Rangers', 'Loftus Road', "R's"];

/**
 * Category identifiers. Also drives the tab / pill grouping in the UI.
 *   mainstream – national / broadcast football coverage (broad feeds)
 *   official   – club or club-scoped outlets
 *   fan        – fan sites, blogs & opinion
 *   podcast    – audio shows (enclosure / itunes:duration)
 *   video      – YouTube & video channels
 */
export const CATEGORIES = ['mainstream', 'official', 'fan', 'podcast', 'video'];

/** Human readable labels for the category pills. */
export const CATEGORY_LABELS = {
  mainstream: 'Mainstream',
  official: 'Official',
  fan: 'Fan Blog',
  podcast: 'Podcast',
  video: 'Video',
};

/**
 * Built-in feed sources.
 *
 * Shape of a feed entry:
 *   id             – stable unique id (used for localStorage & React keys)
 *   name           – display name
 *   url            – the raw RSS / Atom / YouTube XML feed URL
 *   category       – one of CATEGORIES
 *   type           – 'rss' | 'podcast' | 'youtube' (hints the parser/UI)
 *   filterKeywords – optional string[]; when present only items whose
 *                    title/description match (word-boundary) are kept
 *   enabled        – whether the feed is fetched by default
 */
export const DEFAULT_FEEDS = [
  // --- Category A: Direct QPR Fan Sites & Local Press -----------------------
  {
    id: 'indyrs',
    name: "Independent R's",
    url: 'https://www.indyrs.co.uk/feed/',
    category: 'fan',
    type: 'rss',
    enabled: true,
  },
  {
    id: 'loftforwords',
    name: 'Loft For Words (FansNetwork)',
    url: 'https://www.fansnetwork.co.uk/football/queensparkrangers/rss.xml',
    category: 'fan',
    type: 'rss',
    enabled: true,
  },
  {
    id: 'westlondonsport',
    name: 'West London Sport (QPR)',
    url: 'https://www.westlondonsport.com/qpr/feed',
    category: 'fan',
    type: 'rss',
    enabled: true,
  },
  {
    id: 'qpr1st',
    name: 'QPR1st Supporters Trust',
    url: 'https://www.qpr1st.com/feed/',
    category: 'fan',
    type: 'rss',
    enabled: true,
  },
  {
    id: 'independent',
    name: 'The Independent (QPR Topic)',
    url: 'https://www.independent.co.uk/topic/queens-park-rangers/rss',
    category: 'mainstream',
    type: 'rss',
    enabled: true,
  },

  // --- Category B: Mainstream Media (broad feeds + QPR keyword filter) -------
  {
    id: 'bbc-sport',
    name: 'BBC Sport Football',
    url: 'https://feeds.bbci.co.uk/sport/football/rss.xml',
    category: 'mainstream',
    type: 'rss',
    filterKeywords: QPR_FILTER_KEYWORDS,
    enabled: true,
  },
  {
    id: 'sky-sports',
    name: 'Sky Sports Football',
    url: 'https://www.skysports.com/rss/11095',
    category: 'mainstream',
    type: 'rss',
    filterKeywords: QPR_FILTER_KEYWORDS,
    enabled: true,
  },
  {
    id: 'guardian-football',
    name: 'The Guardian Football',
    url: 'https://www.theguardian.com/football/rss',
    category: 'mainstream',
    type: 'rss',
    filterKeywords: QPR_FILTER_KEYWORDS,
    enabled: true,
  },
  {
    id: 'footballleagueworld',
    name: 'Football League World',
    url: 'https://footballleagueworld.co.uk/feed/',
    category: 'mainstream',
    type: 'rss',
    filterKeywords: QPR_FILTER_KEYWORDS,
    enabled: true,
  },

  // --- Category B2: Site-scoped mainstream Google News bridges ---------------
  // The broad feeds above rarely surface a QPR headline moment-to-moment, so
  // these Google News bridges query each outlet directly. Google News ignores
  // the `site:` operator here (see QPR_GN_KEYWORDS), so results are filtered
  // client-side to keep only genuine QPR articles.
  {
    id: 'gn-bbc',
    name: 'BBC Sport (QPR)',
    url: 'https://news.google.com/rss/search?q=site:bbc.co.uk+QPR&hl=en-GB&gl=GB&ceid=GB:en',
    category: 'mainstream',
    type: 'rss',
    filterKeywords: QPR_GN_KEYWORDS,
    enabled: true,
  },
  {
    id: 'gn-sky',
    name: 'Sky Sports (QPR)',
    url: 'https://news.google.com/rss/search?q=site:skysports.com+QPR&hl=en-GB&gl=GB&ceid=GB:en',
    category: 'mainstream',
    type: 'rss',
    filterKeywords: QPR_GN_KEYWORDS,
    enabled: true,
  },
  {
    id: 'gn-guardian',
    name: 'The Guardian (QPR)',
    url: 'https://news.google.com/rss/search?q=site:theguardian.com+%22Queens+Park+Rangers%22&hl=en-GB&gl=GB&ceid=GB:en',
    category: 'mainstream',
    type: 'rss',
    filterKeywords: QPR_GN_KEYWORDS,
    enabled: true,
  },

  // --- Category C: Site-scoped Google News bridges --------------------------
  {
    id: 'gn-official',
    name: 'Official QPR Website (qpr.co.uk)',
    url: 'https://news.google.com/rss/search?q=site:qpr.co.uk&hl=en-GB&gl=GB&ceid=GB:en',
    category: 'official',
    type: 'rss',
    enabled: true,
  },
  {
    id: 'gn-mylondon',
    name: 'MyLondon QPR Coverage',
    url: 'https://news.google.com/rss/search?q=site:mylondon.news+QPR&hl=en-GB&gl=GB&ceid=GB:en',
    category: 'official',
    type: 'rss',
    filterKeywords: QPR_GN_KEYWORDS,
    enabled: true,
  },
  {
    id: 'gn-standard',
    name: 'Evening Standard QPR Coverage',
    url: 'https://news.google.com/rss/search?q=site:standard.co.uk+QPR&hl=en-GB&gl=GB&ceid=GB:en',
    category: 'official',
    type: 'rss',
    filterKeywords: QPR_GN_KEYWORDS,
    enabled: true,
  },
  {
    id: 'gn-breaking',
    name: 'General QPR Breaking News',
    url: 'https://news.google.com/rss/search?q=%22Queens+Park+Rangers%22+OR+%22QPR%22+football&hl=en-GB&gl=GB&ceid=GB:en',
    category: 'official',
    type: 'rss',
    filterKeywords: QPR_GN_KEYWORDS,
    enabled: true,
  },

  // --- Category D: Podcasts & Video -----------------------------------------
  {
    id: 'w12-podcast',
    name: 'W12 Podcast',
    url: 'https://feeds.acast.com/public/shows/634d4ee65b98e3001119a519',
    category: 'podcast',
    type: 'podcast',
    enabled: true,
  },
  {
    id: 'hoopsa',
    name: 'Hoopsa – A QPR Podcast',
    url: 'https://anchor.fm/s/fd519944/podcast/rss',
    category: 'podcast',
    type: 'podcast',
    enabled: true,
  },
  {
    id: 'open-all-rs',
    name: "Open All R's – The QPR Podcast",
    url: 'https://feeds.acast.com/public/shows/open-all-rs',
    category: 'podcast',
    type: 'podcast',
    enabled: true,
  },
];

/** Prefix for the YouTube channel feed helper. */
export const YOUTUBE_FEED_PREFIX = 'https://www.youtube.com/feeds/videos.xml?channel_id=';

/**
 * Normalise free-form user input into a usable feed URL.
 * Handles: raw channel_id, full YouTube feed URL, channel page URL, playlist
 * URL and plain RSS URLs, plus a bare `UC...` id pasted on its own.
 */
export function normalizeFeedUrl(input) {
  const raw = (input || '').trim();
  if (!raw) return '';

  // Already a YouTube channel feed.
  if (raw.includes('feeds/videos.xml')) return raw;

  // Bare channel id (YouTube channel ids start with "UC" and are 24 chars).
  if (/^UC[\w-]{22}$/.test(raw)) return `${YOUTUBE_FEED_PREFIX}${raw}`;

  // Full YouTube channel page -> extract /channel/<id>.
  const channelMatch = raw.match(/youtube\.com\/channel\/(UC[\w-]{22})/);
  if (channelMatch) return `${YOUTUBE_FEED_PREFIX}${channelMatch[1]}`;

  return raw;
}

/** Best-effort guess of a feed's type from its URL. */
export function inferFeedType(url) {
  if (url.includes('youtube.com/feeds/videos.xml')) return 'youtube';
  if (/anchor\.fm|acast\.com|podbean|buzzsprout|libsyn|simplecast|megaphone/i.test(url)) {
    return 'podcast';
  }
  return 'rss';
}
