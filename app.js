import { apiFetch, esc, showToast, state, connectSseStream, onSseEvent } from './js/api.js';
import { renderHomeView } from './js/views/home.js';
import { renderExploreView } from './js/views/explore.js';
import { renderDetailView } from './js/views/detail.js';
import { renderPracticeView } from './js/views/practice.js';
import { renderMockTestsView, renderMockInterviewsView } from './js/views/prep.js';
import { renderMentorshipsView, renderCoursesView } from './js/views/learning.js';
import { renderOrganizerView } from './js/views/organizer.js';
import { renderProfileView } from './js/views/profile.js';
import { renderBigDataView } from './js/views/bigdata.js';

function parseHash() {
  const raw = location.hash || '#/home';
  const cleaned = raw.startsWith('#') ? raw.slice(1) : raw;
  const [pathPart, queryPart] = cleaned.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  return {
    path,
    params: new URLSearchParams(queryPart || '')
  };
}

function updateActiveSidebar(path, params) {
  const cat = params.get('category');
  document.querySelectorAll('.sidebar-nav .nav-item, .sidebar-bottom .promo-mini').forEach((el) => {
    const r = el.dataset.route;
    let active = false;
    if (path === '/home' && r === 'home') active = true;
    else if (path === '/explore') {
      if (cat === 'internship' && r === 'internships') active = true;
      else if (cat === 'job' && r === 'jobs') active = true;
      else if ((cat === 'competition' || cat === 'hackathon') && r === 'competitions') active = true;
      else if (!cat && r === 'explore') active = true;
    } else if (`/${r}` === path) {
      active = true;
    }
    el.classList.toggle('active', active);
  });
}

async function route() {
  const appView = document.getElementById('appView');
  const { path, params } = parseHash();
  updateActiveSidebar(path, params);

  // Keep track of route changes to clean up any view-level timers (e.g. Featured auto-scroll)
  if (typeof window.__unstopCleanup === 'function') {
    window.__unstopCleanup();
    window.__unstopCleanup = null;
  }

  try {
    if (path === '/' || path === '/home') {
      await renderHomeView(appView);
    } else if (path === '/explore') {
      await renderExploreView(appView, params);
    } else if (path.startsWith('/opportunity/')) {
      const idOrSlug = decodeURIComponent(path.slice('/opportunity/'.length));
      await renderDetailView(appView, idOrSlug);
    } else if (path === '/practice') {
      await renderPracticeView(appView, params);
    } else if (path === '/mock-tests') {
      await renderMockTestsView(appView, params);
    } else if (path === '/mock-interviews') {
      await renderMockInterviewsView(appView, params);
    } else if (path === '/mentorships') {
      await renderMentorshipsView(appView);
    } else if (path === '/courses') {
      await renderCoursesView(appView);
    } else if (path === '/organizer') {
      await renderOrganizerView(appView);
    } else if (path === '/profile') {
      await renderProfileView(appView);
    } else if (path === '/bigdata') {
      await renderBigDataView(appView);
    } else {
      await renderHomeView(appView);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  } catch (err) {
    appView.innerHTML = `<div class="page-shell"><div class="panel-card"><h2>Something went wrong</h2><p>${esc(err.message)}</p></div></div>`;
  }
}

async function refreshAuthAndNotifications() {
  try {
    const meRes = await apiFetch('/api/v1/auth/me');
    state.user = meRes.data.user;
  } catch {
    state.user = null;
  }
  updateAuthHeaderUi();
  await refreshNotifications();
}

function updateAuthHeaderUi() {
  const btnLabel = document.getElementById('authBtnLabel');
  const authBtn = document.getElementById('authActionBtn');
  const roleCard = document.getElementById('sidebarRoleBtn');
  const roleLabel = document.getElementById('sidebarRoleLabel');
  const notifWrap = document.getElementById('notifWrap');

  const roleMap = {
    candidate: 'Talent',
    organizer: 'Organizer',
    mentor: 'Mentor',
    admin: 'Admin'
  };

  if (roleCard) {
    roleCard.style.display = state.user ? 'flex' : 'none';
  }
  if (notifWrap) {
    notifWrap.style.display = state.user ? 'block' : 'none';
  }
  if (roleLabel) {
    roleLabel.textContent = state.user ? (roleMap[state.user.role] || 'Talent') : 'Talent';
  }
  if (!btnLabel || !authBtn) return;
  if (state.user) {
    authBtn.className = 'avatar-circle-btn signed-in';
    btnLabel.textContent = state.user.avatar_initials || state.user.name.slice(0, 2).toUpperCase();
    authBtn.title = `${state.user.name} (${state.user.role}) — View Profile`;
  } else {
    authBtn.className = 'btn-login-pill';
    btnLabel.innerHTML = `<span class="material-icons-outlined" style="font-size:16px">login</span><span>Login</span>`;
    authBtn.title = 'Sign In / Demo Role Switcher';
  }
}

async function refreshNotifications() {
  const badge = document.getElementById('notifBadge');
  const listEl = document.getElementById('notifList');
  if (!state.user) {
    if (badge) badge.style.display = 'none';
    if (listEl) listEl.innerHTML = `<div style="font-size:12px;color:var(--grey-800)">Sign in to view live ATS updates &amp; notifications.</div>`;
    return;
  }
  try {
    const res = await apiFetch('/api/v1/notifications');
    const { notifications, unreadCount } = res.data;
    state.notifications = notifications;
    state.unreadCount = unreadCount;
    if (badge) {
      badge.style.display = unreadCount > 0 ? 'grid' : 'none';
      badge.textContent = String(unreadCount);
    }
    if (listEl) {
      listEl.innerHTML = notifications.length
        ? notifications.map((n) => `
            <a href="${esc(n.link_route || '#/home')}" class="notif-item ${n.is_read ? '' : 'unread'}">
              <strong>${esc(n.title)}</strong>
              <div style="color:var(--grey-800);margin-top:2px">${esc(n.body)}</div>
            </a>
          `).join('')
        : `<div style="font-size:12px;color:var(--grey-800)">All caught up!</div>`;
    }
  } catch {}
}

function setupGlobalUi() {
  // Sidebar Collapse Toggle (Desktop) & Mobile Sidebar Toggle
  const sidebar = document.getElementById('sidebar');
  const collapseBtn = document.getElementById('sidebarCollapseBtn');
  collapseBtn?.addEventListener('click', () => {
    const collapsed = sidebar.classList.toggle('collapsed');
    document.body.classList.toggle('sidebar-collapsed', collapsed);
    const icon = collapseBtn.querySelector('.material-icons-outlined');
    if (icon) icon.textContent = collapsed ? 'keyboard_double_arrow_right' : 'keyboard_double_arrow_left';
  });

  document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
    sidebar.classList.toggle('open');
  });
  sidebar?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => sidebar.classList.remove('open'));
  });

  document.getElementById('sidebarRoleBtn')?.addEventListener('click', () => {
    document.getElementById('authModal')?.classList.add('open');
  });

  // Global Live FTS5 Typeahead Search
  const searchWrap = document.getElementById('searchWrap');
  const globalSearch = document.getElementById('globalSearch');
  const liveResults = document.getElementById('liveSearchResults');
  const dropTitle = document.getElementById('exploreDropTitle');
  const badge = document.getElementById('searchLatencyBadge');

  globalSearch?.addEventListener('focus', () => searchWrap.classList.add('open'));
  document.addEventListener('click', (e) => {
    if (searchWrap && !searchWrap.contains(e.target)) searchWrap.classList.remove('open');
  });

  let searchTimer;
  globalSearch?.addEventListener('input', () => {
    const q = globalSearch.value.trim();
    clearTimeout(searchTimer);
    if (!q) {
      liveResults.innerHTML = '';
      dropTitle.textContent = 'Quick Explore';
      badge.textContent = 'FTS5';
      return;
    }
    searchTimer = setTimeout(async () => {
      try {
        const res = await apiFetch(`/api/v1/opportunities?q=${encodeURIComponent(q)}&limit=5`);
        const d = res.data;
        badge.textContent = `${d.queryTimeMs}ms · ${d.cacheStatus}`;
        dropTitle.textContent = `FTS5 Matches (${d.totalMatched.toLocaleString('en-IN')} found in ${d.queryTimeMs} ms)`;
        liveResults.innerHTML = d.items.length
          ? d.items.map((item) => `
              <a href="#/opportunity/${item.id}" class="live-result-item" onclick="document.getElementById('searchWrap').classList.remove('open')">
                <div>
                  <strong>${item.snippet ? item.snippet : esc(item.title)}</strong>
                  <div style="font-size:11px;color:var(--grey-800)">${esc(item.orgName)} · ${esc(item.category)} · ${esc(item.location)}</div>
                </div>
                <span class="badge-pill">${esc(item.rewardLabel)}</span>
              </a>
            `).join('')
          : `<div style="font-size:12px;color:var(--grey-800);padding:6px">No FTS5 hits for "${esc(q)}"</div>`;
      } catch {}
    }, 180);
  });

  globalSearch?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const q = globalSearch.value.trim();
      searchWrap.classList.remove('open');
      location.hash = q ? `#/explore?q=${encodeURIComponent(q)}` : '#/explore';
    }
  });

  // Modals close handlers
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.close)?.classList.remove('open');
    });
  });
  document.querySelectorAll('.modal-backdrop').forEach((bg) => {
    bg.addEventListener('click', (e) => {
      if (e.target === bg) bg.classList.remove('open');
    });
  });

  // Auth Modal & Switcher
  const authModal = document.getElementById('authModal');
  document.getElementById('authActionBtn')?.addEventListener('click', () => {
    if (state.user) {
      location.hash = '#/profile';
    } else {
      authModal.classList.add('open');
    }
  });

  document.querySelectorAll('[data-auth-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('[data-auth-tab]').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const isLogin = tab.dataset.authTab === 'login';
      document.getElementById('loginForm').style.display = isLogin ? 'flex' : 'none';
      document.getElementById('registerForm').style.display = isLogin ? 'none' : 'flex';
    });
  });

  document.querySelectorAll('[data-demo-role]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const res = await apiFetch('/api/v1/auth/demo', {
        method: 'POST',
        body: { role: btn.dataset.demoRole }
      });
      state.user = res.data.user;
      authModal.classList.remove('open');
      updateAuthHeaderUi();
      await refreshNotifications();
      showToast(`Signed in as ${state.user.name} (${state.user.role})`);
      route();
    });
  });

  document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/v1/auth/login', {
        method: 'POST',
        body: {
          email: document.getElementById('loginEmail').value,
          password: document.getElementById('loginPassword').value
        }
      });
      state.user = res.data.user;
      authModal.classList.remove('open');
      updateAuthHeaderUi();
      await refreshNotifications();
      showToast(`Welcome back, ${state.user.name}!`);
      route();
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/v1/auth/register', {
        method: 'POST',
        body: {
          name: document.getElementById('regName').value,
          role: document.getElementById('regRole').value,
          email: document.getElementById('regEmail').value,
          college: document.getElementById('regCollege').value,
          password: document.getElementById('regPassword').value
        }
      });
      state.user = res.data.user;
      authModal.classList.remove('open');
      updateAuthHeaderUi();
      await refreshNotifications();
      showToast(`Account created! Signed in as ${state.user.name}`);
      route();
    } catch (err) {
      showToast(err.message);
    }
  });

  // Host Opportunity Modal
  const hostModal = document.getElementById('hostModal');
  const openHost = () => {
    if (!state.user) {
      showToast('Sign in or choose Organizer Demo first to host an opportunity');
      authModal.classList.add('open');
      return;
    }
    hostModal.classList.add('open');
  };
  document.getElementById('openHostModal')?.addEventListener('click', openHost);
  document.getElementById('hostQuickBtn')?.addEventListener('click', () => {
    if (state.user) location.hash = '#/organizer';
    else openHost();
  });

  document.getElementById('hostEventForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/v1/opportunities', {
        method: 'POST',
        body: {
          category: document.getElementById('eventCategory').value,
          domain: document.getElementById('eventDomain').value,
          title: document.getElementById('eventTitle').value,
          orgName: document.getElementById('eventOrg').value,
          mode: document.getElementById('eventMode').value,
          location: document.getElementById('eventLocation').value,
          rewardLabel: document.getElementById('eventReward').value,
          teamSizeMax: Number(document.getElementById('eventTeamMax').value || 1),
          daysLeft: Number(document.getElementById('eventDays').value || 14),
          description: document.getElementById('eventDesc').value,
          isFeatured: true
        }
      });
      e.target.reset();
      hostModal.classList.remove('open');
      showToast(`Published & FTS5-indexed: "${res.data.opportunity.title}"`);
      location.hash = `#/opportunity/${res.data.opportunity.id}`;
    } catch (err) {
      showToast(err.message);
    }
  });

  // Notifications Popover
  const notifWrap = document.getElementById('notifWrap');
  document.getElementById('notifBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    notifWrap.classList.toggle('open');
  });
  document.addEventListener('click', (e) => {
    if (notifWrap && !notifWrap.contains(e.target)) notifWrap.classList.remove('open');
  });
  document.getElementById('markAllReadBtn')?.addEventListener('click', async () => {
    if (!state.user) return;
    await apiFetch('/api/v1/notifications/read', { method: 'POST' });
    await refreshNotifications();
  });

  // Newsletter SQLite Persistence
  document.getElementById('newsletterForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const email = document.getElementById('newsletterEmail').value;
      await apiFetch('/api/v1/newsletter', { method: 'POST', body: { email } });
      e.target.reset();
      showToast('Subscribed! Saved to SQLite newsletter_subscribers.');
    } catch (err) {
      showToast(err.message);
    }
  });

  window.addEventListener('auth-changed', () => {
    updateAuthHeaderUi();
    refreshNotifications();
  });
}

onSseEvent((eventName, payload) => {
  if (eventName === 'opportunity_created' && payload?.title) {
    showToast(`Live SSE: New ${payload.category} published — ${payload.title}`);
  }
});

async function bootstrap() {
  setupGlobalUi();
  connectSseStream();
  await refreshAuthAndNotifications();
  window.addEventListener('hashchange', route);
  await route();
}

bootstrap();
