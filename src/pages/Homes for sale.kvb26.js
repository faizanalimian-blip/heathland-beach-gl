// Homes for sale page (/homes-for-sale)
// 1. The listing: filters, 9 homes per page, Load more.
// 2. "Buying from further afield?" location cards (#section18).
//
// This page's listing elements have their own IDs (homesRepeater, homeTitle...),
// different from the range pages, so they are passed in here. Without this the
// code used the range-page IDs (#repeater3, #text21-24), which on this page are
// the hero's range buttons and heading.
import { initListing } from 'public/hb-listing.js';
import { initLocationCards } from 'public/hb-locations.js';

const HOMES_PAGE_IDS = {
    filters: '#homesFilters',
    count: '#noCount',            // no count text on this page (#text24 here is the hero eyebrow)
    repeater: '#homesRepeater',
    loadMore: '#loadMoreBtn',
    loadMoreText: '#loadMoreText',
    itemBox: '#homeItemBox',
    image: '#homeImage',
    range: '#homeRange',
    title: '#homeTitle',
    beds: '#homeBeds',
    sleeps: '#homeSleeps',
    size: '#homeSize',
    year: '#homeYear',
    price: '#homePrice',
    viewBtn: '#homeViewBtn'
};

$w.onReady(function () {
    initListing($w, {}, HOMES_PAGE_IDS);
    initLocationCards($w);
});