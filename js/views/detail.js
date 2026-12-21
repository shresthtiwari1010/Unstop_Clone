import { apiFetch, esc, showToast, daysRemainingLabel, formatNumber, state } from '../api.js';

export async function renderDetailView(root, idOrSlug) {
  root.innerHTML = `<div class="page-shell"><div class="panel-card">Loading opportunity details...</div></div>`;

  let payload;
  try {
    const res = await apiFetch(`/api/v1/opportunities/${encodeURIComponent(idOrSlug)}`);
    payload = res.data;
  } catch (err) {
    root.innerHTML = `<div class="page-shell"><div class="panel-card"><h2>Not Found</h2><p>${esc(err.message)}</p><a href="#/explore" class="btn-primary-pill" style="margin-top:12px">Back to Explore</a></div></div>`;
    return;
  }

  const opp = payload.opportunity;
  let userApp = payload.userApplication;
  let userTeam = payload.userTeam;

  root.innerHTML = `
    <div class="page-shell">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
        <a href="#/explore" class="btn-secondary-pill">← Back to Explore</a>
        <div style="display:flex;gap:8px;align-items:center">
          <span class="badge-pill">${esc(opp.category.toUpperCase())}</span>
          <span class="badge-pill purple">${esc(opp.domain)}</span>
          <button id="detailBookmarkBtn" class="btn-secondary-pill">
            <span class="material-icons-outlined" style="font-size:16px;color:${opp.bookmarked ? '#E9407A' : 'inherit'}">${opp.bookmarked ? 'favorite' : 'favorite_border'}</span>
            ${opp.bookmarked ? 'Bookmarked' : 'Save'}
          </button>
        </div>
      </div>

      <div class="page-hero">
        <div style="display:flex;gap:16px;align-items:center">
          <div class="org-logo" style="width:68px;height:68px;font-size:20px">${esc(opp.orgLogo)}</div>
          <div>
            <h1>${esc(opp.title)}</h1>
            <p><strong>${esc(opp.orgName)}</strong> · ${esc(opp.mode)} · ${esc(opp.location)} · ${daysRemainingLabel(opp.deadlineAt)}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
              <span class="badge-pill green">${esc(opp.rewardLabel)}</span>
              <span class="badge-pill">${formatNumber(opp.applicantsCount)} Applicants</span>
              <span class="badge-pill">${formatNumber(opp.viewsCount)} Views</span>
              <span class="badge-pill gold">Team Size: ${opp.teamSizeMin} - ${opp.teamSizeMax}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="detail-grid">
        <div style="display:flex;flex-direction:column;gap:20px">
          <div class="panel-card">
            <h3 style="margin-bottom:10px">About This Opportunity</h3>
            <p style="font-size:14px;color:var(--grey-1100);line-height:1.6">${esc(opp.description)}</p>
            <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--grey-200);font-size:13px">
              <strong>Eligibility:</strong> ${esc(opp.eligibility)}<br/>
              <strong>Difficulty:</strong> ${esc(opp.difficulty)} · <strong>Sub-Type:</strong> ${esc(opp.subType)}
            </div>
          </div>

          <div class="panel-card">
            <h3 style="margin-bottom:14px">Stages &amp; Round Timeline</h3>
            <div class="round-timeline">
              ${(opp.rounds || []).map((r) => `
                <div class="round-step">
                  <div class="round-num">${esc(r.round)}</div>
                  <div style="flex:1">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                      <strong style="font-size:14px">${esc(r.name)}</strong>
                      <span class="badge-pill ${r.status === 'Live' ? 'green' : ''}">${esc(r.status || 'Scheduled')}</span>
                    </div>
                    <div style="font-size:12px;color:var(--grey-800);margin-top:4px">${esc(r.window || '')}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          ${(payload.related && payload.related.length) ? `
            <div class="panel-card">
              <h3 style="margin-bottom:12px">Similar Opportunities in ${esc(opp.domain)}</h3>
              <div class="opp-grid">
                ${payload.related.map((r) => `
                  <a href="#/opportunity/${r.id}" class="opp-card">
                    <div class="opp-top">
                      <div class="org-logo">${esc(r.orgLogo)}</div>
                      <div>
                        <div class="opp-title">${esc(r.title)}</div>
                        <div class="opp-org">${esc(r.orgName)}</div>
                      </div>
                    </div>
                    <div class="opp-bottom">
                      <span class="opp-meta salary">${esc(r.rewardLabel)}</span>
                      <span class="opp-meta">${esc(r.location)}</span>
                    </div>
                  </a>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>

        <aside style="display:flex;flex-direction:column;gap:18px">
          <div class="panel-card" id="applyCard">
            <h3 style="margin-bottom:10px">Registration &amp; Application</h3>
            ${userApp ? `
              <div class="modal-alert" style="background:var(--green-50);color:var(--green-900);margin-bottom:0">
                <span class="material-icons-outlined">check_circle</span>
                <div>
                  <strong>Applied!</strong> Status: <code>${esc(userApp.status)}</code> (Round ${esc(userApp.current_round)})
                  <div style="font-size:11px;margin-top:2px">ATS Score: ${esc(userApp.score)} / 100</div>
                </div>
              </div>
            ` : `
              <form id="applyForm" class="host-form">
                <label>
                  Why are you a strong fit / Portfolio link?
                  <textarea id="resumeNote" rows="3" placeholder="Highlight relevant skills, GitHub projects, or case competition wins..."></textarea>
                </label>
                <button type="submit" class="btn-primary-pill full-width">
                  ${state.user ? 'Submit Application' : 'Sign In & Apply'}
                </button>
              </form>
            `}
          </div>

          ${opp.teamSizeMax > 1 ? `
            <div class="panel-card" id="teamCard">
              <h3 style="margin-bottom:10px">Team Formation (Max ${opp.teamSizeMax})</h3>
              <div id="teamBody"></div>
            </div>
          ` : ''}
        </aside>
      </div>
    </div>
  `;

  document.getElementById('detailBookmarkBtn')?.addEventListener('click', async () => {
    if (!state.user) {
      showToast('Sign in to bookmark opportunities');
      document.getElementById('authActionBtn')?.click();
      return;
    }
    const res = await apiFetch(`/api/v1/opportunities/${opp.id}/bookmark`, { method: 'POST' });
    opp.bookmarked = res.data.bookmarked;
    renderDetailView(root, opp.id);
    showToast(opp.bookmarked ? 'Saved to bookmarks' : 'Removed from bookmarks');
  });

  const applyForm = document.getElementById('applyForm');
  if (applyForm) {
    applyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.user) {
        showToast('Please sign in first (1-click Candidate Demo available!)');
        document.getElementById('authActionBtn')?.click();
        return;
      }
      try {
        const resumeNote = document.getElementById('resumeNote').value;
        await apiFetch(`/api/v1/opportunities/${opp.id}/apply`, {
          method: 'POST',
          body: { resumeNote, teamId: userTeam ? userTeam.id : null }
        });
        showToast('Application submitted successfully!');
        renderDetailView(root, opp.id);
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  function renderTeamBox() {
    const teamBody = document.getElementById('teamBody');
    if (!teamBody) return;
    if (userTeam) {
      teamBody.innerHTML = `
        <div style="font-size:13px;margin-bottom:10px">
          <strong>${esc(userTeam.name)}</strong> · Invite Code: <code class="badge-pill gold">${esc(userTeam.invite_code)}</code>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          ${(userTeam.members || []).map((m) => `
            <div style="display:flex;justify-content:space-between;font-size:12px;padding:6px 8px;background:var(--grey-50);border-radius:8px">
              <span>${esc(m.name)} (${esc(m.college || 'Student')})</span>
              <span class="badge-pill">${esc(m.role_label)}</span>
            </div>
          `).join('')}
        </div>
      `;
      return;
    }

    teamBody.innerHTML = `
      <form id="createTeamForm" class="host-form" style="margin-bottom:14px">
        <label>Create a New Team
          <div style="display:flex;gap:8px">
            <input type="text" id="newTeamName" placeholder="Team Name" required style="flex:1" />
            <button type="submit" class="btn-primary-pill" style="height:38px">Create</button>
          </div>
        </label>
      </form>
      <form id="joinTeamForm" class="host-form">
        <label>Or Join via Invite Code
          <div style="display:flex;gap:8px">
            <input type="text" id="joinTeamCode" placeholder="e.g. UNS-A1B2C3" required style="flex:1" />
            <button type="submit" class="btn-secondary-pill" style="height:38px">Join</button>
          </div>
        </label>
      </form>
    `;

    document.getElementById('createTeamForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.user) {
        document.getElementById('authActionBtn')?.click();
        return;
      }
      try {
        const res = await apiFetch(`/api/v1/opportunities/${opp.id}/teams`, {
          method: 'POST',
          body: { name: document.getElementById('newTeamName').value }
        });
        userTeam = res.data.team;
        showToast(`Team "${userTeam.name}" created! Share code: ${userTeam.invite_code}`);
        renderTeamBox();
      } catch (err) {
        showToast(err.message);
      }
    });

    document.getElementById('joinTeamForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.user) {
        document.getElementById('authActionBtn')?.click();
        return;
      }
      try {
        const res = await apiFetch('/api/v1/teams/join', {
          method: 'POST',
          body: { inviteCode: document.getElementById('joinTeamCode').value }
        });
        userTeam = res.data.team;
        showToast(`Joined team "${userTeam.name}"!`);
        renderTeamBox();
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  renderTeamBox();
}
