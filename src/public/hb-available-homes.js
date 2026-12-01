// Fills a repeater with available homes (3 by default).
// Call from any page's onReady: initAvailableHomes($w)
// IDs are the ones in the Layers panel (section4 > box20 > repeater1).
import wixLocationFrontend from 'wix-location-frontend';
import { getAvailableHomes } from 'backend/availableHomes.web';
import { setText, setImage, setLink, onClickGo, show } from 'public/hb-ui.js';

export const AVAILABLE_IDS = {
    section: '#section4',     // hidden when no homes are available
    repeater: '#repeater1',
    itemBox: '#box16',        // whole card (click opens the home)
    image: '#imageX1',
    range: '#text6',          // "Single Lodge Range"
    title: '#text5',          // "Victory Lakewood"
    beds: '#text4',           // "2 bedrooms"
    sleeps: '#text3',         // "Sleeps 6"
    size: '#text2',           // "38 x 13 ft"
    year: '#text1',           // "2026"
    price: '#text7',          // "£104,995"
    viewBtn: '#button5'       // "View home"
};

export async function initAvailableHomes($w, limit = 3, idOverrides = {}) {
    const ids = Object.assign({}, AVAILABLE_IDS, idOverrides);

    let rep = null;
    try {
        const e = $w(ids.repeater);
        if (e && e.id) rep = e;
    } catch (err) { /* not on the page */ }
    if (!rep) {
        console.warn('[AvailableHomes] Repeater not on the page:', ids.repeater);
        return;
    }

    rep.onItemReady(($item, home) => {
        setImage($item, ids.image, home.mainImage, home.imageAlt);
        setText($item, ids.range, home.rangeTitle);
        setText($item, ids.title, home.title);
        setText($item, ids.beds, home.bedroomsText);
        setText($item, ids.sleeps, home.sleepsText);
        setText($item, ids.size, home.dimensionsText);
        setText($item, ids.year, home.yearText);
        setText($item, ids.price, home.priceText);
        setLink($item, ids.viewBtn, home.url);
        onClickGo($item, ids.itemBox, () => wixLocationFrontend.to(home.url));
    });

    let res;
    try {
        res = await getAvailableHomes(limit);
    } catch (err) {
        console.error('[AvailableHomes] getAvailableHomes failed', err);
        return;
    }

    const items = (res && res.items) || [];
    rep.data = items;
    show($w, ids.section, items.length > 0);
}