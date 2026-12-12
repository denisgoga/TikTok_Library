// Creative Center "Top Ads" përmes një Actor-i Apify (shërbim i palës së tretë).
// Default: dltik~tiktok-creative-center. Normalizimi pranon edhe emra fushash të actor-ëve të tjerë.
const pick = (o, ...keys) => {
  for (const k of keys) {
    const v = k.split('.').reduce((a, p) => (a == null ? a : a[p]), o);
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return null;
};
const num = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? null : Number(v));

export function isConfigured(env) {
  return Boolean(env.APIFY_TOKEN);
}

function normalize(it, period) {
  const videos = [];
  const add = (quality, url, w, h) => url && !videos.some((v) => v.url === url) && videos.push({ quality, url, width: w || null, height: h || null });
  add('HD 720p', pick(it, 'video_url_720p', 'videoUrl720p', 'video_info.video_url.720p'), it.width, it.height);
  add('540p', pick(it, 'video_url_540p', 'video_info.video_url.540p'));
  add('360p', pick(it, 'video_url_360p', 'video_info.video_url.360p'));
  add('Video', pick(it, 'video_url', 'videoUrl', 'video.url'));
  let ctr = num(pick(it, 'ctr', 'CTR'));
  if (ctr !== null && ctr > 1) ctr = ctr / 100;
  const id = String(pick(it, 'ad_id', 'id', 'material_id', 'adId') ?? Math.random().toString(36).slice(2));
  return {
    id,
    source: 'creative-center',
    title: pick(it, 'ad_title', 'title', 'adTitle') || 'Pa titull',
    advertiser: pick(it, 'brand_name', 'brandName', 'advertiser'),
    advertiserId: null,
    paidBy: null,
    country: pick(it, 'country_code', 'countryCode', 'country'),
    industry: pick(it, 'industry_key', 'industry', 'industryKey'),
    objective: pick(it, 'objective_key', 'objective', 'objectiveKey'),
    firstShown: null,
    lastShown: null,
    periodDays: num(pick(it, 'period_days')) || num(period),
    status: null,
    likes: num(pick(it, 'likes', 'like', 'like_count', 'digg_count')),
    comments: num(pick(it, 'comments', 'comment_count')),
    shares: num(pick(it, 'shares', 'share_count')),
    ctr,
    cost: num(pick(it, 'cost_score', 'cost')),
    reach: null,
    duration: num(pick(it, 'duration_sec', 'duration', 'video_info.duration')),
    cover: pick(it, 'cover_url', 'coverUrl', 'video_info.cover', 'cover'),
    images: [],
    videos,
    landingPage: pick(it, 'landing_page', 'landingPage', 'landing_page_url'),
    cta: pick(it, 'cta', 'call_to_action'),
    detailUrl: pick(it, 'detail_url', 'detailUrl') || `https://ads.tiktok.com/business/creativecenter/topads/${id}/pc/en`,
    raw: it,
  };
}

const cache = new Map(); // inputi -> {at, ads}
const TTL = 30 * 60 * 1000;

export async function search(env, q) {
  const actor = env.APIFY_ACTOR || 'dltik~tiktok-creative-center';
  const countries = String(q.country || 'US').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
  const input = {
    countryCodes: countries,
    countryCode: countries[0],
    period: String(q.period || '30'),
    orderBy: q.orderBy || 'for_you',
    industry: q.industry || '',
    maxResults: Math.min(Number(q.limit) || 60, 500),
    enrichDetails: q.enrich === '1',
  };
  const key = actor + JSON.stringify(input);
  const hit = cache.get(key);
  let ads;
  if (hit && Date.now() - hit.at < TTL) {
    ads = hit.ads;
  } else {
    const url = `https://api.apify.com/v2/acts/${encodeURIComponent(actor)}/run-sync-get-dataset-items?timeout=240`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.APIFY_TOKEN}` },
      body: JSON.stringify(input),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !Array.isArray(json)) {
      throw new Error(`Apify: ${json?.error?.message || res.status}`);
    }
    ads = json.map((it) => normalize(it, input.period));
    cache.set(key, { at: Date.now(), ads });
  }
  // Filtra shtesë lokalë (Creative Center nuk i ka të gjithë në input)
  const s = (q.search || '').toLowerCase();
  if (s) ads = ads.filter((a) => `${a.title} ${a.advertiser || ''}`.toLowerCase().includes(s));
  if (q.objective) ads = ads.filter((a) => String(a.objective || '').includes(q.objective));
  return { ads, cursor: null };
}
