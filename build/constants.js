const fs = require('fs');
const path = require('path');

const SITE_URL = 'https://cvbuilderapp.com/';
const DEFAULT_LANGUAGE = 'en';

const LANGUAGES = [DEFAULT_LANGUAGE, 'ru', 'es', 'fr', 'de', 'it', 'pt', 'jp', 'ko', 'nl', 'pl', 'ro', 'th', 'tr', 'uk', 'vi', 'cn'];

/** BCP 47 hreflang values (URL path stays short: jp, cn, …). */
const HREFLANG_BY_CODE = { jp: 'ja', cn: 'zh-CN' };

const URLS = LANGUAGES.map((code) => ({
    code,
    hreflang: HREFLANG_BY_CODE[code] || code,
    url: code === DEFAULT_LANGUAGE ? SITE_URL : `${SITE_URL}${code}/`
}));
const HOME_BY_CODE = new Map(URLS.map((home) => [home.code, home]));

const APP_ID = '1630645768';
const APP_STORE_URL = `https://apps.apple.com/app/id${APP_ID}`;
const DEVELOPER_NAME = 'Vladimir Ivakhnenko';

const FOOTER_PRIVACY_URL = '/privacy.html';
const FOOTER_TERMS_URL = '/terms.html';

/** Values every page can print as `{{meta.<name>}}`. */
const SHARED_SITE_META = {
    author: DEVELOPER_NAME,
    app_id: APP_ID,
    support_email: 'c-basso@ya.ru',
    metrika_id: '103204686',
    og_image_width: '1200',
    og_image_height: '630'
};

/** App Store rating per storefront (site language); languages without one show no rating. */
const STORE_RATINGS = {
    en: { ratingValue: 4.8, ratingCount: 148 },
    ru: { ratingValue: 4.7, ratingCount: 212 },
    it: { ratingValue: 4.7, ratingCount: 96 },
    pt: { ratingValue: 4.6, ratingCount: 56 },
    tr: { ratingValue: 4.1, ratingCount: 27 }
};
const SOFTWARE_APPLICATION_AGGREGATE_RATING = (lang) =>
    STORE_RATINGS[lang] ? { '@type': 'AggregateRating', ...STORE_RATINGS[lang], bestRating: 5, worstRating: 1 } : null;

/** JSON-LD shared by every language (see website-deploy README, "Shared JSON-LD"). */
const STRUCTURED_DATA = {
    organization: {
        '@type': 'Organization',
        '@id': `${SITE_URL}#organization`,
        name: 'CV Builder',
        url: SITE_URL,
        logo: `${SITE_URL}assets/images/logo.webp`,
        email: SHARED_SITE_META.support_email,
        sameAs: [APP_STORE_URL]
    },
    software_application: {
        operatingSystem: 'iOS, iPadOS',
        applicationCategory: 'BusinessApplication',
        applicationSubCategory: 'Productivity',
        softwareVersion: '1.23.0',
        fileSize: '57.9 MB',
        image: `${SITE_URL}assets/appstore/icon-512.webp`,
        offers: { '@type': 'Offer', price: '0', availability: 'https://schema.org/InStock' },
        author: { '@type': 'Person', name: DEVELOPER_NAME }
    }
};

/* ------------------------------------------------------------------ */
/* Guides: build/guides/<slug>.json (en), build/guides/<lang>/<slug>.json */
/* ------------------------------------------------------------------ */

const GUIDES_DIR = path.join(__dirname, 'guides');
const ROOT_DIR = path.join(__dirname, '..');

/** Folder of the guides in the URL, per language: /es/guias/…, /de/ratgeber/… */
const GUIDES_PATH_BY_LANG = {
    en: 'guides', ru: 'guides', es: 'guias', fr: 'guides', de: 'ratgeber', it: 'guide', pt: 'guias', jp: 'guides',
    ko: 'guides', nl: 'tips', pl: 'poradniki', ro: 'ghiduri', th: 'guides', tr: 'rehber', uk: 'guides', vi: 'huong-dan', cn: 'guides'
};

const guidesDirFor = (lang = DEFAULT_LANGUAGE) => (lang === DEFAULT_LANGUAGE ? GUIDES_DIR : path.join(GUIDES_DIR, lang));
const homePath = (lang = DEFAULT_LANGUAGE) => (lang === DEFAULT_LANGUAGE ? '' : `${lang}/`);
const hubPath = (lang = DEFAULT_LANGUAGE) => `${homePath(lang)}${GUIDES_PATH_BY_LANG[lang]}/`;

function getGuideSlugs(lang = DEFAULT_LANGUAGE) {
    const dir = guidesDirFor(lang);
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir).filter((file) => file.endsWith('.json')).map((file) => file.slice(0, -5)).sort();
}

const guideHubUrl = (lang = DEFAULT_LANGUAGE) => `${SITE_URL}${hubPath(lang)}`;
const guideUrlForSlug = (slug, lang = DEFAULT_LANGUAGE) => `${SITE_URL}${hubPath(lang)}${slug}/`;
const guideOutputPathFor = (slug, lang = DEFAULT_LANGUAGE) => path.join(ROOT_DIR, hubPath(lang), slug, 'index.html');
const guideHubOutputPath = (lang = DEFAULT_LANGUAGE) => path.join(ROOT_DIR, hubPath(lang), 'index.html');

const GUIDE_LANGUAGES = LANGUAGES.filter((lang) => getGuideSlugs(lang).length > 0);

/** English slug a guide translates (`en` in a localized guide JSON; an English guide is its own key). */
const translationKeys = new Map();
function translationKeyOf(slug, lang) {
    const id = `${lang}:${slug}`;
    if (!translationKeys.has(id)) {
        const guide = JSON.parse(fs.readFileSync(path.join(guidesDirFor(lang), `${slug}.json`), 'utf8'));
        translationKeys.set(id, lang === DEFAULT_LANGUAGE ? slug : guide.en || null);
    }
    return translationKeys.get(id);
}

/** Language versions of a guide (the guides with the same English key); a guide without translations has only itself. */
function getGuideAlternates(slug, lang = DEFAULT_LANGUAGE) {
    const key = translationKeyOf(slug, lang);
    const self = [{ lang, hreflang: HOME_BY_CODE.get(lang).hreflang, url: guideUrlForSlug(slug, lang) }];
    if (!key) return self;
    const versions = GUIDE_LANGUAGES.flatMap((other) => {
        const match = getGuideSlugs(other).find((candidate) => translationKeyOf(candidate, other) === key);
        return match ? [{ lang: other, hreflang: HOME_BY_CODE.get(other).hreflang, url: guideUrlForSlug(match, other) }] : [];
    });
    return versions.length > 1 ? versions : self;
}

function getGuideHubAlternates() {
    return GUIDE_LANGUAGES.map((lang) => ({ lang, hreflang: HOME_BY_CODE.get(lang).hreflang, url: guideHubUrl(lang) }));
}

const GUIDE_URLS = GUIDE_LANGUAGES.flatMap((lang) =>
    getGuideSlugs(lang).map((slug) => ({ slug, lang, url: guideUrlForSlug(slug, lang), outputPath: guideOutputPathFor(slug, lang) }))
);
const GUIDE_HUBS = GUIDE_LANGUAGES.map((lang) => ({ lang, url: guideHubUrl(lang), outputPath: guideHubOutputPath(lang) }));

// Expected JSON-LD types per page kind (validators).
const EXPECTED_JSON_LD_TYPES = ['MobileApplication', 'Organization', 'WebSite', 'HowTo', 'FAQPage', 'BreadcrumbList'];
const EXPECTED_GUIDES_HUB_JSON_LD_TYPES = ['CollectionPage', 'BreadcrumbList'];
const EXPECTED_GUIDE_JSON_LD_TYPES = ['Article', 'HowTo', 'FAQPage', 'BreadcrumbList'];

const INDEX_NOW_KEY = 'BHyEKml9wPWc9rnQEIp44o2u';
const ADDITIONAL_URLS = [`${SITE_URL}llms.txt`];

module.exports = {
    SITE_URL,
    DEFAULT_LANGUAGE,
    LANGUAGES,
    URLS,
    APP_ID,
    APP_STORE_URL,
    DEVELOPER_NAME,
    FOOTER_PRIVACY_URL,
    FOOTER_TERMS_URL,
    SHARED_SITE_META,
    SOFTWARE_APPLICATION_AGGREGATE_RATING,
    STRUCTURED_DATA,
    GUIDES_DIR,
    GUIDES_HUB_URL: guideHubUrl(),
    GUIDE_LANGUAGES,
    GUIDE_URLS,
    GUIDE_HUBS,
    getGuideSlugs,
    guideHubUrl,
    guideUrlForSlug,
    guideOutputPathFor,
    guideHubOutputPath,
    getGuideAlternates,
    getGuideHubAlternates,
    EXPECTED_JSON_LD_TYPES,
    EXPECTED_GUIDES_HUB_JSON_LD_TYPES,
    EXPECTED_GUIDE_JSON_LD_TYPES,
    INDEX_NOW_KEY,
    ADDITIONAL_URLS
};
