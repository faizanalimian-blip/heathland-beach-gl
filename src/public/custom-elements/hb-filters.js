// Filter bar for the listing pages (tag name: hb-filters).
// It shows the filters and sends the visitor's choice to page code; it holds no data.
//
// Page code -> element:  setAttribute('state', JSON)  options, current values, result count
// Element -> page code:  'filters-change' event       detail: { data: { range, price, beds, condition, sort } }
//
// The element sends nothing until it has received its first 'state', so the page
// code's on() handler is always registered before the first event.

const CSS = `
:host { display: block; font-family: inherit; color: #2C2A25; --sea-900:#0B3A52; --sea-800:#0E4560; --sea-700:#0077A8; --sea-100:#D3ECF8; --sea-50:#EAF6FC; --sun:#FBC234; --line:#E3DACB; --line-strong:#8C8579; --ink-2:#5E594F; }
* { box-sizing: border-box; }
.wrap { font-family: inherit; }
.filters { background:#fff; border:1px solid var(--line); border-radius:20px; box-shadow:0 1px 2px rgba(11,58,82,.06),0 2px 10px rgba(11,58,82,.05); padding:18px 20px; }
.grid { display:grid; gap:14px; grid-template-columns:repeat(var(--cols,5),minmax(0,1fr)) auto; align-items:end; }
.field label { display:block; margin:0 0 6px; font-weight:600; font-size:16px; line-height:1.35; }
.field select { width:100%; min-height:50px; padding:10px 40px 10px 14px; font:inherit; font-size:16px; color:#2C2A25; background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%230E4560' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 12px center / 20px; border:1.5px solid var(--line-strong); border-radius:10px; -webkit-appearance:none; appearance:none; cursor:pointer; }
.field select:hover { border-color:var(--sea-800); }
.field select:focus { outline:none; border-color:var(--sea-700); box-shadow:0 0 0 4px rgba(0,119,168,.22); }
.reset { min-height:50px; padding:0 6px; background:none; border:0; color:var(--sea-700); font:inherit; font-weight:600; font-size:16px; text-decoration:underline; cursor:pointer; white-space:nowrap; }
.reset:hover { color:var(--sea-900); }
.reset[hidden] { display:none; }
.summary { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px 20px; margin:28px 0 0; }
.count { margin:0; font-size:18px; font-weight:600; }
.count strong { font-size:24px; color:var(--sea-800); }
.chips { display:flex; flex-wrap:wrap; gap:8px; }
.chip { display:inline-flex; align-items:center; gap:6px; min-height:36px; padding:0 8px 0 12px; border-radius:999px; background:var(--sea-50); border:1px solid var(--sea-100); color:var(--sea-800); font:inherit; font-size:16px; font-weight:600; cursor:pointer; }
.chip:hover { background:var(--sea-100); }
.chip svg { width:16px; height:16px; }
.trigger { display:none; }
.sheet-head, .sheet-foot { display:none; }
.btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:48px; padding:0 18px; border-radius:10px; font:inherit; font-size:16px; font-weight:600; cursor:pointer; text-decoration:none; border:1.5px solid var(--sea-800); }
.btn svg { width:20px; height:20px; }
.btn--primary { background:var(--sun); border-color:var(--sun); color:#2C2A25; }
.btn--secondary { background:var(--sea-800); color:#fff; }
.btn--outline { background:#fff; color:var(--sea-800); }
.badge { display:inline-grid; place-items:center; min-width:24px; height:24px; padding:0 6px; border-radius:12px; background:var(--sun); color:#2C2A25; font-size:13px; font-weight:700; }
.badge[hidden] { display:none; }
.empty { margin-top:28px; text-align:center; padding:48px 24px; background:#fff; border:1.5px dashed var(--line-strong); border-radius:20px; }
.empty[hidden] { display:none; }
.empty__icon { width:72px; height:72px; margin:0 auto 18px; border-radius:50%; display:grid; place-items:center; background:var(--sea-50); color:var(--sea-700); }
.empty__icon svg { width:34px; height:34px; }
.empty h3 { margin:0 0 10px; font-size:26px; line-height:1.2; }
.empty p { margin:0 auto; max-width:52ch; color:var(--ink-2); font-size:16px; line-height:1.6; }
.empty p a { color:var(--sea-700); font-weight:600; }
.empty .actions { display:flex; flex-wrap:wrap; gap:12px; justify-content:center; margin-top:24px; }
.loading { opacity:.6; }
.sr { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }
@media (max-width:1023px) {
  .trigger { display:flex; align-items:center; justify-content:space-between; gap:12px; }
  .trigger p { margin:0; font-weight:600; font-size:16px; }
  .filters { display:none; margin-top:14px; padding:0; }
  .filters.open { display:block; }
  .sheet-head { display:flex; align-items:center; justify-content:space-between; padding:16px 20px; border-bottom:1px solid var(--line); }
  .sheet-head h2 { margin:0; font-size:20px; }
  .icon-btn { width:44px; height:44px; display:grid; place-items:center; background:none; border:0; color:#2C2A25; cursor:pointer; }
  .icon-btn svg { width:22px; height:22px; }
  .grid { grid-template-columns:1fr; padding:20px; }
  .reset { justify-self:start; }
  .sheet-foot { display:block; padding:14px 20px; border-top:1px solid var(--line); }
  .sheet-foot .btn { width:100%; }
  .summary .count { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }
  .summary { margin-top:16px; }
}
`;

const ICONS = {
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>'
};

const FIELDS = [
    { key: 'range', label: 'Range', optionsKey: 'ranges', placeholder: 'All ranges' },
    { key: 'price', label: 'Price', optionsKey: 'priceBands', placeholder: 'Any price' },
    { key: 'beds', label: 'Bedrooms', optionsKey: 'bedrooms', placeholder: 'Any' },
    { key: 'condition', label: 'Condition', optionsKey: 'conditions', placeholder: 'Any condition' },
    { key: 'sort', label: 'Sort by', optionsKey: 'sorts', placeholder: null }
];

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

class HbFilters extends HTMLElement {
    static get observedAttributes() { return ['state']; }

    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.state = null;
        this.open = false;
        this.shadowRoot.addEventListener('change', (e) => this.onChange(e));
        this.shadowRoot.addEventListener('click', (e) => this.onClick(e));
        this.shadowRoot.addEventListener('submit', (e) => e.preventDefault());
    }

    connectedCallback() {
        if (!this.state) this.render();
    }

    attributeChangedCallback(name, oldValue, newValue) {
        if (name !== 'state' || !newValue) return;
        try {
            this.state = JSON.parse(newValue);
        } catch (e) {
            return;
        }
        this.render();
    }

    get values() {
        return Object.assign({ range: '', price: '', beds: '', condition: '', sort: 'price-asc' }, (this.state && this.state.values) || {});
    }

    send(values) {
        if (!this.state) return; // page code not ready yet
        this.state.values = values;
        this.state.loading = true;
        this.render();
        this.dispatchEvent(new CustomEvent('filters-change', { detail: { data: values } }));
    }

    onChange(e) {
        const key = e.target && e.target.name;
        if (!key) return;
        const values = this.values;
        values[key] = e.target.value;
        this.send(values);
    }

    onClick(e) {
        const t = e.target.closest('[data-action]');
        if (!t) return;
        const action = t.getAttribute('data-action');
        if (action === 'remove') {
            const values = this.values;
            values[t.getAttribute('data-key')] = '';
            this.send(values);
        } else if (action === 'clear') {
            const values = this.values;
            ['range', 'price', 'beds', 'condition'].forEach(k => { values[k] = ''; });
            this.send(values);
        } else if (action === 'toggle') {
            this.open = !this.open;
            this.render();
        } else if (action === 'close') {
            this.open = false;
            this.render();
        }
    }

    activeFilters() {
        const s = this.state;
        if (!s) return [];
        const v = this.values;
        const label = (list, val) => {
            const o = (list || []).find(x => x.value === val);
            return o ? o.label : val;
        };
        const out = [];
        if (v.range && !s.fixedRange) out.push({ key: 'range', label: label(s.options.ranges, v.range) });
        if (v.price) out.push({ key: 'price', label: label(s.options.priceBands, v.price) });
        if (v.beds) out.push({ key: 'beds', label: label(s.options.bedrooms, v.beds) });
        if (v.condition) out.push({ key: 'condition', label: label(s.options.conditions, v.condition) });
        return out;
    }

    render() {
        // Re-rendering replaces the markup, so remember which control had focus.
        const focused = this.shadowRoot.activeElement;
        const focusId = focused && focused.id;
        this.paint();
        if (focusId) {
            const again = this.shadowRoot.getElementById(focusId);
            if (again) again.focus();
        }
    }

    paint() {
        const s = this.state;
        if (!s) {
            this.shadowRoot.innerHTML = '<style>' + CSS + '</style><div class="wrap"><div class="filters" style="min-height:88px"></div></div>';
            return;
        }
        const v = this.values;
        const fixed = !!s.fixedRange;
        const hidden = Array.isArray(s.hidden) ? s.hidden : [];
        const fields = FIELDS.filter(f => !(fixed && f.key === 'range') && !hidden.includes(f.key));
        const active = this.activeFilters();
        const n = s.total || 0;
        const noun = n === 1 ? 'home' : 'homes';
        const inRange = fixed && s.fixedRange.label ? ' in ' + esc(s.fixedRange.label) : '';
        const countText = s.loading ? 'Updating…' : (s.error ? 'Sorry, the homes could not be loaded. Please refresh the page.' : '<strong>' + n + '</strong> ' + noun + ' available' + inRange);
        const site = s.site || {};

        const fieldHtml = fields.map(f => {
            const opts = (s.options && s.options[f.optionsKey]) || [];
            const optHtml = (f.placeholder ? '<option value="">' + esc(f.placeholder) + '</option>' : '') +
                opts.map(o => '<option value="' + esc(o.value) + '"' + (String(v[f.key]) === String(o.value) ? ' selected' : '') + '>' + esc(o.label) + '</option>').join('');
            return '<div class="field"><label for="f-' + f.key + '">' + f.label + '</label>' +
                '<select id="f-' + f.key + '" name="' + f.key + '">' + optHtml + '</select></div>';
        }).join('');

        const chips = active.map(a =>
            '<button type="button" class="chip" data-action="remove" data-key="' + a.key + '">' + esc(a.label) + ICONS.close + '<span class="sr"> (remove filter)</span></button>'
        ).join('');

        const showEmpty = !s.loading && !s.error && n === 0;

        this.shadowRoot.innerHTML = '<style>' + CSS + '</style>' +
            '<div class="wrap' + (s.loading ? ' loading' : '') + '">' +
                '<div class="trigger">' +
                    '<p>' + (s.loading ? 'Updating…' : n + ' ' + noun + ' available') + '</p>' +
                    '<button type="button" class="btn btn--secondary" data-action="toggle" aria-expanded="' + this.open + '" aria-controls="filters">' +
                        ICONS.filter + 'Filter and sort <span class="badge"' + (active.length ? '' : ' hidden') + '>' + active.length + '</span>' +
                    '</button>' +
                '</div>' +
                '<form class="filters' + (this.open ? ' open' : '') + '" id="filters" aria-label="Filter and sort homes" style="--cols:' + fields.length + '">' +
                    '<div class="sheet-head"><h2>Filter and sort</h2><button type="button" class="icon-btn" data-action="close">' + ICONS.close + '<span class="sr">Close filters</span></button></div>' +
                    '<div class="grid">' + fieldHtml +
                        '<button type="button" class="reset" data-action="clear"' + (active.length ? '' : ' hidden') + '>Clear filters</button>' +
                    '</div>' +
                    '<div class="sheet-foot"><button type="button" class="btn btn--primary" data-action="close">' + (n ? 'Show ' + n + ' ' + noun : 'No homes match') + '</button></div>' +
                '</form>' +
                '<div class="summary"><p class="count' + (s.hideCount ? ' sr' : '') + '" aria-live="polite">' + countText + '</p><div class="chips">' + chips + '</div></div>' +
                '<div class="empty"' + (showEmpty ? '' : ' hidden') + '>' +
                    '<div class="empty__icon">' + ICONS.search + '</div>' +
                    '<h3>No homes match those filters right now</h3>' +
                    '<p>Try removing a filter, or call the sales team on <a href="' + esc(site.phoneHref || '') + '">' + esc(site.phone || '') + '</a> and tell them what you are looking for.</p>' +
                    '<div class="actions">' +
                        '<button type="button" class="btn btn--outline" data-action="clear">Clear filters</button>' +
                        '<a class="btn btn--primary" href="' + esc(site.phoneHref || '') + '">' + ICONS.phone + 'Call ' + esc(site.phone || '') + '</a>' +
                    '</div>' +
                '</div>' +
            '</div>';
    }
}

if (!customElements.get('hb-filters')) {
    customElements.define('hb-filters', HbFilters);
}