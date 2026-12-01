// Holiday Home Range page: listing fixed to the Holiday Home Range.
// Range and Condition filters are hidden (every home in this range is new).
import { initListing } from 'public/hb-listing.js';

$w.onReady(function () {
    initListing($w, { range: 'holiday-home-range', hide: ['condition'] });
});