// Blog posts for the News page (Wix Blog, collection "Blog/Posts").
// Newest first. Returns only what the cards need.
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { COLLECTIONS } from 'public/hb-config.js';
import { formatDate } from 'public/hb-format.js';

export const getNewsPosts = webMethod(Permissions.Anyone, async (limit = 100) => {
    const n = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 100);
    const base = () => wixData.query(COLLECTIONS.blogPosts).descending('publishedDate').limit(n);
    let items = [];
    try {
        items = (await base().include('mainCategory').find()).items;
    } catch (e) {
        try {
            items = (await base().find()).items;
        } catch (err) {
            console.error('[News] Blog posts could not be read', err);
            return [];
        }
    }
    return items.map(p => ({
        _id: p._id,
        title: p.title || '',
        excerpt: p.excerpt || '',
        image: p.coverImage || '',
        dateText: p.publishedDate ? formatDate(p.publishedDate) : '',
        category: p.mainCategory && typeof p.mainCategory === 'object' ? (p.mainCategory.label || '') : '',
        url: p.postPageUrl || p.postPageURL || (p.slug ? '/post/' + p.slug : '')
    }));
});