import { apiFetch, esc, showToast, formatNumber, state } from '../api.js';

export async function renderMockTestsView(root, params) {
  const slugParam = params.get('slug') || '';
  const listRes = await apiFetch('/api/v1/mock-tests');
  const tests = listRes.data.tests || [];

  let activeCat = 'All';
  let activeTest = null;
  let answers = {};
  let startTime = 0;
  let timerHandle = null;

  function renderCatalog() {
    if (timerHandle) clearInterval(timerHandle);
    const filtered = activeCat === 'All' ? tests : tests.filter((t) => t.category === activeCat);
    root.innerHTML = `
      <div class="page-shell">
        <div class="page-hero">
          <div>
            <h1>Role-Based Mock Tests</h1>
            <p>Timed multiple-choice exams graded server-side with topic accuracy diagnostics &amp; explanations</p>
          </div>
          <div class="filter-pills" style="margin:0">
            ${['All', 'Tech', 'Management', 'General'].map((cat) => `
              <button class="filter-pill ${activeCat === cat ? 'active' : ''}" data-mt-cat="${cat}">${cat}</button>
            `).join('')}
          </div>
        </div>

        <div class="opp-grid">
          ${filtered.map((t) => `
            <article class="wide-card" style="flex:none;width:100%">
              <div class="wide-inner">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                  <span class="badge-pill">${esc(t.category)}</span>
                  <span style="font-size:11px;color:var(--grey-800)">${formatNumber(t.attemptsCount)} attempts</span>
                </div>
                <h3>${esc(t.title)}</h3>
                <p>${esc(t.description)}</p>
                <div class="company-badges">
                  ${t.companies.map((c) => `<span class="company-badge">${esc(c)}</span>`).join('')}
                </div>
              </div>
              <div class="wide-footer">
                <span>${t.questionCount} Questions · ${t.durationMin} min</span>
                <button class="btn-primary-pill" style="height:34px;font-size:12px" data-start-test="${esc(t.slug)}">Start Exam ↗</button>
              </div>
            </article>
          `).join('')}
        </div>
      </div>
    `;

    root.querySelectorAll('[data-mt-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.mtCat;
        renderCatalog();
      });
    });

    root.querySelectorAll('[data-start-test]').forEach((btn) => {
      btn.addEventListener('click', () => startTest(btn.dataset.startTest));
    });
  }

  async function startTest(slug) {
    const res = await apiFetch(`/api/v1/mock-tests/${encodeURIComponent(slug)}`);
    activeTest = res.data.test;
    answers = {};
    startTime = Date.now();
    renderExamRoom();
  }

  function renderExamRoom() {
    if (timerHandle) clearInterval(timerHandle);
    let remainingSec = activeTest.durationMin * 60;

    root.innerHTML = `
      <div class="page-shell">
        <div class="telemetry-strip">
          <div>
            <button id="exitExamBtn" class="btn-secondary-pill" style="height:30px;margin-right:10px">← Back</button>
            <strong>${esc(activeTest.title)}</strong> (${activeTest.questions.length} Questions)
          </div>
          <div style="display:flex;gap:10px;align-items:center">
            <span class="badge-pill gold mono" id="examTimerBadge">00:00</span>
            <button id="submitExamBtn" class="btn-primary-pill" style="height:34px">Submit Test</button>
          </div>
        </div>

        <div id="examQuestionsBox" style="display:flex;flex-direction:column;gap:16px">
          ${activeTest.questions.map((q, idx) => `
            <div class="panel-card">
              <div style="display:flex;justify-content:space-between;margin-bottom:8px">
                <span class="badge-pill">Question ${idx + 1}</span>
                <span class="badge-pill purple">${esc(q.topic)}</span>
              </div>
              <strong style="font-size:15px">${esc(q.prompt)}</strong>
              <div class="quiz-options">
                ${q.options.map((opt, oIdx) => `
                  <button type="button" class="quiz-opt" data-qid="${q.id}" data-oidx="${oIdx}">
                    <span class="badge-pill">${String.fromCharCode(65 + oIdx)}</span>
                    <span>${esc(opt)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    const timerEl = document.getElementById('examTimerBadge');
    const tick = () => {
      const m = String(Math.floor(remainingSec / 60)).padStart(2, '0');
      const s = String(remainingSec % 60).padStart(2, '0');
      if (timerEl) timerEl.textContent = `${m}:${s}`;
      if (remainingSec > 0) remainingSec--;
    };
    tick();
    timerHandle = setInterval(tick, 1000);

    document.getElementById('exitExamBtn').addEventListener('click', () => {
      clearInterval(timerHandle);
      renderCatalog();
    });

    root.querySelectorAll('[data-qid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.qid;
        const oidx = Number(btn.dataset.oidx);
        answers[qid] = oidx;
        root.querySelectorAll(`[data-qid="${qid}"]`).forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });

    document.getElementById('submitExamBtn').addEventListener('click', async () => {
      if (!state.user) {
        showToast('Sign in (1-click Demo) to grade & save your test attempt');
        document.getElementById('authActionBtn')?.click();
        return;
      }
      clearInterval(timerHandle);
      const timeTakenSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      const res = await apiFetch(`/api/v1/mock-tests/${encodeURIComponent(activeTest.slug)}/submit`, {
        method: 'POST',
        body: { answers, timeTakenSec }
      });
      renderExamResult(res.data);
    });
  }

  function renderExamResult(result) {
    const topicRows = Object.entries(result.topicBreakdown || {});
    root.innerHTML = `
      <div class="page-shell">
        <div class="page-hero">
          <div>
            <h1>Test Graded: ${result.score} / ${result.maxScore} (${result.accuracyPct}%)</h1>
            <p>Completed in ${result.timeTakenSec}s · Saved to SQLite <code>mock_test_attempts</code></p>
          </div>
          <button id="backToTestsBtn" class="btn-primary-pill">All Mock Tests</button>
        </div>

        <div class="panel-card">
          <h3 style="margin-bottom:12px">Topic Accuracy Breakdown</h3>
          <div class="chart-bars">
            ${topicRows.map(([topic, stat]) => {
              const pct = stat.total ? Math.round((stat.correct / stat.total) * 100) : 0;
              return `
                <div class="bar-row">
                  <span>${esc(topic)}</span>
                  <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
                  <strong>${stat.correct}/${stat.total} (${pct}%)</strong>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px">
          ${(result.detailed || []).map((item, idx) => `
            <div class="panel-card" style="border-left:4px solid ${item.isCorrect ? '#05C165' : '#E9407A'}">
              <div style="display:flex;justify-content:space-between;margin-bottom:6px">
                <strong>Q${idx + 1}: ${esc(item.prompt)}</strong>
                <span class="badge-pill ${item.isCorrect ? 'green' : 'red'}">${item.isCorrect ? 'Correct' : 'Incorrect'}</span>
              </div>
              <p style="font-size:12px;color:var(--grey-800)">${esc(item.explanation)}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    document.getElementById('backToTestsBtn').addEventListener('click', renderCatalog);
  }

  if (slugParam && tests.some((t) => t.slug === slugParam)) {
    await startTest(slugParam);
  } else {
    renderCatalog();
  }
}

export async function renderMockInterviewsView(root, params) {
  const slugParam = params.get('slug') || '';
  const res = await apiFetch('/api/v1/mock-interviews');
  const interviews = res.data.interviews || [];

  let activeInterview = slugParam ? interviews.find((i) => i.slug === slugParam) : null;

  function renderGallery() {
    root.innerHTML = `
      <div class="page-shell">
        <div class="page-hero">
          <div>
            <h1>Guided Role-Based Mock Interviews</h1>
            <p>Answer technical, system design &amp; STAR behavioral prompts and receive backend rubric evaluation</p>
          </div>
        </div>

        <div class="opp-grid">
          ${interviews.map((mi) => `
            <article class="wide-card" style="flex:none;width:100%">
              <div class="wide-inner">
                <span class="badge-pill purple" style="margin-bottom:8px">${esc(mi.category)}</span>
                <h3>${esc(mi.title)}</h3>
                <p>${esc(mi.description)}</p>
                <div class="company-badges">
                  ${mi.companies.map((c) => `<span class="company-badge">${esc(c)}</span>`).join('')}
                </div>
              </div>
              <div class="wide-footer">
                <span>${mi.prompts.length} Guided Prompts · ${esc(mi.skills.join(', '))}</span>
                <button class="btn-primary-pill" style="height:34px;font-size:12px" data-open-intv="${esc(mi.slug)}">Enter Room ↗</button>
              </div>
            </article>
          `).join('')}
        </div>
      </div>
    `;

    root.querySelectorAll('[data-open-intv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeInterview = interviews.find((i) => i.slug === btn.dataset.openIntv);
        renderRoom();
      });
    });
  }

  function renderRoom() {
    root.innerHTML = `
      <div class="page-shell">
        <div class="telemetry-strip">
          <div>
            <button id="backIntvBtn" class="btn-secondary-pill" style="height:30px;margin-right:10px">← All Interviews</button>
            <strong>${esc(activeInterview.title)}</strong>
          </div>
          <span class="badge-pill">${esc(activeInterview.roleName)}</span>
        </div>

        <form id="interviewForm" style="display:flex;flex-direction:column;gap:16px">
          ${activeInterview.prompts.map((p, idx) => `
            <div class="panel-card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <span class="badge-pill purple">Prompt ${idx + 1}</span>
                <span style="font-size:11px;color:var(--grey-800)">Tip: ${esc(p.tip)}</span>
              </div>
              <h3 style="font-size:16px;margin-bottom:10px">${esc(p.prompt)}</h3>
              <textarea class="intv-answer" data-idx="${idx}" rows="4" style="width:100%;padding:12px;border-radius:10px;border:1px solid var(--grey-200);font-family:inherit;font-size:13px" placeholder="Write your structured answer (include architecture terms, trade-offs, and metrics)..."></textarea>
            </div>
          `).join('')}
          <button type="submit" class="btn-primary-pill" style="align-self:flex-end">Evaluate Answers &amp; Save Rubric</button>
        </form>

        <div id="interviewFeedbackBox"></div>
      </div>
    `;

    document.getElementById('backIntvBtn').addEventListener('click', () => {
      activeInterview = null;
      renderGallery();
    });

    document.getElementById('interviewForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.user) {
        showToast('Sign in (1-click Demo) to save interview evaluation');
        document.getElementById('authActionBtn')?.click();
        return;
      }
      const responses = [...root.querySelectorAll('.intv-answer')].map((el) => el.value);
      const evalRes = await apiFetch(`/api/v1/mock-interviews/${encodeURIComponent(activeInterview.slug)}/evaluate`, {
        method: 'POST',
        body: { responses }
      });
      const d = evalRes.data;
      document.getElementById('interviewFeedbackBox').innerHTML = `
        <div class="panel-card" style="background:var(--blue-50);border-color:var(--blue-200)">
          <h3>Overall Rubric Score: ${d.overallScore} / 100</h3>
          <p style="font-size:13px;margin:6px 0 14px">${esc(d.feedbackSummary)}</p>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${d.rubricResults.map((r, idx) => `
              <div style="background:#fff;padding:12px;border-radius:10px;border:1px solid var(--grey-200)">
                <div style="display:flex;justify-content:space-between;margin-bottom:6px">
                  <strong>Prompt ${idx + 1} (${r.wordCount} words)</strong>
                  <span class="badge-pill ${r.score >= 75 ? 'green' : 'gold'}">${r.score} / 100</span>
                </div>
                <div style="font-size:12px">
                  <strong>Matched Concepts:</strong> ${r.matchedKeywords.length ? r.matchedKeywords.map(esc).join(', ') : 'None yet'}<br/>
                  <strong>Suggested Additions:</strong> ${r.suggestedAdditions.length ? r.suggestedAdditions.map(esc).join(', ') : 'Great coverage!'}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      showToast(`Interview scored ${d.overallScore}/100 (+40 XP)`);
    });
  }

  if (activeInterview) renderRoom();
  else renderGallery();
}
