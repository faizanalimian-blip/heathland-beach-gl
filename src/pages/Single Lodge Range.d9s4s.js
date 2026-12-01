// Single Lodge Range page: listing fixed to the Single Lodge Range.
// Same element IDs as Pre-Loved Homes, so no ID overrides are needed.
// Range and Condition filters are hidden (every home in this range is new).
import { initListing } from 'public/hb-listing.js';

$w.onReady(function () {
    initListing($w, { range: 'single-lodge-range', hide: ['condition'] });
});