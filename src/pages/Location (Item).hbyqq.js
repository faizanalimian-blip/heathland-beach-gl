// Location (Item) dynamic page: /holiday-homes-for-sale-near/{slug}
// Paste into the Location (Item) page's code panel.
//
// Reads which location was clicked from the URL, asks the backend for it and
// fills the page. The same template serves every location in the CMS.
// Element IDs are the ones in the editor's Layers panel.

import wixLocationFrontend from 'wix-location-frontend';
import { getLocationPage } from 'backend/locations.web';
import { setText, setImage, setLink, onClickGo, show } from 'public/hb-ui.js';

const HOMES_FOR_SALE_URL = '/homes-for-sale';

const IDS = {
    // ── Hero (section13) ──────────────────────────────────────────────
    heroSection: '#section13',      // background = location photo
    breadcrumbs: '#breadcrumbs1',
    heroEyebrow: '#text75',         // "Buying from Essex"
    headline: '#text74',            // H1
    chipsRepeater: '#repeater9',    // item 1: drive time, item 2: Kessingland, Suffolk
    chipText: '#text73',
    intro: '#text72',
    ticksRepeater: '#repeater8',    // item 4: "Homes from £X"
    tickText: '#text71',

    // ── Why owners choose Heathland Beach (section12) ─────────────────
    whyEyebrow: '#text67',
    whyHeading: '#text66',
    whyLead: '#text65',

    // ── Body sections from the CMS (sections 10, 9, 8) ───────────────
    story: [
        { section: '#section10', eyebrow: '#text56', heading: '#text55', body: '#text54' },
        { section: '#section9', heading: '#text53', body: '#text52' },
        { section: '#section8', heading: '#text51', body: '#text50' }
    ],

    // ── A few of the homes for sale today (section7) ─────────────────
    homesSection: '#section7',
    homesRepeater: '#repeater5',
    allHomesBtn: '#button5',
    home: {
        itemBox: '#box53',
        image: '#imageX4',
        range: '#text45',
        title: '#text44',
        beds: '#text43',
        sleeps: '#text42',
        size: '#text41',
        year: '#text40',
        price: '#text46',
        viewBtn: '#button4'
    },

    // ── FAQ (section5) ────────────────────────────────────────────────
    faqSection: '#section5',
    faqHeading: '#text30',          // "Buying from Essex: your questions answered"
    faqAccordion: '#accordion1',    // editor accordion: its titles can't be changed by code
    // FAQ repeater (replaces #accordion1): one item per question in LocationFaqs
    faqRepeater: '#repeater18',
    faqHeader: '#text115',          // click the question to open/close its answer
    faqQuestion: '#text115',        // H2: the question
    faqAnswer: '#text116',          // the answer (collapsed until opened)

    // ── Visit band (section4) ─────────────────────────────────────────
    visitLead: '#text19',           // "... It is about 90 minutes from Essex."
    othersRepeater: '#repeater2',   // "Buying from somewhere else?" pills
    otherItemBox: '#box8',
    otherText: '#text17',
    othersLabel: '#text18'
};

/** @returns {any} */
function el(id) {
    try {
        const e = $w(id);
        if (e && e.id) return e;
    } catch (err) { /* not on the page */ }
    return null;
}

function lowerFirst(s) {
    return s ? s.charAt(0).toLowerCase() + s.slice(1) : '';
}

function slugFromUrl() {
    const path = wixLocationFrontend.path || [];
    return path.length ? decodeURIComponent(path[path.length - 1]) : '';
}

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

$w.onReady(async function () {
    let res;
    try {
        res = await getLocationPage(slugFromUrl());
        if (!res || !res.found) {
            const dsSlug = await slugFromDataset();
            if (dsSlug) res = await getLocationPage(dsSlug);
        }
    } catch (err) {
        console.error('[Location] getLocationPage failed', err);
        return;
    }

    if (!res || !res.found) {
        wixLocationFrontend.to('/404');
        return;
    }

    const loc = res.location;
    fillHero(loc, res.lowestPriceText);
    fillWhy(loc);
    fillStory(loc);
    fillHomes(res.homes || [], res.totalListed || 0);
    fillFaq(loc);
    fillVisit(loc, res.others || []);
});

function fillHero(loc, lowestPriceText) {
    // Location photo as the hero background
    const hero = el(IDS.heroSection);
    if (hero && loc.image) {
        try { hero.background.src = loc.image; } catch (err) { /* keep the editor image */ }
    }

    const crumbs = el(IDS.breadcrumbs);
    if (crumbs) {
        crumbs.items = [
            { label: 'Home', link: '/', isCurrent: false },
            { label: 'Homes for sale', link: HOMES_FOR_SALE_URL, isCurrent: false },
            { label: 'Buying from ' + loc.name, link: loc.url, isCurrent: true }
        ];
    }

    setText($w, IDS.heroEyebrow, 'Buying from ' + loc.name);
    setText($w, IDS.headline, loc.headline);
    setText($w, IDS.intro, loc.introduction);

    // First chip: "About 90 minutes from Essex" (second chip stays "Kessingland, Suffolk")
    const chips = el(IDS.chipsRepeater);
    if (chips && loc.driveTime) {
        chips.forEachItem(($item, data, index) => {
            if (index === 0) setText($item, IDS.chipText, loc.driveTime + ' from ' + loc.name);
        });
    }

    // Fourth tick: "Homes from £30,000" (live lowest price)
    const ticks = el(IDS.ticksRepeater);
    if (ticks) {
        ticks.forEachItem(($item, data, index) => {
            if (index === 3) setText($item, IDS.tickText, lowestPriceText ? 'Homes from ' + lowestPriceText : 'Homes for every budget');
        });
    }
}

function fillWhy(loc) {
    setText($w, IDS.whyEyebrow, 'Why Heathland Beach');
    setText($w, IDS.whyHeading, 'Why owners from ' + loc.name + ' choose Heathland Beach');
    setText($w, IDS.whyLead, 'An owners-only park on the Suffolk coast, open all year, with the beach a short stroll from your door.');
}

function fillStory(loc) {
    const sections = loc.sections || [];
    IDS.story.forEach((ids, i) => {
        const s = sections[i];
        show($w, ids.section, !!s);
        if (!s) return;
        if (ids.eyebrow) setText($w, ids.eyebrow, 'Buying from ' + loc.name);
        setText($w, ids.heading, s.heading);
        setText($w, ids.body, s.body);
    });
}

function fillHomes(homes, totalListed) {
    show($w, IDS.homesSection, homes.length > 0);
    if (!homes.length) return;

    if (totalListed) setLink($w, IDS.allHomesBtn, HOMES_FOR_SALE_URL, 'View all ' + totalListed + ' homes');

    const rep = el(IDS.homesRepeater);
    if (!rep) return;
    const c = IDS.home;
    rep.onItemReady(($item, card) => {
        setImage($item, c.image, card.mainImage, card.imageAlt);
        setText($item, c.range, card.rangeTitle);
        setText($item, c.title, card.title);
        setText($item, c.beds, card.bedroomsText);
        setText($item, c.sleeps, card.sleepsText);
        setText($item, c.size, card.dimensionsText);
        setText($item, c.year, card.yearText);
        setText($item, c.price, card.priceText);
        setLink($item, c.viewBtn, card.url);
        onClickGo($item, c.itemBox, () => wixLocationFrontend.to(card.url));
    });
    rep.data = homes;
}

function fillFaq(loc) {
    const faqs = loc.faqs || [];
    setText($w, IDS.faqHeading, 'Buying from ' + loc.name + ': your questions answered');

    const rep = el(IDS.faqRepeater);
    if (!rep) {
        // The editor accordion keeps its typed-in (Essex) questions on every
        // location, so hide the FAQ until the repeater accordion is in place.
        show($w, IDS.faqSection, false);
        return;
    }
    show($w, IDS.faqAccordion, false);
    show($w, IDS.faqSection, faqs.length > 0);
    if (!faqs.length) return;

    rep.onItemReady(($item, faq, index) => {
        setText($item, IDS.faqQuestion, faq.question);
        setText($item, IDS.faqAnswer, faq.answer);
        const answer = $item(IDS.faqAnswer);
        const setOpen = (open) => { if (open) answer.expand(); else answer.collapse(); };
        setOpen(index === 0); // first answer open, like the prototype
        try {
            $item(IDS.faqHeader).onClick(() => setOpen(answer.collapsed));
        } catch (err) {
            $item(IDS.faqQuestion).onClick(() => setOpen(answer.collapsed));
        }
    });
    rep.data = faqs.map((f, i) => Object.assign({ index: i }, f));
}

function fillVisit(loc, others) {
    if (loc.driveTime) {
        setText($w, IDS.visitLead, 'Walk the park, step inside the homes and meet the sales team. Viewings run 7 days a week, with no obligation. It is ' + lowerFirst(loc.driveTime) + ' from ' + loc.name + '.');
    }

    // "Buying from somewhere else?" pills: the other locations
    show($w, IDS.othersLabel, others.length > 0);
    show($w, IDS.othersRepeater, others.length > 0);
    const rep = el(IDS.othersRepeater);
    if (!rep || !others.length) return;
    rep.onItemReady(($item, other) => {
        setText($item, IDS.otherText, other.name + (other.driveTime ? ', ' + lowerFirst(other.driveTime) : ''));
        onClickGo($item, IDS.otherItemBox, () => wixLocationFrontend.to(other.url));
    });
    rep.data = others;
}