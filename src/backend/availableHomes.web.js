// Available homes for small "homes for sale" repeaters (3 cards by default).
// Only homes with status "Available" that are published. Featured homes come
// first, then the newest. Everything goes through toHomeCard, so a hidden
// price never reaches the browser.
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { COLLECTIONS } from 'public/hb-config.js';
import { toHomeCard } from 'public/hb-format.js';

export const getAvailableHomes = webMethod(Permissions.Anyone, async (limit = 3) => {
    const n = Math.min(Math.max(parseInt(limit, 10) || 3, 1), 12);
    const res = await wixData.query(COLLECTIONS.homes)
        .eq('published', true)
        .eq('status', 'Available')
        .include('range')
        .descending('featured')
        .descending('dateAdded')
        .limit(n)
        .find();
    return { items: res.items.map(toHomeCard), total: res.totalCount };
});