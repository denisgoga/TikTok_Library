// TikTok Commercial Content API (zyrtare)
// Docs: https://developers.tiktok.com/docs/en/commercial-content-api-query-ads
const TOKEN_URL = 'https://open.tiktokapis.com/v2/oauth/token/';
const QUERY_URL = 'https://open.tiktokapis.com/v2/research/adlib/ad/query/';
const DETAIL_URL = 'https://open.tiktokapis.com/v2/research/adlib/ad/detail/';
const ADV_URL = 'https://open.tiktokapis.com/v2/research/adlib/advertiser/query/';

const FIELDS = [
  'ad.id', 'ad.first_shown_date', 'ad.last_shown_date', 'ad.status', 'ad.status_statement',
  'ad.videos', 'ad.image_urls', 'ad.reach',
  'advertiser.business_id', 'advertiser.business_name', 'advertiser.paid_for_by',
].join(',');

// Numrat e mëdhenj (ID 16+ shifra) i lexojmë si tekst që të mos rrumbullakohen nga JavaScript
async function readJson(res) {
  const text = await res.text();
  try { return JSON.parse(text.replace(/([:\[,]\s*)(-?\d{16,})(?=\s*[,\]}])/g, '$1"$2"')); } catch { return {}; }
}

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
    quality: i === 0 ? 'Original' : `Video ${i + 1}`, url: v.url, width: null, height: null,
  }));
  return {
    id: String(ad.id),
    source: 'official',
    title: null,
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

// ---------------------------------------------------------------------------
// Kërkimi. TikTok kthen vetëm një pjesë të vogël reklamash për çdo pyetje (rreth 10–50),
// pavarësisht sa i gjatë është intervali i datave. Prandaj e ndajmë periudhën në copa
// (default: 1 ditë), pyesim çdo copë veç e veç dhe i bashkojmë rezultatet pa dublikata.
// Test real (DE, 30 ditët e fundit): 1 pyetje = 18 reklama, 30 pyetje ditore = 553 reklama.
// ---------------------------------------------------------------------------
const DAY = 864e5;
const isoDay = (d) => d.toISOString().slice(0, 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class RateLimitError extends Error {}

// TikTok kthen shpesh "internal_error" rastësisht: provojmë përsëri disa herë
async function queryPage(token, body) {
  return apiPost(`${QUERY_URL}?fields=${encodeURIComponent(FIELDS)}`, token, body);
}
async function apiPost(url, token, body) {
  let last = '';
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await sleep(400 * 2 ** attempt);
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = await readJson(res);
    const code = json.error?.code;
    if (res.ok && (!code || code === 'ok')) return json.data || {};
    last = json.error?.message || code || `HTTP ${res.status}`;
    if (res.status === 429 || /rate|limit|quota/i.test(code || '')) throw new RateLimitError(`TikTok API: ${last}`);
    if (res.status >= 400 && res.status < 500) throw new Error(`TikTok API: ${last}`); // gabim në parametra: s'ka kuptim të riprovojmë
  }
  const e = new Error(`TikTok API: ${last}`); e.transient = true; throw e;
}

// Merr të gjitha faqet e një cope (deri në maxPages)
async function fetchChunk(token, baseBody, chunk, startSearchId, maxPages = 15) {
  const body = { ...baseBody, filters: { ...baseBody.filters, ad_published_date_range: { min: ymd(chunk.min), max: ymd(chunk.max) }, country_code: chunk.country } };
  if (startSearchId) body.search_id = startSearchId;
  const items = [];
  let calls = 0;
  for (let p = 0; p < maxPages; p++) {
    const data = await queryPage(token, body);
    calls++;
    items.push(...(data.ads || []));
    const more = data.has_more === true || data.has_more === 'true';
    if (!more || !data.search_id) return { items, calls, nextSearchId: null };
    body.search_id = data.search_id;
  }
  return { items, calls, nextSearchId: body.search_id };
}

function buildChunks(q) {
  const today = new Date(isoDay(new Date()));
  const yesterday = new Date(today.getTime() - DAY);
  const yearAgo = new Date(today.getTime() - 364 * DAY);
  // API pranon vetëm data para sot-it → maksimumi është dje; minimumi deri 1 vit mbrapa
  let max = q.dateTo ? new Date(q.dateTo) : yesterday;
  if (!(max <= yesterday)) max = yesterday;
  let min = q.dateFrom ? new Date(q.dateFrom) : yearAgo;
  if (!(min >= yearAgo)) min = yearAgo;
  if (min > max) min = max;
  const size = q.chunk === 'all' ? Infinity : Math.max(1, Number(q.chunk) || 1);
  const countries = String(q.country || 'ALL').toUpperCase().split(',').map((s) => s.trim()).filter(Boolean);
  const chunks = [];
  // Nga më e reja te më e vjetra
  for (let end = max; end >= min; end = new Date(end.getTime() - size * DAY)) {
    const startMs = size === Infinity ? min.getTime() : Math.max(min.getTime(), end.getTime() - (size - 1) * DAY);
    for (const country of countries) chunks.push({ min: isoDay(new Date(startMs)), max: isoDay(end), country });
    if (size === Infinity) break;
  }
  return chunks;
}

const encCursor = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const decCursor = (s) => { try { return JSON.parse(Buffer.from(String(s), 'base64url').toString()); } catch { return null; } };

export async function search(env, q) {
  const token = await getToken(env);
  const chunks = buildChunks(q);

  const filters = {};
  if (q.adType) filters.ad_type = q.adType;
  if (q.status) filters.ad_status = q.status;
  if (q.reach) filters.ad_reach = [q.reach];
  if (q.age) filters.ages = [q.age];
  if (q.gender) filters.gender = q.gender;
  if (q.advertisers) filters.advertiser_business_ids = String(q.advertisers).split(',').filter((s) => /^\d+$/.test(s));
  const baseBody = { filters, max_count: 50 };
  if (q.search) {
    baseBody.search_term = String(q.search).slice(0, 50);
    baseBody.search_type = q.fuzzy === '1' ? 'fuzzy_phrase' : 'exact_phrase';
  }

  // cursor = { i: indeksi i copës së radhës, s: search_id nëse copa ka mbetur në mes }
  const cur = q.cursor ? decCursor(q.cursor) : null;
  let i = cur?.i || 0;
  let pendingSearchId = cur?.s || null;
  // Copat që dështuan (gabim i përkohshëm i TikTok) provohen sërish në fund
  let retry = Array.isArray(cur?.r) ? cur.r.filter((n) => Number.isInteger(n) && n < chunks.length) : [];
  const retryPhase = Boolean(cur?.rp);

  const CONCURRENCY = 4;
  const targetAds = Math.min(Number(q.target) || 60, 500);
  const deadline = Date.now() + 15_000;
  const seen = new Set();
  const ads = [];
  let calls = 0, failed = 0, lastError = null, rateLimited = null;

  while (i < chunks.length && ads.length < targetAds && Date.now() < deadline && !rateLimited) {
    // Copa me search_id në pritje vazhdon e vetme; të tjerat paralelisht
    const batch = pendingSearchId ? [i] : chunks.slice(i, i + CONCURRENCY).map((_, k) => i + k);
    const results = await Promise.all(batch.map(async (idx) => {
      try { return await fetchChunk(token, baseBody, chunks[idx], idx === i ? pendingSearchId : null); }
      catch (e) { return { error: e }; }
    }));
    let stopAt = null;
    results.forEach((r, k) => {
      if (stopAt != null) return;
      const idx = batch[k];
      if (r.error) {
        if (r.error instanceof RateLimitError) { rateLimited = r.error.message; stopAt = idx; return; }
        if (!retryPhase && !retry.includes(idx)) retry.push(idx); else failed++;
        lastError = r.error.message; return;
      }
      calls += r.calls;
      for (const it of r.items) {
        const id = String(it.ad?.id);
        if (seen.has(id)) continue;
        seen.add(id);
        ads.push(normalize(it, chunks[idx].country));
      }
      if (r.nextSearchId) stopAt = idx, pendingSearchId = r.nextSearchId; // vazhdojmë këtë copë herën tjetër
    });
    if (stopAt != null) {
      if (rateLimited) pendingSearchId = stopAt === i ? pendingSearchId : null;
      i = stopAt;
      if (rateLimited) break;
      continue;
    }
    i += batch.length;
    pendingSearchId = null;
  }

  // Faza e dytë: riprovo copat që dështuan
  let rp = retryPhase;
  if (i >= chunks.length && retry.length && !rateLimited) {
    rp = true;
    while (retry.length && Date.now() < deadline && ads.length < targetAds) {
      const batch = retry.splice(0, CONCURRENCY);
      const results = await Promise.all(batch.map((idx) => fetchChunk(token, baseBody, chunks[idx], null).catch((e) => ({ error: e }))));
      results.forEach((r, k) => {
        if (r.error) {
          if (r.error instanceof RateLimitError) { rateLimited = r.error.message; retry.push(batch[k]); }
          else { failed++; lastError = r.error.message; }
          return;
        }
        calls += r.calls;
        for (const it of r.items) {
          const id = String(it.ad?.id);
          if (!seen.has(id)) { seen.add(id); ads.push(normalize(it, chunks[batch[k]].country)); }
        }
      });
      if (rateLimited) break;
    }
  }

  const done = i >= chunks.length && !retry.length;
  return {
    ads,
    cursor: done ? null : encCursor({ i, s: pendingSearchId, r: retry, rp }),
    pendingRetry: retry.length,
    progress: { done: Math.min(i, chunks.length), total: chunks.length, from: chunks.at(-1)?.min, to: chunks[0]?.max, scannedTo: chunks[Math.min(i, chunks.length) - 1]?.min || null },
    calls, failed, lastError, rateLimited,
  };
}

// Kërko reklamues sipas emrit (për filtrin "Reklamuesi")
export async function advertisers(env, term) {
  const token = await getToken(env);
  const data = await apiPost(`${ADV_URL}?fields=business_id,business_name,country_code`, token, { search_term: String(term).slice(0, 50), max_count: 50 });
  return (data.advertisers || []).map((a) => ({ id: String(a.business_id), name: a.business_name, country: a.country_code || null }));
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
    // ID-të e TikTok janë 19 shifra (> Number.MAX_SAFE_INTEGER): i dërgojmë si numër JSON pa humbur saktësinë
    body: /^\d+$/.test(String(id)) ? `{"ad_id":${id}}` : JSON.stringify({ ad_id: id }),
  });
  const json = await readJson(res);
  if (!res.ok || (json.error && json.error.code && json.error.code !== 'ok')) {
    throw new Error(`TikTok API: ${json.error?.message || res.status}`);
  }
  const d = json.data || {};
  const ad = d.ad || {};
  const adv = d.advertiser || {};
  const base = normalize({ ad, advertiser: adv }, adv.country_code);
  // Kujdes: ad.download_url është linku i shkarkimit të aplikacionit (App Store / Google Play), jo video
  const videos = base.videos;
  return {
    patch: {
      title: ad.title || null,
      objective: ad.advertising_objective || null,
      cta: ad.call_to_action || null,
      landingPage: ad.external_url || ad.download_url || null,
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
