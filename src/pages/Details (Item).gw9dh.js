// Details (Item) dynamic page: /homes/{slug}
// Paste into the Details (Item) page's code panel.
//
// The page reads which home was clicked from the URL (/homes/abi-beaumont),
// asks the backend for that home, and fills the elements below. The same
// template serves every home.
//
// Element IDs below are the ones in the editor's Layers panel.
// "Enquire about this home" (#button7) and "Book a viewing" (#button6) are
// linked in the editor, so this code does not touch them.

import wixLocationFrontend from 'wix-location-frontend';
import { getHomeDetail } from 'backend/homes.web';
import { setText, setImage, setLink, onClickGo, show } from 'public/hb-ui.js';

const IDS = {
    // ── Summary (section8 > box64 > box58) ─────────────────────────────
    title: '#homeTitle',            // "Delta Saffron"
    subtitle: '#homeSubtitle',      // "2015 model, 37 x 12 ft"
    rangeBadge: '#text40',          // "Pre-Loved Homes"
    conditionBadge: '#text39',      // "Pre-loved"
    statusBadge: '#text38',         // "Available"
    priceBox: '#box52',
    priceLabel: '#text35',          // "Price"
    price: '#text34',               // "£49,995"
    stockRef: '#text30',            // "Stock reference HB-PL-003"
    moreInRange: '#text29',         // "More in Pre-Loved Homes"

    // Spec grid (box139)
    beds: '#text32',
    sleeps: '#text115',
    size: '#text117',
    year: '#text119',
    make: '#text121',
    conditionSpec: '#text123',

    // ── Body (section8 > box63) ────────────────────────────────────────
    gallery: '#gallery1',
    breadcrumbs: '#breadcrumbs1',
    descriptionBox: '#box62',       // "About this home" heading + text
    description: '#text43',
    featuresBox: '#box61',          // "Key features" heading + repeater
    featuresRepeater: '#repeater5',
    featureText: '#text41',         // text inside each feature item

    // ── Similar homes (section5) ───────────────────────────────────────
    similarSection: '#section5',
    similarEyebrow: '#text14',      // "YOU MIGHT ALSO LIKE"
    similarHeading: '#text13',      // "Similar homes"
    viewRangeBtn: '#button4',       // "View the Pre-Loved Homes"
    similarRepeater: '#repeater1',
    simItemBox: '#box24',
    simImage: '#imageX1',
    simBeds: '#text9',
    simSleeps: '#text8',
    simSize: '#text7',
    simYear: '#text6',
    simRange: '#text11',
    simTitle: '#text10',
    simViewBtn: '#button3',
    simPrice: '#text12',

    // ── Enquiry (section6) ─────────────────────────────────────────────
    enquirySection: '#section6',
    enquiryEyebrow: '#text18',      // "INTERESTED IN THIS HOME?"
    enquiryLead: '#text17',         // "Ask about the Delta Saffron"
    miniCard: '#box35',             // small summary of the home
    miniTitle: '#text21',
    miniMeta: '#text20',            // "Pre-Loved Homes, 2 bedrooms, HB-PL-003"
    miniPrice: '#text19',
    miniImage: '#imageX2',
    formHeading: '#text23',         // "Enquire about this home"
    formIntro: '#text22',
    enquiringAbout: '#box38',       // "You are enquiring about: …" strip
    enquiringAboutText: '#text24',
    enquiringAboutImage: '#imageX3',

    // ── Not in the design yet (optional, skipped if missing) ──────────
    soldNotice: '#soldNotice',      // box: "This home has now been sold"
    reservedNotice: '#reservedNotice'
};

const missing = new Set();

function el(id, optional) {
    try {
        const e = $w(id);
        if (e && e.id) return e;
    } catch (err) { /* not on the page */ }
    if (!optional) missing.add(id);
    return null;
}

function slugFromUrl() {
    const path = wixLocationFrontend.path || [];
    return path.length ? decodeURIComponent(path[path.length - 1]) : '';
}

// Fallback: the dynamic page's built-in dataset knows which item it is showing.
async function slugFromDataset() {
    try {
        const ds = $w('#dynamicDataset');
        await new Promise((resolve) => ds.onReady(() => resolve(true)));
        const item = ds.getCurrentItem();
        return item && item.slug ? item.slug : '';
    } catch (err) {
        return '';
    }
}

// Buttons take a link and a label; texts only take text.
function setLinkOrText(id, url, label) {
    const e = el(id);
    if (!e) return;
    if (e.type === '$w.Button') {
        if (url) e.link = url;
        e.label = label;
    } else {
        e.text = label;
    }
}

$w.onReady(async function () {
    let res;
    try {
        res = await getHomeDetail(slugFromUrl());
        if (!res || !res.found) {
            const dsSlug = await slugFromDataset();
            if (dsSlug) res = await getHomeDetail(dsSlug);
        }
    } catch (err) {
        console.error('[Detail] getHomeDetail failed', err);
        return;
    }

    // Unpublished (draft) or unknown home: send the visitor to the 404 page.
    if (!res || !res.found) {
        wixLocationFrontend.to('/404');
        return;
    }

    const h = res.home;
    fillSummary(h);
    fillBody(h);
    fillSimilar(h, res.similar || []);
    fillEnquiry(h);

    if (missing.size) console.warn('[Detail] Elements not on the page (skipped):', Array.from(missing).join(', '));
});

function fillSummary(h) {
    setText($w, IDS.title, h.title);
    setText($w, IDS.subtitle, h.subtitle);
    setText($w, IDS.rangeBadge, h.rangeTitle);
    setText($w, IDS.conditionBadge, h.conditionText);
    setText($w, IDS.statusBadge, h.statusText);

    // Price. Sold: no price at all. Hidden price: "Price on application", no number.
    const soldNotice = el(IDS.soldNotice, true);
    if (h.isSold) {
        if (soldNotice) {
            show($w, IDS.priceBox, false);
            soldNotice.expand();
            soldNotice.show();
        } else {
            // No sold notice in the design yet: use the price box to say it's sold.
            setText($w, IDS.priceLabel, 'Status');
            setText($w, IDS.price, 'This home has been sold');
        }
    } else {
        if (soldNotice) soldNotice.collapse();
        show($w, IDS.priceBox, true);
        setText($w, IDS.priceLabel, h.priceLabel);
        setText($w, IDS.price, h.wasPriceText ? h.priceText + '  (' + h.wasPriceText + ')' : h.priceText);
    }
    const reservedNotice = el(IDS.reservedNotice, true);
    if (reservedNotice) {
        if (h.isReserved) { reservedNotice.expand(); reservedNotice.show(); } else reservedNotice.collapse();
    }

    // Specs
    setText($w, IDS.beds, h.bedrooms);
    setText($w, IDS.sleeps, h.sleeps);
    setText($w, IDS.size, h.dimensions);
    setText($w, IDS.year, h.year);
    setText($w, IDS.make, h.manufacturer);
    setText($w, IDS.conditionSpec, h.conditionText);
    setText($w, IDS.stockRef, h.stockReference ? 'Stock reference ' + h.stockReference : '');
    setLinkOrText(IDS.moreInRange, h.rangeUrl, 'More in ' + h.rangeTitle);
}

function fillBody(h) {
    // Gallery: all photos, or just the main image when the gallery field is empty.
    const gallery = el(IDS.gallery);
    if (gallery) gallery.items = h.gallery;

    // Breadcrumb: Home > Homes for sale > {Range} > {Title}
    const crumbs = el(IDS.breadcrumbs);
    if (crumbs) {
        // Every item has the same shape (label, link, isCurrent) so the editor's
        // type checker accepts the array.
        const items = [
            { label: 'Home', link: '/', isCurrent: false },
            { label: 'Homes for sale', link: '/homes-for-sale', isCurrent: false }
        ];
        if (h.rangeTitle) items.push({ label: h.rangeTitle, link: h.rangeUrl || '/homes-for-sale', isCurrent: false });
        items.push({ label: h.title, link: '/homes/' + h.slug, isCurrent: true });
        crumbs.items = items;
    }

    // Description (rich text from the CMS). Hidden when empty.
    if (h.descriptionHtml) {
        const desc = el(IDS.description);
        if (desc) desc.html = h.descriptionHtml;
        show($w, IDS.descriptionBox, true);
    } else {
        show($w, IDS.descriptionBox, false);
    }

    // Key features. Hidden when empty.
    show($w, IDS.featuresBox, h.keyFeatures.length > 0);
    const rep = el(IDS.featuresRepeater);
    if (rep) {
        rep.onItemReady(($item, item) => setText($item, IDS.featureText, item.text));
        rep.data = h.keyFeatures.map((text, i) => ({ _id: 'f' + i, text }));
    }
}

function fillSimilar(h, similar) {
    show($w, IDS.similarSection, similar.length > 0);
    if (!similar.length) return;

    setText($w, IDS.similarEyebrow, h.isSold ? 'Still available' : 'You might also like');
    setText($w, IDS.similarHeading, h.isSold ? 'Similar homes you can still buy' : 'Similar homes');
    if (h.rangeTitle) setLinkOrText(IDS.viewRangeBtn, h.rangeUrl, 'View the ' + h.rangeTitle);

    const rep = el(IDS.similarRepeater);
    if (!rep) return;
    rep.onItemReady(($item, card) => {
        setImage($item, IDS.simImage, card.mainImage, card.imageAlt);
        setText($item, IDS.simRange, card.rangeTitle);
        setText($item, IDS.simTitle, card.title);
        setText($item, IDS.simBeds, card.bedroomsText);
        setText($item, IDS.simSleeps, card.sleepsText);
        setText($item, IDS.simSize, card.dimensionsText);
        setText($item, IDS.simYear, card.yearText);
        setText($item, IDS.simPrice, card.priceText);
        setLink($item, IDS.simViewBtn, card.url);
        onClickGo($item, IDS.simItemBox, () => wixLocationFrontend.to(card.url));
    });
    rep.data = similar;
}

function fillEnquiry(h) {
    if (h.isSold) {
        // Sold: general enquiry wording, no details of this home.
        setText($w, IDS.enquiryEyebrow, 'Speak to the sales team');
        setText($w, IDS.enquiryLead, 'Looking for something similar?');
        setText($w, IDS.formHeading, 'Looking for something similar?');
        setText($w, IDS.formIntro, 'Tell us what you liked about the ' + h.title + ' and the team will suggest homes that match.');
        show($w, IDS.miniCard, false);
        show($w, IDS.enquiringAbout, false);
        return;
    }

    setText($w, IDS.enquiryEyebrow, 'Interested in this home?');
    setText($w, IDS.enquiryLead, 'Ask about the ' + h.title);

    // Small summary card
    show($w, IDS.miniCard, true);
    setText($w, IDS.miniTitle, h.title);
    setText($w, IDS.miniMeta, [h.rangeTitle, h.bedrooms ? h.bedrooms + ' bedrooms' : '', h.stockReference].filter(Boolean).join(', '));
    setText($w, IDS.miniPrice, h.priceText);
    setImage($w, IDS.miniImage, h.mainImage, h.title);

    // "You are enquiring about" strip above the form
    show($w, IDS.enquiringAbout, true);
    setText($w, IDS.enquiringAboutText, 'You are enquiring about: ' + h.title + (h.stockReference ? ' (' + h.stockReference + ')' : ''));
    setImage($w, IDS.enquiringAboutImage, h.mainImage, h.title);
}