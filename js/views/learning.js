import { apiFetch, esc, showToast, formatNumber, state } from '../api.js';

export async function renderMentorshipsView(root) {
  const [mentorsRes, myBookingsRes] = await Promise.all([
    apiFetch('/api/v1/mentors'),
    state.user ? apiFetch('/api/v1/my/mentorships') : Promise.resolve({ data: { bookings: [] } })
  ]);

  const mentors = mentorsRes.data.mentors || [];
  const bookings = myBookingsRes.data.bookings || [];

  root.innerHTML = `
    <div class="page-shell">
      <div class="page-hero">
        <div>
          <h1>1:1 Industry Mentorships</h1>
          <p>Book real time slots with staff engineers, product leads &amp; case champions (persisted in SQLite)</p>
        </div>
        <span class="badge-pill purple">${mentors.length} Verified Mentors</span>
      </div>

      ${bookings.length ? `
        <div class="panel-card">
          <h3 style="margin-bottom:10px">Your Confirmed Sessions (${bookings.length})</h3>
          <div style="display:flex;flex-wrap:wrap;gap:10px">
            ${bookings.map((b) => `
              <div style="padding:10px 14px;border-radius:12px;background:var(--green-50);border:1px solid #B7EACD;font-size:12px">
                <strong>${esc(b.mentor_name)}</strong> (${esc(b.mentor_company)})<br/>
                <span>${esc(b.slot)} · ${esc(b.topic)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="opp-grid">
        ${mentors.map((m) => `
          <article class="panel-card" style="display:flex;flex-direction:column;gap:12px">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
              <div>
                <h3 style="font-size:16px">${esc(m.name)}</h3>
                <div style="font-size:12px;color:var(--grey-800)">${esc(m.title)} · <strong>${esc(m.company)}</strong></div>
              </div>
              <span class="badge-pill gold">★ ${m.rating} (${m.sessions_count})</span>
            </div>
            <p style="font-size:13px;color:var(--grey-1100)">${esc(m.bio)}</p>
            <div style="display:flex;flex-wrap:wrap;gap:6px">
              ${m.skills.map((s) => `<span class="badge-pill">${esc(s)}</span>`).join('')}
            </div>
            <form class="book-mentor-form host-form" data-mentor-id="${m.id}" style="margin-top:auto;padding-top:10px;border-top:1px solid var(--grey-200)">
              <div class="form-row">
                <select name="slot" required>
                  ${m.availability.map((slot) => `<option value="${esc(slot)}">${esc(slot)}</option>`).join('')}
                </select>
                <input type="text" name="topic" value="Resume & System Design" required />
              </div>
              <button type="submit" class="btn-primary-pill full-width" style="height:36px">Book Session (${esc(m.price_label)})</button>
            </form>
          </article>
        `).join('')}
      </div>
    </div>
  `;

  root.querySelectorAll('.book-mentor-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.user) {
        showToast('Sign in (1-click Demo) to book mentorship');
        document.getElementById('authActionBtn')?.click();
        return;
      }
      const fd = new FormData(form);
      try {
        await apiFetch(`/api/v1/mentors/${form.dataset.mentorId}/book`, {
          method: 'POST',
          body: { slot: fd.get('slot'), topic: fd.get('topic') }
        });
        showToast('Mentorship slot confirmed!');
        renderMentorshipsView(root);
      } catch (err) {
        showToast(err.message);
      }
    });
  });
}

export async function renderCoursesView(root) {
  const res = await apiFetch('/api/v1/courses');
  const courses = res.data.courses || [];

  root.innerHTML = `
    <div class="page-shell">
      <div class="page-hero">
        <div>
          <h1>Career Courses &amp; Prep Tracks</h1>
          <p>Interactive syllabus modules with live backend progress persistence</p>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:18px">
        ${courses.map((c) => `
          <article class="panel-card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px">
              <div>
                <div style="display:flex;gap:8px;margin-bottom:6px">
                  <span class="badge-pill">${esc(c.track)}</span>
                  <span class="badge-pill purple">${esc(c.level)}</span>
                  ${c.isPro ? '<span class="badge-pill gold">PRO</span>' : '<span class="badge-pill green">FREE</span>'}
                </div>
                <h2 style="font-size:19px">${esc(c.title)}</h2>
                <div style="font-size:12px;color:var(--grey-800);margin-top:4px">
                  Instructor: ${esc(c.instructor)} · ${c.durationHours}h · ${formatNumber(c.enrolledCount)} learners enrolled
                </div>
              </div>
              <div style="text-align:right">
                ${c.enrollment.enrolled
                  ? `<span class="badge-pill green">Enrolled · ${c.enrollment.progressPct}% Complete</span>`
                  : `<button class="btn-primary-pill enroll-course-btn" data-slug="${esc(c.slug)}" style="height:36px">Enroll Now</button>`}
              </div>
            </div>

            <div class="bar-track" style="margin:14px 0">
              <div class="bar-fill" style="width:${c.enrollment.progressPct}%"></div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px">
              ${c.syllabus.map((m) => {
                const done = (c.enrollment.completedModules || []).includes(m.id);
                return `
                  <label style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:${done ? 'var(--green-50)' : 'var(--grey-50)'};border:1px solid var(--grey-200);font-size:12px;cursor:pointer">
                    <input type="checkbox" class="module-toggle" data-slug="${esc(c.slug)}" data-mid="${esc(m.id)}" ${done ? 'checked' : ''} />
                    <span style="flex:1"><strong>${esc(m.title)}</strong></span>
                    <span style="color:var(--grey-800)">${esc(m.duration)}</span>
                  </label>
                `;
              }).join('')}
            </div>
          </article>
        `).join('')}
      </div>
    </div>
  `;

  root.querySelectorAll('.enroll-course-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!state.user) {
        document.getElementById('authActionBtn')?.click();
        return;
      }
      await apiFetch(`/api/v1/courses/${encodeURIComponent(btn.dataset.slug)}/enroll`, { method: 'POST' });
      showToast('Enrolled in course!');
      renderCoursesView(root);
    });
  });

  root.querySelectorAll('.module-toggle').forEach((chk) => {
    chk.addEventListener('change', async () => {
      if (!state.user) {
        chk.checked = !chk.checked;
        showToast('Sign in to track lesson progress');
        document.getElementById('authActionBtn')?.click();
        return;
      }
      await apiFetch(`/api/v1/courses/${encodeURIComponent(chk.dataset.slug)}/progress`, {
        method: 'POST',
        body: { moduleId: chk.dataset.mid }
      });
      renderCoursesView(root);
    });
  });
}
