import { apiFetch, esc, showToast, formatNumber, state } from '../api.js';

export async function renderPracticeView(root, params) {
  const targetSlug = params.get('slug') || '';

  root.innerHTML = `<div class="page-shell"><div class="panel-card">Loading Coding Practice &amp; Node VM Judge...</div></div>`;

  const [listRes, lbRes] = await Promise.all([
    apiFetch('/api/v1/coding/problems'),
    apiFetch('/api/v1/coding/leaderboard')
  ]);

  const problems = listRes.data.problems || [];
  let activeSlug = targetSlug && problems.some((p) => p.slug === targetSlug)
    ? targetSlug
    : (problems[0]?.slug || '');

  root.innerHTML = `
    <div class="page-shell">
      <div class="page-hero">
        <div>
          <h1>Coding Practice &amp; 100 Days Sprint</h1>
          <p>Real server-side JavaScript Sandbox Judge powered by isolated <code>node:vm</code> with 600ms timeout &amp; hidden tests</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <span class="badge-pill purple">XP: ${state.user ? formatNumber(state.user.xp_points) : 'Sign in to earn XP'}</span>
          <span class="badge-pill gold">Streak: ${state.user ? state.user.streak_days + 'd' : '0d'}</span>
        </div>
      </div>

      <div class="practice-grid">
        <aside class="panel-card" style="padding:14px">
          <h3 style="font-size:14px;margin-bottom:10px">Sprint &amp; Conquest Challenges</h3>
          <div class="problem-list" id="problemList">
            ${problems.map((p) => `
              <button class="problem-item ${p.slug === activeSlug ? 'active' : ''}" data-slug="${esc(p.slug)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                  <strong style="font-size:12px">${esc(p.title)}</strong>
                  ${p.solved ? '<span class="badge-pill green">Solved</span>' : ''}
                </div>
                <div style="display:flex;gap:6px;align-items:center;font-size:11px;color:var(--grey-800)">
                  <span class="badge-pill ${p.difficulty === 'Hard' ? 'red' : p.difficulty === 'Medium' ? 'gold' : 'green'}">${esc(p.difficulty)}</span>
                  <span>${esc(p.topic)}</span>
                </div>
              </button>
            `).join('')}
          </div>
        </aside>

        <div style="display:flex;flex-direction:column;gap:16px">
          <div class="panel-card" id="problemDetailPanel">Loading problem...</div>

          <div class="panel-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
              <strong>JavaScript (Node 24 VM Sandbox)</strong>
              <div style="display:flex;gap:8px">
                <button id="runVisibleBtn" class="btn-secondary-pill">Run Visible Tests</button>
                <button id="submitAllBtn" class="btn-primary-pill" style="height:36px">Submit All Tests</button>
              </div>
            </div>
            <textarea id="codeEditor" class="code-editor-box" spellcheck="false"></textarea>
            <div id="judgeOutputBox" style="margin-top:14px"></div>
          </div>

          <div class="panel-card">
            <h3 style="margin-bottom:10px">Global XP Leaderboard (Live Users + 25K Talent Index)</h3>
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>Rank</th><th>Candidate</th><th>College</th><th>Source</th><th>Streak</th><th>XP</th></tr>
                </thead>
                <tbody>
                  ${[...(lbRes.data.topUsers || []), ...(lbRes.data.topProfiles || []).slice(0, 7)]
                    .sort((a, b) => b.xp_points - a.xp_points)
                    .slice(0, 10)
                    .map((row, idx) => `
                      <tr>
                        <td><strong>#${idx + 1}</strong></td>
                        <td>${esc(row.name)}</td>
                        <td>${esc(row.college || '-')}</td>
                        <td><span class="badge-pill">${esc(row.source)}</span></td>
                        <td>${esc(row.streak_days)}d</td>
                        <td><strong>${formatNumber(row.xp_points)}</strong></td>
                      </tr>
                    `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  async function loadProblem(slug) {
    activeSlug = slug;
    root.querySelectorAll('.problem-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.slug === slug);
    });

    const res = await apiFetch(`/api/v1/coding/problems/${encodeURIComponent(slug)}`);
    const { problem, recentSubmissions } = res.data;

    document.getElementById('problemDetailPanel').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
        <div>
          <h2 style="font-size:20px">${esc(problem.title)}</h2>
          <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap">
            <span class="badge-pill">${esc(problem.difficulty)}</span>
            <span class="badge-pill purple">${esc(problem.topic)}</span>
            <span class="badge-pill">Acceptance: ${problem.acceptance_rate}%</span>
            <span class="badge-pill">${formatNumber(problem.submissions_count)} Submissions</span>
          </div>
        </div>
      </div>
      <p style="margin-top:12px;font-size:14px;line-height:1.6">${esc(problem.description)}</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-top:12px">
        ${(problem.examples || []).map((ex, i) => `
          <div style="padding:10px;border-radius:10px;background:var(--grey-50);font-size:12px" class="mono">
            <strong>Example ${i + 1}:</strong><br/>
            Input: ${esc(ex.input)}<br/>
            Output: ${esc(ex.output)}
          </div>
        `).join('')}
      </div>
      ${recentSubmissions.length ? `
        <div style="margin-top:12px;font-size:12px;color:var(--grey-800)">
          <strong>Your Recent Submissions:</strong>
          ${recentSubmissions.slice(0, 3).map((s) => `<span class="badge-pill ${s.status === 'Accepted' ? 'green' : 'red'}" style="margin-left:6px">${esc(s.status)} (${s.passed_count}/${s.total_count} · ${s.runtime_ms}ms)</span>`).join('')}
        </div>
      ` : ''}
    `;

    document.getElementById('codeEditor').value = problem.starter_code;
    document.getElementById('judgeOutputBox').innerHTML = '';
  }

  function renderJudgeEvaluation(ev, xpEarned = 0) {
    const isOk = ev.status === 'Accepted';
    const box = document.getElementById('judgeOutputBox');
    box.innerHTML = `
      <div class="telemetry-strip" style="background:${isOk ? 'var(--green-50)' : '#FEECEF'};border-color:${isOk ? '#B7EACD' : '#F7B7C6'}">
        <div>
          <strong>Verdict: ${esc(ev.status)}</strong> (${ev.passedCount} / ${ev.totalCount} test cases passed)
          ${xpEarned > 0 ? `<span class="badge-pill gold" style="margin-left:8px">+${xpEarned} XP Earned!</span>` : ''}
        </div>
        <span class="badge-pill">Sandbox Runtime: ${ev.runtimeMs} ms</span>
      </div>
      ${ev.error ? `<div class="explain-box" style="margin-top:10px;color:#FCA5A5">${esc(ev.error)}</div>` : ''}
      ${ev.logs && ev.logs.length ? `<div class="explain-box" style="margin-top:10px">stdout:\n${ev.logs.map(esc).join('\n')}</div>` : ''}
      <div class="judge-cases">
        ${(ev.results || []).map((tc) => `
          <div class="judge-case-row ${tc.passed ? 'pass' : 'fail'}">
            <div>
              <strong>Case #${tc.caseIndex}${tc.hidden ? ' (Hidden)' : ''}</strong>
              <div class="mono" style="font-size:11px;margin-top:3px">
                Input: ${esc(JSON.stringify(tc.input))} | Expected: ${esc(JSON.stringify(tc.expected))} | Actual: ${esc(JSON.stringify(tc.actual))}
              </div>
              ${tc.error ? `<div style="color:#B81D4D;font-size:11px">${esc(tc.error)}</div>` : ''}
            </div>
            <span class="badge-pill ${tc.passed ? 'green' : 'red'}">${tc.passed ? 'PASS' : 'FAIL'} · ${tc.runtimeMs}ms</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  root.querySelectorAll('.problem-item').forEach((btn) => {
    btn.addEventListener('click', () => loadProblem(btn.dataset.slug));
  });

  document.getElementById('runVisibleBtn').addEventListener('click', async () => {
    try {
      const code = document.getElementById('codeEditor').value;
      const res = await apiFetch(`/api/v1/coding/problems/${encodeURIComponent(activeSlug)}/run`, {
        method: 'POST',
        body: { code }
      });
      renderJudgeEvaluation(res.data.evaluation, 0);
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('submitAllBtn').addEventListener('click', async () => {
    if (!state.user) {
      showToast('Sign in (1-click Candidate Demo) to persist submissions & earn XP');
      document.getElementById('authActionBtn')?.click();
      return;
    }
    try {
      const code = document.getElementById('codeEditor').value;
      const res = await apiFetch(`/api/v1/coding/problems/${encodeURIComponent(activeSlug)}/submit`, {
        method: 'POST',
        body: { code }
      });
      renderJudgeEvaluation(res.data.evaluation, res.data.xpEarned);
      if (res.data.evaluation.status === 'Accepted') {
        showToast('Accepted! Submission saved to SQLite.');
      }
    } catch (err) {
      showToast(err.message);
    }
  });

  if (activeSlug) await loadProblem(activeSlug);
}
