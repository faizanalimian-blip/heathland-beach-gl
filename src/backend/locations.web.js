// Location data for page code:
//  - getLocationCards(): the "Buying from further afield?" cards on Homes for sale
//  - getLocationPage(slug): everything the location dynamic page shows
//    (/holiday-homes-for-sale-near/{slug})
// Homes go through toHomeCard, so a hidden price never reaches the browser.
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { COLLECTIONS, LISTED_STATUS } from 'public/hb-config.js';
import { toHomeCard, showsPrice, formatPrice } from 'public/hb-format.js';

const LOCATIONS = 'Locations';
const LOCATION_FAQS = 'LocationFaqs';
const LOCATIONS_URL_PREFIX = '/holiday-homes-for-sale-near/';
const HOMES_SHOWN = 4;

function locationUrl(slug) {
    return LOCATIONS_URL_PREFIX + slug;
}

// Cards for the locations repeater, nearest first (sortOrder in the CMS).
export const getLocationCards = webMethod(Permissions.Anyone, async () => {
    const res = await wixData.query(LOCATIONS)
        .ascending('sortOrder')
        .ascending('name')
        .limit(50)
        .find();
    return res.items
        .filter(l => l.slug && l.name)
        .map(l => ({
            _id: l._id,
            name: l.name,
            slug: l.slug,
            driveTime: l.driveTime || '',
            introduction: l.introduction || '',
            image: l.image || '',
            url: locationUrl(l.slug)
        }));
});

// Rich content (bodySections) -> [{ heading, body }]
// Each H2 starts a new section; the paragraphs after it become its body.
function textOf(node) {
    if (!node) return '';
    if (node.type === 'TEXT') return (node.textData && node.textData.text) || '';
    return (node.nodes || []).map(textOf).join('');
}

function sectionsFrom(rich) {
    const nodes = (rich && rich.nodes) || [];
    const out = [];
    let current = null;
    nodes.forEach(n => {
        if (n.type === 'HEADING') {
            current = { heading: textOf(n).trim(), body: '' };
            out.push(current);
        } else if (n.type === 'PARAGRAPH') {
            const t = textOf(n).trim();
            if (!t) return;
            if (!current) {
                current = { heading: '', body: '' };
                out.push(current);
            }
            current.body = current.body ? current.body + '\n\n' + t : t;
        }
    });
    return out.filter(s => s.heading || s.body);
}

// "A few of the homes for sale today": the cheapest available home that shows a
// price in each range (in range order), then the cheapest of the rest, up to 4.
async function pickHomes() {
    const [homesRes, rangesRes] = await Promise.all([
        wixData.query(COLLECTIONS.homes)
            .eq('published', true)
            .hasSome('status', LISTED_STATUS)
            .include('range')
            .ascending('price')
            .limit(200)
            .find(),
        wixData.query(COLLECTIONS.ranges).ascending('sortOrder').limit(50).find()
    ]);
    const homes = homesRes.items;
    const rangeId = h => (h.range && h.range._id) || h.range || '';

    const picks = [];
    rangesRes.items.forEach(r => {
        if (picks.length >= HOMES_SHOWN) return;
        const h = homes.find(x => rangeId(x) === r._id && x.status === 'Available' && showsPrice(x));
        if (h) picks.push(h);
    });
    const byPrice = homes.slice().sort((a, b) => {
        const pa = showsPrice(a) ? a.price : Infinity;
        const pb = showsPrice(b) ? b.price : Infinity;
        return pa - pb;
    });
    byPrice.forEach(h => {
        if (picks.length < HOMES_SHOWN && !picks.includes(h)) picks.push(h);
    });

    const prices = homes.filter(h => h.status === 'Available' && showsPrice(h)).map(h => h.price);
    return {
        cards: picks.map(toHomeCard),
        totalListed: homes.length,
        lowestPriceText: prices.length ? formatPrice(Math.min(...prices)) : ''
    };
}

export const getLocationPage = webMethod(Permissions.Anyone, async (slug) => {
    const clean = String(slug || '').trim().toLowerCase();
    if (!clean) return { found: false };

    const locRes = await wixData.query(LOCATIONS).eq('slug', clean).limit(1).find();
    const loc = locRes.items[0];
    if (!loc) return { found: false };

    const [faqRes, othersRes, homes] = await Promise.all([
        wixData.query(LOCATION_FAQS).eq('location', loc._id).ascending('sortOrder').limit(50).find(),
        wixData.query(LOCATIONS).ne('_id', loc._id).ascending('sortOrder').limit(50).find(),
        pickHomes()
    ]);

    return {
        found: true,
        location: {
            _id: loc._id,
            name: loc.name || '',
            slug: loc.slug,
            url: locationUrl(loc.slug),
            headline: loc.headline || '',
            introduction: loc.introduction || '',
            driveTime: loc.driveTime || '',
            image: loc.image || '',
            sections: sectionsFrom(loc.bodySections),
            faqs: faqRes.items
                .filter(f => f.question && f.answer)
                .map(f => ({ _id: f._id, question: f.question, answer: f.answer }))
        },
        others: othersRes.items
            .filter(l => l.slug && l.name)
            .map(l => ({ _id: l._id, name: l.name, driveTime: l.driveTime || '', url: locationUrl(l.slug) })),
        homes: homes.cards,
        totalListed: homes.totalListed,
        lowestPriceText: homes.lowestPriceText
    };
});