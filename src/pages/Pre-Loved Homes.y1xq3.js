// Pre-Loved Homes page: listing fixed to the Pre-Loved Homes range.
// Range and Condition filters are hidden (every home here is pre-loved).
import { initListing } from 'public/hb-listing.js';

$w.onReady(function () {
    initListing($w, { range: 'pre-loved-homes', hide: ['condition'] });
});