// Hexxy Living Operated Screen Cinema Engine
// Plays realistic 9-11s animated walkthroughs of each dealership role's real Hexxy screen
// being operated: smooth cursor path, click ripples, smart camera zoom/pan, live state flips,
// real screen transitions, step captions, Play/Pause/Replay, and Continue Tour handoff.

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const CRM_MOCKUP_HTML = `
<div class="hx-app" aria-hidden="true">
  <aside class="hx-side">
    <div class="hx-brand"><span class="hx-hex"></span><strong>Hexxy</strong></div>
    <div class="hx-nav-grp"><span>Personal</span><div class="hx-nav-i">Inbox</div></div>
    <div class="hx-nav-grp"><span>DPT</span>
      <div class="hx-nav-i">My</div>
      <div class="hx-nav-i">Inventory</div>
      <div class="hx-nav-i">Sales</div>
      <div class="hx-nav-i">Recon</div>
      <div class="hx-nav-i">Fixed Ops</div>
      <div class="hx-nav-i">Reports</div>
    </div>
    <div class="hx-nav-grp"><span>Dealership</span>
      <div class="hx-nav-i">Leads</div>
      <div class="hx-nav-i is-active">Campaigns</div>
    </div>
  </aside>
  <div class="hx-main">
    <div class="hx-topbar">
      <div class="hx-crumb">DPT <span>/</span> <strong>Campaigns</strong></div>
      <div class="hx-top-right"><span class="hx-pill-live">DMS synced 2m ago</span></div>
    </div>
    <div class="hx-body">
      <div class="hx-head-row">
        <div>
          <div class="hx-h">Active Equity &amp; Retention Audiences</div>
          <div class="hx-sub">Matched against live lot inventory. Your managers approve every batch before BDC sends.</div>
        </div>
        <button type="button" class="hx-btn-yolk" data-crm-approve>Approve batch (18)</button>
      </div>
      <div class="hx-seg-grid">
        <div class="hx-seg is-selected" data-crm-seg="lease">
          <div class="hx-seg-top"><strong>18 customers</strong><span class="hx-badge-yolk" data-crm-status>Pending review</span></div>
          <div class="hx-seg-title">Lease maturities (90 days)</div>
          <div class="hx-seg-meta">Positive equity matched to in-stock 2026 builds</div>
        </div>
        <div class="hx-seg">
          <div class="hx-seg-top"><strong>11 customers</strong><span class="hx-badge-muted">Service today</span></div>
          <div class="hx-seg-title">In the bay with trade equity</div>
          <div class="hx-seg-meta">2019 to 2022 models on hoist today</div>
        </div>
        <div class="hx-seg">
          <div class="hx-seg-top"><strong>24 customers</strong><span class="hx-badge-muted">Fresh arrivals</span></div>
          <div class="hx-seg-title">Quiet leads matching new lot units</div>
          <div class="hx-seg-meta">Inquired in last 45 days, unit arrived this week</div>
        </div>
      </div>
      <div class="hx-detail-split">
        <div class="hx-list-card">
          <div class="hx-card-h">Matched customers (Lease maturities)</div>
          <div class="hx-row is-focus" data-crm-row>
            <div><strong>Mark Hennigar</strong><span>2023 Mazda CX-50 · 64d left</span></div>
            <div class="hx-row-r"><span class="hx-green">+$3,400 equity</span><small>Match: Stock N2511</small></div>
          </div>
          <div class="hx-row">
            <div><strong>Claire Beaudoin</strong><span>2023 Mazda CX-5 GS · 71d left</span></div>
            <div class="hx-row-r"><span class="hx-green">+$2,850 equity</span><small>Match: Stock K2417</small></div>
          </div>
          <div class="hx-row">
            <div><strong>Trevor MacLeod</strong><span>2023 Toyota RAV4 · 82d left</span></div>
            <div class="hx-row-r"><span class="hx-green">+$4,100 equity</span><small>Match: Stock N2519</small></div>
          </div>
        </div>
        <div class="hx-draft-card" data-crm-draft>
          <div class="hx-card-h"><span>Individual drafted note (1 of 18)</span><small>you send it</small></div>
          <div class="hx-draft-to">To: Mark Hennigar · matched to 2026 CX-50 GT (Stock N2511)</div>
          <div class="hx-draft-copy">
            Hi Mark, your 2023 CX-50 lease matures in 64 days and current values put you roughly $3,400 ahead. A 2026 CX-50 GT in your trim just landed on the lot (Stock N2511). Want me to hold the numbers for your next visit?
          </div>
          <div class="hx-draft-foot">
            <span class="hx-tag">Source: DMS lease + lot stock</span>
            <span class="hx-tag" data-crm-queue-tag>Waiting for GM approval</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
`;

const GM_GROUP_HTML = `
<div class="hx-app hx-gm-app" aria-hidden="true">
  <aside class="hx-side">
    <div class="hx-brand"><span class="hx-hex"></span><strong>Hexxy</strong></div>
    <div class="hx-nav-grp"><span>Executive</span>
      <div class="hx-nav-i is-active">Group Pulse</div>
      <div class="hx-nav-i">Daily DOC</div>
      <div class="hx-nav-i">Gross &amp; PVR</div>
    </div>
    <div class="hx-nav-grp"><span>Rooftops (4)</span>
      <div class="hx-nav-i">Kestrel Bay Mazda</div>
      <div class="hx-nav-i">Harbourview Honda</div>
      <div class="hx-nav-i">Northshore Toyota</div>
      <div class="hx-nav-i">Westside Kia</div>
    </div>
    <div class="hx-nav-grp"><span>Operations</span>
      <div class="hx-nav-i">Fixed Ops</div>
      <div class="hx-nav-i">Inventory Turn</div>
    </div>
  </aside>
  <div class="hx-main">
    <div class="hx-topbar">
      <div class="hx-crumb">Executive <span>/</span> <strong>Group Sales &amp; Ops Comparison (MTD)</strong></div>
      <div class="hx-top-right"><span class="hx-pill-live">4 rooftops synced · 08:55</span></div>
    </div>
    <div class="hx-body">
      <div class="hx-head-row">
        <div>
          <div class="hx-h">Atlantic Auto Group · Store-by-Store Performance</div>
          <div class="hx-sub">Live MTD units, total front/back gross, fixed-ops absorption, and used turn across all rooftops.</div>
        </div>
        <button type="button" class="hx-btn-yolk" data-gm-export>Share morning brief</button>
      </div>

      <div class="hx-gm-kpis" data-gm-kpis>
        <div class="hx-gm-kpi"><span>Group MTD Units</span><strong>184 / 210</strong><small>88% pace (+6% vs LM)</small></div>
        <div class="hx-gm-kpi"><span>Total Gross &amp; PVR</span><strong>$748.4K</strong><small>$4,067 avg PVR</small></div>
        <div class="hx-gm-kpi"><span>Fixed-Ops Absorption</span><strong>86.4%</strong><small>+3.1 pts vs goal</small></div>
        <div class="hx-gm-kpi"><span>Used Days-to-Turn</span><strong>38 days</strong><small class="is-warn">1 store &gt; 45d watch</small></div>
      </div>

      <div class="hx-gm-grid">
        <div class="hx-list-card" data-gm-compare>
          <div class="hx-card-h"><span>Rooftop Sales &amp; Gross Comparison</span><small>MTD vs Target</small></div>
          <div class="hx-gm-table">
            <div class="hx-gm-tr is-head">
              <div>Rooftop</div><div class="hx-gm-num">Units Pace</div><div class="hx-gm-num">Gross / PVR</div><div class="hx-gm-num">Absorb.</div><div class="hx-gm-num">Turn</div>
            </div>
            <div class="hx-gm-tr">
              <div class="hx-gm-store"><strong>Kestrel Bay Mazda</strong><small>Flagship · 32 new / 26 used</small><div class="hx-gm-bar-track"><div class="hx-gm-bar-fill" style="width:94%"></div></div></div>
              <div class="hx-gm-num"><strong>58 / 62</strong><small class="is-up">94% pace</small></div>
              <div class="hx-gm-num"><strong>$254.2K</strong><small class="is-up">$4,383 PVR</small></div>
              <div class="hx-gm-num"><strong class="is-up">91%</strong><small>118 ROs</small></div>
              <div class="hx-gm-num"><strong>31d</strong><small class="is-up">On target</small></div>
            </div>
            <div class="hx-gm-tr">
              <div class="hx-gm-store"><strong>Harbourview Honda</strong><small>29 new / 23 used</small><div class="hx-gm-bar-track"><div class="hx-gm-bar-fill" style="width:90%"></div></div></div>
              <div class="hx-gm-num"><strong>52 / 58</strong><small class="is-up">90% pace</small></div>
              <div class="hx-gm-num"><strong>$216.8K</strong><small class="is-up">$4,169 PVR</small></div>
              <div class="hx-gm-num"><strong class="is-up">88%</strong><small>104 ROs</small></div>
              <div class="hx-gm-num"><strong>34d</strong><small class="is-up">On target</small></div>
            </div>
            <div class="hx-gm-tr is-watch" data-gm-store="northshore">
              <div class="hx-gm-store"><strong>Northshore Toyota</strong><small>21 new / 17 used · PVR watch</small><div class="hx-gm-bar-track"><div class="hx-gm-bar-fill is-yolk" style="width:76%"></div></div></div>
              <div class="hx-gm-num"><strong>38 / 50</strong><small class="is-yolk">76% pace</small></div>
              <div class="hx-gm-num"><strong>$129.9K</strong><small class="is-down">$3,418 PVR</small></div>
              <div class="hx-gm-num"><strong class="is-yolk">79%</strong><small>92 ROs</small></div>
              <div class="hx-gm-num"><strong class="is-down">51d</strong><small class="is-down">9 aged</small></div>
            </div>
            <div class="hx-gm-tr">
              <div class="hx-gm-store"><strong>Westside Kia</strong><small>20 new / 16 used</small><div class="hx-gm-bar-track"><div class="hx-gm-bar-fill" style="width:90%"></div></div></div>
              <div class="hx-gm-num"><strong>36 / 40</strong><small class="is-up">90% pace</small></div>
              <div class="hx-gm-num"><strong>$147.5K</strong><small class="is-up">$4,097 PVR</small></div>
              <div class="hx-gm-num"><strong class="is-up">87%</strong><small>84 ROs</small></div>
              <div class="hx-gm-num"><strong>36d</strong><small class="is-up">On target</small></div>
            </div>
          </div>
        </div>

        <div class="hx-draft-card" data-gm-focus>
          <div class="hx-card-h"><span>Executive Focus · Northshore</span><small>vs group avg</small></div>
          <div class="hx-gm-panel-item">
            <strong>PVR Gap: -$649 below group average</strong>
            <span>Used F&amp;I penetration at 48% vs 64% at Kestrel Bay. 6 deals in transit awaiting lender stips.</span>
          </div>
          <div class="hx-gm-panel-item">
            <strong>9 Used Units Over 45 Days ($284K tied up)</strong>
            <span>4 units sitting in recon &gt; 5 days; 5 priced above live market band.</span>
          </div>
          <div class="hx-gm-panel-item">
            <strong>Fixed-Ops Absorption: 79% (-7.4 pts)</strong>
            <span>Bay utilization dipped Tue-Wed from parts-wait holds on 3 lift bays.</span>
          </div>
          <div class="hx-gm-action-row">
            <span class="hx-tag" data-gm-status>Flagged for 9:00 AM review</span>
            <button type="button" class="hx-btn-yolk" style="padding:5px 10px;font-size:0.82em;" data-gm-action>Send store review</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
`;

// Each movie defines:
// - duration (sec)
// - screens: array of { id, src?, html?, scrollY? }
// - steps: [{ at, label, caption }]
// - keyframes: camera { at, screen, zoom, panX, panY, scrollY? }, cursor { at, x, y, click? }
// - boxes: [{ from, to, screen, x, y, w, h, tone: 'yolk'|'red'|'green'|'blue', label? }]
// - states: [{ at, screen, id, kind, ... }] rendered live on screen once time >= at
export const MOVIES = {
  bdc: {
    role: 'BDC & Inbound Leads',
    title: 'David Whitford · 2025 Mazda CX-5 GS AWD (Stock K2417)',
    duration: 10.6,
    screens: [
      { id: 'lead', src: '/journey/shots/sales-lead.webp?v=1' },
    ],
    steps: [
      { at: 0.0, label: '1. Missing details flagged', caption: 'Hexxy matches David’s web inquiry to Stock K2417 and surfaces the missing trade-in payoff right at the top.' },
      { at: 3.6, label: '2. Review drafted reply', caption: 'The first reply is already written with live odometer, safety inspection, and test-drive openings.' },
      { at: 7.0, label: '3. Mark responded & log', caption: 'BDC reviews, sends on their channel, and clicks Mark responded. Status flips and History logs automatically.' },
    ],
    cam: [
      { at: 0.0, screen: 'lead', zoom: 1.0, panX: 0, panY: 0 },
      { at: 1.2, screen: 'lead', zoom: 1.24, panX: 11, panY: 16 },
      { at: 3.4, screen: 'lead', zoom: 1.24, panX: 11, panY: 16 },
      { at: 4.5, screen: 'lead', zoom: 1.22, panX: 10, panY: -8 },
      { at: 6.8, screen: 'lead', zoom: 1.28, panX: 20, panY: -22 },
      { at: 8.6, screen: 'lead', zoom: 1.04, panX: 2, panY: -3 },
      { at: 10.6, screen: 'lead', zoom: 1.0, panX: 0, panY: 0 },
    ],
    cursor: [
      { at: 0.0, x: 56, y: 20 },
      { at: 1.4, x: 24, y: 34 },
      { at: 3.2, x: 28, y: 34 },
      { at: 4.6, x: 36, y: 54 },
      { at: 6.4, x: 18.8, y: 70.3 },
      { at: 7.1, x: 18.8, y: 70.3, click: true },
      { at: 8.4, x: 11.2, y: 77.0 },
      { at: 10.6, x: 14.0, y: 84.0 },
    ],
    boxes: [
      { from: 0.9, to: 3.5, screen: 'lead', x: 1.1, y: 31.3, w: 97.8, h: 5.5, tone: 'yolk' },
      { from: 3.8, to: 6.5, screen: 'lead', x: 1.1, y: 41.0, w: 97.8, h: 26.8, tone: 'blue' },
      { from: 6.6, to: 8.2, screen: 'lead', x: 13.5, y: 68.7, w: 10.4, h: 3.3, tone: 'yolk' },
    ],
    overlays: [
      {
        from: 7.15, to: 10.6, screen: 'lead',
        x: 5.9, y: 7.5, w: 5.4, h: 3.4,
        html: '<div class="sm-chip sm-chip-green">Responded</div>',
      },
      {
        from: 7.15, to: 10.6, screen: 'lead',
        x: 1.1, y: 75.1, w: 13.8, h: 3.6,
        html: '<div class="sm-status-flip"><span class="sm-st-dim">New</span><span class="sm-st-on">✓ Responded</span></div>',
      },
      {
        from: 7.35, to: 10.6, screen: 'lead',
        x: 1.1, y: 86.2, w: 34.0, h: 3.1,
        html: '<div class="sm-log-row"><span class="sm-dot-green"></span>10/16 09:21 · responded (Mike Doucet)</div>',
      },
      {
        from: 7.2, to: 10.2, screen: 'lead', kind: 'toast',
        text: 'Marked responded · follow-up queued for David Whitford',
      },
    ],
  },

  sales: {
    role: 'Car Sales',
    title: 'My Dashboard → David Whitford (Stock K2417)',
    duration: 10.8,
    screens: [
      { id: 'dash', src: '/journey/shots/dealer-start.webp?v=1' },
      { id: 'lead', src: '/journey/shots/sales-lead.webp?v=1' },
    ],
    steps: [
      { at: 0.0, label: '1. Live desk & deliveries', caption: 'Sales opens My Dashboard: 36 units, $149,600 gross, and 4 upcoming deliveries lined up below.' },
      { at: 3.8, label: '2. Open customer deal file', caption: 'Clicking David Whitford opens Stock K2417 with his trade-in Civic details and safety inspection ready.' },
      { at: 7.2, label: '3. Lock showroom appointment', caption: 'After confirming 4:00 PM on the floor, Mike flips status to Appointment so the whole store sees it.' },
    ],
    cam: [
      { at: 0.0, screen: 'dash', zoom: 1.0, panX: 0, panY: 0 },
      { at: 1.5, screen: 'dash', zoom: 1.26, panX: 8, panY: -18 },
      { at: 3.6, screen: 'dash', zoom: 1.26, panX: 8, panY: -18 },
      { at: 3.8, screen: 'lead', zoom: 1.05, panX: 0, panY: 0 },
      { at: 5.2, screen: 'lead', zoom: 1.25, panX: 16, panY: 16 },
      { at: 6.8, screen: 'lead', zoom: 1.28, panX: 18, panY: -22 },
      { at: 8.8, screen: 'lead', zoom: 1.04, panX: 0, panY: -4 },
      { at: 10.8, screen: 'lead', zoom: 1.0, panX: 0, panY: 0 },
    ],
    cursor: [
      { at: 0.0, x: 52, y: 38 },
      { at: 1.4, x: 26, y: 58 },
      { at: 2.9, x: 27, y: 70.6 },
      { at: 3.55, x: 27, y: 70.6, click: true },
      { at: 4.6, x: 24, y: 26.8 },
      { at: 6.6, x: 24.5, y: 76.9 },
      { at: 7.25, x: 24.5, y: 76.9, click: true },
      { at: 10.8, x: 29, y: 74 },
    ],
    boxes: [
      { from: 0.8, to: 2.6, screen: 'dash', x: 16.5, y: 49.8, w: 82.3, h: 11.4, tone: 'green' },
      { from: 2.6, to: 3.7, screen: 'dash', x: 17.2, y: 67.6, w: 78.5, h: 5.8, tone: 'yolk' },
      { from: 4.3, to: 6.4, screen: 'lead', x: 1.5, y: 25.3, w: 32.0, h: 3.2, tone: 'blue' },
      { from: 6.5, to: 8.0, screen: 'lead', x: 20.6, y: 75.0, w: 7.7, h: 3.7, tone: 'yolk' },
    ],
    overlays: [
      {
        from: 7.3, to: 10.8, screen: 'lead',
        x: 20.7, y: 75.1, w: 7.5, h: 3.5,
        html: '<div class="sm-chip sm-chip-yolk">✓ Appointment</div>',
      },
      {
        from: 7.35, to: 10.4, screen: 'lead', kind: 'toast',
        text: 'Appointment confirmed · 4:00 PM showroom test drive (K2417)',
      },
    ],
  },

  fi: {
    role: 'F&I',
    title: 'Deal Jacket (91% complete) → In Transit Funding ($183,290)',
    duration: 11.0,
    screens: [
      { id: 'jacket', src: '/assets/shots/dealer/fi-jacket.webp' },
      { id: 'transit', src: '/assets/shots/dealer/fi-transit.webp' },
    ],
    steps: [
      { at: 0.0, label: '1. Catch missing deal paper', caption: 'Before delivery, Hexxy checks all 11 jacket items and flags 1 critical missing copy: Driver’s licence.' },
      { at: 3.4, label: '2. Clear open lender stip', caption: 'Scrolling to Lender stips surfaces the open TD Auto Finance pay-stub request so F&I sends the reminder.' },
      { at: 7.0, label: '3. Track funding in transit', caption: 'Switching to In Transit ($183,290) keeps every funded and pending lender deal visible with its owner.' },
    ],
    cam: [
      { at: 0.0, screen: 'jacket', zoom: 1.0, panX: 0, panY: 0, scrollY: 0 },
      { at: 1.2, screen: 'jacket', zoom: 1.24, panX: 14, panY: 10, scrollY: 0 },
      { at: 3.2, screen: 'jacket', zoom: 1.24, panX: 14, panY: 10, scrollY: 0 },
      { at: 4.5, screen: 'jacket', zoom: 1.26, panX: 14, panY: -18, scrollY: -11.5 },
      { at: 6.7, screen: 'jacket', zoom: 1.26, panX: 14, panY: -18, scrollY: -11.5 },
      { at: 6.9, screen: 'transit', zoom: 1.04, panX: 0, panY: 0, scrollY: 0 },
      { at: 8.2, screen: 'transit', zoom: 1.22, panX: -6, panY: -4, scrollY: 0 },
      { at: 11.0, screen: 'transit', zoom: 1.02, panX: 0, panY: 0, scrollY: 0 },
    ],
    cursor: [
      { at: 0.0, x: 35, y: 20 },
      { at: 1.5, x: 48.8, y: 45.9 },
      { at: 3.8, x: 50.8, y: 79.6 },
      { at: 5.0, x: 50.8, y: 79.6, click: true },
      { at: 6.6, x: 64.5, y: 10.5 },
      { at: 6.85, x: 64.5, y: 10.5, click: true },
      { at: 8.5, x: 89.5, y: 52.4 },
      { at: 11.0, x: 89.5, y: 52.4 },
    ],
    boxes: [
      { from: 0.9, to: 3.3, screen: 'jacket', x: 1.5, y: 44.0, w: 51.8, h: 3.8, tone: 'red' },
      { from: 3.8, to: 6.6, screen: 'jacket', x: 1.5, y: 77.1, w: 52.0, h: 5.0, tone: 'yolk' },
      { from: 7.4, to: 10.8, screen: 'transit', x: 16.8, y: 50.3, w: 80.8, h: 4.3, tone: 'green' },
    ],
    overlays: [
      {
        from: 5.1, to: 6.85, screen: 'jacket',
        x: 48.6, y: 78.2, w: 5.4, h: 3.0,
        html: '<div class="sm-chip sm-chip-green">Stips sent</div>',
      },
      {
        from: 5.15, to: 6.85, screen: 'jacket',
        x: 56.6, y: 8.4, w: 40.6, h: 4.9,
        html: '<div class="sm-log-card"><span class="sm-dot-green"></span><strong>Raj Mehta · just now</strong><small>Requested pay stubs stip (TD Auto Finance)</small></div>',
      },
      {
        from: 5.15, to: 6.85, screen: 'jacket', kind: 'toast',
        text: 'Stip reminder logged · switching to In Transit board',
      },
    ],
  },

  service: {
    role: 'Service Lane',
    title: 'Service Status (23 open) → RO 42891 Draft Customer Update',
    duration: 10.8,
    screens: [
      { id: 'list', src: '/assets/shots/dealer/service-status.webp' },
      { id: 'ro', src: '/assets/shots/dealer/service-ro-draft.webp' },
    ],
    steps: [
      { at: 0.0, label: '1. Spot stalled repair orders', caption: 'Every open RO is grouped by what blocks the lane: awaiting approval, waiting on parts, or past promise.' },
      { at: 3.8, label: '2. Open RO 42891 & review draft', caption: 'Clicking Karen MacIsaac’s CR-V opens Dana’s inspection note and a plain-English revised estimate SMS.' },
      { at: 7.2, label: '3. Copy to send on your channel', caption: 'One click copies the customer update cleanly. Hexxy never texts a customer without the advisor.' },
    ],
    cam: [
      { at: 0.0, screen: 'list', zoom: 1.0, panX: 0, panY: 0 },
      { at: 1.4, screen: 'list', zoom: 1.24, panX: 12, panY: 12 },
      { at: 3.6, screen: 'list', zoom: 1.24, panX: 12, panY: 12 },
      { at: 3.8, screen: 'ro', zoom: 1.04, panX: 0, panY: 0 },
      { at: 5.0, screen: 'ro', zoom: 1.24, panX: -2, panY: -8 },
      { at: 6.8, screen: 'ro', zoom: 1.30, panX: -12, panY: -5 },
      { at: 8.8, screen: 'ro', zoom: 1.04, panX: 0, panY: -4 },
      { at: 10.8, screen: 'ro', zoom: 1.0, panX: 0, panY: 0 },
    ],
    cursor: [
      { at: 0.0, x: 46, y: 18 },
      { at: 1.8, x: 35, y: 35.6 },
      { at: 3.5, x: 35, y: 35.6, click: true },
      { at: 4.8, x: 45, y: 35.2 },
      { at: 6.6, x: 72.0, y: 50.0 },
      { at: 7.25, x: 72.0, y: 50.0, click: true },
      { at: 10.8, x: 64, y: 63 },
    ],
    boxes: [
      { from: 1.0, to: 3.65, screen: 'list', x: 2.2, y: 32.2, w: 95.6, h: 7.8, tone: 'yolk' },
      { from: 4.2, to: 6.4, screen: 'ro', x: 24.3, y: 31.9, w: 51.3, h: 7.6, tone: 'blue' },
      { from: 6.5, to: 8.2, screen: 'ro', x: 68.4, y: 47.9, w: 7.3, h: 4.0, tone: 'yolk' },
    ],
    overlays: [
      {
        from: 7.3, to: 10.8, screen: 'ro',
        x: 68.5, y: 48.0, w: 7.1, h: 3.8,
        html: '<div class="sm-chip sm-chip-green">✓ Copied</div>',
      },
      {
        from: 7.45, to: 10.8, screen: 'ro',
        x: 24.5, y: 85.4, w: 50.8, h: 4.8,
        html: '<div class="sm-log-card"><span class="sm-dot-green"></span><strong>Revised estimate SMS copied</strong><small>Dana Leclerc · just now</small></div>',
      },
      {
        from: 7.35, to: 10.3, screen: 'ro', kind: 'toast',
        text: 'Copied for SMS · Karen MacIsaac ($684.20 revised estimate)',
      },
    ],
  },

  repairs: {
    role: 'Repair Bays & Technicians',
    title: 'Fixed Ops Shop Queue (23 Open · 7 Punched On) → Recon Board',
    duration: 10.6,
    screens: [
      { id: 'shop', src: '/assets/shots/dealer/fixed-ops-shop.webp' },
      { id: 'recon', src: '/assets/shots/dealer/recon-board.webp' },
    ],
    steps: [
      { at: 0.0, label: '1. Live bay punch & wait status', caption: 'Every active hoist shows live technician punches (RO 42911) right beside bays stalled waiting on parts (RO 42904).' },
      { at: 4.2, label: '2. Switch to Used Recon Board', caption: 'One click moves from customer shop bays to Recon so service and used car managers share the same bay capacity.' },
      { at: 7.0, label: '3. Track daily recon burn', caption: 'Recon tracks $612/day burn across 17 units so approval bottlenecks get cleared before holding costs climb.' },
    ],
    cam: [
      { at: 0.0, screen: 'shop', zoom: 1.0, panX: 0, panY: 0 },
      { at: 1.3, screen: 'shop', zoom: 1.24, panX: -8, panY: 2 },
      { at: 4.2, screen: 'shop', zoom: 1.15, panX: 12, panY: 12 },
      { at: 5.4, screen: 'recon', zoom: 1.04, panX: 0, panY: 0 },
      { at: 6.8, screen: 'recon', zoom: 1.24, panX: 8, panY: 12 },
      { at: 9.0, screen: 'recon', zoom: 1.04, panX: 0, panY: 0 },
      { at: 10.6, screen: 'recon', zoom: 1.0, panX: 0, panY: 0 },
    ],
    cursor: [
      { at: 0.0, x: 42, y: 23 },
      { at: 1.6, x: 52, y: 50.6 },
      { at: 3.1, x: 52, y: 46.5 },
      { at: 4.7, x: 6.5, y: 31.3 },
      { at: 5.2, x: 6.5, y: 31.3, click: true },
      { at: 7.0, x: 24, y: 24.5 },
      { at: 8.6, x: 52, y: 55.2 },
      { at: 10.6, x: 52, y: 55.2 },
    ],
    boxes: [
      { from: 1.0, to: 2.9, screen: 'shop', x: 17.5, y: 48.6, w: 80.5, h: 3.8, tone: 'green' },
      { from: 2.9, to: 4.4, screen: 'shop', x: 17.5, y: 44.6, w: 80.5, h: 3.8, tone: 'yolk' },
      { from: 4.4, to: 5.3, screen: 'shop', x: 0.8, y: 29.4, w: 13.5, h: 3.8, tone: 'yolk' },
      { from: 6.2, to: 8.2, screen: 'recon', x: 16.2, y: 17.6, w: 28.5, h: 11.8, tone: 'yolk' },
      { from: 8.2, to: 10.5, screen: 'recon', x: 17.2, y: 52.8, w: 80.8, h: 5.6, tone: 'blue' },
    ],
    overlays: [
      {
        from: 6.0, to: 10.2, screen: 'recon', kind: 'toast',
        text: 'Shop & Recon synced live · Bay 4 waiting on PO-77142 sensor',
      },
    ],
  },

  parts: {
    role: 'Parts Counter',
    title: 'Special Orders → PO-77142 Wheel Speed Sensor (RO 42904)',
    duration: 11.2,
    screens: [
      { id: 'orders', src: '/assets/shots/dealer/parts-special.webp' },
      { id: 'detail', src: '/assets/shots/dealer/parts-special-detail.webp' },
    ],
    steps: [
      { at: 0.0, label: '1. Ranked by bay wait', caption: 'Special orders show exactly which repair order is waiting. PO-77142 is a RUSH wheel speed sensor feeding RO 42904.' },
      { at: 3.8, label: '2. Receive courier drop', caption: 'Parts opens PO-77142 and receives 1 of 1 when the morning courier hits the dock. The locked arrival note unlocks live.' },
      { at: 7.8, label: '3. Copy advisor arrival note', caption: 'One click copies the arrival message so Dana Leclerc and the technician know the sensor is staged at the counter.' },
    ],
    cam: [
      { at: 0.0, screen: 'orders', zoom: 1.0, panX: 0, panY: 0 },
      { at: 1.4, screen: 'orders', zoom: 1.24, panX: -6, panY: 0 },
      { at: 3.6, screen: 'orders', zoom: 1.24, panX: -6, panY: 0 },
      { at: 3.8, screen: 'detail', zoom: 1.04, panX: 0, panY: 0 },
      { at: 5.0, screen: 'detail', zoom: 1.26, panX: -12, panY: 22 },
      { at: 7.4, screen: 'detail', zoom: 1.24, panX: -8, panY: -22 },
      { at: 9.6, screen: 'detail', zoom: 1.04, panX: 0, panY: -6 },
      { at: 11.2, screen: 'detail', zoom: 1.0, panX: 0, panY: 0 },
    ],
    cursor: [
      { at: 0.0, x: 48, y: 24 },
      { at: 1.8, x: 52, y: 51.0 },
      { at: 3.5, x: 52, y: 51.0, click: true },
      { at: 5.2, x: 71.5, y: 10.6 },
      { at: 5.9, x: 71.5, y: 10.6, click: true },
      { at: 7.9, x: 72.1, y: 88.2 },
      { at: 8.5, x: 72.1, y: 88.2, click: true },
      { at: 11.2, x: 62, y: 88 },
    ],
    boxes: [
      { from: 1.0, to: 3.65, screen: 'orders', x: 1.8, y: 49.0, w: 96.2, h: 3.8, tone: 'yolk' },
      { from: 4.5, to: 6.2, screen: 'detail', x: 67.0, y: 8.8, w: 8.9, h: 3.5, tone: 'yolk' },
      { from: 7.5, to: 9.2, screen: 'detail', x: 68.3, y: 86.2, w: 7.4, h: 3.8, tone: 'yolk' },
    ],
    overlays: [
      {
        from: 3.85, to: 5.95, screen: 'detail',
        x: 67.0, y: 8.8, w: 8.9, h: 3.4,
        html: '<div class="sm-chip sm-chip-yolk">Receive 1 of 1</div>',
      },
      {
        from: 5.95, to: 11.2, screen: 'detail',
        x: 67.0, y: 8.8, w: 9.0, h: 3.4,
        html: '<div class="sm-chip sm-chip-green">✓ RECEIVED 1/1</div>',
      },
      {
        from: 6.05, to: 11.2, screen: 'detail',
        x: 24.4, y: 93.4, w: 51.2, h: 5.4,
        html: '<div class="sm-unlock-banner"><span class="sm-dot-yolk"></span><strong>Arrival draft unlocked:</strong> “Hi Brian, your OEM wheel speed sensor arrived on the morning courier. Staged for Bay 4 (RO 42904).”</div>',
      },
      {
        from: 8.55, to: 11.2, screen: 'detail',
        x: 68.4, y: 86.3, w: 7.2, h: 3.6,
        html: '<div class="sm-chip sm-chip-green">✓ Copied</div>',
      },
      {
        from: 8.6, to: 11.0, screen: 'detail', kind: 'toast',
        text: 'Arrival update copied · Dana Leclerc notified for RO 42904',
      },
    ],
  },

  crm: {
    role: 'CRM & Campaigns',
    title: 'Campaigns · 18 Lease Maturities Matched to Live Lot Stock',
    duration: 10.6,
    screens: [
      { id: 'crm', html: CRM_MOCKUP_HTML },
    ],
    steps: [
      { at: 0.0, label: '1. Real equity audiences', caption: 'Hexxy scans DMS lease maturities, service bays, and quiet leads against vehicles actually sitting on your lot today.' },
      { at: 3.4, label: '2. Inspect vehicle-specific draft', caption: 'Mark Hennigar’s 2023 CX-50 has $3,400 equity and matches incoming Stock N2511. Every note uses real vehicle history.' },
      { at: 7.0, label: '3. Approve batch for BDC', caption: 'Nothing blasts automatically. Your manager approves the 18-customer batch and hands it straight to BDC.' },
    ],
    cam: [
      { at: 0.0, screen: 'crm', zoom: 1.0, panX: 0, panY: 0 },
      { at: 1.4, screen: 'crm', zoom: 1.15, panX: 8, panY: 8 },
      { at: 3.8, screen: 'crm', zoom: 1.18, panX: -12, panY: -10 },
      { at: 6.5, screen: 'crm', zoom: 1.16, panX: -14, panY: 14 },
      { at: 8.6, screen: 'crm', zoom: 1.02, panX: 0, panY: 0 },
      { at: 10.6, screen: 'crm', zoom: 1.0, panX: 0, panY: 0 },
    ],
    cursor: [
      { at: 0.0, x: 40, y: 34 },
      { at: 1.6, screen: 'crm', target: '[data-crm-seg="lease"]' },
      { at: 2.3, screen: 'crm', target: '[data-crm-seg="lease"]', click: true },
      { at: 4.5, screen: 'crm', target: '[data-crm-draft]' },
      { at: 6.7, screen: 'crm', target: '[data-crm-approve]' },
      { at: 7.3, screen: 'crm', target: '[data-crm-approve]', click: true },
      { at: 10.6, x: 80, y: 34 },
    ],
    boxes: [
      { from: 1.0, to: 3.3, screen: 'crm', target: '[data-crm-seg="lease"]', tone: 'yolk' },
      { from: 3.6, to: 6.4, screen: 'crm', target: '[data-crm-draft]', tone: 'blue' },
      { from: 6.5, to: 8.0, screen: 'crm', target: '[data-crm-approve]', tone: 'yolk' },
    ],
    overlays: [
      {
        from: 7.35, to: 10.6, screen: 'crm',
        target: '[data-crm-approve]',
        html: '<div class="sm-chip sm-chip-green">✓ Approved (18)</div>',
      },
      {
        from: 7.4, to: 10.6, screen: 'crm',
        target: '[data-crm-status]',
        html: '<div class="sm-chip sm-chip-green">Queued · BDC</div>',
      },
      {
        from: 7.4, to: 10.2, screen: 'crm', kind: 'toast',
        text: '18 personalized drafts approved · queued for BDC review',
      },
    ],
  },

  gm: {
    role: 'General Manager',
    title: 'Executive Group Comparison · 4 Rooftops MTD Pace, Gross & Turn',
    duration: 11.2,
    screens: [
      { id: 'group', html: GM_GROUP_HTML },
    ],
    steps: [
      { at: 0.0, label: '1. Group rollup at a glance', caption: 'All 4 rooftops roll into one live morning strip: 184 / 210 MTD units (88% pace), $748.4K total gross ($4,067 PVR), 86.4% absorption, and 38-day turn.' },
      { at: 3.6, label: '2. Compare rooftops side by side', caption: 'Comparing Kestrel Bay, Harbourview, Northshore, and Westside immediately surfaces Northshore Toyota lagging at 76% pace, $3,418 PVR, and 51-day turn.' },
      { at: 7.2, label: '3. Action store pace gaps early', caption: 'Executive Focus breaks down the -$649 PVR gap, 9 aged used units, and recon holds so leadership sends a targeted 9:00 AM review in one click.' },
    ],
    cam: [
      { at: 0.0, screen: 'group', zoom: 1.0, panX: 0, panY: 0 },
      { at: 1.2, screen: 'group', zoom: 1.06, panX: -2, panY: 5 },
      { at: 3.4, screen: 'group', zoom: 1.06, panX: -2, panY: 5 },
      { at: 4.6, screen: 'group', zoom: 1.08, panX: 4, panY: -4 },
      { at: 6.9, screen: 'group', zoom: 1.08, panX: 4, panY: -4 },
      { at: 7.8, screen: 'group', zoom: 1.08, panX: -6, panY: -4 },
      { at: 9.8, screen: 'group', zoom: 1.01, panX: 0, panY: 0 },
      { at: 11.2, screen: 'group', zoom: 1.0, panX: 0, panY: 0 },
    ],
    cursor: [
      { at: 0.0, x: 42, y: 26 },
      { at: 1.8, screen: 'group', target: '[data-gm-kpis]' },
      { at: 4.5, screen: 'group', target: '[data-gm-store="northshore"]' },
      { at: 5.2, screen: 'group', target: '[data-gm-store="northshore"]', click: true },
      { at: 7.6, screen: 'group', target: '[data-gm-action]' },
      { at: 8.2, screen: 'group', target: '[data-gm-action]', click: true },
      { at: 11.2, x: 76, y: 54 },
    ],
    boxes: [
      { from: 0.8, to: 3.4, screen: 'group', target: '[data-gm-kpis]', tone: 'yolk' },
      { from: 3.8, to: 7.0, screen: 'group', target: '[data-gm-store="northshore"]', tone: 'red' },
      { from: 7.2, to: 9.6, screen: 'group', target: '[data-gm-focus]', tone: 'blue' },
    ],
    overlays: [
      {
        from: 8.25, to: 11.2, screen: 'group',
        target: '[data-gm-action]',
        html: '<div class="sm-chip sm-chip-green">✓ Review sent</div>',
      },
      {
        from: 8.3, to: 11.2, screen: 'group',
        target: '[data-gm-status]',
        html: '<div class="sm-chip sm-chip-green">Queued · Northshore GM</div>',
      },
      {
        from: 8.3, to: 10.9, screen: 'group', kind: 'toast',
        text: 'Group review sent to Northshore Toyota GM · 9 aged units & PVR plan attached',
      },
    ],
  },
};

function sampleTrack(frames, t) {
  if (t <= frames[0].at) return frames[0];
  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i];
    const b = frames[i + 1];
    if (t <= b.at) {
      const span = Math.max(0.001, b.at - a.at);
      const u = easeInOut(clamp((t - a.at) / span, 0, 1));
      // Instant cut if screen changes between a and b at midpoint/start
      const sameScreen = !a.screen || !b.screen || a.screen === b.screen;
      if (!sameScreen) return u < 0.5 ? a : b;
      return {
        screen: a.screen,
        zoom: a.zoom !== undefined ? lerp(a.zoom, b.zoom, u) : 1,
        panX: a.panX !== undefined ? lerp(a.panX, b.panX, u) : 0,
        panY: a.panY !== undefined ? lerp(a.panY, b.panY, u) : 0,
        scrollY: a.scrollY !== undefined ? lerp(a.scrollY, b.scrollY ?? 0, u) : 0,
        x: a.x !== undefined ? lerp(a.x, b.x, u) : 50,
        y: a.y !== undefined ? lerp(a.y, b.y, u) : 50,
      };
    }
  }
  return frames[frames.length - 1];
}

export function createScreenCinema(modalEl, { onContinue } = {}) {
  const titleEl = modalEl.querySelector('#sm-title');
  const subEl = modalEl.querySelector('#sm-sub');
  const stageEl = modalEl.querySelector('#sm-stage');
  const layersEl = modalEl.querySelector('#sm-layers');
  const boxesEl = modalEl.querySelector('#sm-boxes');
  const overlaysEl = modalEl.querySelector('#sm-overlays');
  const toastEl = modalEl.querySelector('#sm-toast');
  const cursorEl = modalEl.querySelector('#sm-cursor');
  const rippleEl = modalEl.querySelector('#sm-ripple');
  const captionEl = modalEl.querySelector('#sm-caption');
  const stepsEl = modalEl.querySelector('#sm-steps');
  const progressFill = modalEl.querySelector('#sm-progress-fill');
  const progressBar = modalEl.querySelector('#sm-progress');
  const timeEl = modalEl.querySelector('#sm-time');
  const playBtn = modalEl.querySelector('#sm-play-btn');
  const replayBtn = modalEl.querySelector('#sm-replay-btn');
  const nextBtn = modalEl.querySelector('#sm-next-btn');

  let activeMovie = null;
  let activeKey = null;
  let isOpen = false;
  let isPlaying = false;
  let elapsed = 0;
  let lastTick = 0;
  let rafId = 0;
  let firedClicks = new Set();
  let screenNodes = {};
  let boxNodes = [];
  let overlayNodes = [];
  let stepBtns = [];

  // Preload & pre-decode all real screenshots so Show Screen opens with zero latency
  const decodedShots = new Map();
  setTimeout(() => {
    Object.values(MOVIES).forEach((m) => {
      m.screens.forEach((s) => {
        if (s.src && !decodedShots.has(s.src)) {
          const im = new Image();
          im.decoding = 'async';
          im.src = s.src;
          if (typeof im.decode === 'function') im.decode().catch(() => {});
          decodedShots.set(s.src, im);
        }
      });
    });
  }, 150);

  function buildScene(movie) {
    layersEl.innerHTML = '';
    boxesEl.innerHTML = '';
    overlaysEl.innerHTML = '';
    stepsEl.innerHTML = '';
    screenNodes = {};
    boxNodes = [];
    overlayNodes = [];
    stepBtns = [];

    movie.screens.forEach((s, idx) => {
      const wrap = document.createElement('div');
      wrap.className = 'sm-screen' + (idx === 0 ? ' is-active' : '');
      wrap.dataset.screenId = s.id;
      if (s.src) {
        const img = document.createElement('img');
        img.src = s.src;
        img.alt = movie.title;
        img.draggable = false;
        wrap.appendChild(img);
      } else if (s.html) {
        wrap.innerHTML = s.html;
      }
      layersEl.appendChild(wrap);
      screenNodes[s.id] = wrap;
    });

    movie.boxes.forEach((b) => {
      const el = document.createElement('div');
      el.className = `sm-box sm-box-${b.tone || 'yolk'}`;
      if (b.x !== undefined) {
        el.style.left = `${b.x}%`;
        el.style.top = `${b.y}%`;
        el.style.width = `${b.w}%`;
        el.style.height = `${b.h}%`;
      }
      boxesEl.appendChild(el);
      boxNodes.push({ def: b, el });
    });

    movie.overlays.forEach((o) => {
      if (o.kind === 'toast') {
        overlayNodes.push({ def: o, el: null });
        return;
      }
      const el = document.createElement('div');
      el.className = 'sm-ov';
      if (o.x !== undefined) {
        el.style.left = `${o.x}%`;
        el.style.top = `${o.y}%`;
        el.style.width = `${o.w}%`;
        el.style.height = `${o.h}%`;
      }
      el.innerHTML = o.html;
      overlaysEl.appendChild(el);
      overlayNodes.push({ def: o, el });
    });

    movie.steps.forEach((st, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sm-step-pill';
      btn.textContent = st.label;
      btn.addEventListener('click', () => {
        elapsed = st.at + 0.05;
        firedClicks.clear();
        renderFrame(elapsed);
      });
      stepsEl.appendChild(btn);
      stepBtns.push({ def: st, btn, idx });
    });
  }

  function triggerClickRipple(x, y) {
    rippleEl.style.left = `${x}%`;
    rippleEl.style.top = `${y}%`;
    rippleEl.classList.remove('is-pop');
    void rippleEl.offsetWidth;
    rippleEl.classList.add('is-pop');
    cursorEl.classList.remove('is-clicking');
    void cursorEl.offsetWidth;
    cursorEl.classList.add('is-clicking');
  }

  function renderFrame(t) {
    if (!activeMovie) return;
    const dur = activeMovie.duration;
    const ct = clamp(t, 0, dur);

    // Camera state
    const cam = sampleTrack(activeMovie.cam, ct);
    const activeScreen = cam.screen || activeMovie.screens[0].id;
    Object.entries(screenNodes).forEach(([id, node]) => {
      node.classList.toggle('is-active', id === activeScreen);
      if (id === activeScreen && cam.scrollY) {
        const inner = node.firstElementChild;
        if (inner) inner.style.transform = `translateY(${cam.scrollY.toFixed(2)}%)`;
      } else if (node.firstElementChild) {
        node.firstElementChild.style.transform = '';
      }
    });

    const zoom = cam.zoom || 1;
    const panX = cam.panX || 0;
    const panY = cam.panY || 0;
    stageEl.style.transform = `scale(${zoom.toFixed(4)}) translate(${panX.toFixed(2)}%, ${panY.toFixed(2)}%)`;

    // Cursor + clicks
    const cur = sampleTrack(activeMovie.cursor, ct);
    cursorEl.style.left = `${cur.x.toFixed(2)}%`;
    cursorEl.style.top = `${cur.y.toFixed(2)}%`;

    activeMovie.cursor.forEach((kf, idx) => {
      if (kf.click && ct >= kf.at && ct <= kf.at + 0.35 && !firedClicks.has(idx)) {
        firedClicks.add(idx);
        triggerClickRipple(kf.x, kf.y);
      }
    });

    // Highlight boxes
    boxNodes.forEach(({ def, el }) => {
      const on = def.screen === activeScreen && ct >= def.from && ct <= def.to;
      el.classList.toggle('is-on', on);
    });

    // Overlays & toast
    let toastText = '';
    overlayNodes.forEach(({ def, el }) => {
      const on = def.screen === activeScreen && ct >= def.from && ct <= def.to;
      if (def.kind === 'toast') {
        if (on) toastText = def.text;
      } else if (el) {
        el.classList.toggle('is-on', on);
      }
    });
    if (toastText) {
      toastEl.textContent = toastText;
      toastEl.classList.add('is-on');
    } else {
      toastEl.classList.remove('is-on');
    }

    // Active step pill & narrator caption
    let activeStepIdx = 0;
    for (let i = 0; i < activeMovie.steps.length; i++) {
      if (ct >= activeMovie.steps[i].at) activeStepIdx = i;
    }
    stepBtns.forEach(({ btn, idx }) => {
      btn.classList.toggle('is-active', idx === activeStepIdx);
      btn.classList.toggle('is-done', idx < activeStepIdx);
    });
    captionEl.textContent = activeMovie.steps[activeStepIdx].caption;

    // Progress bar & time
    const pct = (ct / dur) * 100;
    progressFill.style.width = `${pct.toFixed(2)}%`;
    timeEl.textContent = `${ct.toFixed(1)}s / ${dur.toFixed(1)}s`;
  }

  function tick(now) {
    if (!isOpen) return;
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastTick) / 1000);
    lastTick = now;
    if (isPlaying && activeMovie) {
      elapsed += dt;
      if (elapsed > activeMovie.duration + 1.1) {
        elapsed = 0;
        firedClicks.clear();
      }
      renderFrame(elapsed);
    }
  }

  function updatePlayBtn() {
    playBtn.textContent = isPlaying ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-pressed', String(!isPlaying));
  }

  function measureTarget(screenId, selector) {
    const sNode = screenNodes[screenId];
    if (!sNode || !selector) return null;
    const tEl = sNode.querySelector(selector);
    if (!tEl) return null;
    const sr = sNode.getBoundingClientRect();
    const tr = tEl.getBoundingClientRect();
    if (!sr.width || !sr.height) return null;
    return {
      x: ((tr.left - sr.left) / sr.width) * 100,
      y: ((tr.top - sr.top) / sr.height) * 100,
      w: (tr.width / sr.width) * 100,
      h: (tr.height / sr.height) * 100,
    };
  }

  function syncTargetRects() {
    if (!activeMovie) return;
    const padX = 0.25;
    const padY = 0.35;
    boxNodes.forEach(({ def, el }) => {
      if (!def.target) return;
      const r = measureTarget(def.screen, def.target);
      if (!r) return;
      el.style.left = `${(r.x - padX).toFixed(3)}%`;
      el.style.top = `${(r.y - padY).toFixed(3)}%`;
      el.style.width = `${(r.w + padX * 2).toFixed(3)}%`;
      el.style.height = `${(r.h + padY * 2).toFixed(3)}%`;
    });
    overlayNodes.forEach(({ def, el }) => {
      if (!def.target || !el) return;
      const r = measureTarget(def.screen, def.target);
      if (!r) return;
      el.style.left = `${r.x.toFixed(3)}%`;
      el.style.top = `${r.y.toFixed(3)}%`;
      el.style.width = `${r.w.toFixed(3)}%`;
      el.style.height = `${r.h.toFixed(3)}%`;
    });
    activeMovie.cursor.forEach((kf) => {
      if (!kf.target) return;
      const r = measureTarget(kf.screen || activeMovie.screens[0].id, kf.target);
      if (!r) return;
      kf.x = r.x + r.w * 0.5;
      kf.y = r.y + r.h * 0.5;
    });
  }

  function open(key, { nextLabel } = {}) {
    const movie = MOVIES[key];
    if (!movie) return;
    activeKey = key;
    activeMovie = movie;
    titleEl.textContent = movie.role;
    subEl.textContent = movie.title;
    if (nextBtn) {
      nextBtn.textContent = nextLabel ? `Continue tour: ${nextLabel} →` : 'Back to tour';
    }
    buildScene(movie);
    elapsed = 0;
    firedClicks.clear();
    isOpen = true;
    isPlaying = true;
    updatePlayBtn();
    modalEl.hidden = false;
    document.body.style.overflow = 'hidden';
    stageEl.style.transform = 'scale(1) translate(0%, 0%)';
    renderFrame(0);
    syncTargetRects();
    requestAnimationFrame(() => {
      if (isOpen) {
        syncTargetRects();
        renderFrame(elapsed);
      }
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (isOpen) syncTargetRects();
      });
    }
    lastTick = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tick);
  }

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      if (isOpen) syncTargetRects();
    });
    ro.observe(stageEl);
  }

  addEventListener('resize', () => {
    if (isOpen) syncTargetRects();
  });

  function close() {
    if (!isOpen) return;
    isOpen = false;
    isPlaying = false;
    cancelAnimationFrame(rafId);
    modalEl.hidden = true;
    document.body.style.overflow = '';
  }

  playBtn.addEventListener('click', () => {
    isPlaying = !isPlaying;
    lastTick = performance.now();
    updatePlayBtn();
  });

  replayBtn.addEventListener('click', () => {
    elapsed = 0;
    firedClicks.clear();
    isPlaying = true;
    lastTick = performance.now();
    updatePlayBtn();
    renderFrame(0);
  });

  progressBar.addEventListener('click', (e) => {
    if (!activeMovie) return;
    const rect = progressBar.getBoundingClientRect();
    const frac = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    elapsed = frac * activeMovie.duration;
    firedClicks.clear();
    renderFrame(elapsed);
  });

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      close();
      if (typeof onContinue === 'function') onContinue(activeKey);
    });
  }

  modalEl.querySelectorAll('[data-close-modal]').forEach((el) => el.addEventListener('click', close));
  modalEl.addEventListener('click', (e) => { if (e.target === modalEl) close(); });
  addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === ' ') {
      e.preventDefault();
      isPlaying = !isPlaying;
      lastTick = performance.now();
      updatePlayBtn();
    }
  });

  return { open, close, isOpen: () => isOpen };
}
