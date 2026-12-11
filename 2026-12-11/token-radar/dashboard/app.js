// Token Radar's dashboard: board, live-token comps, and the model that links them.
//
// Runs with no network and no fetch: data.js has already set window.RADAR. The page recomputes
// every implied value from the snapshot's own figures (TVL, seven-day growth, age, and the comps
// the dashboard shows) and marks any row whose board.json value disagrees, so a reader can trust
// the ranking on the spot. State lives in the hash, so the three screenshots are plain links:
// #p=<slug> opens a detail view, #category=<name> filters, #tab=live|comps switches the tab.

(function () {
  'use strict';

  var DATA = window.RADAR;
  if (!DATA || !Array.isArray(DATA.rows)) {
    document.getElementById('board').innerHTML =
      '<section class="shell"><h1>Token Radar</h1><p>data.js did not load: this page needs it next to dashboard/.</p></section>';
    return;
  }

  var ROWS = DATA.rows;
  var LIVE = DATA.live || [];
  var COMPS = DATA.comps || [];
  var WATCH = {};
  var WATCHLIST = ROWS.filter(function (r) { return r.watchlist; }).map(function (r) { return r.slug; });
  ROWS.forEach(function (r) { WATCH[r.slug] = !!r.watchlist; });

  var state = { q: '', category: '', tab: 'board', sort: 'implied', dir: -1, selected: null, watchlistOnly: false };

  function money(n) {
    if (n === null || n === undefined) return '—';
    var abs = Math.abs(n);
    if (abs >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (abs >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + n.toLocaleString('en-US');
  }
  function pct(n) {
    if (n === null || n === undefined) return '—';
    return (n >= 0 ? '+' : '') + n.toFixed(1) + '%';
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function ageLabel(days) {
    if (days === null || days === undefined) return 'age unknown';
    if (days < 30) return days + 'd';
    if (days < 365) return Math.round(days / 30) + 'mo';
    return (days / 365).toFixed(1) + 'y';
  }

  /** The multiple one row's category earns, from the comps the dashboard shows. */
  function multipleFor(row) {
    for (var i = 0; i < COMPS.length; i++) {
      if (COMPS[i].category === (row.category || 'Other')) return COMPS[i].multiple_used;
    }
    return DATA.overall_multiple;
  }

  /** The implied value recomputed in the page, from the snapshot's own figures. */
  function impliedOf(row) {
    var growth = Math.min(100, Math.max(-50, row.change_7d === null ? 0 : row.change_7d));
    var growthMult = 1 + (growth / 100) * 0.5;
    var age = row.age_days === null ? 365 : row.age_days;
    var maturityMult = 0.7 + (Math.min(age, 1095) / 1095) * 0.3;
    return Math.max(1, Math.round(row.tvl_usd * multipleFor(row) * growthMult * maturityMult));
  }

  function readHash() {
    var h = window.location.hash.replace(/^#/, '');
    var next = { q: '', category: '', tab: 'board', sort: 'implied', dir: -1, selected: null, watchlistOnly: false };
    h.split('&').forEach(function (pair) {
      var kv = pair.split('=');
      var k = kv[0];
      var v = kv[1] ? decodeURIComponent(kv[1]) : '';
      if (k === 'q') next.q = v;
      if (k === 'category') next.category = v;
      if (k === 'tab' && (v === 'board' || v === 'live' || v === 'comps')) next.tab = v;
      if (k === 'p') next.selected = v || null;
      if (k === 'watchlist') next.watchlistOnly = v === '1';
      if (k === 'sort') next.sort = v;
      if (k === 'dir') next.dir = v === '1' ? 1 : -1;
    });
    state = next;
  }

  function writeHash() {
    var parts = [];
    if (state.q) parts.push('q=' + encodeURIComponent(state.q));
    if (state.category) parts.push('category=' + encodeURIComponent(state.category));
    if (state.tab !== 'board') parts.push('tab=' + state.tab);
    if (state.selected) parts.push('p=' + encodeURIComponent(state.selected));
    if (state.watchlistOnly) parts.push('watchlist=1');
    if (state.sort !== 'implied') parts.push('sort=' + state.sort);
    if (state.dir !== -1) parts.push('dir=1');
    var next = parts.length ? '#' + parts.join('&') : '#';
    if (window.location.hash !== next) history.replaceState(null, '', next);
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return ROWS.filter(function (r) {
      if (state.watchlistOnly && !WATCH[r.slug]) return false;
      if (state.category && (r.category || 'Other') !== state.category) return false;
      if (!q) return true;
      return (r.name + ' ' + r.slug + ' ' + (r.category || '')).toLowerCase().indexOf(q) >= 0;
    });
  }

  function sorted(rows) {
    var key = state.sort;
    var dir = state.dir;
    var copy = rows.slice();
    copy.sort(function (a, b) {
      var d = 0;
      if (key === 'implied') d = a.implied_value_usd - b.implied_value_usd;
      else if (key === 'tvl') d = a.tvl_usd - b.tvl_usd;
      else if (key === 'growth') d = (a.change_7d || 0) - (b.change_7d || 0);
      else if (key === 'name') d = a.name.localeCompare(b.name);
      else if (key === 'rank') d = a.rank - b.rank;
      return d * dir;
    });
    return copy;
  }

  function sortButton(key, label) {
    var arrow = state.sort === key ? (state.dir === -1 ? ' ↓' : ' ↑') : '';
    return '<button type="button" data-sort="' + key + '">' + esc(label) + arrow + '</button>';
  }

  function topValue() {
    return ROWS.length ? ROWS[0].implied_value_usd : 0;
  }

  function boardRowsHtml(rows) {
    var top = topValue() || 1;
    return rows.map(function (r) {
      var check = impliedOf(r);
      var mismatch = check !== r.implied_value_usd;
      var growthCls = r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg';
      return '<tr data-slug="' + esc(r.slug) + '" data-selected="' + (state.selected === r.slug) + '" tabindex="0">' +
        '<td class="num">' + r.rank + '</td>' +
        '<td class="name"><b>' + esc(r.name) + '</b><span>' + esc(r.category || 'Other') + ' · ' + esc(r.chains.join(', ') || '—') + '</span></td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num ' + growthCls + '">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + ageLabel(r.age_days) + '</td>' +
        '<td><div class="bar"><i style="width:' + Math.max(2, Math.round((r.implied_value_usd / top) * 100)) + '%"></i></div><span class="num"><b>' + money(r.implied_value_usd) + '</b></span>' + (mismatch ? ' <span class="badge live">recompute $' + check.toLocaleString('en-US') + '</span>' : '') + '</td>' +
        '<td><span class="badge pre">pre-token</span></td>' +
        '</tr>';
    }).join('');
  }

  function boardHtml() {
    var rows = sorted(filtered());
    var shown = rows.slice(0, 200);
    var cats = [];
    ROWS.forEach(function (r) {
      var c = r.category || 'Other';
      if (cats.indexOf(c) < 0) cats.push(c);
    });
    cats.sort();
    var options = '<option value="">All categories</option>' + cats.map(function (c) {
      return '<option value="' + esc(c) + '"' + (state.category === c ? ' selected' : '') + '>' + esc(c) + '</option>';
    }).join('');
    var table = rows.length ? '<div class="table-wrap"><table>' +
      '<caption>Ranked by implied value, strongest first. Click a row for the model breakdown and the farm plan.</caption>' +
      '<thead><tr><th>' + sortButton('rank', 'Rank') + '</th><th>' + sortButton('name', 'Protocol') + '</th>' +
      '<th>' + sortButton('tvl', 'TVL') + '</th><th>' + sortButton('growth', '7d') + '</th><th>Age</th>' +
      '<th>' + sortButton('implied', 'Implied value') + '</th><th>Status</th></tr></thead>' +
      '<tbody>' + boardRowsHtml(shown) + '</tbody></table></div>' :
      '<div class="empty"><h2>Nothing matches that filter</h2><p>Clear the search, the category, or the watchlist toggle to see the whole board.</p><button class="button" type="button" data-clear="1">Clear filters</button></div>';
    return table + (rows.length > 200 ? '<p class="sub" style="padding:12px 16px">Showing the first 200 of ' + rows.length + ' matches. Narrow the filters to see the rest.</p>' : '');
  }

  function liveHtml() {
    var rows = LIVE.map(function (p) {
      return '<tr data-slug="' + esc(p.slug) + '" tabindex="0"><td class="name"><b>' + esc(p.name) + '</b><span>' + esc(p.category || 'Other') + ' · ' + esc(p.chains.join(', ') || '—') + '</span></td>' +
        '<td class="num">' + money(p.tvl_usd) + '</td>' +
        '<td class="num ' + (p.change_7d === null ? '' : p.change_7d >= 0 ? 'pos' : 'neg') + '">' + pct(p.change_7d) + '</td>' +
        '<td class="num">' + money(p.mcap_usd) + '</td>' +
        '<td class="num">' + (p.multiple === null ? '—' : p.multiple.toFixed(2) + 'x') + '</td></tr>';
    }).join('');
    return '<div class="table-wrap"><table><caption>The ' + LIVE.length + ' largest live-token protocols by market cap: the market prices the board&rsquo;s multiples against.</caption>' +
      '<thead><tr><th>Protocol</th><th>TVL</th><th>7d</th><th>Market cap</th><th>Mcap / TVL</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function compsHtml() {
    var rows = COMPS.map(function (c) {
      return '<tr><td><b>' + esc(c.category) + '</b></td><td class="num">' + c.live_count + '</td>' +
        '<td class="num">' + c.median_multiple.toFixed(4) + 'x</td><td class="num">' + c.multiple_used.toFixed(4) + 'x</td>' +
        '<td>' + (c.fallback ? 'Overall median: fewer than 3 live tokens' : 'Category median') + '</td></tr>';
    }).join('');
    return '<div class="table-wrap"><table><caption>Category multiples from the snapshot itself: the median market cap per TVL dollar of live-token protocols in that category, or the overall median ' + DATA.overall_multiple.toFixed(4) + 'x when fewer than 3 report both numbers.</caption>' +
      '<thead><tr><th>Category</th><th>Live tokens</th><th>Median mcap / TVL</th><th>Multiple used</th><th>Source</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function detailHtml(r) {
    var check = impliedOf(r);
    var steps = r.farm_steps.map(function (s) {
      var m = s.match(/^(.*?) Cost: (.*?) Time: (.*?)\.?$/);
      if (m) return '<li><b>' + esc(m[1]) + '</b><span class="cost">Cost: ' + esc(m[2]) + ' · Time: ' + esc(m[3]) + '</span></li>';
      return '<li>' + esc(s) + '</li>';
    }).join('');
    return '<div class="detail-head"><div><span class="rank-tag">RANK #' + r.rank + ' · PRE-TOKEN</span><h2>' + esc(r.name) + '</h2><p class="sub">' + esc(r.category || 'Other') + ' · ' + esc(r.chains.join(', ') || '—') + ' · listed ' + (r.listed_at || 'unknown') + '</p></div><button class="close" type="button" data-close="1">Close</button></div>' +
      '<div class="detail-section"><h3>Why it ranks here</h3><div class="equation">' +
      '<div><span>TVL</span><b class="num">' + money(r.tvl_usd) + '</b></div>' +
      '<div><span>Category multiple</span><b class="num">' + r.category_multiple.toFixed(4) + 'x</b></div>' +
      '<div><span>7-day growth</span><b class="num">' + pct(r.change_7d) + ' × ' + r.growth_multiplier.toFixed(2) + '</b></div>' +
      '<div><span>Maturity (' + ageLabel(r.age_days) + ')</span><b class="num">× ' + r.maturity_multiplier.toFixed(2) + '</b></div>' +
      '<div><span>Implied value</span><b class="num">' + money(r.implied_value_usd) + '</b></div>' +
      '<div><span>Page recompute</span><b class="num">' + money(check) + (check === r.implied_value_usd ? ' ✓' : ' — differs') + '</b></div></div>' +
      '<h3 style="margin-top:18px">Farm plan — six steps</h3><ol class="steps">' + steps + '</ol>' +
      '<div class="note">Implied value is a model, not a promise: it prices the protocol against live-token peers in its category, and a token may never launch. Never farm with money you cannot afford to lose, and never pay anyone to claim for you.</div></div>';
  }

  function render() {
    var total = ROWS.length;
    var watchCount = WATCHLIST.length;
    var top = ROWS.length ? ROWS[0] : null;
    var html = '<div class="shell">' +
      '<header class="top"><div class="brand"><span class="mark" aria-hidden="true"></span><span class="brand-name">TOKEN <em>RADAR</em></span></div>' +
      '<div class="top-meta"><span class="pill">Snapshot <b>' + esc(DATA.as_of) + '</b></span><span class="pill">Source <b>' + esc(DATA.source) + '</b></span><span class="pill">Model <b>' + esc(DATA.model_version) + '</b></span></div></header>' +
      '<section class="hero"><h1>Every pre-token protocol, <span>ranked by implied value</span>.</h1>' +
      '<p>Not a watchlist of names someone picked: the whole pre-token universe in the sealed snapshot, scored by the market&rsquo;s own pricing of the same kind of protocol, with a farm plan for each row.</p>' +
      '<div class="kpis">' +
      '<div class="kpi"><span>Watchlist covered</span><b>' + watchCount + ' / ' + DATA.watchlist_size + '</b><small>every watchlist protocol is on the board</small></div>' +
      '<div class="kpi"><span>Protocols scored</span><b>' + total + '</b><small>' + DATA.early_size + ' early signals below the floor</small></div>' +
      '<div class="kpi"><span>Top implied value</span><b>' + (top ? money(top.implied_value_usd) : '—') + '</b><small>' + (top ? esc(top.name) : '—') + '</small></div>' +
      '<div class="kpi"><span>Overall multiple</span><b>' + DATA.overall_multiple.toFixed(2) + 'x</b><small>median mcap / TVL, live tokens</small></div>' +
      '</div></section>' +
      '<div class="controls"><div class="field"><label for="q">Search</label><input type="search" id="q" placeholder="Name, slug or category" value="' + esc(state.q) + '"></div>' +
      '<div class="field"><label for="cat">Category</label><select id="cat"></select></div>' +
      '<label class="check"><input type="checkbox" id="watch" ' + (state.watchlistOnly ? 'checked' : '') + '> Watchlist only</label>' +
      '<div class="tabs" role="group" aria-label="Views">' +
      '<button type="button" data-tab="board" aria-pressed="' + (state.tab === 'board') + '">Board</button>' +
      '<button type="button" data-tab="live" aria-pressed="' + (state.tab === 'live') + '">Live token</button>' +
      '<button type="button" data-tab="comps" aria-pressed="' + (state.tab === 'comps') + '">Comps</button></div>' +
      '<span class="count num">' + (state.tab === 'board' ? filtered().length + ' of ' + total + ' rows' : state.tab === 'live' ? LIVE.length + ' live-token protocols' : COMPS.length + ' categories') + '</span></div>' +
      '<section class="panel" id="panel">' + (state.tab === 'board' ? boardHtml() : state.tab === 'live' ? liveHtml() : compsHtml()) + '</section>' +
      '<section class="panel model"><h2>How the model works</h2>' +
      '<p>The board ranks pre-token protocols by implied value, priced against live-token peers in the same category. Every input comes from the sealed snapshot: TVL, seven-day growth, how long the protocol has run with no token, and the market&rsquo;s own mcap-per-TVL of the same kind of protocol. No name is ever special-cased.</p>' +
      '<div class="formula">implied = TVL × multiple(category) × growth(7d) × maturity(age)\n' +
      'multiple = median mcap/TVL of live tokens in the category (≥3), else the overall median ' + DATA.overall_multiple.toFixed(4) + 'x, clamped to [0.05, 1.20]\n' +
      'growth = 1 + clamp(7d, −50%, +100%) × 0.5 · maturity = 0.7 + 0.3 × min(age, 1095d) / 1095d · age unknown → 365d</div>' +
      '<p class="sub">The comps tab lists every category&rsquo;s multiple and how many live tokens it came from. The board tab&rsquo;s recompute check re-derives each row&rsquo;s value in the page and flags any disagreement.</p></section>' +
      '<p class="sub" style="margin-top:14px">Data: the sealed snapshot as of ' + esc(DATA.as_of) + ' (' + esc(DATA.source) + '). Values are the model&rsquo;s, not promises; a token may never launch.</p>' +
      '</div>' +
      '<dialog class="detail" id="detail"></dialog>';
    var main = document.getElementById('board');
    main.innerHTML = html;
    main.setAttribute('aria-busy', 'false');

    var cat = document.getElementById('cat');
    var cats = [];
    ROWS.forEach(function (r) {
      var c = r.category || 'Other';
      if (cats.indexOf(c) < 0) cats.push(c);
    });
    cats.sort();
    cat.innerHTML = '<option value="">All categories</option>' + cats.map(function (c) {
      return '<option value="' + esc(c) + '"' + (state.category === c ? ' selected' : '') + '>' + esc(c) + '</option>';
    }).join('');

    document.getElementById('q').addEventListener('input', function (e) {
      state.q = e.target.value;
      writeHash();
      render();
      var q = document.getElementById('q');
      q.focus();
      q.setSelectionRange(q.value.length, q.value.length);
    });
    cat.addEventListener('change', function (e) {
      state.category = e.target.value;
      writeHash();
      render();
    });
    document.getElementById('watch').addEventListener('change', function (e) {
      state.watchlistOnly = e.target.checked;
      writeHash();
      render();
    });
    main.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.tab = b.getAttribute('data-tab');
        writeHash();
        render();
      });
    });
    main.querySelectorAll('[data-sort]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-sort');
        if (state.sort === k) state.dir = -state.dir;
        else { state.sort = k; state.dir = -1; }
        writeHash();
        render();
      });
    });
    var clear = main.querySelector('[data-clear]');
    if (clear) clear.addEventListener('click', function () {
      state.q = ''; state.category = ''; state.watchlistOnly = false;
      writeHash();
      render();
    });
    main.querySelectorAll('tbody tr[data-slug]').forEach(function (tr) {
      tr.addEventListener('click', function () { openDetail(tr.getAttribute('data-slug')); });
      tr.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(tr.getAttribute('data-slug')); }
      });
    });

    var dlg = document.getElementById('detail');
    var sel = state.selected ? ROWS.find(function (r) { return r.slug === state.selected; }) : null;
    if (sel && dlg && !dlg.open) {
      dlg.innerHTML = detailHtml(sel);
      dlg.showModal();
      var closeBtn = dlg.querySelector('[data-close]');
      if (closeBtn) closeBtn.addEventListener('click', function () { closeDetail(); });
    }
    if (dlg) {
      dlg.addEventListener('close', function () {
        if (state.selected) { state.selected = null; writeHash(); }
      });
    }
  }

  function openDetail(slug) {
    state.selected = slug;
    writeHash();
    var dlg = document.getElementById('detail');
    var row = ROWS.find(function (r) { return r.slug === slug; });
    if (!dlg || !row) return;
    dlg.innerHTML = detailHtml(row);
    if (!dlg.open) dlg.showModal();
    var closeBtn = dlg.querySelector('[data-close]');
    if (closeBtn) closeBtn.addEventListener('click', function () { closeDetail(); });
  }

  function closeDetail() {
    var dlg = document.getElementById('detail');
    if (dlg && dlg.open) dlg.close();
    state.selected = null;
    writeHash();
  }

  window.addEventListener('hashchange', function () {
    readHash();
    render();
  });
  readHash();
  render();
})();
