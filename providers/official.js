// TikTok Commercial Content API (zyrtare)
// Docs: https://developers.tiktok.com/docs/en/commercial-content-api-query-ads
const TOKEN_URL = 'https://open.tiktokapis.com/v2/oauth/token/';
const QUERY_URL = 'https://open.tiktokapis.com/v2/research/adlib/ad/query/';
const DETAIL_URL = 'https://open.tiktokapis.com/v2/research/adlib/ad/detail/';

const FIELDS = [
  'ad.id', 'ad.first_shown_date', 'ad.last_shown_date', 'ad.status', 'ad.status_statement',
  'ad.videos', 'ad.image_urls', 'ad.reach',
  'advertiser.business_id', 'advertiser.business_name', 'advertiser.paid_for_by',
].join(',');

let tokenCache = { token: null, expiresAt: 0 };

export function isConfigured(env) {
  return Boolean(env.TIKTOK_CLIENT_KEY && env.TIKTOK_CLIENT_SECRET);
}

async function getToken(env) {
  if (tokenCache.token && Date.now() < tokenCache.expiresAt - 60_000) return tokenCache.token;
  const body = new URLSearchParams({
    client_key: env.TIKTOK_CLIENT_KEY,
    client_secret: env.TIKTOK_CLIENT_SECRET,
    grant_type: 'client_credentials',
  });
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    throw new Error(`TikTok token dështoi: ${json.error_description || json.error || res.status}`);
  }
  tokenCache = { token: json.access_token, expiresAt: Date.now() + (json.expires_in || 7200) * 1000 };
  return tokenCache.token;
}

const ymd = (d) => d.replaceAll('-', '');
const fromYmd = (s) => (s && s.length === 8 ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : s || null);

function parseReach(r) {
  if (!r) return null;
  const s = String(r.unique_users_seen ?? r).toUpperCase().replace(/[^0-9.KMB-]/g, '');
  const m = s.match(/([\d.]+)([KMB])?/);
  if (!m) return null;
  const mult = { K: 1e3, M: 1e6, B: 1e9 }[m[2]] || 1;
  return Math.round(parseFloat(m[1]) * mult);
}

function normalize(item, country) {
  const ad = item.ad || {};
  const adv = item.advertiser || {};
  const videos = (ad.videos || []).filter((v) => v && v.url).map((v, i) => ({
    quality: i === 0 ? 'Origjinale' : `Video ${i + 1}`, url: v.url, width: null, height: null,
  }));
  return {
    id: String(ad.id),
    source: 'official',
    title: adv.business_name ? `Reklamë nga ${adv.business_name}` : `Reklamë ${ad.id}`,
    advertiser: adv.business_name || null,
    advertiserId: adv.business_id ? String(adv.business_id) : null,
    paidBy: adv.paid_for_by || adv.paid_by || null,
    country: country && country !== 'ALL' ? country : null,
    industry: null,
    objective: null,
    firstShown: fromYmd(ad.first_shown_date),
    lastShown: fromYmd(ad.last_shown_date),
    status: ad.status || null,
    statusStatement: ad.status_statement || null,
    likes: null, comments: null, shares: null, ctr: null,
    reach: parseReach(ad.reach),
    reachLabel: ad.reach?.unique_users_seen || null,
    duration: null,
    cover: (ad.image_urls || [])[0] || null,
    images: ad.image_urls || [],
    videos,
    landingPage: null, cta: null,
    detailUrl: `https://library.tiktok.com/ads/detail/?ad_id=${ad.id}`,
    raw: item,
  };
}

export async function search(env, q) {
  const token = await getToken(env);
  const today = new Date();
  const yearAgo = new Date(today.getTime() - 364 * 864e5);
  let min = q.dateFrom || yearAgo.toISOString().slice(0, 10);
  if (new Date(min) < yearAgo) min = yearAgo.toISOString().slice(0, 10);
  const max = q.dateTo || today.toISOString().slice(0, 10);

  const country = (q.country || 'ALL').toUpperCase();
  const filters = {
    ad_published_date_range: { min: ymd(min), max: ymd(max) },
    country_code: country,
  };
  if (q.adType) filters.ad_type = q.adType;
  if (q.status) filters.ad_status = q.status;
  if (q.reach) filters.ad_reach = [q.reach];
  if (q.age) filters.ages = [q.age];
  if (q.gender) filters.gender = q.gender;

  const body = { filters, max_count: 10 };
  if (q.search) {
    body.search_term = String(q.search).slice(0, 50);
    body.search_type = q.fuzzy === '1' ? 'fuzzy_phrase' : 'exact_phrase';
  }
  if (q.cursor) body.search_id = q.cursor;

  // API kthen max 10 për faqe; marrim disa faqe njëherësh që grida të jetë e plotë
  const pages = Math.min(Number(q.pages) || 3, 5);
  const ads = [];
  let cursor = null, hasMore = false;
  for (let i = 0; i < pages; i++) {
    const res = await fetch(`${QUERY_URL}?fields=${encodeURIComponent(FIELDS)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || (json.error && json.error.code && json.error.code !== 'ok')) {
      throw new Error(`TikTok API: ${json.error?.message || json.error?.code || res.status}`);
    }
    const data = json.data || {};
    for (const it of data.ads || []) ads.push(normalize(it, country));
    hasMore = data.has_more === true || data.has_more === 'true';
    cursor = data.search_id || null;
    if (!hasMore || !cursor) break;
    body.search_id = cursor;
  }
  return { ads, cursor: hasMore ? cursor : null };
}

const DETAIL_FIELDS = [
  'ad.id', 'ad.first_shown_date', 'ad.last_shown_date', 'ad.status', 'ad.status_statement', 'ad.videos', 'ad.image_urls',
  'ad.reach', 'ad.title', 'ad.external_url', 'ad.download_url', 'ad.call_to_action', 'ad.advertising_objective', 'ad.rejection_info',
  'advertiser.country_code', 'advertiser.business_id', 'advertiser.business_name', 'advertiser.paid_for_by',
  'advertiser.follower_count', 'advertiser.avatar_url', 'advertiser.profile_url', 'ad_group.targeting_info',
].join(',');

// Detajet e plota të një reklame (titull, CTA, objektiv, landing page, link shkarkimi, targetim)
export async function detail(env, id) {
  const token = await getToken(env);
  const res = await fetch(`${DETAIL_URL}?fields=${encodeURIComponent(DETAIL_FIELDS)}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ad_id: Number(id) }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || (json.error && json.error.code && json.error.code !== 'ok')) {
    throw new Error(`TikTok API: ${json.error?.message || res.status}`);
  }
  const d = json.data || {};
  const ad = d.ad || {};
  const adv = d.advertiser || {};
  const base = normalize({ ad, advertiser: adv }, adv.country_code);
  const videos = [];
  if (ad.download_url) videos.push({ quality: 'HD (download_url)', url: ad.download_url, width: null, height: null });
  for (const v of base.videos) if (!videos.some((x) => x.url === v.url)) videos.push(v);
  return {
    patch: {
      title: ad.title || base.title,
      objective: ad.advertising_objective || null,
      cta: ad.call_to_action || null,
      landingPage: ad.external_url || null,
      country: adv.country_code || null,
      followers: adv.follower_count ?? null,
      advertiserUrl: adv.profile_url || null,
      targeting: d.ad_group?.targeting_info || null,
      rejection: ad.rejection_info || null,
      ...(videos.length ? { videos } : {}),
    },
    raw: d,
  };
}
