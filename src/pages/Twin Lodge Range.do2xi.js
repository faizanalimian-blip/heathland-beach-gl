// Twin Lodge Range page: listing fixed to the Twin Lodge Range.
// This page's layout differs from Pre-Loved Homes, so some IDs are overridden:
//   count        #text28  "1 home available in Twin Lodge Range"
//   viewBtn      #button6 "View home" inside each card (#button6 is not Load more here)
//   loadMore     none on this page
//   interestBox  #box48   "Not found the right home yet?" (shown when 1 or 2 homes match)
// Range and Condition filters are hidden (every home in this range is new).
import { initListing } from 'public/hb-listing.js';

$w.onReady(function () {
    initListing($w, { range: 'twin-lodge-range', hide: ['condition'] }, {
        count: '#text28',
        viewBtn: '#button6',
        loadMore: '#noLoadMore',
        interestBox: '#box48'
    });
});