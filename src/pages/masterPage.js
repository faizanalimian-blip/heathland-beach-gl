// Site code (masterPage.js): runs on every page.
// Footer "Buying from" links: each location name opens its location page,
// /holiday-homes-for-sale-near/{slug}. The slug comes from the Locations
// collection (matched by the name shown in the footer), so the links follow
// the CMS.
import wixLocationFrontend from 'wix-location-frontend';
import { getLocationCards } from 'backend/locations.web';

const LOCATIONS_URL_PREFIX = '/holiday-homes-for-sale-near/';

// Footer location texts, as in the editor's Layers panel
const FOOTER_LOCATION_IDS = ['#text90', '#text89', '#text88']; // Essex, Norwich, Great Yarmouth

const slugify = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

$w.onReady(function () {
    initFooterLocations();
});

function initFooterLocations() {
    // Name -> page URL from the CMS. Until it arrives (or if it fails), the
    // URL is built from the footer text, which matches the slugs in the CMS.
    let urlByName = {};
    getLocationCards()
        .then((cards) => {
            cards.forEach((c) => { urlByName[c.name.toLowerCase().trim()] = c.url; });
        })
        .catch((err) => console.error('[Footer] getLocationCards failed', err));

    FOOTER_LOCATION_IDS.forEach((id) => {
        let el = null;
        try {
            const e = $w(id);
            if (e && e.id) el = e;
        } catch (err) { /* not on this page */ }
        if (!el) return;

        el.onClick(() => {
            const name = String(el.text || '').trim();
            if (!name) return;
            const url = urlByName[name.toLowerCase()] || (LOCATIONS_URL_PREFIX + slugify(name));
            wixLocationFrontend.to(url);
        });
    });
}
