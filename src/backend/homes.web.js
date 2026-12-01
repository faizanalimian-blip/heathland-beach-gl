// Stock queries for page code. Everything returned goes through toHomeCard,
// so a hidden price never reaches the browser.
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { COLLECTIONS, LISTED_STATUS, FEATURED_LIMIT, LATEST_POSTS_LIMIT, PAGE_SIZE, PRICE_BANDS, TEXT } from 'public/hb-config.js';
import { toHomeCard, showsPrice, formatPrice, formatDate } from 'public/hb-format.js';

function listedQuery() {
    return wixData.query(COLLECTIONS.homes)
        .eq('published', true)
        .hasSome('status', LISTED_STATUS);
}

async function findAll(query) {
    let res = await query.limit(1000).find();
    let items = res.items;
    while (res.hasNext()) {
        res = await res.next();
        items = items.concat(res.items);
    }
    return items;
}

function refId(value) {
    return value && typeof value === 'object' ? value._id : value;
}

// "From" price per range:
// 1. lowest shown price among Available homes in the range
// 2. listed homes but none shows a price: Price on application
// 3. no listed homes: the fallback fromPrice on the Range item
function fromPriceText(range, listed) {
    const inRange = listed.filter(h => refId(h.range) === range._id);
    const prices = inRange
        .filter(h => h.status === 'Available' && showsPrice(h))
        .map(h => h.price);
    if (prices.length) return 'From ' + formatPrice(Math.min(...prices));
    if (inRange.length) return TEXT.poa;
    return range.fromPrice ? 'From ' + formatPrice(range.fromPrice) : TEXT.poa;
}

async function getRangeCards(listed) {
    const res = await wixData.query(COLLECTIONS.ranges).ascending('sortOrder').limit(50).find();
    return res.items.map(r => ({
        _id: r._id,
        title: r.title || '',
        slug: r.slug || '',
        strapline: r.strapline || '',
        image: r.image || '',
        url: r.path || '',
        fromText: fromPriceText(r, listed)
    }));
}

async function getFeatured(limit) {
    const res = await listedQuery()
        .eq('featured', true)
        .include('range')
        .descending('dateAdded')
        .limit(limit)
        .find();
    return res.items.map(toHomeCard);
}

async function getLatestPosts(limit) {
    const base = () => wixData.query(COLLECTIONS.blogPosts).descending('publishedDate').limit(limit);
    let items;
    try {
        items = (await base().include('mainCategory').find()).items;
    } catch (e) {
        try {
            items = (await base().find()).items;
        } catch (err) {
            // Blog not installed or not reachable: the page hides the section.
            return [];
        }
    }
    return items.map(p => ({
        _id: p._id,
        title: p.title || '',
        excerpt: p.excerpt || '',
        image: p.coverImage || '',
        dateText: formatDate(p.publishedDate),
        category: p.mainCategory && typeof p.mainCategory === 'object' ? (p.mainCategory.label || '') : '',
        url: p.postPageURL || ''
    }));
}

export const getHomepageData = webMethod(Permissions.Anyone, async () => {
    const listed = await findAll(listedQuery().fields('status', 'price', 'displayPrice', 'range'));
    const prices = listed.filter(h => h.status === 'Available' && showsPrice(h)).map(h => h.price);

    const [featured, ranges, posts] = await Promise.all([
        getFeatured(FEATURED_LIMIT),
        getRangeCards(listed),
        getLatestPosts(LATEST_POSTS_LIMIT)
    ]);

    return {
        featured,
        ranges,
        posts,
        totalListed: listed.length,
        lowestPriceText: prices.length ? formatPrice(Math.min(...prices)) : ''
    };
});

// ---------------------------------------------------------------------------
// Listing pages: /homes and the five range pages
// ---------------------------------------------------------------------------

// URL values for the Condition filter, mapped to the CMS values.
const CONDITION_VALUES = { 'new': 'New', 'pre-loved': 'Pre-loved' };
const SORT_VALUES = ['price-asc', 'price-desc', 'newest'];

// Never trust what the browser sends: keep only known values.
function cleanFilters(input) {
    const f = input || {};
    const price = PRICE_BANDS.some(b => b.value === f.price) ? f.price : '';
    const beds = parseInt(f.beds, 10);
    const offset = parseInt(f.offset, 10);
    return {
        range: typeof f.range === 'string' ? f.range.trim().toLowerCase().slice(0, 60) : '',
        price,
        beds: beds > 0 && beds < 20 ? beds : 0,
        condition: CONDITION_VALUES[f.condition] ? f.condition : '',
        sort: SORT_VALUES.includes(f.sort) ? f.sort : 'price-asc',
        offset: offset > 0 && offset < 4000 ? offset : 0
    };
}

async function rangeBySlug(slug) {
    if (!slug) return null;
    const res = await wixData.query(COLLECTIONS.ranges).eq('slug', slug).limit(1).find();
    return res.items[0] || null;
}

// One page of listed homes (PAGE_SIZE at a time), filtered and sorted.
// When sorting by price, homes with the price hidden always come last, and they
// never match a price band. The database can't sort by "price, hidden prices
// last", so each request is split into two queries that the database pages:
//   1. homes that show a price, sorted by price;
//   2. homes with the price hidden, which follow on once the priced homes run out.
export const getListing = webMethod(Permissions.Anyone, async (input) => {
    const f = cleanFilters(input);

    let rangeId = null;
    if (f.range) {
        const range = await rangeBySlug(f.range);
        if (!range) return { items: [], total: 0, offset: 0, nextOffset: 0, hasMore: false };
        rangeId = range._id;
    }

    const base = () => {
        let q = listedQuery();
        if (rangeId) q = q.eq('range', rangeId);
        if (f.beds) q = q.eq('bedrooms', f.beds);
        if (f.condition) q = q.eq('condition', CONDITION_VALUES[f.condition]);
        return q;
    };
    const priced = () => {
        let q = base().eq('displayPrice', true).gt('price', 0);
        const band = PRICE_BANDS.find(b => b.value === f.price);
        if (band) {
            q = q.ge('price', band.min);
            if (band.max) q = q.lt('price', band.max);
        }
        return q;
    };
    const hidden = () => base().ne('displayPrice', true).or(base().isEmpty('price'));

    let items = [];
    let total = 0;

    if (f.sort === 'newest') {
        const res = await (f.price ? priced() : base())
            .descending('dateAdded')
            .ascending('title')
            .include('range')
            .skip(f.offset)
            .limit(PAGE_SIZE)
            .find();
        items = res.items;
        total = res.totalCount;
    } else {
        const [pricedTotal, hiddenTotal] = await Promise.all([
            priced().count(),
            f.price ? Promise.resolve(0) : hidden().count()
        ]);
        total = pricedTotal + hiddenTotal;

        if (f.offset < pricedTotal) {
            let q = priced();
            q = f.sort === 'price-desc' ? q.descending('price') : q.ascending('price');
            const res = await q.ascending('title').include('range').skip(f.offset).limit(PAGE_SIZE).find();
            items = res.items;
        }

        const need = PAGE_SIZE - items.length;
        const hiddenSkip = Math.max(0, f.offset - pricedTotal);
        if (need > 0 && hiddenSkip < hiddenTotal) {
            const res = await hidden()
                .descending('dateAdded')
                .ascending('title')
                .include('range')
                .skip(hiddenSkip)
                .limit(need)
                .find();
            items = items.concat(res.items);
        }
    }

    const nextOffset = f.offset + items.length;
    return {
        items: items.map(toHomeCard),
        total,
        offset: f.offset,
        nextOffset,
        hasMore: nextOffset < total
    };
});

// The filter options for a listing page: the ranges, and the bedroom counts
// that actually exist among listed homes (in the fixed range, on a range page).
export const getListingOptions = webMethod(Permissions.Anyone, async (fixedRangeSlug) => {
    const [rangesRes, listed] = await Promise.all([
        wixData.query(COLLECTIONS.ranges).ascending('sortOrder').limit(50).find(),
        findAll(listedQuery().fields('bedrooms', 'range'))
    ]);
    const ranges = rangesRes.items;
    const fixed = fixedRangeSlug ? ranges.find(r => r.slug === fixedRangeSlug) : null;
    const pool = fixed ? listed.filter(h => refId(h.range) === fixed._id) : listed;
    const beds = [...new Set(pool.map(h => h.bedrooms).filter(n => typeof n === 'number' && n > 0))]
        .sort((a, b) => a - b);

    return {
        ranges: ranges.map(r => ({ value: r.slug || '', label: r.title || '' })),
        bedrooms: beds.map(n => ({ value: String(n), label: n + (n === 1 ? ' bedroom' : ' bedrooms') })),
        fixedRange: fixed ? { value: fixed.slug, label: fixed.title } : null
    };
});

// ---------------------------------------------------------------------------
// Stock detail page: /homes/{slug}
// ---------------------------------------------------------------------------

function galleryItems(home) {
    const list = Array.isArray(home.gallery) ? home.gallery : [];
    const items = list
        .filter(g => g && g.src && (!g.type || g.type === 'image'))
        .map((g, i) => ({ type: 'image', src: g.src, title: g.title || '', description: g.description || '', alt: home.title + ', photo ' + (i + 1) }));
    if (!items.length && home.mainImage) {
        items.push({ type: 'image', src: home.mainImage, title: '', description: '', alt: home.title });
    }
    return items;
}

// Up to n listed homes like this one: same range first (cheapest first, price on
// application last), then other ranges, closest in price first.
async function similarHomes(home, n) {
    const rangeId = refId(home.range);
    const listed = await findAll(listedQuery().ne('slug', home.slug).include('range'));
    const priced = h => showsPrice(h) ? h.price : null;
    const same = listed.filter(h => refId(h.range) === rangeId).sort((a, b) => {
        const pa = priced(a), pb = priced(b);
        if (pa === null && pb === null) return 0;
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pa - pb;
    });
    if (same.length >= n) return same.slice(0, n);
    const target = home.price || 0;
    const others = listed
        .filter(h => refId(h.range) !== rangeId)
        .sort((a, b) => Math.abs((a.price || 0) - target) - Math.abs((b.price || 0) - target));
    return same.concat(others).slice(0, n);
}

// Everything the stock page shows for one home. Price numbers are only sent
// when the price is shown, and never for a sold home.
export const getHomeDetail = webMethod(Permissions.Anyone, async (slug) => {
    const clean = typeof slug === 'string' ? slug.trim().toLowerCase().slice(0, 120) : '';
    if (!clean) return { found: false };

    const res = await wixData.query(COLLECTIONS.homes).eq('slug', clean).include('range').limit(1).find();
    const home = res.items[0];
    if (!home || !home.published) return { found: false };

    const card = toHomeCard(home);
    const range = home.range && typeof home.range === 'object' ? home.range : null;
    const sold = home.status === 'Sold';
    const reserved = home.status === 'Reserved';
    const priced = !sold && showsPrice(home);
    const reduced = priced && typeof home.previousPrice === 'number' && home.previousPrice > home.price;
    const fullName = [home.manufacturer, home.model].filter(Boolean).join(' ');

    const similar = await similarHomes(home, 3);

    return {
        found: true,
        home: {
            _id: home._id,
            slug: home.slug,
            title: home.title || '',
            subtitle: fullName && fullName !== home.title
                ? [home.year, fullName].filter(Boolean).join(' ')
                : [home.year ? home.year + ' model' : '', home.dimensions].filter(Boolean).join(', '),
            rangeTitle: range ? range.title : '',
            rangeUrl: range ? (range.path || '') : '',
            status: home.status || '',
            isSold: sold,
            isReserved: reserved,
            statusText: sold ? 'Sold' : reserved ? 'Reserved' : 'Available',
            conditionText: home.condition === 'New' ? 'New' : 'Pre-loved',
            showPrice: priced,
            priceText: sold ? 'Sold' : card.priceText,
            priceLabel: reduced ? 'Reduced price' : 'Price',
            wasPriceText: reduced ? 'Was ' + formatPrice(home.previousPrice) : '',
            saveText: reduced ? 'Save ' + formatPrice(home.previousPrice - home.price) : '',
            poaNote: !sold && !priced ? 'Call the sales team for the price and pitch details.' : '',
            badges: card.badges,
            bedrooms: home.bedrooms ? String(home.bedrooms) : '',
            sleeps: home.sleeps ? String(home.sleeps) : '',
            dimensions: home.dimensions || '',
            year: home.year ? String(home.year) : '',
            manufacturer: home.manufacturer || '',
            model: home.model || '',
            stockReference: home.stockReference || '',
            descriptionHtml: typeof home.description === 'string' ? home.description : '',
            keyFeatures: Array.isArray(home.keyFeatures) ? home.keyFeatures.filter(Boolean) : [],
            mainImage: home.mainImage || '',
            gallery: galleryItems(home),
            floorPlan: home.floorPlan || '',
            videoTourUrl: home.videoTourUrl || '',
            bookViewingUrl: sold ? '/book-a-viewing' : '/book-a-viewing?home=' + encodeURIComponent(home.slug)
        },
        similar: similar.map(toHomeCard)
    };
});