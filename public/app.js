import { t, lang, setLang, applyStatic, COUNTRY_NAMES } from '/i18n.js';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const COUNTRIES = new Proxy({}, { get: (_, k) => (k === 'ALL' ? t('allCountries') : COUNTRY_NAMES[lang]?.[k]) });
const COUNTRY_CODES = ['ALL', ...Object.keys(COUNTRY_NAMES.en)];
// Commercial Content API mbulon reklamat e shfaqura në BE/EEA, Zvicër dhe MB
const OFFICIAL = ['ALL', 'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IS', 'IE', 'IT', 'LV', 'LI', 'LT', 'LU', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'CH', 'GB'];
const LIKE_STEPS = [0, 1000, 10000, 50000, 100000, 500000, 1000000];

const state = {
  providers: [], meta: {}, ads: [], cursor: null, loading: false, view: 'grid', tab: 'results',
  selected: new Set(), saved: JSON.parse(localStorage.getItem('tal_saved') || '{}'),
  period: '30', sortCol: null,
  advertisers: [], progress: null, failed: 0, rateLimited: null, loadingAll: false, gen: 0, ctrl: null,
};
const prefs = JSON.parse(localStorage.getItem('tal_prefs') || '{}');

// ---------- format ----------
const fmt = (n) => (n == null ? '—' : n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1).replace('.0', '') + 'K' : String(n));
const pct = (n) => (n == null ? '—' : (n * 100).toFixed(2) + '%');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const daysBetween = (a, b) => (a && b ? Math.max(1, Math.round((new Date(b) - new Date(a)) / 864e5) + 1) : null);
const engagement = (a) => (a.likes == null ? null : (a.likes || 0) + (a.comments || 0) * 2 + (a.shares || 0) * 3);
const toast = (msg) => { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2600); };
const PLABEL = { official: 'TikTok Commercial Content API', 'creative-center': 'Creative Center Top Ads (Apify)', demo: 'Demo' };
const adTitle = (a) => a.title || (a.advertiser ? t('adBy', { x: a.advertiser }) : t('adN', { x: a.id }));
const bestVideo = (a) => a.videos?.[0] || null;
const streamUrl = (v) => `/api/stream?url=${encodeURIComponent(v.url)}`;
const dlUrl = (a, v) => `/api/download?url=${encodeURIComponent(v.url)}&name=${encodeURIComponent(`${a.advertiser || 'tiktok'}-${a.id}-${v.quality}`)}`;

// ---------- init ----------
async function init() {
  const st = await fetch('/api/status').then((r) => r.json());
  state.providers = st.providers; state.meta = st.meta;
  const src = $('#source');
  fillSources();
  const firstConfigured = st.providers.find((p) => p.configured && p.id !== 'demo');
  src.value = prefs.source && st.providers.some((p) => p.id === prefs.source) ? prefs.source : firstConfigured?.id || 'demo';
  $('#objective').innerHTML += st.meta.objectives.map((o) => `<option>${esc(o)}</option>`).join('');
  $('#industries').innerHTML = st.meta.industries.map((o) => `<option value="${esc(o)}">`).join('');
  setLang(lang);
  bind();
  onSourceChange();
  updateSavedCount();
  search();
}

function fillSources() {
  const src = $('#source'), cur = src.value;
  src.innerHTML = state.providers.map((p) => `<option value="${p.id}">${esc(PLABEL[p.id] || p.label)}${p.configured ? '' : t('noKey')}</option>`).join('');
  if (cur) src.value = cur;
}

function switchLang(l) {
  setLang(l);
  $$('#lang button').forEach((b) => b.classList.toggle('on', b.dataset.v === lang));
  fillSources(); onSourceChange(); updateRangeLabels(); renderChips(); render();
}

function onSourceChange() {
  const s = $('#source').value;
  const p = state.providers.find((x) => x.id === s);
  prefs.source = s; localStorage.setItem('tal_prefs', JSON.stringify(prefs));
  const cls = s === 'official' ? 'only-official' : s === 'creative-center' ? 'only-cc' : 'only-demo';
  $$('.sidebar section').forEach((el) => {
    const scoped = [...el.classList].some((c) => c.startsWith('only-'));
    el.hidden = scoped && !el.classList.contains(cls);
  });
  const list = s === 'official' ? OFFICIAL : COUNTRY_CODES;
  const cur = $('#country').value;
  $('#country').innerHTML = list.map((c) => `<option value="${c}">${c === 'ALL' ? '🌍 ' : ''}${esc(COUNTRIES[c] || c)}${c === 'ALL' ? '' : ' (' + c + ')'}</option>`).join('');
  if (s === 'creative-center') $('#country').querySelector('option[value=ALL]')?.remove();
  $('#country').value = list.includes(cur) && !(s === 'creative-center' && cur === 'ALL') ? cur : s === 'creative-center' ? 'US' : 'ALL';
  const hints = {
    official: t('hintOfficial'), 'creative-center': t('hintCc'), demo: t('hintDemo'),
  };
  $('#sourceHint').textContent = p && !p.configured ? t('hintNoKey') : hints[s];
  $('#sourceHint').className = 'hint' + (p && !p.configured ? ' warn' : '');
}

function params(cursor) {
  const s = $('#source').value;
  const p = new URLSearchParams({ source: s, lang });
  const set = (k, v) => v && p.set(k, v);
  set('search', $('#q').value.trim());
  set('country', $('#country').value);
  if (s !== 'official') set('period', state.period);
  if (s !== 'creative-center') { set('dateFrom', $('#dateFrom').value); set('dateTo', $('#dateTo').value); }
  if (s !== 'official') { set('industry', $('#industry').value); set('objective', $('#objective').value); }
  if (s === 'creative-center') set('orderBy', $('#orderBy').value);
  if (s !== 'creative-center') set('status', $('#status').value);
  if (s === 'official') {
    set('adType', $('#adType').value); set('reach', $('#reach').value); set('age', $('#age').value); set('gender', $('#gender').value);
    if ($('#fuzzy').checked) p.set('fuzzy', '1');
    if (state.advertisers.length) p.set('advertisers', state.advertisers.map((a) => a.id).join(','));
    set('chunk', $('#chunk').value);
  }
  if (cursor) p.set('cursor', cursor);
  return p;
}

// Kthen true nëse ngarkimi pati sukses dhe mund të vazhdohet
async function search(more = false) {
  if (more && state.loading) return false;
  if (!more) { // kërkim i ri: anulo çdo kërkesë/ngarkim në vazhdim
    state.ctrl?.abort(); state.loadingAll = false;
    state.ads = []; state.selected.clear(); state.cursor = null; state.progress = null; state.failed = 0; state.rateLimited = null;
  }
  const gen = more ? state.gen : ++state.gen;
  const ctrl = new AbortController(); state.ctrl = ctrl;
  state.loading = true;
  $('#loading').hidden = false; $('#error').hidden = true;
  render();
  try {
    const res = await fetch('/api/ads?' + params(more ? state.cursor : null), { signal: ctrl.signal });
    const json = await res.json();
    if (gen !== state.gen) return false;
    if (!res.ok) throw new Error(json.error || 'Gabim');
    const seen = new Set(state.ads.map((a) => a.id));
    state.ads.push(...json.ads.filter((a) => !seen.has(a.id)));
    state.cursor = json.cursor;
    state.progress = json.progress || null;
    state.failed += json.failed || 0;
    state.rateLimited = json.rateLimited || null;
    if (json.rateLimited) { $('#error').textContent = t('rateLimited') + ' (' + json.rateLimited + ')'; $('#error').hidden = false; return false; }
    return true;
  } catch (e) {
    if (e.name === 'AbortError' || gen !== state.gen) return false;
    $('#error').textContent = e.message; $('#error').hidden = false;
    return false;
  } finally {
    if (gen === state.gen) { state.loading = false; $('#loading').hidden = true; render(); }
  }
}

// Vazhdon me search_id / copat e datave derisa TikTok s'ka më reklama (ose klikohet Ndalo)
async function loadAll() {
  if (state.loadingAll || !state.cursor) return;
  state.loadingAll = true; render();
  const gen = state.gen;
  let errors = 0;
  while (state.loadingAll && state.cursor && gen === state.gen) {
    const ok = await search(true);
    if (!ok) { if (state.rateLimited || ++errors >= 3) break; await new Promise((r) => setTimeout(r, 1500)); }
    else errors = 0;
  }
  if (gen === state.gen) { state.loadingAll = false; render(); }
}
function stopAll() { state.loadingAll = false; render(); }

// ---------- reklamuesit ----------
function renderChips() {
  $('#advChips').innerHTML = state.advertisers.map((a) => `<span class="chip" title="${esc(a.id)}">${esc(a.name)}${a.country ? ' · ' + esc(a.country) : ''}<button data-rm="${esc(a.id)}" title="${t('removeAdv')}">×</button></span>`).join('');
}
let advTimer = null, advReq = 0;
function onAdvInput() {
  clearTimeout(advTimer);
  const term = $('#advQ').value.trim();
  if (term.length < 2) { $('#advSug').hidden = true; return; }
  advTimer = setTimeout(async () => {
    const n = ++advReq;
    try {
      const r = await fetch('/api/advertisers?q=' + encodeURIComponent(term));
      const j = await r.json();
      if (n !== advReq) return;
      const list = (j.advertisers || []).filter((a) => !state.advertisers.some((x) => x.id === a.id));
      // Mund të ngjitet edhe ID-ja numerike e reklamuesit
      if (/^\d{6,}$/.test(term) && !list.some((a) => a.id === term)) list.unshift({ id: term, name: 'ID ' + term, country: null });
      $('#advSug').innerHTML = list.length
        ? list.map((a) => `<button data-id="${esc(a.id)}" data-name="${esc(a.name)}" data-country="${esc(a.country || '')}"><span>${esc(a.name)}</span><span class="muted">${esc(a.country || '')}</span></button>`).join('')
        : `<div class="muted" style="padding:8px 10px">${j.error ? esc(j.error) : t('noAdv')}</div>`;
      $('#advSug').hidden = false;
    } catch {}
  }, 300);
}

// ---------- filtering ----------
function filtered() {
  let list = state.tab === 'saved' ? Object.values(state.saved) : state.ads;
  const minLikes = LIKE_STEPS[+$('#minLikes').value];
  const minCtr = +$('#minCtr').value / 100;
  const dMin = +$('#durMin').value || 0, dMax = +$('#durMax').value || Infinity;
  list = list.filter((a) =>
    (!minLikes || (a.likes ?? 0) >= minLikes) &&
    (!minCtr || (a.ctr ?? 0) >= minCtr) &&
    (a.duration == null || (a.duration >= dMin && a.duration <= dMax)) &&
    (!$('#onlyVideo').checked || a.videos?.length));
  const sort = $('#sort').value;
  const by = {
    likes: (a) => a.likes ?? -1, ctr: (a) => a.ctr ?? -1, reach: (a) => a.reach ?? -1, engagement: (a) => engagement(a) ?? -1,
    newest: (a) => new Date(a.lastShown || a.firstShown || 0).getTime(), longest: (a) => daysBetween(a.firstShown, a.lastShown) ?? -1,
  }[sort];
  if (by) list = [...list].sort((x, y) => by(y) - by(x));
  if (state.sortCol) {
    const { key, dir } = state.sortCol;
    list = [...list].sort((x, y) => {
      const a = x[key], b = y[key];
      if (a == null) return 1; if (b == null) return -1;
      return (a > b ? 1 : a < b ? -1 : 0) * dir;
    });
  }
  return list;
}

// ---------- render ----------
function render() {
  const list = filtered();
  renderKpis(list);
  $('#count').textContent = t('ads', { n: list.length }) + (state.tab === 'results' && list.length !== state.ads.length ? t('adsOf', { n: state.ads.length }) : '');
  $('#empty').hidden = state.loading || list.length > 0;
  const canMore = state.tab === 'results' && !!state.cursor;
  $('#loadMore').hidden = !canMore || state.loading || state.loadingAll;
  $('#loadAll').hidden = !canMore || state.loadingAll || state.loading;
  $('#stopAll').hidden = !state.loadingAll;
  const pg = state.progress;
  $('#progress').hidden = state.tab !== 'results' || !pg;
  if (pg) {
    $('#progress').textContent = (state.cursor
      ? t('progress', { n: state.ads.length, done: pg.done, total: pg.total, from: pg.from, to: pg.to }) + t('moreAvail')
      : t('progressDone', { n: state.ads.length, from: pg.from, to: pg.to })) + (state.failed ? t('failedChunks', { n: state.failed }) : '');
  }
  $('#sampleHint').hidden = !($('#source').value === 'official' && state.tab === 'results' && !$('#q').value.trim() && !state.advertisers.length);
  $('#grid').hidden = state.view !== 'grid'; $('#table').hidden = state.view !== 'table';
  if (state.view === 'grid') $('#grid').innerHTML = list.map(card).join('');
  else $('#table').innerHTML = table(list);
  const n = state.selected.size;
  $('#dlSelected').textContent = t('dlSelected', { n });
  $('#dlSelected').disabled = n === 0;
  $('#selectAll').checked = list.length > 0 && list.every((a) => state.selected.has(a.id));
}

function renderKpis(list) {
  const sum = (f) => list.reduce((s, a) => s + (f(a) || 0), 0);
  const withCtr = list.filter((a) => a.ctr != null);
  const countBy = (k) => { const m = {}; list.forEach((a) => a[k] && (m[a[k]] = (m[a[k]] || 0) + 1)); return Object.entries(m).sort((a, b) => b[1] - a[1])[0]; };
  const topAdv = countBy('advertiser'), topInd = countBy('industry') || countBy('country');
  const k = [
    [t('kAds'), fmt(list.length), t('kWithVideo', { n: list.filter((a) => a.videos?.length).length })],
    [t('kLikes'), fmt(sum((a) => a.likes) || null), list.some((a) => a.likes != null) ? t('kAvg', { n: fmt(Math.round(sum((a) => a.likes) / Math.max(1, list.length))) }) : t('kNA')],
    [t('kCtr'), withCtr.length ? pct(withCtr.reduce((s, a) => s + a.ctr, 0) / withCtr.length) : '—', withCtr.length ? t('kFrom', { n: withCtr.length }) : t('kNA')],
    [t('kReach'), fmt(sum((a) => a.reach) || null), list.some((a) => a.reach != null) ? t('kUnique') : t('kNA')],
    [t('kTop'), topAdv ? esc(topAdv[0]) : '—', topInd ? t('kTopSub', { x: esc(topInd[0]), n: topInd[1] }) : ''],
  ];
  $('#kpis').innerHTML = k.map(([l, v, s]) => `<div class="kpi"><div class="l">${l}</div><div class="v" title="${v}">${v}</div><div class="s">${s}</div></div>`).join('');
}

function card(a) {
  const v = bestVideo(a);
  const saved = !!state.saved[a.id];
  const status = a.status ? `<span class="badge ${a.status.toLowerCase() === 'active' ? 'active' : ''}">${a.status.toLowerCase() === 'active' ? t('active') : t('inactive')}</span>` : '<span></span>';
  return `<div class="card ${state.selected.has(a.id) ? 'sel' : ''}" data-id="${esc(a.id)}">
    <div class="thumb" style="background-image:url('${esc(a.cover || '')}')" ${v ? `data-video="${esc(streamUrl(v))}"` : ''}>
      <div class="badges">${status}${v ? '<span class="badge hd">HD</span>' : ''}</div>
      <input class="pick" type="checkbox" ${state.selected.has(a.id) ? 'checked' : ''} title="${t('pick')}" />
      ${a.duration ? `<span class="badge dur">${a.duration}s</span>` : ''}
      <button class="fav" title="${t('save')}">${saved ? '★' : '☆'}</button>
    </div>
    <div class="body">
      <div class="title">${esc(adTitle(a))}</div>
      <div class="adv">${esc(a.advertiser || '—')}${a.country ? ' · ' + esc(a.country) : ''}</div>
      <div class="stats">
        ${a.likes != null ? `<div><b>${fmt(a.likes)}</b><span>${t('likes')}</span></div>` : `<div><b>${esc(a.reachLabel || fmt(a.reach))}</b><span>Reach</span></div>`}
        ${a.ctr != null ? `<div><b>${pct(a.ctr)}</b><span>CTR</span></div>` : `<div><b>${daysBetween(a.firstShown, a.lastShown) ?? '—'}</b><span>${t('days')}</span></div>`}
        <div><b>${esc((a.lastShown || '').slice(5) || (a.periodDays ? a.periodDays + 'd' : '—'))}</b><span>${a.lastShown ? t('shown') : t('periodShort')}</span></div>
      </div>
      <div class="tags">${[a.industry, a.objective].filter(Boolean).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
    </div>
  </div>`;
}

const COLS = [
  ['', null], ['cover', null], ['title', 'title'], ['advertiser', 'advertiser'], ['country', 'country'], ['industry', 'industry'], ['objective', 'objective'],
  ['likes', 'likes'], ['comments', 'comments'], ['share', 'shares'], ['ctr', 'ctr'], ['reach', 'reach'], ['durShort', 'duration'], ['from', 'firstShown'], ['to', 'lastShown'], ['status', 'status'], ['', null],
];
function table(list) {
  const head = COLS.map(([l, k]) => `<th ${k ? `data-sort="${k}"` : ''}>${l ? t(l) : ''}${state.sortCol?.key === k ? (state.sortCol.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('');
  const rows = list.map((a) => {
    const v = bestVideo(a);
    return `<tr data-id="${esc(a.id)}">
      <td><input class="pick" type="checkbox" ${state.selected.has(a.id) ? 'checked' : ''} /></td>
      <td><img src="${esc(a.cover || '')}" alt="" loading="lazy" /></td>
      <td class="t" title="${esc(adTitle(a))}">${esc(adTitle(a))}</td><td>${esc(a.advertiser || '—')}</td><td>${esc(a.country || '—')}</td>
      <td>${esc(a.industry || '—')}</td><td>${esc(a.objective || '—')}</td>
      <td class="num">${fmt(a.likes)}</td><td class="num">${fmt(a.comments)}</td><td class="num">${fmt(a.shares)}</td><td class="num">${pct(a.ctr)}</td>
      <td class="num">${esc(a.reachLabel || fmt(a.reach))}</td><td class="num">${a.duration ? a.duration + 's' : '—'}</td>
      <td>${esc(a.firstShown || '—')}</td><td>${esc(a.lastShown || '—')}</td><td>${esc(a.status || '—')}</td>
      <td>${v ? `<a class="btn small" href="${dlUrl(a, v)}" data-stop>⬇ HD</a>` : ''}</td>
    </tr>`;
  }).join('');
  return `<table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
}

function findAd(id) { return state.ads.find((a) => a.id === id) || state.saved[id]; }

async function openDetail(id) {
  const a = findAd(id); if (!a) return;
  const v = bestVideo(a);
  const days = daysBetween(a.firstShown, a.lastShown);
  const info = [
    [t('fAdId'), a.id], [t('advertiser'), a.advertiser], [t('fAdvId'), a.advertiserId], [t('fFollowers'), a.followers != null ? fmt(a.followers) : null], [t('fProfile'), a.advertiserUrl && `<a href="${esc(a.advertiserUrl)}" target="_blank" rel="noopener">${esc(a.advertiserUrl)}</a>`], [t('fPaidBy'), a.paidBy], [t('country'), a.country && `${COUNTRIES[a.country] || ''} (${a.country})`],
    [t('industry'), a.industry], [t('objective'), a.objective], [t('fCta'), a.cta], [t('fLanding'), a.landingPage && `<a href="${esc(a.landingPage)}" target="_blank" rel="noopener">${esc(a.landingPage)}</a>`],
    [t('fFirst'), a.firstShown], [t('fLast'), a.lastShown], [t('fDaysActive'), days], [t('status'), a.status], [t('fStatusNote'), a.statusStatement],
    [t('fPeriod'), a.periodDays && t('dayN', { n: a.periodDays })], [t('fSource'), { official: 'TikTok Commercial Content API', 'creative-center': 'Creative Center (Apify)', demo: 'Demo' }[a.source]],
  ].filter(([, val]) => val != null && val !== '');
  const raw = new Set([t('fLanding'), t('fProfile')]);
  $('#drawerBody').innerHTML = `<div class="detail">
    <div>
      <div class="player" style="background-image:url('${esc(a.cover || '')}')">
        ${v ? `<video src="${esc(streamUrl(v))}" poster="${esc(a.cover || '')}" controls autoplay muted playsinline loop></video>` : ''}
      </div>
      ${a.images?.length > 1 ? `<div class="tags" style="margin-top:8px">${a.images.map((u, i) => `<a class="tag" href="${esc(u)}" target="_blank" rel="noopener">${t('photo')} ${i + 1}</a>`).join('')}</div>` : ''}
    </div>
    <div>
      <h2>${esc(adTitle(a))}</h2>
      <div class="sub">${esc(a.advertiser || '')}${a.country ? ' · ' + esc(a.country) : ''}</div>
      <div class="metrics">
        <div><span>${t('likes')}</span><b>${fmt(a.likes)}</b></div><div><span>${t('comments')}</span><b>${fmt(a.comments)}</b></div><div><span>${t('shares')}</span><b>${fmt(a.shares)}</b></div>
        <div><span>CTR</span><b>${pct(a.ctr)}</b></div><div><span>Reach</span><b>${esc(a.reachLabel || fmt(a.reach))}</b></div><div><span>${t('durationT')}</span><b>${a.duration ? a.duration + 's' : '—'}</b></div>
      </div>
      <h3>${t('download')}</h3>
      <div class="dl-list">${a.videos?.length ? a.videos.map((x, i) => `<a class="${i === 0 ? 'best' : ''}" href="${dlUrl(a, x)}"><span>⬇ ${esc(x.quality)}${x.width ? ` · ${x.width}×${x.height}` : ''}</span><span class="muted">MP4</span></a>`).join('') : `<span class="muted">${t('noVideo')}</span>`}</div>
      <div class="actions">
        <button class="btn small" id="dFav">${state.saved[a.id] ? t('saved') : t('saveBtn')}</button>
        <button class="btn small" id="dCopy">${t('copyId')}</button>
        ${a.detailUrl ? `<a class="btn small" href="${esc(a.detailUrl)}" target="_blank" rel="noopener">${t('openTiktok')}</a>` : ''}
        ${a.source === 'official' && a.advertiserId ? `<button class="btn small" id="dAdvAll">${t('advAll')}</button>` : ''}
      </div>
      <dl class="info">${info.map(([k, val]) => `<dt>${k}</dt><dd>${raw.has(k) ? val : esc(val)}</dd>`).join('')}</dl>
      ${a.targeting ? `<details class="raw" open><summary>${t('targeting')}</summary><pre>${esc(JSON.stringify(a.targeting, null, 2))}</pre></details>` : ''}
      <details class="raw"><summary>${t('rawJson')}</summary><pre>${esc(JSON.stringify(a.raw, null, 2))}</pre></details>
    </div>
  </div>`;
  $('#drawer').hidden = false;
  $('#dFav').onclick = () => { toggleSave(a); openDetail(id); };
  $('#dCopy').onclick = () => navigator.clipboard.writeText(a.id).then(() => toast(t('idCopied')));
  if ($('#dAdvAll')) $('#dAdvAll').onclick = () => {
    state.advertisers = [{ id: a.advertiserId, name: a.advertiser || 'ID ' + a.advertiserId, country: null }];
    $('#q').value = ''; renderChips(); $('#drawer').hidden = true; $('#drawerBody').innerHTML = ''; search();
  };
  if (a.source === 'official' && !a._detailed) {
    try {
      const r = await fetch(`/api/detail?source=official&id=${encodeURIComponent(a.id)}`);
      const d = await r.json();
      if (r.ok && d.patch) {
        for (const [k, val] of Object.entries(d.patch)) if (val != null && val !== '') a[k] = val;
        a.raw = { query: a.raw, detail: d.raw };
        a._detailed = true;
        if (!$('#drawer').hidden) openDetail(id);
        render();
      }
    } catch {}
  }
}

// ---------- actions ----------
function toggleSave(a) {
  if (state.saved[a.id]) delete state.saved[a.id]; else state.saved[a.id] = a;
  localStorage.setItem('tal_saved', JSON.stringify(state.saved));
  updateSavedCount(); render();
}
function updateSavedCount() { $('#savedCount').textContent = Object.keys(state.saved).length; }

async function downloadSelected() {
  const ads = [...state.selected].map(findAd).filter((a) => a && bestVideo(a));
  if (!ads.length) return toast(t('noneVideo'));
  toast(t('downloading', { n: ads.length }));
  for (const a of ads) {
    const link = document.createElement('a');
    link.href = dlUrl(a, bestVideo(a)); link.download = ''; document.body.appendChild(link); link.click(); link.remove();
    await new Promise((r) => setTimeout(r, 900));
  }
}

function exportCsv() {
  const list = filtered();
  const cols = ['id', 'title', 'advertiser', 'country', 'industry', 'objective', 'likes', 'comments', 'shares', 'ctr', 'reach', 'duration', 'firstShown', 'lastShown', 'status', 'cta', 'landingPage', 'detailUrl'];
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [cols.join(','), ...list.map((a) => [...cols.map((c) => q(a[c])), q(bestVideo(a)?.url)].join(','))];
  csv[0] += ',videoUrl';
  const blob = new Blob(['﻿' + csv.join('\n')], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `tiktok-ads-${new Date().toISOString().slice(0, 10)}.csv`; link.click();
}

function resetFilters() {
  ['#q', '#dateFrom', '#dateTo', '#industry', '#durMin', '#durMax'].forEach((s) => ($(s).value = ''));
  ['#objective', '#status', '#adType', '#reach', '#age', '#gender', '#sort'].forEach((s) => ($(s).value = ''));
  $('#minLikes').value = 0; $('#minCtr').value = 0; $('#onlyVideo').checked = false; $('#fuzzy').checked = false;
  $('#chunk').value = ''; $('#advQ').value = ''; state.advertisers = []; renderChips();
  updateRangeLabels(); search();
}
function updateRangeLabels() {
  $('#minLikesLbl').textContent = fmt(LIKE_STEPS[+$('#minLikes').value]);
  $('#minCtrLbl').textContent = $('#minCtr').value + '%';
}

// ---------- events ----------
function bind() {
  $$('#lang button').forEach((b) => b.classList.toggle('on', b.dataset.v === lang));
  $('#lang').onclick = (e) => { const b = e.target.closest('button'); if (b) switchLang(b.dataset.v); };
  $('#go').onclick = () => search();
  $('#q').addEventListener('keydown', (e) => e.key === 'Enter' && search());
  $('#source').onchange = () => { onSourceChange(); search(); };
  ['#country', '#objective', '#status', '#adType', '#reach', '#age', '#gender', '#orderBy', '#dateFrom', '#dateTo', '#fuzzy', '#chunk'].forEach((s) => $(s).addEventListener('change', () => search()));
  $('#industry').addEventListener('change', () => search());
  $('#period').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; $$('#period button').forEach((x) => x.classList.toggle('on', x === b)); state.period = b.dataset.v; search(); };
  $('#view').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; $$('#view button').forEach((x) => x.classList.toggle('on', x === b)); state.view = b.dataset.v; render(); };
  ['#minLikes', '#minCtr'].forEach((s) => $(s).addEventListener('input', () => { updateRangeLabels(); render(); }));
  ['#durMin', '#durMax', '#onlyVideo', '#sort'].forEach((s) => $(s).addEventListener('input', () => { state.sortCol = null; render(); }));
  $('#reset').onclick = resetFilters;
  $('#loadMore').onclick = () => search(true);
  $('#loadAll').onclick = loadAll;
  $('#stopAll').onclick = stopAll;
  $('#advQ').addEventListener('input', onAdvInput);
  $('#advQ').addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#advSug').hidden = true; });
  $('#advSug').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-id]'); if (!b) return;
    state.advertisers.push({ id: b.dataset.id, name: b.dataset.name, country: b.dataset.country || null });
    $('#advQ').value = ''; $('#advSug').hidden = true; renderChips(); search();
  });
  $('#advChips').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-rm]'); if (!b) return;
    state.advertisers = state.advertisers.filter((a) => a.id !== b.dataset.rm); renderChips(); search();
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.adv-search')) $('#advSug').hidden = true; });
  $('#exportCsv').onclick = exportCsv;
  $('#dlSelected').onclick = downloadSelected;
  $('#selectAll').onchange = (e) => { filtered().forEach((a) => (e.target.checked ? state.selected.add(a.id) : state.selected.delete(a.id))); render(); };
  $$('.tab').forEach((t) => (t.onclick = () => { $$('.tab').forEach((x) => x.classList.toggle('active', x === t)); state.tab = t.dataset.tab; render(); }));
  $('#drawer').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) { $('#drawer').hidden = true; $('#drawerBody').innerHTML = ''; } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#drawer').hidden) { $('#drawer').hidden = true; $('#drawerBody').innerHTML = ''; } });

  const onItemClick = (e) => {
    const item = e.target.closest('[data-id]'); if (!item) return;
    const id = item.dataset.id;
    if (e.target.matches('[data-stop]') || e.target.closest('a')) return;
    if (e.target.classList.contains('pick')) { e.target.checked ? state.selected.add(id) : state.selected.delete(id); render(); return; }
    if (e.target.classList.contains('fav')) { toggleSave(findAd(id)); return; }
    openDetail(id);
  };
  $('#grid').addEventListener('click', onItemClick);
  $('#table').addEventListener('click', (e) => {
    const th = e.target.closest('th[data-sort]');
    if (th) { const key = th.dataset.sort; state.sortCol = { key, dir: state.sortCol?.key === key ? -state.sortCol.dir : -1 }; $('#sort').value = ''; render(); return; }
    onItemClick(e);
  });
  // Parapamje video kur kalon miun mbi kartë
  $('#grid').addEventListener('mouseover', (e) => {
    const th = e.target.closest('.thumb[data-video]');
    if (!th || th.querySelector('video')) return;
    th.insertAdjacentHTML('afterbegin', `<video src="${th.dataset.video}" muted autoplay loop playsinline></video>`);
    th.addEventListener('mouseleave', () => th.querySelector('video')?.remove(), { once: true });
  });
  updateRangeLabels();
}

init();
