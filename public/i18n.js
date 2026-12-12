// Përkthimet Shqip / English
const DICT = {
  sq: {
    tagline: 'Reklamat e TikTok, me filtra dhe shkarkim HD',
    searchPh: 'Kërko sipas fjalës, brandit ose reklamuesit…', searchBtn: 'Kërko',
    tabResults: 'Rezultatet', tabSaved: 'Të ruajtura',
    source: 'Burimi i të dhënave', country: 'Shteti', period: 'Periudha', d7: '7 ditë', d30: '30 ditë', d180: '180 ditë',
    pubDate: 'Data e publikimit', industry: 'Industria', all: 'Të gjitha', objective: 'Objektivi', orderAt: 'Rendit në burim sipas',
    oForYou: 'Për ty (default)', oLike: 'Pëlqime', oCtr: 'CTR', oLikeRate: 'Like rate', o6s: '6s view rate', oCost: 'Kosto',
    status: 'Statusi', active: 'Aktive', inactive: 'Joaktive', adType: 'Lloji i reklamës', video: 'Video', images: 'Foto', text: 'Tekst',
    reach: 'Mbërritja (reach)', age: 'Mosha', gender: 'Gjinia', female: 'Femra', male: 'Meshkuj', fuzzy: 'Kërkim i përafërt (fuzzy)',
    resultFilters: 'Filtra mbi rezultatet', minLikes: 'Pëlqime minimale', minCtr: 'CTR minimal', duration: 'Kohëzgjatja (sek)',
    onlyVideo: 'Vetëm me video të shkarkueshme', reset: 'Pastro filtrat', selectAll: 'Zgjidh të gjitha',
    dlSelected: '⬇ Shkarko të zgjedhurat ({n})', exportCsv: 'Eksporto CSV', sort: 'Rendit',
    sSource: 'Si në burim', sLikes: 'Pëlqime ↓', sCtr: 'CTR ↓', sReach: 'Reach ↓', sEng: 'Engagement ↓', sNewest: 'Më të rejat', sLongest: 'Më gjatë aktive',
    empty: 'Asnjë reklamë nuk përputhet me filtrat.', loadMore: 'Ngarko më shumë', loading: 'Duke ngarkuar…',
    noKey: ' (pa çelës)', allCountries: 'Të gjitha',
    hintOfficial: 'API zyrtare e TikTok: reklamat e shfaqura në BE/EEA, Zvicër dhe MB, deri në 1 vit mbrapa. Ka reach, data, reklamues, targetim dhe video.',
    hintCc: 'Top Ads nga Creative Center: pëlqime, CTR, industri, objektiv dhe video 720p. Faturohet nga Apify sipas reklamave.',
    hintDemo: 'Të dhëna shembull për të provuar platformën. Shto çelësat te .env për të dhëna reale.',
    hintNoKey: 'Ky burim kërkon çelës API te skedari .env (shih README).',
    ads: '{n} reklama', adsOf: ' (nga {n})',
    kAds: 'Reklama', kWithVideo: '{n} me video HD', kLikes: 'Pëlqime gjithsej', kAvg: 'mesatarja {n}', kNA: 'nuk jepet nga burimi',
    kCtr: 'CTR mesatar', kFrom: 'nga {n} reklama', kReach: 'Reach gjithsej', kUnique: 'përdorues unikë', kTop: 'Më aktivi', kTopSub: '{x} · {n} reklama',
    likes: 'Pëlqime', comments: 'Komente', shares: 'Shpërndarje', ctr: 'CTR', days: 'Ditë', shown: 'Shfaqur', periodShort: 'Periudha',
    cover: 'Kopertina', title: 'Titulli', advertiser: 'Reklamuesi', share: 'Share', durShort: 'Kohëz.', from: 'Nga', to: 'Deri',
    save: 'Ruaj', saved: '★ E ruajtur', saveBtn: '☆ Ruaj', pick: 'Zgjidh', copyId: 'Kopjo ID', idCopied: 'ID u kopjua', openTiktok: 'Hape te TikTok ↗',
    download: 'Shkarko', noVideo: 'Ky burim nuk ka video të shkarkueshme për këtë reklamë.', targeting: 'Targetimi', rawJson: 'Të dhënat e plota (JSON)',
    fAdId: 'ID e reklamës', fAdvId: 'ID e reklamuesit', fFollowers: 'Ndjekës', fProfile: 'Profili', fPaidBy: 'Paguar nga', fCta: 'CTA',
    fLanding: 'Landing page', fFirst: 'Shfaqur për herë të parë', fLast: 'Shfaqur për herë të fundit', fDaysActive: 'Ditë aktive',
    fStatusNote: 'Shënim statusi', fPeriod: 'Periudha (Top Ads)', fSource: 'Burimi', durationT: 'Kohëzgjatja', photo: 'Foto',
    noneVideo: 'Asnjë nga të zgjedhurat nuk ka video', downloading: 'Po shkarkohen {n} video…', dayN: '{n} ditë', untitled: 'Pa titull',
    advPh: 'Shkruaj emrin e reklamuesit…', chunk: 'Saktësia e kërkimit', chunkAuto: 'Automatike', chunkDay: 'Ditë pas dite (më e plota)',
    chunkWeek: 'Javë pas jave', chunkMonth: 'Muaj pas muaji', chunkAll: 'E gjithë periudha njëherësh (më e shpejta)',
    chunkHint: 'TikTok kthen vetëm një pjesë të reklamave për çdo kërkim. Kërkimi ditë pas dite gjen shumë më tepër, por zgjat më shumë.',
    sampleHint: 'Pa fjalë kyçe, TikTok kthen vetëm një mostër reklamash. Për rezultate më të plota kërko me fjalë kyçe, zgjidh një reklamues, ose përdor „Ngarko të gjitha".',
    loadAll: 'Ngarko të gjitha', advAll: 'Të gjitha reklamat e këtij reklamuesi', stop: 'Ndalo', noAdv: 'Asnjë reklamues', removeAdv: 'Hiq',
    progress: '{n} reklama · skanuar {done} nga {total} periudha ({from} → {to})', progressDone: '{n} reklama · u skanua e gjithë periudha ({from} → {to})',
    moreAvail: ' · ka ende më shumë', failedChunks: ' · {n} periudha dështuan te TikTok', rateLimited: 'TikTok vendosi kufi kërkesash. Prit pak dhe kliko „Ngarko më shumë" për të vazhduar.',
    adBy: 'Reklamë nga {x}', adN: 'Reklamë {x}', loadingDetail: 'Po merren detajet nga TikTok…',
  },
  en: {
    tagline: 'TikTok ads, with filters and HD download',
    searchPh: 'Search by keyword, brand or advertiser…', searchBtn: 'Search',
    tabResults: 'Results', tabSaved: 'Saved',
    source: 'Data source', country: 'Country', period: 'Period', d7: '7 days', d30: '30 days', d180: '180 days',
    pubDate: 'Published date', industry: 'Industry', all: 'All', objective: 'Objective', orderAt: 'Source order by',
    oForYou: 'For you (default)', oLike: 'Likes', oCtr: 'CTR', oLikeRate: 'Like rate', o6s: '6s view rate', oCost: 'Cost',
    status: 'Status', active: 'Active', inactive: 'Inactive', adType: 'Ad type', video: 'Video', images: 'Images', text: 'Text',
    reach: 'Reach', age: 'Age', gender: 'Gender', female: 'Female', male: 'Male', fuzzy: 'Fuzzy search',
    resultFilters: 'Result filters', minLikes: 'Minimum likes', minCtr: 'Minimum CTR', duration: 'Duration (sec)',
    onlyVideo: 'Only with downloadable video', reset: 'Clear filters', selectAll: 'Select all',
    dlSelected: '⬇ Download selected ({n})', exportCsv: 'Export CSV', sort: 'Sort',
    sSource: 'Source order', sLikes: 'Likes ↓', sCtr: 'CTR ↓', sReach: 'Reach ↓', sEng: 'Engagement ↓', sNewest: 'Newest', sLongest: 'Longest running',
    empty: 'No ads match your filters.', loadMore: 'Load more', loading: 'Loading…',
    noKey: ' (no key)', allCountries: 'All',
    hintOfficial: 'Official TikTok API: ads shown in the EU/EEA, Switzerland and UK, up to 1 year back. Includes reach, dates, advertiser, targeting and video.',
    hintCc: 'Creative Center Top Ads: likes, CTR, industry, objective and 720p video. Billed by Apify per ad.',
    hintDemo: 'Sample data to try the platform. Add keys to .env for real data.',
    hintNoKey: 'This source needs an API key in the .env file (see README).',
    ads: '{n} ads', adsOf: ' (of {n})',
    kAds: 'Ads', kWithVideo: '{n} with HD video', kLikes: 'Total likes', kAvg: 'average {n}', kNA: 'not provided by source',
    kCtr: 'Average CTR', kFrom: 'from {n} ads', kReach: 'Total reach', kUnique: 'unique users', kTop: 'Most active', kTopSub: '{x} · {n} ads',
    likes: 'Likes', comments: 'Comments', shares: 'Shares', ctr: 'CTR', days: 'Days', shown: 'Shown', periodShort: 'Period',
    cover: 'Cover', title: 'Title', advertiser: 'Advertiser', share: 'Shares', durShort: 'Dur.', from: 'From', to: 'To',
    save: 'Save', saved: '★ Saved', saveBtn: '☆ Save', pick: 'Select', copyId: 'Copy ID', idCopied: 'ID copied', openTiktok: 'Open on TikTok ↗',
    download: 'Download', noVideo: 'This source has no downloadable video for this ad.', targeting: 'Targeting', rawJson: 'Full data (JSON)',
    fAdId: 'Ad ID', fAdvId: 'Advertiser ID', fFollowers: 'Followers', fProfile: 'Profile', fPaidBy: 'Paid by', fCta: 'CTA',
    fLanding: 'Landing page', fFirst: 'First shown', fLast: 'Last shown', fDaysActive: 'Days active',
    fStatusNote: 'Status note', fPeriod: 'Period (Top Ads)', fSource: 'Source', durationT: 'Duration', photo: 'Image',
    noneVideo: 'None of the selected ads have a video', downloading: 'Downloading {n} videos…', dayN: '{n} days', untitled: 'Untitled',
    advPh: 'Type an advertiser name…', chunk: 'Search depth', chunkAuto: 'Automatic', chunkDay: 'Day by day (most complete)',
    chunkWeek: 'Week by week', chunkMonth: 'Month by month', chunkAll: 'Whole period at once (fastest)',
    chunkHint: 'TikTok returns only part of the ads for each query. Searching day by day finds far more, but takes longer.',
    sampleHint: 'Without a keyword, TikTok returns only a sample of ads. For fuller results search by keyword, pick an advertiser, or use "Load all".',
    loadAll: 'Load all', advAll: 'All ads from this advertiser', stop: 'Stop', noAdv: 'No advertisers', removeAdv: 'Remove',
    progress: '{n} ads · scanned {done} of {total} periods ({from} → {to})', progressDone: '{n} ads · scanned the whole period ({from} → {to})',
    moreAvail: ' · more available', failedChunks: ' · {n} periods failed at TikTok', rateLimited: 'TikTok rate limit reached. Wait a bit and click "Load more" to continue.',
    adBy: 'Ad by {x}', adN: 'Ad {x}', loadingDetail: 'Fetching details from TikTok…',
  },
};

export const COUNTRY_NAMES = {
  sq: {
    AL: 'Shqipëri', XK: 'Kosovë', MK: 'Maqedoni e Veriut', ME: 'Mal i Zi', US: 'SHBA', GB: 'Mbretëri e Bashkuar', DE: 'Gjermani', AT: 'Austri', CH: 'Zvicër',
    FR: 'Francë', IT: 'Itali', ES: 'Spanjë', PT: 'Portugali', NL: 'Holandë', BE: 'Belgjikë', LU: 'Luksemburg', IE: 'Irlandë', SE: 'Suedi', DK: 'Danimarkë', FI: 'Finlandë',
    NO: 'Norvegji', PL: 'Poloni', CZ: 'Çeki', SK: 'Sllovaki', HU: 'Hungari', RO: 'Rumani', BG: 'Bullgari', GR: 'Greqi', HR: 'Kroaci', SI: 'Slloveni', EE: 'Estoni',
    LV: 'Letoni', LT: 'Lituani', CY: 'Qipro', MT: 'Maltë', IS: 'Islandë', LI: 'Lihtenshtajn', TR: 'Turqi', CA: 'Kanada', MX: 'Meksikë', BR: 'Brazil', AR: 'Argjentinë',
    AU: 'Australi', NZ: 'Zelandë e Re', JP: 'Japoni', KR: 'Kore e Jugut', SA: 'Arabi Saudite', AE: 'Emiratet', EG: 'Egjipt', ID: 'Indonezi', MY: 'Malajzi', PH: 'Filipine',
    TH: 'Tajlandë', VN: 'Vietnam', SG: 'Singapor', ZA: 'Afrikë e Jugut',
  },
  en: {
    AL: 'Albania', XK: 'Kosovo', MK: 'North Macedonia', ME: 'Montenegro', US: 'United States', GB: 'United Kingdom', DE: 'Germany', AT: 'Austria', CH: 'Switzerland',
    FR: 'France', IT: 'Italy', ES: 'Spain', PT: 'Portugal', NL: 'Netherlands', BE: 'Belgium', LU: 'Luxembourg', IE: 'Ireland', SE: 'Sweden', DK: 'Denmark', FI: 'Finland',
    NO: 'Norway', PL: 'Poland', CZ: 'Czechia', SK: 'Slovakia', HU: 'Hungary', RO: 'Romania', BG: 'Bulgaria', GR: 'Greece', HR: 'Croatia', SI: 'Slovenia', EE: 'Estonia',
    LV: 'Latvia', LT: 'Lithuania', CY: 'Cyprus', MT: 'Malta', IS: 'Iceland', LI: 'Liechtenstein', TR: 'Turkey', CA: 'Canada', MX: 'Mexico', BR: 'Brazil', AR: 'Argentina',
    AU: 'Australia', NZ: 'New Zealand', JP: 'Japan', KR: 'South Korea', SA: 'Saudi Arabia', AE: 'UAE', EG: 'Egypt', ID: 'Indonesia', MY: 'Malaysia', PH: 'Philippines',
    TH: 'Thailand', VN: 'Vietnam', SG: 'Singapore', ZA: 'South Africa',
  },
};

export let lang = localStorage.getItem('tal_lang') || 'sq';

export function setLang(l) {
  lang = DICT[l] ? l : 'en';
  localStorage.setItem('tal_lang', lang);
  document.documentElement.lang = lang;
  applyStatic();
}

export function t(key, vars = {}) {
  const s = DICT[lang]?.[key] ?? DICT.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  root.querySelectorAll('[data-i18n-ph]').forEach((el) => (el.placeholder = t(el.dataset.i18nPh)));
  root.querySelectorAll('[data-i18n-title]').forEach((el) => (el.title = t(el.dataset.i18nTitle)));
}
