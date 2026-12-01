// Cliff Tops page: listing fixed to the Cliff Tops range.
// This page's layout differs from Pre-Loved Homes, so some IDs are overridden:
//   count        none on this page (the filter element shows the count)
//   viewBtn      #button6 "View home" inside each card (#button6 is not Load more here)
//   loadMore     none on this page
//   interestBox  none: "Register your interest in Cliff Tops" (#box48) always stays visible
// Range and Condition filters are hidden (every home in this range is new).
import { initListing } from 'public/hb-listing.js';

$w.onReady(function () {
    initListing($w, { range: 'cliff-tops', hide: ['condition'] }, {
        count: '#noCount',
        viewBtn: '#button6',
        loadMore: '#noLoadMore',
        interestBox: '#noInterestBox'
    });
});