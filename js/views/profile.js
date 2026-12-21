import { apiFetch, esc, showToast, formatNumber, state } from '../api.js';

export async function renderProfileView(root) {
  if (!state.user) {
    root.innerHTML = `
      <div class="page-shell">
        <div class="page-hero">
          <div>
            <h1>My Portfolio, Applications &amp; Bookmarks</h1>
            <p>Sign in or choose a 1-click Demo Account to inspect your personalized Unstop profile</p>
          </div>
          <button id="profDemoBtn" class="btn-primary-pill">1-Click Candidate Demo</button>
        </div>
      </div>
    `;
    document.getElementById('profDemoBtn').addEventListener('click', async () => {
      const res = await apiFetch('/api/v1/auth/demo', { method: 'POST', body: { role: 'candidate' } });
      state.user = res.data.user;
      window.dispatchEvent(new CustomEvent('auth-changed'));
      renderProfileView(root);
    });
    return;
  }

  const [appsRes, bmRes] = await Promise.all([
    apiFetch('/api/v1/my/applications'),
    apiFetch('/api/v1/my/bookmarks')
  ]);

  const u = state.user;
  const applications = appsRes.data.applications || [];
  const bookmarks = bmRes.data.items || [];

  root.innerHTML = `
    <div class="page-shell">
      <div class="page-hero">
        <div style="display:flex;gap:14px;align-items:center">
          <div class="org-logo" style="width:62px;height:62px;border-radius:50%;background:var(--primary-700);color:#fff;font-size:20px">${esc(u.avatar_initials)}</div>
          <div>
            <h1>${esc(u.name)} ${u.is_pro ? '<span class="badge-pill gold">PRO</span>' : ''}</h1>
            <p>${esc(u.degree)} · ${esc(u.college)} · ${esc(u.city)} · Role: <strong>${esc(u.role)}</strong></p>
          </div>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <span class="badge-pill purple">XP: ${formatNumber(u.xp_points)}</span>
          <span class="badge-pill gold">Streak: ${u.streak_days}d</span>
          <button id="logoutBtn" class="btn-secondary-pill">Sign Out</button>
        </div>
      </div>

      <div class="two-col-grid">
        <div class="panel-card">
          <h3 style="margin-bottom:12px">Edit Profile (Persisted in SQLite)</h3>
          <form id="editProfileForm" class="host-form">
            <div class="form-row">
              <label>Full Name <input type="text" id="profName" value="${esc(u.name)}" required /></label>
              <label>City <input type="text" id="profCity" value="${esc(u.city)}" /></label>
            </div>
            <div class="form-row">
              <label>College / Org <input type="text" id="profCollege" value="${esc(u.college)}" /></label>
              <label>Degree / Title <input type="text" id="profDegree" value="${esc(u.degree)}" /></label>
            </div>
            <label>Skills (comma separated) <input type="text" id="profSkills" value="${esc((u.skills || []).join(', '))}" /></label>
            <label>Bio <textarea id="profBio" rows="2">${esc(u.bio || '')}</textarea></label>
            <button type="submit" class="btn-primary-pill">Save Profile</button>
          </form>
        </div>

        <div class="panel-card">
          <h3 style="margin-bottom:12px">Saved Bookmarks (${bookmarks.length})</h3>
          ${bookmarks.length ? `
            <div style="display:flex;flex-direction:column;gap:8px">
              ${bookmarks.map((b) => `
                <a href="#/opportunity/${b.id}" style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:10px;background:var(--grey-50);border:1px solid var(--grey-200)">
                  <div>
                    <strong style="font-size:13px">${esc(b.title)}</strong>
                    <div style="font-size:11px;color:var(--grey-800)">${esc(b.orgName)} · ${esc(b.location)}</div>
                  </div>
                  <span class="badge-pill">${esc(b.rewardLabel)}</span>
                </a>
              `).join('')}
            </div>
          ` : `<p style="font-size:13px;color:var(--grey-800)">No bookmarks saved yet. Heart any opportunity in Explore!</p>`}
        </div>
      </div>

      <div class="panel-card">
        <h3 style="margin-bottom:12px">My Applications &amp; Round Tracker (${applications.length})</h3>
        ${applications.length ? `
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>Opportunity</th><th>Organization</th><th>Category</th><th>Reward</th><th>Round</th><th>ATS Status</th></tr></thead>
              <tbody>
                ${applications.map((a) => `
                  <tr>
                    <td><a href="#/opportunity/${a.opportunity_id}" style="color:var(--blue-700);font-weight:600">${esc(a.opp_title)}</a></td>
                    <td>${esc(a.org_name)}</td>
                    <td><span class="badge-pill">${esc(a.category)}</span></td>
                    <td>${esc(a.reward_label)}</td>
                    <td>Round ${a.current_round}</td>
                    <td><span class="badge-pill ${a.status === 'selected' || a.status === 'shortlisted' ? 'green' : 'gold'}">${esc(a.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `<p style="font-size:13px;color:var(--grey-800)">You have not applied to any opportunities yet. <a href="#/explore" style="color:var(--blue-700);font-weight:600">Explore 25,000+ listings →</a></p>`}
      </div>
    </div>
  `;

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await apiFetch('/api/v1/auth/logout', { method: 'POST' });
    state.user = null;
    window.dispatchEvent(new CustomEvent('auth-changed'));
    location.hash = '#/home';
    showToast('Signed out');
  });

  document.getElementById('editProfileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const skills = document.getElementById('profSkills').value.split(',').map((s) => s.trim()).filter(Boolean);
    const res = await apiFetch('/api/v1/auth/me', {
      method: 'PATCH',
      body: {
        name: document.getElementById('profName').value,
        city: document.getElementById('profCity').value,
        college: document.getElementById('profCollege').value,
        degree: document.getElementById('profDegree').value,
        bio: document.getElementById('profBio').value,
        skills
      }
    });
    state.user = res.data.user;
    window.dispatchEvent(new CustomEvent('auth-changed'));
    showToast('Profile saved to SQLite!');
    renderProfileView(root);
  });
}
