// News page: blog posts from Wix Blog in #repeater1, newest first.
// Element IDs are the ones in the editor's Layers panel.
import wixLocationFrontend from 'wix-location-frontend';
import { getNewsPosts } from 'backend/news.web';
import { setText, setImage, setLink, onClickGo, show } from 'public/hb-ui.js';

const IDS = {
    section: '#section6',      // hidden while there are no posts
    repeater: '#repeater1',
    itemBox: '#box20',         // whole card (click opens the post)
    image: '#imageX2',         // cover image
    category: '#text11',       // "Lodge of the Month"
    date: '#text10',           // "13 March 2026"
    title: '#text13',
    excerpt: '#text12',
    readMore: '#button4'       // "Read more"
};

$w.onReady(async function () {
    let rep = null;
    try {
        const e = $w(IDS.repeater);
        if (e && e.id) rep = e;
    } catch (err) { /* not on the page */ }
    if (!rep) return;

    rep.onItemReady(($item, post) => {
        setImage($item, IDS.image, post.image, post.title);
        setText($item, IDS.category, post.category);
        setText($item, IDS.date, post.dateText);
        setText($item, IDS.title, post.title);
        setText($item, IDS.excerpt, post.excerpt);
        setLink($item, IDS.readMore, post.url, 'Read more');
        if (post.url) onClickGo($item, IDS.itemBox, () => wixLocationFrontend.to(post.url));
    });

    let posts = [];
    try {
        posts = await getNewsPosts(100);
    } catch (err) {
        console.error('[News] getNewsPosts failed', err);
    }
    rep.data = posts;
    show($w, IDS.section, posts.length > 0);
});