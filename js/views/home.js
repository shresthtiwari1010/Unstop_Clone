import { apiFetch, esc, showToast, daysRemainingLabel, formatNumber, state } from '../api.js';

const CATEGORY_CARDS = [
  {
    title: 'Internships',
    href: '#/explore?category=internship',
    bg: 'linear-gradient(180deg, #DDEEFF 0%, #EEF6FF 100%)',
    svg: `<svg viewBox="0 0 88 68" class="cat-svg" aria-hidden="true">
      <defs>
        <linearGradient id="briefcaseG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#D97B48"/><stop offset="100%" stop-color="#A54A20"/></linearGradient>
        <linearGradient id="coinG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFE066"/><stop offset="100%" stop-color="#F59E0B"/></linearGradient>
      </defs>
      <rect x="26" y="10" width="24" height="10" rx="4" fill="none" stroke="#8A3B17" stroke-width="3.5"/>
      <rect x="14" y="18" width="48" height="36" rx="8" fill="url(#briefcaseG)"/>
      <path d="M14 28 Q38 37 62 28 L62 22 Q62 18 58 18 L18 18 Q14 18 14 22 Z" fill="#E68A55"/>
      <rect x="34" y="29" width="8" height="7" rx="2" fill="#FFE066"/>
      <ellipse cx="64" cy="48" rx="11" ry="11" fill="url(#coinG)" stroke="#D97706" stroke-width="1.5"/>
      <ellipse cx="70" cy="54" rx="9" ry="9" fill="#FDE047" stroke="#D97706" stroke-width="1.5"/>
      <text x="70" y="57" text-anchor="middle" font-size="9" font-weight="800" fill="#92400E">₹</text>
    </svg>`
  },
  {
    title: 'Jobs',
    href: '#/explore?category=job',
    bg: 'linear-gradient(180deg, #DDEEFF 0%, #EEF6FF 100%)',
    svg: `<svg viewBox="0 0 88 68" class="cat-svg" aria-hidden="true">
      <defs>
        <linearGradient id="jobBag" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6D5DF6"/><stop offset="100%" stop-color="#4338CA"/></linearGradient>
      </defs>
      <rect x="31" y="10" width="22" height="10" rx="4" fill="none" stroke="#312E81" stroke-width="3.5"/>
      <rect x="16" y="18" width="52" height="36" rx="8" fill="url(#jobBag)"/>
      <path d="M16 29 Q42 38 68 29 L68 22 Q68 18 64 18 L20 18 Q16 18 16 22 Z" fill="#818CF8"/>
      <rect x="38" y="30" width="8" height="7" rx="2" fill="#FACC15"/>
      <circle cx="56" cy="43" r="11" fill="#BAE6FD" stroke="#0284C7" stroke-width="3"/>
      <line x1="64" y1="51" x2="74" y2="61" stroke="#F59E0B" stroke-width="5" stroke-linecap="round"/>
    </svg>`
  },
  {
    title: 'Competitions',
    href: '#/explore?category=competition',
    bg: 'linear-gradient(180deg, #DDEEFF 0%, #EEF6FF 100%)',
    svg: `<svg viewBox="0 0 88 68" class="cat-svg" aria-hidden="true">
      <defs>
        <linearGradient id="cupG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FDE047"/><stop offset="100%" stop-color="#D97706"/></linearGradient>
      </defs>
      <path d="M24 18 C14 18 14 34 26 35" fill="none" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/>
      <path d="M64 18 C74 18 74 34 62 35" fill="none" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/>
      <path d="M26 14 H62 L57 38 C55 46 33 46 31 38 Z" fill="url(#cupG)"/>
      <rect x="40" y="42" width="8" height="10" fill="#D97706"/>
      <rect x="30" y="51" width="28" height="8" rx="3" fill="#B45309"/>
      <circle cx="22" cy="14" r="2.5" fill="#60A5FA"/>
      <circle cx="68" cy="12" r="2" fill="#EC4899"/>
    </svg>`
  },
  {
    title: 'Mock Tests',
    href: '#/mock-tests',
    bg: 'linear-gradient(180deg, #DDEEFF 0%, #EEF6FF 100%)',
    svg: `<svg viewBox="0 0 88 68" class="cat-svg" aria-hidden="true">
      <path d="M12 18 L15 24 L21 27 L15 30 L12 36 L9 30 L3 27 L9 24 Z" fill="#8B5CF6" opacity="0.85"/>
      <rect x="26" y="10" width="34" height="46" rx="6" fill="#93C5FD" stroke="#3B82F6" stroke-width="1.5"/>
      <rect x="31" y="16" width="24" height="34" rx="3" fill="#FFFFFF"/>
      <rect x="36" y="7" width="14" height="6" rx="3" fill="#3B82F6"/>
      <circle cx="38" cy="25" r="6" fill="#FEE2E2"/><text x="38" y="28" text-anchor="middle" font-size="8" font-weight="800" fill="#DC2626">N</text>
      <circle cx="57" cy="40" r="8" fill="#FFFFFF" stroke="#E2E8F0"/><text x="57" y="43" text-anchor="middle" font-size="10" font-weight="800" fill="#2563EB">G</text>
      <rect x="35" y="36" width="14" height="3" rx="1.5" fill="#CBD5E1"/>
      <rect x="35" y="42" width="10" height="3" rx="1.5" fill="#CBD5E1"/>
    </svg>`
  },
  {
    title: 'Mock\nInterviews',
    href: '#/mock-interviews',
    bg: 'linear-gradient(180deg, #DDEEFF 0%, #EEF6FF 100%)',
    svg: `<svg viewBox="0 0 88 68" class="cat-svg" aria-hidden="true">
      <rect x="14" y="16" width="60" height="34" rx="5" fill="#1E293B"/>
      <rect x="18" y="20" width="52" height="26" rx="3" fill="#E0E7FF"/>
      <rect x="21" y="23" width="22" height="20" rx="3" fill="#C084FC"/>
      <circle cx="32" cy="30" r="5" fill="#FEF3C7"/>
      <path d="M24 43 C24 37 40 37 40 43" fill="#4C1D95"/>
      <rect x="46" y="23" width="21" height="20" rx="3" fill="#93C5FD"/>
      <circle cx="56.5" cy="30" r="5" fill="#FDE68A"/>
      <path d="M49 43 C49 37 64 37 64 43" fill="#1D4ED8"/>
      <path d="M10 51 H78 L73 57 H15 Z" fill="#475569"/>
    </svg>`
  },
  {
    title: 'Hackathons',
    href: '#/explore?category=hackathon',
    bg: 'linear-gradient(180deg, #DDEEFF 0%, #EEF6FF 100%)',
    svg: `<svg viewBox="0 0 88 68" class="cat-svg" aria-hidden="true">
      <rect x="16" y="13" width="56" height="36" rx="6" fill="#4338CA"/>
      <rect x="20" y="17" width="48" height="28" rx="3" fill="#EEF2FF"/>
      <rect x="27" y="22" width="34" height="18" rx="3" fill="#312E81"/>
      <text x="44" y="34" text-anchor="middle" font-family="monospace" font-size="11" font-weight="800" fill="#67E8F9">&lt;/&gt;</text>
      <path d="M10 50 H78 L72 57 H16 Z" fill="#6366F1"/>
    </svg>`
  },
  {
    title: 'Mentorships',
    href: '#/mentorships',
    bg: 'linear-gradient(180deg, #DDEEFF 0%, #EEF6FF 100%)',
    svg: `<svg viewBox="0 0 88 68" class="cat-svg" aria-hidden="true">
      <circle cx="24" cy="24" r="9" fill="#DBEAFE" stroke="#FFFFFF" stroke-width="2"/><circle cx="24" cy="22" r="3.5" fill="#1E40AF"/><path d="M18 31 C18 26 30 26 30 31" fill="#1E40AF"/>
      <circle cx="44" cy="20" r="10" fill="#FEF3C7" stroke="#FFFFFF" stroke-width="2"/><circle cx="44" cy="18" r="4" fill="#92400E"/><path d="M37 28 C37 22 51 22 51 28" fill="#92400E"/>
      <circle cx="64" cy="24" r="9" fill="#FCE7F3" stroke="#FFFFFF" stroke-width="2"/><circle cx="64" cy="22" r="3.5" fill="#9D174D"/><path d="M58 31 C58 26 70 26 70 31" fill="#9D174D"/>
      <rect x="20" y="35" width="22" height="13" rx="6" fill="#FFFFFF" stroke="#E2E8F0"/>
      <text x="31" y="44" text-anchor="middle" font-size="9" font-weight="800" fill="#F59E0B">★ 5</text>
      <circle cx="38" cy="49" r="8" fill="#E0E7FF" stroke="#FFFFFF" stroke-width="2"/><circle cx="56" cy="49" r="8" fill="#DCFCE7" stroke="#FFFFFF" stroke-width="2"/>
    </svg>`
  },
  {
    title: 'Courses',
    href: '#/courses',
    bg: 'linear-gradient(180deg, #DDEEFF 0%, #EEF6FF 100%)',
    svg: `<svg viewBox="0 0 88 68" class="cat-svg" aria-hidden="true">
      <rect x="18" y="18" width="26" height="36" rx="4" fill="#3B82F6"/>
      <rect x="44" y="18" width="26" height="36" rx="4" fill="#60A5FA"/>
      <rect x="22" y="22" width="20" height="28" rx="2" fill="#FFFFFF"/>
      <rect x="46" y="22" width="20" height="28" rx="2" fill="#F8FAFC"/>
      <line x1="26" y1="29" x2="38" y2="29" stroke="#93C5FD" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="26" y1="36" x2="36" y2="36" stroke="#93C5FD" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="56" cy="36" r="6" fill="#FDE047"/>
    </svg>`
  },
  {
    title: '100 Days\nto Code',
    href: '#/practice',
    bg: 'linear-gradient(180deg, #DDEEFF 0%, #EEF6FF 100%)',
    svg: `<svg viewBox="0 0 88 68" class="cat-svg" aria-hidden="true">
      <rect x="16" y="14" width="56" height="40" rx="8" fill="#0F172A"/>
      <circle cx="24" cy="21" r="2.2" fill="#EF4444"/><circle cx="31" cy="21" r="2.2" fill="#F59E0B"/><circle cx="38" cy="21" r="2.2" fill="#10B981"/>
      <text x="44" y="40" text-anchor="middle" font-family="monospace" font-size="13" font-weight="800" fill="#38BDF8">{ 100 }</text>
    </svg>`
  }
];

const POSTER_THEMES = [
  {
    bg: 'linear-gradient(160deg, #E9D5FF 0%, #C4B5FD 45%, #A78BFA 100%)',
    textColor: '#1E1B4B',
    subColor: '#4C1D95',
    accentBg: '#4F46E5',
    accentColor: '#FFFFFF',
    badgeBg: 'rgba(255,255,255,0.75)',
    badgeColor: '#312E81',
    ctaLabel: 'Register Now',
    pillText: 'Register Now!',
    artSvg: `<svg viewBox="0 0 180 76" style="width:100%;height:70px" aria-hidden="true">
      <rect x="20" y="6" width="140" height="64" rx="12" fill="#FFFFFF" stroke="#DDD6FE" stroke-width="2"/>
      <rect x="30" y="15" width="76" height="36" rx="8" fill="#EDE9FE"/>
      <circle cx="52" cy="33" r="11" fill="#A855F7"/><circle cx="78" cy="33" r="11" fill="#EC4899"/>
      <rect x="114" y="16" width="36" height="10" rx="5" fill="#4F46E5"/><text x="132" y="23.5" text-anchor="middle" font-size="6.5" font-weight="800" fill="#FFF">LIVE</text>
      <rect x="114" y="32" width="36" height="6" rx="3" fill="#E5E7EB"/><rect x="114" y="42" width="24" height="6" rx="3" fill="#E5E7EB"/>
      <text x="90" y="62" text-anchor="middle" font-size="8" font-weight="700" fill="#4C1D95">♡ 22.3K Views · Top Builders</text>
    </svg>`
  },
  {
    bg: 'linear-gradient(155deg, #1E0B36 0%, #581C87 55%, #86198F 100%)',
    textColor: '#FFFFFF',
    subColor: '#F5D0FE',
    accentBg: '#EC4899',
    accentColor: '#FFFFFF',
    badgeBg: 'rgba(255,255,255,0.16)',
    badgeColor: '#FFFFFF',
    ctaLabel: 'Showcase Talent',
    pillText: 'Register Now',
    artSvg: `<svg viewBox="0 0 180 76" style="width:100%;height:70px" aria-hidden="true">
      <ellipse cx="90" cy="62" rx="74" ry="12" fill="rgba(236,72,153,0.35)"/>
      <polygon points="90,4 45,62 135,62" fill="rgba(192,132,252,0.18)"/>
      <circle cx="72" cy="30" r="7" fill="#FDE047"/><rect x="65" y="38" width="14" height="22" rx="5" fill="#E9D5FF"/>
      <circle cx="108" cy="28" r="7" fill="#38BDF8"/><rect x="101" y="36" width="14" height="24" rx="5" fill="#BAE6FD"/>
      <text x="90" y="20" text-anchor="middle" font-size="11" font-weight="800" fill="#F472B6">NATIONAL 4.0</text>
    </svg>`
  },
  {
    bg: 'linear-gradient(160deg, #071952 0%, #0B2D7A 58%, #10439F 100%)',
    textColor: '#FFFFFF',
    subColor: '#BFDBFE',
    accentBg: '#FACC15',
    accentColor: '#0F172A',
    badgeBg: 'rgba(255,255,255,0.15)',
    badgeColor: '#FFFFFF',
    ctaLabel: 'Nominate Now',
    pillText: 'Nominate Now | Vote Now',
    artSvg: `<svg viewBox="0 0 180 76" style="width:100%;height:70px" aria-hidden="true">
      <circle cx="90" cy="38" r="34" fill="none" stroke="rgba(96,165,250,0.35)" stroke-dasharray="3 4" stroke-width="2"/>
      <circle cx="90" cy="38" r="24" fill="none" stroke="rgba(250,204,21,0.45)" stroke-dasharray="2 3" stroke-width="1.5"/>
      <rect x="34" y="18" width="112" height="22" rx="6" fill="rgba(255,255,255,0.12)"/>
      <text x="90" y="33" text-anchor="middle" font-size="11" font-weight="800" fill="#FACC15">unstop awards 2027</text>
      <text x="90" y="56" text-anchor="middle" font-size="8.5" font-weight="600" fill="#DBEAFE">Unstoppable Talent. Unmatched Impact.</text>
    </svg>`
  },
  {
    bg: 'linear-gradient(160deg, #FCF8F0 0%, #EFE2C8 100%)',
    textColor: '#1C1917',
    subColor: '#57534E',
    accentBg: '#1C1917',
    accentColor: '#FFFFFF',
    badgeBg: 'rgba(28,25,23,0.08)',
    badgeColor: '#1C1917',
    ctaLabel: 'Register now',
    pillText: 'Register Now',
    artSvg: `<svg viewBox="0 0 180 76" style="width:100%;height:70px" aria-hidden="true">
      <rect x="8" y="6" width="164" height="64" rx="10" fill="#FFFFFF" stroke="#E7DFD1"/>
      <text x="18" y="24" font-size="9" font-weight="800" fill="#1C1917">What can you expect?</text>
      <circle cx="22" cy="37" r="2.5" fill="#B45309"/><text x="30" y="39.5" font-size="7.5" fill="#44403C">Real business challenges &amp; certs</text>
      <circle cx="22" cy="49" r="2.5" fill="#B45309"/><text x="30" y="51.5" font-size="7.5" fill="#44403C">Group mentorship + PPI interviews</text>
      <circle cx="22" cy="61" r="2.5" fill="#B45309"/><text x="30" y="63.5" font-size="7.5" fill="#44403C">National finale &amp; cash prizes</text>
    </svg>`
  }
];

const VETERAN_BRANDS = [
  { name: 'ApexTech', color: '#1E40AF', style: 'font-weight:800;letter-spacing:-0.03em' },
  { name: 'JUSPAY', color: '#0284C7', style: 'font-weight:800;letter-spacing:0.04em' },
  { name: 'kenvue', color: '#0F172A', style: 'font-weight:700;letter-spacing:-0.02em' },
  { name: 'CloudScale', color: '#DC2626', style: 'font-weight:800;letter-spacing:-0.02em' },
  { name: 'FinVerse', color: '#6D28D9', style: 'font-weight:800;font-style:italic' },
  { name: 'NovaRetail', color: '#DB2777', style: 'font-weight:800' },
  { name: 'QuantumLabs', color: '#059669', style: 'font-weight:800;letter-spacing:0.02em' },
  { name: 'HyperGrid', color: '#0F172A', style: 'font-weight:800' }
];

const COMPANY_COLORS = ['#0073E6', '#10B981', '#F59E0B', '#6D28D9', '#E11D48', '#0F172A'];

function setupHorizontalScrollers(root) {
  const tracks = root.querySelectorAll('.carousel-track, .category-strip');

  tracks.forEach((track) => {
    const updateArrows = () => {
      const stage = track.closest('.carousel-stage');
      if (!stage) return;
      const leftBtn = stage.querySelector('.stage-arrow.left');
      const rightBtn = stage.querySelector('.stage-arrow.right');
      const maxScroll = track.scrollWidth - track.clientWidth;
      if (leftBtn) leftBtn.classList.toggle('is-hidden', track.scrollLeft <= 6);
      if (rightBtn) rightBtn.classList.toggle('is-hidden', maxScroll <= 6 || track.scrollLeft >= maxScroll - 6);
    };

    track.addEventListener('scroll', updateArrows, { passive: true });
    window.addEventListener('resize', updateArrows, { passive: true });
    requestAnimationFrame(updateArrows);

    // Drag-to-scroll support for desktop mice without horizontal wheels
    let isDown = false;
    let startX = 0;
    let startScrollLeft = 0;
    let dragged = false;

    track.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      isDown = true;
      dragged = false;
      startX = e.pageX;
      startScrollLeft = track.scrollLeft;
      track.classList.add('is-dragging');
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      const dx = e.pageX - startX;
      if (Math.abs(dx) > 5) dragged = true;
      if (dragged) {
        track.scrollLeft = startScrollLeft - dx;
      }
    });

    window.addEventListener('mouseup', () => {
      if (!isDown) return;
      isDown = false;
      track.classList.remove('is-dragging');
    });

    // Prevent accidental click navigation when the user just dragged to scroll
    track.addEventListener('click', (e) => {
      if (dragged) {
        e.preventDefault();
        e.stopPropagation();
        dragged = false;
      }
    }, true);

    // Allow Shift+Wheel or trackpad horizontal wheel cleanly
    track.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.shiftKey && track.scrollWidth > track.clientWidth) {
        e.preventDefault();
        track.scrollLeft += e.deltaY;
      }
    }, { passive: false });
  });

  // Wire stage and category arrow buttons
  root.querySelectorAll('[data-carousel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const track = document.getElementById(btn.dataset.carousel);
      const dir = Number(btn.dataset.dir || 1);
      if (!track) return;
      const step = Math.max(300, Math.round(track.clientWidth * 0.78));
      track.scrollBy({ left: dir * step, behavior: 'smooth' });
    });
  });
}

export async function renderHomeView(root) {
  root.innerHTML = `
    <!-- Frame 1: Hero + Category Cards -->
    <section class="hero-section container">
      <div class="hero-header">
        <h1 class="hero-title">Unlock Your <span class="text-blue">Career!</span></h1>
        <a href="#/bigdata" class="profiles-pill" id="liveScalePill" title="Inspect 126K+ Live SQLite Rows & Benchmarks">
          <span class="material-icons-outlined bolt-icon">bolt</span>
          <span>Access to <strong id="liveDbCountText">126K+</strong> profiles</span>
        </a>
      </div>

      <div class="category-strip-wrap">
        <div class="category-strip" id="categoryStripTrack">
          ${CATEGORY_CARDS.map((c) => `
            <a href="${c.href}" class="cat-card" style="background:${c.bg}">
              <span class="cat-card-title">${esc(c.title).replace(/\n/g, '<br/>')}</span>
              ${c.svg}
            </a>
          `).join('')}
        </div>
        <button class="cat-next-arrow" data-carousel="categoryStripTrack" data-dir="1" aria-label="Scroll categories">
          <span class="material-icons-outlined">chevron_right</span>
        </button>
      </div>
    </section>

    <!-- Frame 1: Featured Posters Carousel -->
    <section class="featured-section container" id="featured">
      <div class="section-head simple-head">
        <div class="section-title-group">
          <span class="blue-bar"></span>
          <h2>Featured</h2>
        </div>
      </div>
      <div class="carousel-stage">
        <button class="stage-arrow left is-hidden" data-carousel="featuredTrack" data-dir="-1" aria-label="Previous featured">
          <span class="material-icons-outlined">chevron_left</span>
        </button>
        <div class="carousel-track featured-track" id="featuredTrack">Loading featured...</div>
        <button class="stage-arrow right" data-carousel="featuredTrack" data-dir="1" aria-label="Next featured">
          <span class="material-icons-outlined">chevron_right</span>
        </button>
      </div>
    </section>

    <!-- Frame 2: Trusted by Industry Veterans -->
    <section class="trusted-section container">
      <h2 class="trusted-title"><span class="text-blue">Trusted</span> by Industry Veterans</h2>
      <div class="marquee-wrap">
        <div class="marquee-track">
          ${[...VETERAN_BRANDS, ...VETERAN_BRANDS].map((b) => `
            <span class="veteran-wordmark" style="color:${b.color};${b.style}">${esc(b.name)}</span>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- Frame 2: My Activity Panel -->
    <section class="container">
      <div class="section-head simple-head">
        <div class="section-title-group">
          <span class="blue-bar"></span>
          <h2>My Activity</h2>
        </div>
      </div>
      <div class="my-activity-panel">
        <div class="my-activity-top">
          <div class="activity-tabs" id="activityTabs">
            <button class="activity-tab active" data-act="watchlist">Watchlist</button>
            <button class="activity-tab" data-act="registrations">Registrations</button>
            <button class="activity-tab" data-act="recent">Recently Viewed</button>
            <button class="activity-tab" data-act="rounds">My Rounds</button>
          </div>
          <a href="#/profile" class="view-all-pill">
            <span>View All</span>
            <span class="material-icons-outlined">arrow_circle_right</span>
          </a>
        </div>
        <div class="carousel-track activity-track" id="myActivityTrack">Loading activity...</div>
      </div>
    </section>

    <!-- Frame 2: Competitions Carousel -->
    <section class="container">
      <div class="section-head">
        <div class="section-title-group">
          <span class="blue-bar"></span>
          <div>
            <h2>Competitions</h2>
            <p>Uncover the most talked-about competitions today.</p>
          </div>
        </div>
        <a href="#/explore?category=competition" class="view-all-pill">
          <span>View All</span>
          <span class="material-icons-outlined">arrow_circle_right</span>
        </a>
      </div>
      <div class="carousel-stage">
        <button class="stage-arrow left opp-arrow is-hidden" data-carousel="competitionsTrack" data-dir="-1" aria-label="Previous competitions">
          <span class="material-icons-outlined">chevron_left</span>
        </button>
        <div class="carousel-track opp-track" id="competitionsTrack">Loading...</div>
        <button class="stage-arrow right opp-arrow" data-carousel="competitionsTrack" data-dir="1" aria-label="Next competitions">
          <span class="material-icons-outlined">chevron_right</span>
        </button>
      </div>
    </section>

    <!-- Frame 3: Internships Carousel -->
    <section class="container">
      <div class="section-head">
        <div class="section-title-group">
          <span class="blue-bar"></span>
          <div>
            <h2>Internships</h2>
            <p>Unleash internships tailored to your aspirations.</p>
          </div>
        </div>
        <a href="#/explore?category=internship" class="view-all-pill">
          <span>View All</span>
          <span class="material-icons-outlined">arrow_circle_right</span>
        </a>
      </div>
      <div class="carousel-stage">
        <button class="stage-arrow left opp-arrow is-hidden" data-carousel="internshipsTrack" data-dir="-1" aria-label="Previous internships">
          <span class="material-icons-outlined">chevron_left</span>
        </button>
        <div class="carousel-track opp-track" id="internshipsTrack">Loading...</div>
        <button class="stage-arrow right opp-arrow" data-carousel="internshipsTrack" data-dir="1" aria-label="Next internships">
          <span class="material-icons-outlined">chevron_right</span>
        </button>
      </div>
    </section>

    <!-- Frame 3: Jobs Carousel -->
    <section class="container">
      <div class="section-head">
        <div class="section-title-group">
          <span class="blue-bar"></span>
          <div>
            <h2>Jobs</h2>
            <p>Unveil jobs designed for your next big move.</p>
          </div>
        </div>
        <a href="#/explore?category=job" class="view-all-pill">
          <span>View All</span>
          <span class="material-icons-outlined">arrow_circle_right</span>
        </a>
      </div>
      <div class="carousel-stage">
        <button class="stage-arrow left opp-arrow is-hidden" data-carousel="jobsTrack" data-dir="-1" aria-label="Previous jobs">
          <span class="material-icons-outlined">chevron_left</span>
        </button>
        <div class="carousel-track opp-track" id="jobsTrack">Loading...</div>
        <button class="stage-arrow right opp-arrow" data-carousel="jobsTrack" data-dir="1" aria-label="Next jobs">
          <span class="material-icons-outlined">chevron_right</span>
        </button>
      </div>
    </section>

    <!-- Frame 4: Role-Based Mock Test -->
    <section class="container">
      <div class="section-head">
        <div class="section-title-group">
          <span class="blue-bar"></span>
          <div>
            <h2>Role-Based Mock Test</h2>
            <p>Unlock 360° prep with realistic, AI-powered mock exams.</p>
          </div>
        </div>
        <a href="#/mock-tests" class="view-all-pill">
          <span>View All</span>
          <span class="material-icons-outlined">arrow_circle_right</span>
        </a>
      </div>
      <div class="filter-pills" id="homeTestTabs">
        <button class="filter-pill active" data-cat="Tech">Tech</button>
        <button class="filter-pill" data-cat="Management">Management</button>
        <button class="filter-pill" data-cat="General">General</button>
      </div>
      <div class="carousel-stage">
        <button class="stage-arrow left wide-arrow is-hidden" data-carousel="mockTestTrack" data-dir="-1" aria-label="Previous mock tests">
          <span class="material-icons-outlined">chevron_left</span>
        </button>
        <div class="carousel-track wide-track" id="mockTestTrack"></div>
        <button class="stage-arrow right wide-arrow" data-carousel="mockTestTrack" data-dir="1" aria-label="Next mock tests">
          <span class="material-icons-outlined">chevron_right</span>
        </button>
      </div>
    </section>

    <!-- Frame 4: Role-Based Mock Interview -->
    <section class="container">
      <div class="section-head">
        <div class="section-title-group">
          <span class="blue-bar"></span>
          <div>
            <h2>Role-Based Mock Interview</h2>
            <p>Unravel the art of cracking interviews with AI-powered guided practice.</p>
          </div>
        </div>
        <a href="#/mock-interviews" class="view-all-pill">
          <span>View All</span>
          <span class="material-icons-outlined">arrow_circle_right</span>
        </a>
      </div>
      <div class="filter-pills" id="homeInterviewTabs">
        <button class="filter-pill active" data-cat="Tech">Tech</button>
        <button class="filter-pill" data-cat="Management">Management</button>
        <button class="filter-pill" data-cat="General">General</button>
      </div>
      <div class="carousel-stage">
        <button class="stage-arrow left wide-arrow is-hidden" data-carousel="mockInterviewTrack" data-dir="-1" aria-label="Previous mock interviews">
          <span class="material-icons-outlined">chevron_left</span>
        </button>
        <div class="carousel-track wide-track" id="mockInterviewTrack"></div>
        <button class="stage-arrow right wide-arrow" data-carousel="mockInterviewTrack" data-dir="1" aria-label="Next mock interviews">
          <span class="material-icons-outlined">chevron_right</span>
        </button>
      </div>
    </section>

    <!-- Frame 5: Upgrade Your Career with AI Banner -->
    <section class="container">
      <div class="pro-banner">
        <svg viewBox="0 0 110 120" class="pro-mascot-svg left" aria-hidden="true">
          <rect x="24" y="22" width="56" height="68" rx="22" fill="#2563EB"/>
          <rect x="34" y="34" width="36" height="22" rx="10" fill="#1E293B"/>
          <circle cx="44" cy="45" r="4" fill="#FFFFFF"/><circle cx="60" cy="45" r="4" fill="#FFFFFF"/>
          <path d="M46 53 Q52 58 58 53" stroke="#38BDF8" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          <path d="M24 58 L10 46" stroke="#2563EB" stroke-width="8" stroke-linecap="round"/>
          <path d="M80 58 L94 46" stroke="#2563EB" stroke-width="8" stroke-linecap="round"/>
          <rect x="34" y="88" width="12" height="20" rx="5" fill="#1D4ED8"/>
          <rect x="58" y="88" width="12" height="20" rx="5" fill="#1D4ED8"/>
        </svg>

        <div class="pro-center">
          <h2>Upgrade Your Career <span class="highlight-ai">with AI</span></h2>
          <div class="pro-tags">
            <span>AI-powered mock interviews</span>
            <span>Mock tests</span>
            <span>Career-ready courses</span>
          </div>
          <p class="pro-sub">All included with Unstop Pro · Powered by SQLite FTS5 &amp; Node VM</p>
          <a href="#/bigdata" class="go-pro-btn">
            <span class="material-icons-outlined" style="font-size:17px">diamond</span>
            Go Pro &amp; Big-Data Lab
          </a>
        </div>

        <svg viewBox="0 0 110 120" class="pro-mascot-svg right" aria-hidden="true">
          <ellipse cx="56" cy="96" rx="40" ry="18" fill="#475569"/>
          <rect x="30" y="26" width="52" height="58" rx="20" fill="#FACC15"/>
          <polygon points="36,42 52,42 48,52 38,52" fill="#111827"/>
          <polygon points="56,42 74,42 70,52 58,52" fill="#111827"/>
          <rect x="34" y="64" width="44" height="24" rx="5" fill="#E2E8F0"/>
        </svg>
      </div>
    </section>

    <!-- Frame 5: 100 Days Coding Sprint & Code Conquest -->
    <section class="container">
      <div class="coding-sprints">
        <div class="sprint-card sprint-blue">
          <div class="sprint-copy">
            <h3><span class="text-blue">100</span> DAYS<br/>CODING SPRINT</h3>
            <p>Level up your skills daily with our 100-Day Coding Sprint</p>
            <a href="#/practice" class="sprint-btn">Start Now →</a>
          </div>
          <svg viewBox="0 0 210 140" class="sprint-svg" aria-hidden="true">
            <rect x="44" y="10" width="154" height="36" rx="10" fill="#FFFFFF" stroke="#DBEAFE"/>
            <rect x="52" y="18" width="22" height="20" rx="5" fill="#1D4ED8"/><text x="63" y="31" text-anchor="middle" font-size="8" font-weight="800" fill="#FFF">01</text>
            <text x="82" y="26" font-size="9" font-weight="700" fill="#0F172A">Two Sum Indices</text>
            <text x="82" y="38" font-size="8" fill="#16A34A">● Easy</text>
            <rect x="160" y="20" width="30" height="16" rx="8" fill="#0073E6"/><text x="175" y="31" text-anchor="middle" font-size="7.5" font-weight="700" fill="#FFF">Start</text>

            <rect x="10" y="52" width="188" height="40" rx="10" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.5"/>
            <rect x="18" y="60" width="26" height="24" rx="6" fill="#0073E6"/><text x="31" y="75" text-anchor="middle" font-size="9" font-weight="800" fill="#FFF">02</text>
            <text x="52" y="70" font-size="9.5" font-weight="800" fill="#0F172A">Kadane Max Subarray</text>
            <text x="52" y="83" font-size="8" fill="#DC2626">● Medium</text>
            <rect x="158" y="64" width="32" height="17" rx="8.5" fill="#0073E6"/><text x="174" y="75.5" text-anchor="middle" font-size="8" font-weight="700" fill="#FFF">Start</text>

            <rect x="44" y="98" width="154" height="34" rx="10" fill="#FFFFFF" stroke="#DBEAFE"/>
            <rect x="52" y="105" width="22" height="20" rx="5" fill="#1D4ED8"/><text x="63" y="118" text-anchor="middle" font-size="8" font-weight="800" fill="#FFF">03</text>
            <text x="82" y="118" font-size="9" font-weight="700" fill="#0F172A">Balanced Brackets</text>
          </svg>
        </div>

        <div class="sprint-card sprint-yellow">
          <div class="sprint-copy">
            <h3><span class="text-gold-dark">CODE</span><br/>CONQUEST</h3>
            <p>Pick your topics, set your difficulty, and master key concepts with ease!</p>
            <a href="#/practice?slug=code-conquest-lru-eviction-sim" class="sprint-btn">Start Now →</a>
          </div>
          <svg viewBox="0 0 190 140" class="sprint-svg" aria-hidden="true">
            <polygon points="34,26 42,10 54,20 66,8 76,22 86,14 82,34 36,34" fill="#F59E0B" stroke="#B45309" stroke-width="1.5"/>
            <rect x="44" y="24" width="118" height="82" rx="10" fill="#CBD5E1" stroke="#64748B" stroke-width="2"/>
            <rect x="54" y="34" width="98" height="62" rx="6" fill="#0F172A"/>
            <text x="62" y="50" font-family="monospace" font-size="8.5" fill="#38BDF8">function simulateLRU(</text>
            <text x="68" y="62" font-family="monospace" font-size="8.5" fill="#FACC15">capacity, reqs</text>
            <text x="62" y="74" font-family="monospace" font-size="8.5" fill="#34D399">) { return hits; }</text>
            <rect x="56" y="110" width="94" height="16" rx="4" fill="#F8FAFC" stroke="#CBD5E1"/>
            <circle cx="152" cy="40" r="14" fill="#3B82F6"/><text x="152" y="44" text-anchor="middle" font-size="11" font-weight="800" fill="#FACC15">JS</text>
          </svg>
        </div>
      </div>
    </section>

    <!-- Frame 5: Promo Split Row -->
    <section class="container">
      <div class="promo-split-grid">
        <a href="#/bigdata" class="promo-app-card">
          <div class="promo-app-sub">Inspect</div>
          <div class="promo-app-title">Big-Data Engine</div>
          <svg viewBox="0 0 160 90" style="width:150px;height:86px;margin-top:auto" aria-hidden="true">
            <rect x="24" y="6" width="112" height="84" rx="14" fill="#0F172A"/>
            <rect x="30" y="14" width="100" height="76" rx="10" fill="#FFFFFF"/>
            <text x="80" y="32" text-anchor="middle" font-size="9" font-weight="800" fill="#1C4980">SQLite FTS5</text>
            <rect x="40" y="40" width="80" height="12" rx="6" fill="#E0EFFE"/><text x="80" y="48.5" text-anchor="middle" font-size="7" font-weight="700" fill="#0073E6">WAL + BM25 Index</text>
            <rect x="40" y="58" width="80" height="12" rx="6" fill="#DCFCE7"/><text x="80" y="66.5" text-anchor="middle" font-size="7" font-weight="700" fill="#03743D">126K+ Live Rows</text>
          </svg>
        </a>

        <div class="promo-refer-card">
          <div class="promo-refer-copy">
            <h3>Spread the Word<br/>About <span class="text-blue">Unstop</span></h3>
            <p>Host hackathons, screen applicants in the live Organizer ATS, or browse 25,000+ opportunities in real time.</p>
            <a href="#/organizer" class="btn-primary-pill" style="height:42px;padding:0 24px">Open Organizer ATS →</a>
          </div>
          <div class="promo-refer-visual" aria-hidden="true">
            <div class="refer-bubble">Live ATS Funnel · 50K+ Apps</div>
            <div class="refer-chip-card"><strong>Software Engineer</strong><span>Shortlist</span></div>
            <div class="refer-chip-card"><strong>Big-Data Hackathon</strong><span>Live SSE</span></div>
          </div>
        </div>
      </div>
    </section>

    <!-- Frame 6: Profiles / Indexed Scale Hero Stat -->
    <section class="container stats-section" id="platformStatsSection">
      <div class="hero-stat-label">Live Indexed Scale</div>
      <div class="hero-stat-number">
        <span class="text-blue" id="statLeadNum">126</span>
        <span class="stat-word">Th<span class="avatar-cluster" aria-hidden="true"><span>AS</span><span>NK</span><span>RV</span></span>usand+</span>
      </div>
      <div class="sub-stats-grid" id="homeSubStats">
        <div class="sub-stat"><div class="sub-lbl">Opportunities</div><div class="sub-val"><span id="stOpps">25K</span><span class="text-blue">+</span></div></div>
        <div class="sub-stat"><div class="sub-lbl">Talent Profiles</div><div class="sub-val"><span id="stProfiles">25K</span><span class="text-blue">+</span></div></div>
        <div class="sub-stat"><div class="sub-lbl">ATS Applications</div><div class="sub-val"><span id="stApps">50K</span><span class="text-blue">+</span></div></div>
        <div class="sub-stat"><div class="sub-lbl">Telemetry Events</div><div class="sub-val"><span id="stEvents">25K</span><span class="text-blue">+</span></div></div>
        <div class="sub-stat"><div class="sub-lbl">LRU Cache Hit</div><div class="sub-val"><span id="stCacheHit">0</span><span class="text-blue">%</span></div></div>
      </div>
    </section>
  `;

  // Fetch data in parallel (make sure Featured always has plenty of items to scroll horizontally)
  const [featRes, compRes, intRes, jobRes, testsRes, intvRes, bdRes] = await Promise.all([
    apiFetch('/api/v1/opportunities?featured=1&limit=12'),
    apiFetch('/api/v1/opportunities?category=competition&limit=12&sort=popular'),
    apiFetch('/api/v1/opportunities?category=internship&limit=12&sort=popular'),
    apiFetch('/api/v1/opportunities?category=job&limit=12&sort=popular'),
    apiFetch('/api/v1/mock-tests'),
    apiFetch('/api/v1/mock-interviews'),
    apiFetch('/api/v1/bigdata/overview')
  ]);

  // Pad featured items up to 8-10 cards from top competitions if fewer than 8 featured rows exist
  const featItems = [...(featRes.data.items || [])];
  const featIds = new Set(featItems.map((x) => x.id));
  for (const c of (compRes.data.items || [])) {
    if (featItems.length >= 8) break;
    if (!featIds.has(c.id)) {
      featItems.push(c);
      featIds.add(c.id);
    }
  }

  renderFeaturedCards(featItems);
  renderOppCards('competitionsTrack', compRes.data.items || []);
  renderOppCards('internshipsTrack', intRes.data.items || []);
  renderOppCards('jobsTrack', jobRes.data.items || []);

  // Setup My Activity panel (Watchlist, Registrations, Recently Viewed, My Rounds)
  let myApps = [];
  let myBookmarks = [];
  if (state.user) {
    const [appsRes, bmRes] = await Promise.all([
      apiFetch('/api/v1/my/applications').catch(() => ({ data: { applications: [] } })),
      apiFetch('/api/v1/my/bookmarks').catch(() => ({ data: { items: [] } }))
    ]);
    myApps = appsRes.data.applications || [];
    myBookmarks = bmRes.data.items || [];
  }

  const renderActivityTab = (tabKey) => {
    const track = document.getElementById('myActivityTrack');
    if (!track) return;
    let cards = [];
    if (tabKey === 'watchlist') {
      cards = myBookmarks.length
        ? myBookmarks.map((b) => ({ id: b.id, title: b.title, sub: b.orgName, logo: b.orgLogo }))
        : featItems.slice(0, 4).map((b) => ({ id: b.id, title: b.title, sub: b.orgName, logo: b.orgLogo }));
    } else if (tabKey === 'registrations') {
      cards = myApps.length
        ? myApps.map((a) => ({ id: a.opportunity_id, title: a.opp_title, sub: `${a.org_name} · ${a.status}`, logo: a.org_logo }))
        : (compRes.data.items || []).slice(0, 3).map((b) => ({ id: b.id, title: b.title, sub: `${b.orgName} · Demo Preview`, logo: b.orgLogo }));
    } else if (tabKey === 'recent') {
      cards = featItems.slice(1, 5).map((b) => ({ id: b.id, title: b.title, sub: b.orgName, logo: b.orgLogo }));
    } else {
      cards = myApps.length
        ? myApps.map((a) => ({ id: a.opportunity_id, title: a.opp_title, sub: `Round ${a.current_round} · Score ${a.score}`, logo: a.org_logo }))
        : (intRes.data.items || []).slice(0, 3).map((b) => ({ id: b.id, title: b.title, sub: `${b.orgName} · Round 1 Live`, logo: b.orgLogo }));
    }

    track.innerHTML = cards.map((c) => `
      <a href="#/opportunity/${c.id}" class="activity-mini-card">
        <div class="activity-mini-logo">${esc(c.logo || 'UN')}</div>
        <div class="activity-mini-copy">
          <div class="activity-mini-title">${esc(c.title)}</div>
          <div class="activity-mini-sub">${esc(c.sub)}</div>
        </div>
      </a>
    `).join('');
  };

  renderActivityTab('watchlist');
  root.querySelectorAll('#activityTabs .activity-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('#activityTabs .activity-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderActivityTab(btn.dataset.act);
    });
  });

  // Mock Tests & Mock Interviews
  const allTests = testsRes.data.tests || [];
  const allInterviews = intvRes.data.interviews || [];

  const renderMockTestTabs = (cat) => {
    const track = document.getElementById('mockTestTrack');
    const filtered = allTests.filter((t) => t.category === cat);
    const list = filtered.length ? filtered : allTests;
    track.innerHTML = list.map((t) => renderWideCard(t, '#/mock-tests', 'Start')).join('');
    track.scrollLeft = 0;
    track.dispatchEvent(new Event('scroll'));
  };

  const renderMockInterviewTabs = (cat) => {
    const track = document.getElementById('mockInterviewTrack');
    const filtered = allInterviews.filter((i) => i.category === cat);
    const list = filtered.length ? filtered : allInterviews;
    track.innerHTML = list.map((i) => renderWideCard(i, '#/mock-interviews', 'Start')).join('');
    track.scrollLeft = 0;
    track.dispatchEvent(new Event('scroll'));
  };

  renderMockTestTabs('Tech');
  renderMockInterviewTabs('Tech');

  root.querySelectorAll('#homeTestTabs .filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('#homeTestTabs .filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderMockTestTabs(btn.dataset.cat);
    });
  });

  root.querySelectorAll('#homeInterviewTabs .filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('#homeInterviewTabs .filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderMockInterviewTabs(btn.dataset.cat);
    });
  });

  // Update real live DB stats
  const bd = bdRes.data;
  if (bd && bd.tableCounts) {
    const tc = bd.tableCounts;
    const leadEl = document.getElementById('statLeadNum');
    const pillEl = document.getElementById('liveDbCountText');
    const thousands = Math.floor(bd.totalIndexedRows / 1000);
    if (leadEl) leadEl.textContent = String(thousands);
    if (pillEl) pillEl.textContent = `${formatNumber(bd.totalIndexedRows)}+`;
    document.getElementById('stOpps').textContent = `${Math.floor(tc.opportunities / 1000)}K`;
    document.getElementById('stProfiles').textContent = `${Math.floor(tc.talentProfiles / 1000)}K`;
    document.getElementById('stApps').textContent = `${Math.floor(tc.applications / 1000)}K`;
    document.getElementById('stEvents').textContent = `${Math.floor(tc.analyticsEvents / 1000)}K`;
    document.getElementById('stCacheHit').textContent = String(bd.cache.hitRatePct);
  }

  // Activate horizontal scrollers, drag-to-scroll & arrow controls after cards render
  setupHorizontalScrollers(root);
}

function renderFeaturedCards(items) {
  const track = document.getElementById('featuredTrack');
  if (!track) return;
  track.innerHTML = items.map((item, idx) => {
    const t = POSTER_THEMES[idx % POSTER_THEMES.length];
    return `
    <article class="featured-card">
      <a href="#/opportunity/${item.id}" class="featured-poster" style="background:${t.bg};color:${t.textColor}">
        <div class="poster-decor" aria-hidden="true">
          <span class="poster-circle-1"></span>
          <span class="poster-circle-2"></span>
        </div>
        <div class="poster-top-row">
          <span class="poster-org-pill" style="background:${t.badgeBg};color:${t.badgeColor}">
            <span class="poster-org-dot">${esc(item.orgLogo)}</span>
            ${esc(item.orgName)}
          </span>
        </div>
        <div class="poster-center">
          <div class="poster-kicker" style="color:${t.subColor}">${esc(item.subType || item.category)}</div>
          <div class="poster-headline">${esc(item.title)}</div>
          <div style="margin-top:8px">${t.artSvg}</div>
        </div>
        <div class="poster-bottom-row">
          <span class="poster-cta" style="background:${t.accentBg};color:${t.accentColor}">${t.ctaLabel}</span>
        </div>
      </a>
      <div class="featured-body">
        <div class="featured-pills-row">
          <div class="mini-pills">
            <span class="mini-pill">${esc(t.pillText)}</span>
            <span class="mini-pill">${esc(item.mode)}</span>
          </div>
          <button class="heart-btn material-icons-outlined ${item.bookmarked ? 'liked' : ''}" data-bm-id="${item.id}" aria-label="Bookmark">
            ${item.bookmarked ? 'favorite' : 'favorite_border'}
          </button>
        </div>
        <a href="#/opportunity/${item.id}" class="featured-title">${esc(item.title)}</a>
      </div>
    </article>
  `;
  }).join('');

  track.querySelectorAll('[data-bm-id]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      if (!state.user) {
        showToast('Sign in (or click 1-click Demo) to save bookmarks');
        document.getElementById('authActionBtn')?.click();
        return;
      }
      try {
        const res = await apiFetch(`/api/v1/opportunities/${btn.dataset.bmId}/bookmark`, { method: 'POST' });
        const liked = res.data.bookmarked;
        btn.classList.toggle('liked', liked);
        btn.textContent = liked ? 'favorite' : 'favorite_border';
        showToast(liked ? 'Saved to bookmarks' : 'Removed from bookmarks');
      } catch (err) {
        showToast(err.message);
      }
    });
  });
}

function renderOppCards(trackId, items) {
  const track = document.getElementById(trackId);
  if (!track) return;
  track.innerHTML = items.map((item) => `
    <a href="#/opportunity/${item.id}" class="opp-card">
      <div class="opp-top">
        <div class="org-logo">${esc(item.orgLogo)}</div>
        <div class="opp-top-text">
          <div class="opp-title">${esc(item.title)}</div>
          <div class="opp-org">${esc(item.orgName)}</div>
        </div>
      </div>
      <div class="opp-bottom">
        <div class="opp-meta-col">
          <span class="opp-meta ${item.isPaid ? 'salary' : ''}">
            <span class="material-icons-outlined" style="font-size:15px">${item.isPaid ? 'payments' : 'schedule'}</span>
            ${item.isPaid ? esc(item.rewardLabel) : daysRemainingLabel(item.deadlineAt)}
          </span>
          <span class="opp-meta">
            <span class="material-icons-outlined" style="font-size:15px">${item.mode === 'Online' ? 'public' : 'location_on'}</span>
            ${esc(item.mode)} | ${esc(item.location)}
          </span>
        </div>
        <span class="material-icons-outlined opp-more-dots" aria-hidden="true">more_horiz</span>
      </div>
    </a>
  `).join('');
}

function renderWideCard(item, baseRoute, ctaText) {
  const companies = item.companies || [];
  const skills = (item.skills || []).slice(0, 3).join(', ');
  const extraCount = Math.max(4, (item.skills || []).length + 8);
  return `
    <article class="wide-card">
      <div class="wide-top-row">
        <div>
          <h3>${esc(item.roleName)}</h3>
          <p>${esc(item.description)}</p>
        </div>
        <span class="material-icons-outlined opp-more-dots" aria-hidden="true">more_horiz</span>
      </div>
      <div class="company-strip">
        ${companies.slice(0, 3).map((c, idx) => `
          <span class="company-chip">
            <span class="company-dot" style="background:${COMPANY_COLORS[idx % COMPANY_COLORS.length]}">${esc(c.slice(0, 1))}</span>
            <span>${esc(c)}</span>
          </span>
        `).join('')}
      </div>
      <div class="wide-footer">
        <span class="wide-skills">${esc(skills)}, +${extraCount}</span>
        <a href="${baseRoute}?slug=${encodeURIComponent(item.slug)}" class="wide-start-btn">${ctaText} ↗</a>
      </div>
    </article>
  `;
}
