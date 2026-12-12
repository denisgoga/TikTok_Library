// Të dhëna demo (të krijuara rastësisht) që platforma të provohet pa asnjë çelës API.
const BRANDS = ['Nova Skin', 'FitPulse', 'UrbanKicks', 'GlowLab', 'SnackBox', 'PetJoy', 'Zentro Home', 'Lumo Tech', 'Velora', 'TravelWise', 'BrewHaus', 'KidSpark'];
const TITLES = [
  'Serumi që ndryshoi rutinën time në 7 ditë', 'Unboxing: atletet më të rehatshme të vitit', 'POV: gjete aplikacionin perfekt të stërvitjes',
  '3 truke për shtëpi më të organizuar', 'Ofertë -50% vetëm sot', 'Reagimi i qenit ndaj lodrës së re', 'Para & pas: 30 ditë me GlowLab',
  'Si e kursej 200€ në muaj me këtë app', 'Testi i kafesë që po e shohin të gjithë', 'Udhëtim me buxhet: Tirana në 48 orë',
];
const INDUSTRIES = ['Bukuri & Kujdes personal', 'Veshje & Aksesorë', 'Aplikacione', 'Shtëpi & Kopsht', 'Ushqim & Pije', 'Kafshë shtëpiake', 'Teknologji', 'Udhëtime', 'Lojëra', 'Edukim'];
const OBJECTIVES = ['Conversions', 'Traffic', 'App installs', 'Reach', 'Video views', 'Lead generation', 'Product sales'];
const COUNTRIES = ['US', 'GB', 'DE', 'FR', 'IT', 'ES', 'AL', 'XK', 'CH', 'AT', 'NL', 'TR', 'BR', 'JP'];
const CTAS = ['Shop now', 'Learn more', 'Download', 'Sign up', 'Order now'];
const COLORS = ['#ff0050', '#00f2ea', '#7c3aed', '#f59e0b', '#10b981', '#3b82f6', '#ef4444', '#ec4899'];

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function cover(title, color) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='360' height='640'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${color}'/><stop offset='1' stop-color='#111'/></linearGradient></defs><rect width='360' height='640' fill='url(#g)'/><text x='24' y='560' fill='white' font-family='Arial' font-size='22' font-weight='bold'>${title.slice(0, 26).replace(/[&<>']/g, '')}</text><text x='24' y='595' fill='white' opacity='.7' font-family='Arial' font-size='16'>DEMO</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg).replace(/'/g, '%27')}`;
}

const ALL = (() => {
  const r = rng(42);
  const pickR = (a) => a[Math.floor(r() * a.length)];
  const out = [];
  for (let i = 0; i < 240; i++) {
    const title = pickR(TITLES);
    const days = Math.floor(r() * 360);
    const first = new Date(Date.now() - (days + Math.floor(r() * 60)) * 864e5);
    const last = new Date(Math.min(Date.now(), first.getTime() + Math.floor(r() * 90) * 864e5));
    const likes = Math.floor(r() ** 3 * 900000);
    out.push({
      id: String(7300000000000000 + i * 7919),
      source: 'demo',
      title,
      advertiser: pickR(BRANDS),
      advertiserId: null,
      paidBy: null,
      country: pickR(COUNTRIES),
      industry: pickR(INDUSTRIES),
      objective: pickR(OBJECTIVES),
      firstShown: first.toISOString().slice(0, 10),
      lastShown: last.toISOString().slice(0, 10),
      status: Date.now() - last.getTime() < 7 * 864e5 ? 'active' : 'inactive',
      likes,
      comments: Math.floor(likes * (0.01 + r() * 0.03)),
      shares: Math.floor(likes * (0.005 + r() * 0.02)),
      ctr: Math.round((0.002 + r() * 0.05) * 10000) / 10000,
      cost: Math.floor(r() * 100),
      reach: Math.floor(r() ** 2 * 5_000_000),
      duration: 6 + Math.floor(r() * 54),
      cover: cover(title, pickR(COLORS)),
      images: [],
      videos: [],
      landingPage: 'https://example.com',
      cta: pickR(CTAS),
      detailUrl: null,
      raw: { note: 'Të dhëna demo' },
    });
  }
  return out;
})();

export const meta = { industries: INDUSTRIES, objectives: OBJECTIVES };

export async function search(_env, q) {
  let ads = ALL;
  const s = (q.search || '').toLowerCase();
  if (s) ads = ads.filter((a) => `${a.title} ${a.advertiser}`.toLowerCase().includes(s));
  if (q.country) {
    const set = new Set(q.country.toUpperCase().split(','));
    if (!set.has('ALL')) ads = ads.filter((a) => set.has(a.country));
  }
  if (q.industry) ads = ads.filter((a) => a.industry === q.industry);
  if (q.objective) ads = ads.filter((a) => a.objective === q.objective);
  if (q.status) ads = ads.filter((a) => a.status === q.status.toLowerCase());
  if (q.dateFrom) ads = ads.filter((a) => a.lastShown >= q.dateFrom);
  if (q.dateTo) ads = ads.filter((a) => a.firstShown <= q.dateTo);
  if (q.period) {
    const from = new Date(Date.now() - Number(q.period) * 864e5).toISOString().slice(0, 10);
    ads = ads.filter((a) => a.lastShown >= from);
  }
  const offset = Number(q.cursor) || 0;
  const size = 60;
  return { ads: ads.slice(offset, offset + size), cursor: offset + size < ads.length ? String(offset + size) : null, total: ads.length };
}
