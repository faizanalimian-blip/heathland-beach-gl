// Home page: featured homes, the five range cards and latest news.
import wixLocationFrontend from 'wix-location-frontend';
import { getHomepageData } from 'backend/homes.web';
import { setText, setImage, setBoxBackground, setLink, onClickGo, show } from 'public/hb-ui.js';

// Featured homes: the element IDs as they are in the editor (section14 > repeater10).
const FEATURED = {
    section: '#section14',
    repeater: '#repeater10',
    itemBox: '#box101',      // the card: clicking it opens the home
    image: '#imageX12',
    beds: '#text59',         // 1st chip: "3 bedrooms"
    sleeps: '#text58',       // 2nd chip: "Sleeps 6"
    size: '#text57',         // 3rd chip: "40ft x 20ft"
    year: '#text56',         // 4th chip: "2025"
    price: '#text62',        // H3 next to the button
    viewBtn: '#button11',
    range: '#featuredRange',
    title: '#featuredTitle',
    // Optional: skipped if they don't exist.
    wasPrice: '#featuredWasPrice',
    badge: '#featuredBadge',
    allHomesBtn: '#allHomesBtn'
};

// "Five ways to own by the sea": one card per item in the Ranges collection
// (sortOrder), with the live "From" price. Rename the elements in the editor to
// these IDs, or replace the IDs here with the ones in the Layers panel.
const RANGES = {
    repeater: '#rangesRepeater',
    itemBox: '#rangeItemBox',     // the card: clicking it opens the range page
    image: '#rangeImage',         // photo element; if the photo is the card's background, it is set there instead
    title: '#rangeTitle',         // "Pre-Loved Homes"
    strapline: '#rangeStrapline', // "Pre-owned static caravans..."
    fromPrice: '#rangeFromPrice', // yellow pill "FROM £30,000" (text or button)
    viewBtn: '#rangeViewBtn'      // "View range"
};

const NEWS = { section: '#newsSection', repeater: '#newsRepeater' };

// Returns the element, or null if that ID is not on the page.
// Calling a method on a missing element throws and stops all page code,
// so every repeater is looked up through this first.
function find(id) {
    try {
        const e = $w(id);
        return e && e.id ? e : null;
    } catch (err) {
        return null;
    }
}

$w.onReady(async function () {
    const featuredRep = find(FEATURED.repeater);
    const rangesRep = find(RANGES.repeater);
    const newsRep = find(NEWS.repeater);

    const missing = [[FEATURED.repeater, featuredRep], [RANGES.repeater, rangesRep], [NEWS.repeater, newsRep]]
        .filter(([, el]) => !el).map(([id]) => id);
    if (missing.length) console.warn('[Home] Repeaters not on the page (skipped):', missing.join(', '));

    if (featuredRep) setupFeaturedRepeater(featuredRep);
    if (rangesRep) setupRangesRepeater(rangesRep);
    if (newsRep) setupNewsRepeater(newsRep);

    let data;
    try {
        data = await getHomepageData();
    } catch (err) {
        console.error('[Home] getHomepageData failed', err);
        show($w, FEATURED.section, false);
        show($w, NEWS.section, false);
        return;
    }
    console.log('[Home] featured:', data.featured.length, 'posts:', data.posts.length);

    if (featuredRep) {
        featuredRep.data = data.featured;
        show($w, FEATURED.section, data.featured.length > 0);
    }
    if (data.totalListed) setLink($w, FEATURED.allHomesBtn, '/homes-for-sale', 'View all ' + data.totalListed + ' homes');

    // Keep the editor's designed cards if the Ranges collection comes back empty.
    if (rangesRep && data.ranges.length) rangesRep.data = data.ranges;

    if (newsRep) newsRep.data = data.posts;
    show($w, NEWS.section, Boolean(newsRep) && data.posts.length > 0);
});

function setupFeaturedRepeater(rep) {
    rep.onItemReady(($item, home) => {
        setImage($item, FEATURED.image, home.mainImage, home.imageAlt);
        setText($item, FEATURED.range, home.rangeTitle);
        setText($item, FEATURED.title, home.title);
        setText($item, FEATURED.beds, home.bedroomsText);
        setText($item, FEATURED.sleeps, home.sleepsText);
        setText($item, FEATURED.size, home.dimensionsText);
        setText($item, FEATURED.year, home.yearText);
        setText($item, FEATURED.price, home.priceText);
        setText($item, FEATURED.wasPrice, home.wasPriceText);
        setText($item, FEATURED.badge, home.badges.join('  ·  '));
        setLink($item, FEATURED.viewBtn, home.url);
        onClickGo($item, FEATURED.itemBox, () => wixLocationFrontend.to(home.url));
    });
}

// Texts take .text, buttons take .label.
function setTextOrLabel($scope, id, value) {
    let e = null;
    try { e = $scope(id); } catch (err) { /* not on the page */ }
    if (!e || !e.id || !value) return;
    if (e.type === '$w.Button') e.label = value;
    else e.text = value;
}

function setupRangesRepeater(rep) {
    rep.onItemReady(($item, range) => {
        // Photo element if there is one, otherwise the card's background.
        let hasImage = false;
        try { hasImage = Boolean($item(RANGES.image).id); } catch (err) { /* no image element */ }
        if (hasImage) setImage($item, RANGES.image, range.image, range.title);
        else setBoxBackground($item, RANGES.itemBox, range.image);
        setText($item, RANGES.title, range.title);
        setText($item, RANGES.strapline, range.strapline);
        // "From £30,000" from live stock, or "Price on application". Upper case to match the design.
        setTextOrLabel($item, RANGES.fromPrice, range.fromText.toUpperCase());
        setLink($item, RANGES.viewBtn, range.url);
        if (range.url) onClickGo($item, RANGES.itemBox, () => wixLocationFrontend.to(range.url));
    });
}

function setupNewsRepeater(rep) {
    rep.onItemReady(($item, post) => {
        setImage($item, '#newsImage', post.image, post.title);
        setText($item, '#newsCategory', post.category);
        setText($item, '#newsDate', post.dateText);
        setText($item, '#newsTitle', post.title);
        setText($item, '#newsExcerpt', post.excerpt);
        setLink($item, '#newsReadMoreBtn', post.url);
        onClickGo($item, '#newsItemBox', () => wixLocationFrontend.to(post.url));
    });
}