// "Buying from further afield?" section on Homes for sale (#section18).
// One card per item in the Locations collection, nearest first. Each card opens
// the location dynamic page /holiday-homes-for-sale-near/{slug}.
// A location added to the CMS later shows up here automatically.
import wixLocationFrontend from 'wix-location-frontend';
import { getLocationCards } from 'backend/locations.web';
import { setText, setImage, setLink, onClickGo, show } from 'public/hb-ui.js';

export const LOCATION_CARD_IDS = {
    section: '#section18',       // hidden if there are no locations
    repeater: '#repeater17',
    itemBox: '#box155',          // whole card (click opens the location page)
    image: '#imageX14',
    from: '#text123',            // "Buying from"
    name: '#text122',            // "Great Yarmouth"
    intro: '#text125',           // introduction
    button: '#button20',         // "Find out more"
    // Optional: add a text in the card with this ID to show "About 30 minutes"
    driveTime: '#locDriveTime'
};

export async function initLocationCards($w, idOverrides = {}) {
    const ids = Object.assign({}, LOCATION_CARD_IDS, idOverrides);

    let rep = null;
    try {
        const e = $w(ids.repeater);
        if (e && e.id) rep = e;
    } catch (err) { /* not on the page */ }
    if (!rep) {
        console.warn('[Locations] Repeater not on the page:', ids.repeater);
        return;
    }

    rep.onItemReady(($item, loc) => {
        setImage($item, ids.image, loc.image, 'Buying a holiday home from ' + loc.name);
        setText($item, ids.from, 'Buying from');
        setText($item, ids.name, loc.name);
        setText($item, ids.intro, loc.introduction);
        setText($item, ids.driveTime, loc.driveTime);
        setLink($item, ids.button, loc.url, 'Find out more');
        onClickGo($item, ids.itemBox, () => wixLocationFrontend.to(loc.url));
    });

    let items = [];
    try {
        items = await getLocationCards();
    } catch (err) {
        console.error('[Locations] getLocationCards failed', err);
    }
    rep.data = items;
    show($w, ids.section, items.length > 0);
}