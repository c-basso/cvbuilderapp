/**
 * This site for the shared `website-deploy` tool: page generation, sitemap, validators, previews,
 * IndexNow, Google Indexing API, Search Console (see website-deploy/README.md). Everything is derived
 * from build/constants.js; templates, partials, locale JSON and guides live in build/.
 */
module.exports = {
    build: {
        site: require('./build/constants'),
        siteName: 'CV Builder',
        ogLogo: 'https://cvbuilderapp.com/assets/images/logo.webp',
        // Stylesheet linked from build/partials/head-bottom.html; the build fails if it is missing.
        styleCss: 'assets/css/landing.css',
        // Every locale JSON is complete: a missing key means "not on this page", not "use English".
        localeFallback: false,
        // Guides in Japanese, Chinese, Korean and Thai have no spaces between words: count characters.
        readingTime: { cjkCharsPerMinute: 500, thaiCharsPerMinute: 900, minMinutes: 3 }
    }
};
