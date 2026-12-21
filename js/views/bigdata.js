import { apiFetch, esc, showToast, formatNumber, onSseEvent } from '../api.js';

export async function renderBigDataView(root) {
  root.innerHTML = `<div class="page-shell"><div class="panel-card">Loading Big-Data &amp; Backend Telemetry Inspector...</div></div>`;

  let cleanupSse = null;

  async function loadOverview(bypassCache = false) {
    const res = await apiFetch(`/api/v1/bigdata/overview${bypassCache ? '?bypassCache=1' : ''}`);
    return res.data;
  }

  let data = await loadOverview(false);
  let talentRes = await apiFetch('/api/v1/talent?limit=10');

  function renderAll() {
    const tc = data.tableCounts;
    const maxDomain = Math.max(1, ...(data.byDomain || []).map((d) => d.count));
    const maxFunnel = Math.max(1, ...(data.applicationFunnel || []).map((f) => f.count));

    root.innerHTML = `
      <div class="page-shell">
        <div class="page-hero">
          <div>
            <h1>Big-Data &amp; Backend Architecture Inspector</h1>
            <p>Live SQLite 3 (WAL + FTS5 BM25), LRU Cache Layer, Keyset Pagination, Async Worker Queue &amp; Real-Time SSE Telemetry</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button id="bdRefreshColdBtn" class="btn-secondary-pill">Refresh (Bypass Cache)</button>
            <button id="bdClearCacheBtn" class="btn-secondary-pill">Flush LRU Cache</button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">Total Indexed SQLite Rows</div>
            <div class="kpi-value">${formatNumber(data.totalIndexedRows)}</div>
            <div class="kpi-sub">${formatNumber(tc.opportunities)} Opps · ${formatNumber(tc.applications)} Apps · ${formatNumber(tc.talentProfiles)} Profiles</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">SQLite Storage Engine</div>
            <div class="kpi-value">${data.storage.dbSizeMB} MB</div>
            <div class="kpi-sub">Journal: ${esc(String(data.storage.journalMode).toUpperCase())} · ${formatNumber(data.storage.pageCount)} pages</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">In-Memory LRU Cache</div>
            <div class="kpi-value" id="bdCacheHitPct">${data.cache.hitRatePct}%</div>
            <div class="kpi-sub" id="bdCacheDetail">${data.cache.hits} Hits / ${data.cache.misses} Misses (${data.cache.entries} keys)</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">API P95 Latency</div>
            <div class="kpi-value" id="bdP95">${data.telemetry.latency.p95Ms} ms</div>
            <div class="kpi-sub" id="bdReqSummary">${formatNumber(data.telemetry.apiRequests)} API calls · ${data.telemetry.activeSseClients} SSE clients</div>
          </div>
        </div>

        <!-- Live Benchmark Lab -->
        <div class="panel-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:14px">
            <div>
              <h3>Interactive SQL &amp; Index Benchmark Lab (Runs Live on ${formatNumber(tc.opportunities)} Opportunities)</h3>
              <p style="font-size:12px;color:var(--grey-800)">Compare FTS5 BM25 inverted index vs LIKE full scan, Keyset Cursor vs OFFSET 18000, and Materialized Rollups vs Raw GROUP BY.</p>
            </div>
            <form id="benchForm" style="display:flex;gap:8px">
              <input type="text" id="benchKeyword" value="Kafka" placeholder="Keyword..." style="height:36px;padding:0 12px;border-radius:8px;border:1px solid var(--grey-200);font-size:13px" />
              <button type="submit" class="btn-primary-pill" style="height:36px">Run Live Benchmark</button>
            </form>
          </div>
          <div id="benchResultsBox">Click <strong>Run Live Benchmark</strong> to measure actual microsecond query latencies and inspect SQLite <code>EXPLAIN QUERY PLAN</code>.</div>
        </div>

        <!-- Async Background Worker Queue -->
        <div class="panel-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:14px">
            <div>
              <h3>Async Background Worker Queue (SQLite-backed + Live SSE)</h3>
              <p style="font-size:12px;color:var(--grey-800)">Trigger non-blocking ingestion, FTS5 indexing, or materialized analytics rollups.</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn-primary-pill bd-job-btn" data-job="BULK_OPPORTUNITY_INGEST" data-count="3000" style="height:36px">+ Ingest 3,000 Rows</button>
              <button class="btn-secondary-pill bd-job-btn" data-job="ANALYTICS_ROLLUP">Rebuild Daily Rollups</button>
              <button class="btn-secondary-pill bd-job-btn" data-job="RECOMPUTE_RANKINGS">Recompute Popularity</button>
            </div>
          </div>
          <div class="data-table-wrap" id="bdJobsTable">
            ${renderJobsTable(data.jobs || [])}
          </div>
        </div>

        <!-- SQL Aggregations Charts -->
        <div class="two-col-grid">
          <div class="panel-card">
            <h3 style="margin-bottom:12px">Top Domains (From <code>daily_aggregates</code> Rollup)</h3>
            <div class="chart-bars">
              ${(data.byDomain || []).map((d) => `
                <div class="bar-row">
                  <span>${esc(d.domain)}</span>
                  <div class="bar-track"><div class="bar-fill" style="width:${Math.round((d.count / maxDomain) * 100)}%"></div></div>
                  <strong>${formatNumber(d.count)}</strong>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="panel-card">
            <h3 style="margin-bottom:12px">ATS Funnel (${formatNumber(tc.applications)} Applications)</h3>
            <div class="chart-bars">
              ${(data.applicationFunnel || []).map((f) => `
                <div class="bar-row">
                  <span>${esc(f.status)}</span>
                  <div class="bar-track"><div class="bar-fill" style="width:${Math.round((f.count / maxFunnel) * 100)}%;background:linear-gradient(90deg,#03743D,#05C165)"></div></div>
                  <strong>${formatNumber(f.count)}</strong>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- 25,000+ Talent Profiles Directory Browser -->
        <div class="panel-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:12px">
            <div>
              <h3>25,000+ Candidate Talent Index</h3>
              <p style="font-size:12px;color:var(--grey-800)">Query indexed student &amp; developer profiles by college, skill, or city.</p>
            </div>
            <div style="display:flex;gap:8px">
              <input type="text" id="talentSearchInput" placeholder="e.g. IIT, Kafka, Bengaluru..." style="height:36px;padding:0 12px;border-radius:8px;border:1px solid var(--grey-200);font-size:13px" />
              <button id="talentSearchBtn" class="btn-secondary-pill">Search 25K</button>
            </div>
          </div>
          <div id="talentTableWrap">${renderTalentTable(talentRes.data)}</div>
        </div>

        <!-- Live API Telemetry Request Log -->
        <div class="panel-card">
          <h3 style="margin-bottom:10px">Recent Backend API Trace Log (Live Ring Buffer)</h3>
          <div class="data-table-wrap" id="bdLogsTable">
            ${renderLogsTable(data.telemetry.recentLogs || [])}
          </div>
        </div>
      </div>
    `;

    bindEvents();
  }

  function renderJobsTable(jobs) {
    if (!jobs.length) return `<div style="font-size:12px;color:var(--grey-800)">No background jobs queued yet. Click "+ Ingest 3,000 Rows" above to watch the worker run!</div>`;
    return `
      <table class="data-table">
        <thead><tr><th>Job ID</th><th>Type</th><th>Status</th><th>Progress</th><th>Result Summary</th></tr></thead>
        <tbody>
          ${jobs.map((j) => `
            <tr>
              <td class="mono">#${j.id}</td>
              <td><strong>${esc(j.job_type)}</strong></td>
              <td><span class="badge-pill ${j.status === 'completed' ? 'green' : j.status === 'failed' ? 'red' : 'gold'}">${esc(j.status)}</span></td>
              <td>${j.progress_pct}%</td>
              <td class="mono" style="font-size:11px">${j.result ? esc(JSON.stringify(j.result)) : (j.error_text ? esc(j.error_text) : 'Processing...')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function renderTalentTable(tData) {
    const rows = tData.profiles || [];
    return `
      <div style="font-size:12px;color:var(--grey-800);margin-bottom:8px">
        Matched <strong>${formatNumber(tData.total)}</strong> profiles in <span class="badge-pill">${tData.queryTimeMs} ms</span>
      </div>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>Name</th><th>College</th><th>Degree</th><th>City</th><th>Domain</th><th>Skills</th><th>XP</th></tr></thead>
          <tbody>
            ${rows.map((p) => `
              <tr>
                <td><strong>${esc(p.full_name)}</strong></td>
                <td>${esc(p.college)}</td>
                <td>${esc(p.degree)} '${String(p.grad_year).slice(-2)}</td>
                <td>${esc(p.city)}</td>
                <td>${esc(p.primary_domain)}</td>
                <td>${esc(p.skills_text)}</td>
                <td><strong>${formatNumber(p.xp_points)}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderLogsTable(logs) {
    return `
      <table class="data-table">
        <thead><tr><th>Time</th><th>Method</th><th>Path</th><th>Status</th><th>Cache</th><th>Latency</th></tr></thead>
        <tbody>
          ${logs.slice(0, 12).map((l) => `
            <tr>
              <td class="mono" style="font-size:11px">${esc(l.ts.slice(11, 23))}</td>
              <td><span class="badge-pill">${esc(l.method)}</span></td>
              <td class="mono" style="font-size:11px">${esc(l.path)}</td>
              <td><span class="badge-pill ${l.status < 400 ? 'green' : 'red'}">${l.status}</span></td>
              <td><span class="badge-pill ${l.cacheStatus === 'HIT' ? 'green' : 'gold'}">${esc(l.cacheStatus)}</span></td>
              <td class="mono">${l.durationMs} ms</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function bindEvents() {
    document.getElementById('bdRefreshColdBtn').addEventListener('click', async () => {
      data = await loadOverview(true);
      renderAll();
      showToast(`Cold DB reload completed in ${data.queryTimeMs} ms`);
    });

    document.getElementById('bdClearCacheBtn').addEventListener('click', async () => {
      const res = await apiFetch('/api/v1/bigdata/cache/clear', { method: 'POST' });
      showToast(`Cleared ${res.data.clearedEntries} LRU cache entries`);
      data = await loadOverview(false);
      renderAll();
    });

    document.getElementById('benchForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const keyword = document.getElementById('benchKeyword').value.trim() || 'Kafka';
      const res = await apiFetch('/api/v1/bigdata/benchmark', { method: 'POST', body: { keyword } });
      const bms = res.data.benchmarks || [];
      document.getElementById('benchResultsBox').innerHTML = `
        <div style="display:flex;flex-direction:column;gap:12px">
          ${bms.map((b) => `
            <div style="padding:14px;border-radius:12px;background:var(--grey-50);border:1px solid var(--grey-200)">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
                <strong>${esc(b.name)}</strong>
                <span class="badge-pill green">${b.speedup}x Faster with Index/Rollup</span>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:12px">
                <div style="background:#fff;padding:10px;border-radius:8px;border:1px solid #B7EACD">
                  <div style="color:var(--green-900);font-weight:700">${esc(b.fastLabel)}</div>
                  <div class="mono" style="font-size:16px;font-weight:800;margin:4px 0">${b.fastMs} ms</div>
                  ${b.fastPlan ? `<div class="mono" style="font-size:10px;color:var(--grey-800)">${b.fastPlan.map(esc).join(' | ')}</div>` : ''}
                </div>
                <div style="background:#fff;padding:10px;border-radius:8px;border:1px solid #F7B7C6">
                  <div style="color:#B81D4D;font-weight:700">${esc(b.slowLabel)}</div>
                  <div class="mono" style="font-size:16px;font-weight:800;margin:4px 0">${b.slowMs} ms</div>
                  ${b.slowPlan ? `<div class="mono" style="font-size:10px;color:var(--grey-800)">${b.slowPlan.map(esc).join(' | ')}</div>` : ''}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    });

    root.querySelectorAll('.bd-job-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const res = await apiFetch('/api/v1/bigdata/jobs', {
          method: 'POST',
          body: { jobType: btn.dataset.job, count: Number(btn.dataset.count || 3000) }
        });
        showToast(`Queued ${res.data.job.job_type} (Job #${res.data.job.id})`);
      });
    });

    const runTalentSearch = async () => {
      const q = document.getElementById('talentSearchInput').value.trim();
      talentRes = await apiFetch(`/api/v1/talent?q=${encodeURIComponent(q)}&limit=10`);
      document.getElementById('talentTableWrap').innerHTML = renderTalentTable(talentRes.data);
    };
    document.getElementById('talentSearchBtn').addEventListener('click', runTalentSearch);
    document.getElementById('talentSearchInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runTalentSearch();
    });
  }

  renderAll();

  cleanupSse = onSseEvent(async (eventName, payload) => {
    if (!document.getElementById('bdCacheHitPct')) {
      if (cleanupSse) cleanupSse();
      return;
    }
    if (eventName === 'telemetry_tick' && payload) {
      document.getElementById('bdCacheHitPct').textContent = `${payload.cache.hitRatePct}%`;
      document.getElementById('bdCacheDetail').textContent = `${payload.cache.hits} Hits / ${payload.cache.misses} Misses (${payload.cache.entries} keys)`;
      document.getElementById('bdP95').textContent = `${payload.telemetry.latency.p95Ms} ms`;
      document.getElementById('bdReqSummary').textContent = `${formatNumber(payload.telemetry.apiRequests)} API calls · ${payload.telemetry.activeSseClients} SSE clients`;
      const logsEl = document.getElementById('bdLogsTable');
      if (logsEl) logsEl.innerHTML = renderLogsTable(payload.telemetry.recentLogs || []);
    } else if (eventName === 'job_update') {
      const jobsRes = await apiFetch('/api/v1/bigdata/jobs');
      const jobsEl = document.getElementById('bdJobsTable');
      if (jobsEl) jobsEl.innerHTML = renderJobsTable(jobsRes.data.jobs || []);
      if (payload && payload.status === 'completed') {
        data = await loadOverview(true);
        renderAll();
      }
    }
  });
}
