import { apiFetch, esc, showToast, daysRemainingLabel, formatNumber, state } from '../api.js';

export async function renderExploreView(root, params) {
  const initialState = {
    q: params.get('q') || '',
    category: params.get('category') || 'all',
    domain: params.get('domain') || '',
    mode: params.get('mode') || '',
    location: params.get('location') || '',
    difficulty: params.get('difficulty') || '',
    paidOnly: params.get('paidOnly') === '1',
    featured: params.get('featured') === '1',
    sort: params.get('sort') || (params.get('q') ? 'relevance' : 'popular'),
    explain: true,
    bypassCache: false
  };

  let cursor = '';
  let items = [];

  root.innerHTML = `
    <div class="page-shell">
      <div class="page-hero">
        <div>
          <h1>Explore 25,000+ Opportunities</h1>
          <p>Real SQLite FTS5 BM25 Full-Text Search, Multi-Facet Filtering &amp; O(log N) Keyset Cursor Pagination</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a href="#/bigdata" class="btn-secondary-pill"><span class="material-icons-outlined" style="font-size:16px">analytics</span>Benchmark FTS5 vs LIKE</a>
          <button id="expOpenHostBtn" class="btn-primary-pill"><span class="material-icons-outlined" style="font-size:16px">add</span>Host Opportunity</button>
        </div>
      </div>

      <div class="explore-layout">
        <aside class="facet-sidebar">
          <div class="facet-group">
            <h4>FTS5 Full-Text Query</h4>
            <input type="text" id="expSearchInput" placeholder="e.g. Kafka, AI, Bengaluru..." value="${esc(initialState.q)}" />
          </div>

          <div class="facet-group">
            <h4>Category</h4>
            <select id="expCategory">
              <option value="all">All Categories</option>
              <option value="competition">Competitions</option>
              <option value="hackathon">Hackathons</option>
              <option value="internship">Internships</option>
              <option value="job">Jobs</option>
              <option value="quiz">Quizzes</option>
              <option value="scholarship">Scholarships</option>
              <option value="workshop">Workshops</option>
            </select>
          </div>

          <div class="facet-group">
            <h4>Domain</h4>
            <select id="expDomain">
              <option value="">All Domains</option>
            </select>
          </div>

          <div class="facet-group">
            <h4>Work Mode</h4>
            <select id="expMode">
              <option value="">Any Mode</option>
              <option value="Online">Online</option>
              <option value="Hybrid">Hybrid</option>
              <option value="In Office">In Office</option>
              <option value="Work from Home">Work from Home</option>
            </select>
          </div>

          <div class="facet-group">
            <h4>City / Location</h4>
            <select id="expLocation">
              <option value="">All Locations</option>
            </select>
          </div>

          <div class="facet-group">
            <h4>Sort Ranking</h4>
            <select id="expSort">
              <option value="popular">Popularity Score</option>
              <option value="relevance">BM25 Relevance (FTS5)</option>
              <option value="latest">Newest First</option>
              <option value="stipend">Highest Stipend / Prize</option>
              <option value="deadline">Closing Soonest</option>
            </select>
          </div>

          <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;cursor:pointer">
            <input type="checkbox" id="expPaidOnly" ${initialState.paidOnly ? 'checked' : ''} /> Paid / Prize Pool Only
          </label>

          <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;cursor:pointer">
            <input type="checkbox" id="expBypassCache" /> Bypass LRU Cache (Test Cold DB)
          </label>

          <button id="expResetBtn" class="btn-secondary-pill" style="justify-content:center">Reset All Filters</button>
        </aside>

        <div style="display:flex;flex-direction:column;gap:16px">
          <div class="telemetry-strip" id="expTelemetryStrip">
            <div><strong id="expMatchCount">0</strong> matching opportunities</div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <span class="badge-pill" id="expQueryMs">Query: -- ms</span>
              <span class="badge-pill green" id="expCacheStatus">Cache: --</span>
              <button class="btn-secondary-pill" id="toggleExplainBtn" style="height:28px;font-size:11px">SQL Query Plan</button>
            </div>
          </div>

          <div id="expExplainPanel" class="explain-box" style="display:none"></div>

          <div class="opp-grid" id="expResultsGrid">Loading opportunities...</div>

          <div style="display:flex;justify-content:center;padding:8px 0">
            <button id="expLoadMoreBtn" class="btn-primary-pill" style="display:none">Load Next Page (Cursor Seek)</button>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('expCategory').value = initialState.category;
  document.getElementById('expMode').value = initialState.mode;
  document.getElementById('expSort').value = initialState.sort;

  document.getElementById('expOpenHostBtn').addEventListener('click', () => {
    document.getElementById('openHostModal')?.click();
  });

  const explainPanel = document.getElementById('expExplainPanel');
  document.getElementById('toggleExplainBtn').addEventListener('click', () => {
    explainPanel.style.display = explainPanel.style.display === 'none' ? 'block' : 'none';
  });

  let facetsPopulated = false;

  async function fetchPage(append = false) {
    if (!append) cursor = '';
    const qs = new URLSearchParams();
    const q = document.getElementById('expSearchInput').value.trim();
    const cat = document.getElementById('expCategory').value;
    const dom = document.getElementById('expDomain').value;
    const mode = document.getElementById('expMode').value;
    const loc = document.getElementById('expLocation').value;
    const sort = document.getElementById('expSort').value;
    const paidOnly = document.getElementById('expPaidOnly').checked;
    const bypassCache = document.getElementById('expBypassCache').checked;

    if (q) qs.set('q', q);
    if (cat && cat !== 'all') qs.set('category', cat);
    if (dom) qs.set('domain', dom);
    if (mode) qs.set('mode', mode);
    if (loc) qs.set('location', loc);
    if (paidOnly) qs.set('paidOnly', '1');
    if (initialState.featured) qs.set('featured', '1');
    if (sort) qs.set('sort', sort);
    if (cursor) qs.set('cursor', cursor);
    if (bypassCache) qs.set('bypassCache', '1');
    qs.set('explain', '1');
    qs.set('limit', '18');

    const res = await apiFetch(`/api/v1/opportunities?${qs.toString()}`);
    const d = res.data;

    if (!facetsPopulated && d.facets) {
      facetsPopulated = true;
      const domSel = document.getElementById('expDomain');
      for (const f of d.facets.domains || []) {
        const opt = document.createElement('option');
        opt.value = f.key;
        opt.textContent = `${f.key} (${formatNumber(f.count)})`;
        domSel.appendChild(opt);
      }
      if (initialState.domain) domSel.value = initialState.domain;

      const locSel = document.getElementById('expLocation');
      const seenLocs = new Set(['']);
      for (const f of d.facets.locations || []) {
        seenLocs.add(f.key);
        const opt = document.createElement('option');
        opt.value = f.key;
        opt.textContent = `${f.key} (${formatNumber(f.count)})`;
        locSel.appendChild(opt);
      }
      if (initialState.location && !seenLocs.has(initialState.location)) {
        const opt = document.createElement('option');
        opt.value = initialState.location;
        opt.textContent = initialState.location;
        locSel.appendChild(opt);
      }
      if (initialState.location) locSel.value = initialState.location;
    }

    document.getElementById('expMatchCount').textContent = formatNumber(d.totalMatched);
    document.getElementById('expQueryMs').textContent = `Query: ${d.queryTimeMs} ms`;
    const cacheEl = document.getElementById('expCacheStatus');
    cacheEl.textContent = `Cache: ${d.cacheStatus}`;
    cacheEl.className = `badge-pill ${d.cacheStatus === 'HIT' ? 'green' : 'gold'}`;

    if (d.explainPlan) {
      explainPanel.textContent = `SQLite EXPLAIN QUERY PLAN:\n` +
        d.explainPlan.map((p) => `  [id=${p.id} parent=${p.parent}] ${p.detail}`).join('\n') +
        (d.nextCursor ? `\nNext Keyset Cursor Token: ${d.nextCursor}` : '');
    }

    items = append ? items.concat(d.items) : d.items;
    cursor = d.nextCursor || '';

    const loadMoreBtn = document.getElementById('expLoadMoreBtn');
    loadMoreBtn.style.display = d.hasMore ? 'inline-flex' : 'none';
    renderGrid();
  }

  function renderGrid() {
    const grid = document.getElementById('expResultsGrid');
    if (!items.length) {
      grid.innerHTML = `<div class="panel-card" style="grid-column:1/-1;text-align:center;color:var(--grey-800)">No matching opportunities found. Try broadening your FTS5 query or resetting filters.</div>`;
      return;
    }
    grid.innerHTML = items.map((item) => `
      <article class="opp-card" data-open-id="${item.id}">
        <div class="opp-top">
          <div class="org-logo">${esc(item.orgLogo)}</div>
          <div style="flex:1;min-width:0">
            <div class="opp-title">${item.snippet ? item.snippet : esc(item.title)}</div>
            <div class="opp-org">${esc(item.orgName)} · ${esc(item.domain)}</div>
          </div>
          <button class="heart-btn material-icons-outlined ${item.bookmarked ? 'liked' : ''}" data-bm="${item.id}" title="Bookmark">
            ${item.bookmarked ? 'favorite' : 'favorite_border'}
          </button>
        </div>
        <div class="opp-tags-row" style="padding-top:10px">
          <span class="badge-pill">${esc(item.category)}</span>
          <span class="badge-pill purple">${esc(item.difficulty)}</span>
          <span class="badge-pill">${formatNumber(item.applicantsCount)} applied</span>
        </div>
        <div class="opp-bottom">
          <span class="opp-meta ${item.isPaid ? 'salary' : ''}">
            <span class="material-icons-outlined" style="font-size:15px">${item.isPaid ? 'payments' : 'emoji_events'}</span>
            ${esc(item.rewardLabel)}
          </span>
          <span class="opp-meta">
            <span class="material-icons-outlined" style="font-size:15px">schedule</span>
            ${daysRemainingLabel(item.deadlineAt)} · ${esc(item.location)}
          </span>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('[data-open-id]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-bm]')) return;
        location.hash = `#/opportunity/${card.dataset.openId}`;
      });
    });

    grid.querySelectorAll('[data-bm]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!state.user) {
          showToast('Sign in to bookmark opportunities');
          document.getElementById('authActionBtn')?.click();
          return;
        }
        try {
          const res = await apiFetch(`/api/v1/opportunities/${btn.dataset.bm}/bookmark`, { method: 'POST' });
          btn.classList.toggle('liked', res.data.bookmarked);
          btn.textContent = res.data.bookmarked ? 'favorite' : 'favorite_border';
          showToast(res.data.bookmarked ? 'Bookmarked!' : 'Bookmark removed');
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  }

  let debounceTimer;
  document.getElementById('expSearchInput').addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => fetchPage(false), 220);
  });

  ['expCategory', 'expDomain', 'expMode', 'expLocation', 'expSort', 'expPaidOnly', 'expBypassCache'].forEach((id) => {
    document.getElementById(id).addEventListener('change', () => fetchPage(false));
  });

  document.getElementById('expLoadMoreBtn').addEventListener('click', () => fetchPage(true));

  document.getElementById('expResetBtn').addEventListener('click', () => {
    initialState.featured = false;
    document.getElementById('expSearchInput').value = '';
    document.getElementById('expCategory').value = 'all';
    document.getElementById('expDomain').value = '';
    document.getElementById('expMode').value = '';
    document.getElementById('expLocation').value = '';
    document.getElementById('expSort').value = 'popular';
    document.getElementById('expPaidOnly').checked = false;
    document.getElementById('expBypassCache').checked = false;
    fetchPage(false);
  });

  await fetchPage(false);
}
