// Listing template for /homes and the five range pages.
// Page code calls initListing($w) on /homes-for-sale, or
// initListing($w, { range: 'cliff-tops' }) on a range page (the range is then
// fixed and the Range filter hidden). hide: ['condition'] hides the Condition
// filter (used on Pre-Loved Homes, where every home is pre-loved).
//
// How the parts talk:
//   filter custom element --"filters-change"--> this module --getListing()--> backend
//   this module --setAttribute('state', ...)--> filter custom element (options, count)
// Filters live in the URL (?range=&price=&beds=&condition=&sort=) so a filtered
// view can be shared or linked from an ad.

import wixLocationFrontend from 'wix-location-frontend';
import { getListing, getListingOptions } from 'backend/homes.web';
import { PRICE_BANDS, SORTS, SITE } from 'public/hb-config.js';
import { setText, setImage, setLink, onClickGo, show } from 'public/hb-ui.js';

export const CONDITIONS = [
    { value: 'new', label: 'New' },
    { value: 'pre-loved', label: 'Pre-loved' }
];

// Element IDs on the listing pages (from the Pre-Loved Homes page's Layers panel).
// Every listing page (Homes for sale and the five range pages) should use the
// same IDs. If a page's IDs differ, pass the differences as the third argument
// of initListing, for example initListing($w, { range: 'cliff-tops' }, { repeater: '#repeater4' }).
export const LISTING_IDS = {
    filters: '#customElement1',      // the hb-filters custom element
    count: '#text24',                // "13 homes available" above the cards
    repeater: '#repeater3',          // the results repeater
    loadMore: '#button6',            // "Load more homes" button
    // Inside each repeater item
    itemBox: '#box41',               // whole card (click opens the home)
    image: '#imageX2',
    range: '#text22',                // "Single Lodge Range"
    title: '#text21',                // "Victory Lakewood"
    beds: '#text20',                 // "2 bedrooms"
    sleeps: '#text19',               // "Sleeps 6"
    size: '#text18',                 // "38 x 13 ft"
    year: '#text17',                 // "2026"
    price: '#text23',                // "£104,995"
    viewBtn: '#button7',             // "View home"
    // Optional: not in the design yet, skipped if they don't exist
    wasPrice: '#homeWasPrice',       // old price on a reduced home
    badge: '#homeBadge',             // "Reserved" / "Reduced"
    loadMoreText: '#loadMoreText',   // "Showing 9 of 13 homes"
    interestBox: '#interestBox'      // "Not found the right home yet?" box
};

const KEYS = ['range', 'price', 'beds', 'condition', 'sort'];
const DEFAULT_SORT = 'price-asc';

export function initListing($w, { range: fixedRange = '', hide = [] } = {}, idOverrides = {}) {
    const ids = Object.assign({}, LISTING_IDS, idOverrides);
    const missing = [];

    const find = (id, required) => {
        try {
            const e = $w(id);
            if (e && e.id) return e;
        } catch (err) { /* not on the page */ }
        if (required) missing.push(id);
        return null;
    };

    const filtersEl = find(ids.filters, true);
    const repeater = find(ids.repeater, true);
    const moreBtn = find(ids.loadMore, true);
    const countEl = find(ids.count, false);
    const countTemplate = countEl ? countEl.html : '';
    if (missing.length) console.warn('[Listing] Elements not on the page:', missing.join(', '));
    if (!repeater) return;

    let options = { ranges: [], bedrooms: [], fixedRange: null };
    let values = readUrl();
    let items = [];
    let total = 0;
    let hasMore = false;
    let loading = false;
    let requestId = 0;

    repeater.onItemReady(($item, home) => renderCard($item, home, ids));
    repeater.data = []; // clear the editor's placeholder cards
    show($w, ids.repeater, false);
    show($w, ids.loadMore, false);
    show($w, ids.loadMoreText, false);
    show($w, ids.interestBox, false);

    if (filtersEl) {
        filtersEl.on('filters-change', (event) => {
            const detail = (event && event.detail) || {};
            const next = detail.data || detail;
            values = clean(Object.assign({}, values, next));
            writeUrl();
            loadPage(true);
        });
    }
    if (moreBtn) moreBtn.onClick(() => loadPage(false));

    start();

    async function start() {
        pushState(); // first contact with the custom element (it waits for this before sending events)
        try {
            options = await getListingOptions(fixedRange);
        } catch (err) {
            console.error('[Listing] getListingOptions failed', err);
        }
        values = clean(values);
        pushState();
        await loadPage(true);
    }

    async function loadPage(reset) {
        if (loading && !reset) return;
        const myRequest = ++requestId;
        loading = true;
        pushState();
        if (moreBtn && !reset) {
            moreBtn.label = 'Loading…';
            moreBtn.disable();
        }

        const offset = reset ? 0 : items.length;
        let res;
        try {
            res = await getListing(Object.assign({}, values, { range: fixedRange || values.range, offset }));
        } catch (err) {
            console.error('[Listing] getListing failed', err);
            res = null;
        }
        if (myRequest !== requestId) return; // a newer filter change has started

        loading = false;
        if (moreBtn) {
            moreBtn.label = 'Load more homes';
            moreBtn.enable();
        }
        if (!res) {
            pushState({ error: true });
            return;
        }

        items = reset ? res.items : items.concat(res.items);
        total = res.total;
        hasMore = res.hasMore;

        repeater.data = items;
        show($w, ids.repeater, items.length > 0);
        show($w, ids.loadMore, hasMore);
        if (hasMore || total > items.length) {
            setText($w, ids.loadMoreText, 'Showing ' + items.length + ' of ' + total + ' homes');
        } else {
            setText($w, ids.loadMoreText, '');
        }
        show($w, ids.interestBox, total > 0 && total < 3);
        setCount();
        pushState();
    }

    // "13 homes available in Pre-Loved Homes". Swaps the words inside the
    // editor's own markup so the bold number and the font stay as designed.
    function setCount() {
        if (!countEl) return;
        const noun = total === 1 ? 'home' : 'homes';
        const label = options.fixedRange && options.fixedRange.label ? ' in ' + options.fixedRange.label : '';
        const tail = ' ' + noun + ' available' + label;
        let numberDone = false;
        let tailDone = false;
        const html = countTemplate.replace(/>([^<]*)</g, (m, txt) => {
            if (!numberDone && /\d/.test(txt)) {
                numberDone = true;
                const rest = txt.replace(/^\s*\d+/, '');
                if (/homes? available/i.test(rest)) { tailDone = true; return '>' + total + esc(tail) + '<'; }
                return '>' + txt.replace(/\d+/, String(total)) + '<';
            }
            if (!tailDone && /homes? available/i.test(txt)) { tailDone = true; return '>' + esc(tail) + '<'; }
            return m;
        });
        if (numberDone && tailDone) countEl.html = html;
        else countEl.text = total + tail;
    }

    // Tell the custom element what to show.
    function pushState(extra) {
        if (!filtersEl) return;
        const state = Object.assign({
            options: {
                ranges: options.ranges,
                priceBands: PRICE_BANDS.map(b => ({ value: b.value, label: b.label })),
                bedrooms: options.bedrooms,
                conditions: CONDITIONS,
                sorts: SORTS
            },
            values,
            fixedRange: options.fixedRange || (fixedRange ? { value: fixedRange, label: '' } : null),
            hidden: hide,             // filters not shown on this page
            hideCount: !!countEl,     // the page shows its own count text
            total,
            shown: items.length,
            loading,
            site: { phone: SITE.phone, phoneHref: SITE.phoneHref }
        }, extra || {});
        filtersEl.setAttribute('state', JSON.stringify(state));
    }

    // Keep only values that exist in the option lists.
    function clean(v) {
        const pick = (list, val) => (list.some(o => o.value === String(val)) ? String(val) : '');
        const out = {
            range: fixedRange ? '' : (options.ranges.length ? pick(options.ranges, v.range) : String(v.range || '')),
            price: pick(PRICE_BANDS, v.price),
            beds: options.bedrooms.length ? pick(options.bedrooms, v.beds) : String(v.beds || ''),
            condition: hide.includes('condition') ? '' : pick(CONDITIONS, v.condition),
            sort: pick(SORTS, v.sort) || DEFAULT_SORT
        };
        return out;
    }

    function readUrl() {
        const q = wixLocationFrontend.query || {};
        const v = {};
        KEYS.forEach(k => { v[k] = q[k] ? String(q[k]) : ''; });
        if (!v.sort) v.sort = DEFAULT_SORT;
        return v;
    }

    function writeUrl() {
        const add = {};
        const remove = [];
        KEYS.forEach(k => {
            let val = values[k];
            if (k === 'range' && fixedRange) val = '';
            if (k === 'sort' && val === DEFAULT_SORT) val = '';
            if (val) add[k] = val; else remove.push(k);
        });
        if (remove.length) wixLocationFrontend.queryParams.remove(remove);
        if (Object.keys(add).length) wixLocationFrontend.queryParams.add(add);
    }
}

function esc(s) {
    return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}

function renderCard($item, home, ids) {
    setImage($item, ids.image, home.mainImage, home.imageAlt);
    setText($item, ids.range, home.rangeTitle);
    setText($item, ids.title, home.title);
    setText($item, ids.beds, home.bedroomsText);
    setText($item, ids.sleeps, home.sleepsText);
    setText($item, ids.size, home.dimensionsText);
    setText($item, ids.year, home.yearText);
    setText($item, ids.price, home.priceText);
    setText($item, ids.wasPrice, home.wasPriceText);
    setText($item, ids.badge, (home.badges || []).join('  ·  '));
    setLink($item, ids.viewBtn, home.url);
    onClickGo($item, ids.itemBox, () => wixLocationFrontend.to(home.url));
}