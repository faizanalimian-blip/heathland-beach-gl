// Page code for Thank You Brochure, Thank You Call Back, Thank You Enquiry
// and Viewing Requested. The same code goes on all four pages: each has the
// "Have a look at what is available" section with #repeater1.
import { initAvailableHomes } from 'public/hb-available-homes.js';

$w.onReady(function () {
    initAvailableHomes($w);
});