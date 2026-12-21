import { apiFetch, esc, showToast, formatNumber, state } from '../api.js';

const ATS_STATUSES = ['applied', 'shortlisted', 'round_1_passed', 'interview', 'selected', 'rejected'];

export async function renderOrganizerView(root) {
  if (!state.user) {
    root.innerHTML = `
      <div class="page-shell">
        <div class="page-hero">
          <div>
            <h1>Organizer &amp; Recruiter ATS Console</h1>
            <p>Manage hosted hackathons, jobs &amp; multi-round candidate pipelines across 50,000+ applications</p>
          </div>
          <button id="orgLoginDemoBtn" class="btn-primary-pill">Switch to Organizer Demo (1-Click)</button>
        </div>
        <div class="panel-card">Sign in as an Organizer (or click the 1-Click Organizer Demo button above) to inspect real ATS candidate pipelines.</div>
      </div>
    `;
    document.getElementById('orgLoginDemoBtn').addEventListener('click', async () => {
      const res = await apiFetch('/api/v1/auth/demo', { method: 'POST', body: { role: 'organizer' } });
      state.user = res.data.user;
      window.dispatchEvent(new CustomEvent('auth-changed'));
      renderOrganizerView(root);
    });
    return;
  }

  const oppsRes = await apiFetch('/api/v1/organizer/opportunities');
  const opps = oppsRes.data.opportunities || [];

  if (!opps.length) {
    root.innerHTML = `
      <div class="page-shell">
        <div class="page-hero">
          <div>
            <h1>Organizer &amp; Recruiter ATS Console</h1>
            <p>Signed in as <strong>${esc(state.user.name)}</strong> (${esc(state.user.role)})</p>
          </div>
          <div style="display:flex;gap:8px">
            <button id="orgHostNewBtn" class="btn-primary-pill">+ Host Opportunity</button>
            <button id="orgDemoSwitchBtn" class="btn-secondary-pill">Load Organizer Demo Listings</button>
          </div>
        </div>
        <div class="panel-card">You haven't hosted any opportunities under this account yet. Click <strong>Host Opportunity</strong> or switch to the <strong>Organizer Demo</strong> account (which owns 25,000+ seeded listings &amp; 50,000+ applicants!).</div>
      </div>
    `;
    document.getElementById('orgHostNewBtn').addEventListener('click', () => document.getElementById('openHostModal')?.click());
    document.getElementById('orgDemoSwitchBtn').addEventListener('click', async () => {
      const res = await apiFetch('/api/v1/auth/demo', { method: 'POST', body: { role: 'organizer' } });
      state.user = res.data.user;
      window.dispatchEvent(new CustomEvent('auth-changed'));
      renderOrganizerView(root);
    });
    return;
  }

  let selectedOppId = opps[0].id;
  let statusFilter = 'all';
  let qFilter = '';

  root.innerHTML = `
    <div class="page-shell">
      <div class="page-hero">
        <div>
          <h1>Organizer ATS &amp; Hiring Pipeline</h1>
          <p>Managing ${opps.length} active listings as <strong>${esc(state.user.name)}</strong></p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button id="atsBatchScoreBtn" class="btn-secondary-pill"><span class="material-icons-outlined" style="font-size:16px">bolt</span>Run Batch ATS Scoring Job</button>
          <button id="atsHostNewBtn" class="btn-primary-pill">+ Host Opportunity</button>
        </div>
      </div>

      <div class="panel-card">
        <div style="display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:12px">
          <label style="font-size:12px;font-weight:600;display:flex;flex-direction:column;gap:5px">
            Select Opportunity
            <select id="atsOppSelect" style="height:38px;padding:0 10px;border-radius:8px;border:1px solid var(--grey-200)">
              ${opps.map((o) => `<option value="${o.id}">${esc(o.title)} (${formatNumber(o.applicantsCount)} applicants)</option>`).join('')}
            </select>
          </label>
          <label style="font-size:12px;font-weight:600;display:flex;flex-direction:column;gap:5px">
            Filter Status
            <select id="atsStatusSelect" style="height:38px;padding:0 10px;border-radius:8px;border:1px solid var(--grey-200)">
              <option value="all">All Stages</option>
              ${ATS_STATUSES.map((s) => `<option value="${s}">${s}</option>`).join('')}
            </select>
          </label>
          <label style="font-size:12px;font-weight:600;display:flex;flex-direction:column;gap:5px">
            Search Applicant / College
            <input type="text" id="atsSearchInput" placeholder="Name, email, or IIT..." style="height:38px;padding:0 10px;border-radius:8px;border:1px solid var(--grey-200)" />
          </label>
        </div>
      </div>

      <div id="atsFunnelRow" class="kpi-grid"></div>

      <div class="panel-card">
        <h3 style="margin-bottom:12px">Candidate Pipeline (Click Stage to Advance Round &amp; Notify Candidate)</h3>
        <div class="data-table-wrap" id="atsTableWrap">Loading applicants...</div>
      </div>
    </div>
  `;

  document.getElementById('atsHostNewBtn').addEventListener('click', () => document.getElementById('openHostModal')?.click());

  async function loadApplicants() {
    const qs = new URLSearchParams();
    if (statusFilter !== 'all') qs.set('status', statusFilter);
    if (qFilter) qs.set('q', qFilter);
    qs.set('limit', '60');

    const res = await apiFetch(`/api/v1/organizer/opportunities/${selectedOppId}/applicants?${qs.toString()}`);
    const { applicants, funnel } = res.data;

    const funnelMap = new Map((funnel || []).map((f) => [f.status, f.count]));
    document.getElementById('atsFunnelRow').innerHTML = ATS_STATUSES.map((st) => `
      <div class="kpi-card">
        <div class="kpi-label">${esc(st.replace(/_/g, ' ').toUpperCase())}</div>
        <div class="kpi-value">${formatNumber(funnelMap.get(st) || 0)}</div>
      </div>
    `).join('');

    const wrap = document.getElementById('atsTableWrap');
    if (!applicants.length) {
      wrap.innerHTML = `<div style="padding:16px;color:var(--grey-800)">No applicants match this filter.</div>`;
      return;
    }

    wrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr><th>Applicant</th><th>College</th><th>Round</th><th>ATS Score</th><th>Stage</th><th>Update Stage</th></tr>
        </thead>
        <tbody>
          ${applicants.map((a) => `
            <tr>
              <td><strong>${esc(a.applicant_name)}</strong><br/><span style="color:var(--grey-800)">${esc(a.applicant_email)}</span></td>
              <td>${esc(a.applicant_college || '-')}</td>
              <td>Round ${a.current_round}</td>
              <td><span class="badge-pill ${a.score >= 85 ? 'green' : 'gold'}">${a.score}</span></td>
              <td><span class="badge-pill">${esc(a.status)}</span></td>
              <td>
                <select class="ats-stage-select" data-app-id="${a.id}" style="height:32px;padding:0 8px;border-radius:6px;border:1px solid var(--grey-200)">
                  ${ATS_STATUSES.map((s) => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    wrap.querySelectorAll('.ats-stage-select').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const nextStatus = sel.value;
        const roundMap = { applied: 1, shortlisted: 2, round_1_passed: 2, interview: 3, selected: 3, rejected: 1 };
        await apiFetch(`/api/v1/organizer/applications/${sel.dataset.appId}`, {
          method: 'PATCH',
          body: { status: nextStatus, currentRound: roundMap[nextStatus] || 1 }
        });
        showToast(`Candidate moved to ${nextStatus}`);
        loadApplicants();
      });
    });
  }

  document.getElementById('atsOppSelect').addEventListener('change', (e) => {
    selectedOppId = Number(e.target.value);
    loadApplicants();
  });
  document.getElementById('atsStatusSelect').addEventListener('change', (e) => {
    statusFilter = e.target.value;
    loadApplicants();
  });
  let tDebounce;
  document.getElementById('atsSearchInput').addEventListener('input', (e) => {
    clearTimeout(tDebounce);
    tDebounce = setTimeout(() => {
      qFilter = e.target.value.trim();
      loadApplicants();
    }, 220);
  });

  document.getElementById('atsBatchScoreBtn').addEventListener('click', async () => {
    const res = await apiFetch(`/api/v1/organizer/opportunities/${selectedOppId}/batch-score`, { method: 'POST' });
    showToast(`Queued background scoring job #${res.data.job.id}`);
    setTimeout(loadApplicants, 900);
  });

  await loadApplicants();
}
