import { apiFetch, esc, showToast, daysRemainingLabel, formatNumber, state } from '../api.js';

const AI_SPARKLE_SVG = `<svg class="cat-ai-sparkle" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
  <path d="M12 2L14.1 8.4L20.5 10.5L14.1 12.6L12 19L9.9 12.6L3.5 10.5L9.9 8.4L12 2Z" fill="#7C5CFA"/>
  <path d="M19 15L19.9 17.6L22.5 18.5L19.9 19.4L19 22L18.1 19.4L15.5 18.5L18.1 17.6L19 15Z" fill="#3B82F6"/>
</svg>`;

const CATEGORY_CARDS = [
  { title: 'Internships', href: '#/explore?category=internship', img: '/assets/cat-internships.png' },
  { title: 'Jobs', href: '#/explore?category=job', img: '/assets/cat-jobs.png' },
  { title: 'Competitions', href: '#/explore?category=competition', img: '/assets/cat-competitions.png' },
  { title: 'Mock Tests', href: '#/mock-tests', img: '/assets/cat-mock-tests.png' },
  { title: 'Mock Interviews', href: '#/mock-interviews', img: '/assets/cat-mock-interviews.png' },
  { title: 'Hackathons', href: '#/explore?category=hackathon', img: '/assets/cat-hackathons.png' },
  { title: 'Mentorships', href: '#/mentorships', img: '/assets/cat-mentorships.png' },
  {
    title: 'Courses',
    href: '#/courses',
    ai: true,
    svg: `<svg viewBox="0 0 88 68" class="cat-svg" aria-hidden="true">
      <rect x="17" y="17" width="27" height="37" rx="4" fill="#2563EB"/>
      <rect x="44" y="17" width="27" height="37" rx="4" fill="#60A5FA"/>
      <rect x="21" y="21" width="20" height="29" rx="2" fill="#FFFFFF"/>
      <rect x="47" y="21" width="20" height="29" rx="2" fill="#F8FAFC"/>
      <line x1="25" y1="28" x2="37" y2="28" stroke="#93C5FD" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="25" y1="35" x2="35" y2="35" stroke="#93C5FD" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="57" cy="35" r="6" fill="#FACC15"/>
    </svg>`
  },
  {
    title: '100 Days\nto Code',
    href: '#/practice',
    ai: false,
    svg: `<svg viewBox="0 0 88 68" class="cat-svg" aria-hidden="true">
      <rect x="14" y="13" width="60" height="42" rx="9" fill="#0F172A"/>
      <circle cx="24" cy="21" r="2.2" fill="#EF4444"/><circle cx="31" cy="21" r="2.2" fill="#F59E0B"/><circle cx="38" cy="21" r="2.2" fill="#10B981"/>
      <text x="44" y="40" text-anchor="middle" font-family="monospace" font-size="13" font-weight="800" fill="#38BDF8">{ 100 }</text>
    </svg>`
  }
];

// Showcase Poster Templates combining our generated editorial 2:3 art & crisp graphic posters
const POSTER_THEMES = [
  {
    kind: 'image',
    img: '/assets/poster-1.jpg',
    overlay: 'linear-gradient(180deg, rgba(6,24,42,0.82) 0%, rgba(6,24,42,0.22) 40%, rgba(6,24,42,0.20) 62%, rgba(6,24,42,0.92) 100%)',
    textColor: '#FFFFFF',
    subColor: '#7DD3FC',
    accentBg: '#F97316',
    accentColor: '#FFFFFF',
    badgeBg: 'rgba(255,255,255,0.16)',
    badgeColor: '#FFFFFF',
    ctaLabel: 'Register Now',
    pills: ['Online', 'Free']
  },
  {
    kind: 'art-quiz',
    bg: 'radial-gradient(circle at 75% 15%, #FFFFFF 0%, #EDE9FE 36%, #C4B5FD 100%)',
    textColor: '#2E1065',
    subColor: '#6D28D9',
    accentBg: '#5B21B6',
    accentColor: '#FFFFFF',
    badgeBg: 'rgba(255,255,255,0.85)',
    badgeColor: '#3B0764',
    ctaLabel: 'PARTICIPATE NOW',
    pills: ['Online', 'Free'],
    prizeChip: '₹2.5 LAKHS* CASH PRIZE'
  },
  {
    kind: 'art-speed',
    bg: 'radial-gradient(ellipse at 55% 62%, rgba(239,68,68,0.45) 0%, rgba(15,15,20,0.98) 54%, #09090D 100%)',
    textColor: '#FFFFFF',
    subColor: '#FB7185',
    accentBg: '#EF4444',
    accentColor: '#FFFFFF',
    badgeBg: 'rgba(255,255,255,0.12)',
    badgeColor: '#FFFFFF',
    ctaLabel: 'Registrations Open',
    pills: ['Online', 'Free'],
    slogan: 'CHALLENGE THE BUILDER IN YOU'
  },
  {
    kind: 'image',
    img: '/assets/poster-4.jpg',
    overlay: 'linear-gradient(180deg, rgba(255,252,244,0.92) 0%, rgba(255,252,244,0.42) 48%, rgba(255,248,232,0.15) 75%, rgba(44,32,16,0.72) 100%)',
    textColor: '#1C1917',
    subColor: '#92400E',
    accentBg: '#1C1917',
    accentColor: '#FFFFFF',
    badgeBg: 'rgba(28,25,23,0.08)',
    badgeColor: '#1C1917',
    ctaLabel: 'Register Now',
    pills: ['Register Now!']
  },
  {
    kind: 'image',
    img: '/assets/poster-5.jpg',
    overlay: 'linear-gradient(180deg, rgba(16,10,40,0.84) 0%, rgba(16,10,40,0.12) 42%, rgba(16,10,40,0.22) 66%, rgba(16,10,40,0.90) 100%)',
    textColor: '#FFFFFF',
    subColor: '#FDE047',
    accentBg: '#FACC15',
    accentColor: '#0F172A',
    badgeBg: 'rgba(255,255,255,0.16)',
    badgeColor: '#FFFFFF',
    ctaLabel: 'Nominate Now',
    pills: ['Nominate Now | Vote Now']
  },
  {
    kind: 'image',
    img: '/assets/poster-6.jpg',
    overlay: 'linear-gradient(180deg, rgba(2,132,199,0.72) 0%, rgba(2,132,199,0.16) 44%, rgba(15,23,42,0.15) 72%, rgba(15,23,42,0.84) 100%)',
    textColor: '#FFFFFF',
    subColor: '#FEF08A',
    accentBg: '#FFFFFF',
    accentColor: '#0F172A',
    badgeBg: 'rgba(255,255,255,0.22)',
    badgeColor: '#FFFFFF',
    ctaLabel: 'Join Bootcamp',
    pills: ['Online', 'Free']
  },
  {
    kind: 'art-pixel',
    bg: '#06070B',
    textColor: '#FFFFFF',
    subColor: '#A78BFA',
    accentBg: '#34D399',
    accentColor: '#052E16',
    badgeBg: 'rgba(255,255,255,0.10)',
    badgeColor: '#FFFFFF',
    ctaLabel: 'Register Now',
    pills: ['Online', 'Free']
  }
];

const VETERAN_BRANDS = [
  { name: 'PEPSICO', color: '#004B93', style: 'font-weight:800;letter-spacing:0.06em;font-size:16px' },
  { name: 'Reliance', color: '#B45309', style: 'font-weight:700;letter-spacing:-0.01em;font-size:17px' },
  { name: 'SAMSUNG', color: '#1428A0', style: 'font-weight:900;letter-spacing:0.08em;font-size:16px' },
  { name: 'ApexLabs', color: '#E11D48', style: 'font-weight:800;letter-spacing:-0.02em;font-size:17px' },
  { name: 'TATA', color: '#1E40AF', style: 'font-weight:900;letter-spacing:0.12em;font-size:18px' },
  { name: 'CloudScale', color: '#0284C7', style: 'font-weight:800;letter-spacing:-0.03em;font-size:16px' },
  { name: 'FinVerse', color: '#6D28D9', style: 'font-weight:800;font-style:italic;font-size:17px' },
  { name: 'QuantumAI', color: '#059669', style: 'font-weight:800;letter-spacing:0.02em;font-size:16px' },
  { name: 'NovaRetail', color: '#DB2777', style: 'font-weight:800;font-size:16px' },
  { name: 'HyperGrid', color: '#0F172A', style: 'font-weight:800;letter-spacing:0.03em;font-size:16px' }
];

function setupHorizontalScrollers(root) {
  const tracks = root.querySelectorAll('.carousel-track, .category-strip');
  const cleanups = [];

  tracks.forEach((track) => {
    const isLooping = track.id === 'featuredTrack';
    const updateArrows = () => {
      const stage = track.closest('.carousel-stage, .category-strip-wrap');
      if (!stage) return;
      const leftBtn = stage.querySelector('.stage-arrow.left, .cat-prev-arrow');
      const rightBtn = stage.querySelector('.stage-arrow.right, .cat-next-arrow');
      const maxScroll = track.scrollWidth - track.clientWidth;
      if (isLooping && maxScroll > 6) {
        if (leftBtn) leftBtn.classList.remove('is-hidden');
        if (rightBtn) rightBtn.classList.remove('is-hidden');
        return;
      }
      if (leftBtn) leftBtn.classList.toggle('is-hidden', track.scrollLeft <= 6);
      if (rightBtn) rightBtn.classList.toggle('is-hidden', maxScroll <= 6 || track.scrollLeft >= maxScroll - 6);
    };

    track.addEventListener('scroll', updateArrows, { passive: true });
    window.addEventListener('resize', updateArrows, { passive: true });
    requestAnimationFrame(updateArrows);

    // Drag-to-scroll support for desktop mice
    let isDown = false;
    let startX = 0;
    let startScrollLeft = 0;
    let dragged = false;

    const onMouseDown = (e) => {
      if (e.button !== 0 || e.target.closest('button')) return;
      isDown = true;
      dragged = false;
      startX = e.pageX;
      startScrollLeft = track.scrollLeft;
      track.classList.add('is-dragging');
    };

    const onMouseMove = (e) => {
      if (!isDown) return;
      const dx = e.pageX - startX;
      if (Math.abs(dx) > 6) dragged = true;
      if (dragged) {
        track.scrollLeft = startScrollLeft - dx;
      }
    };

    const onMouseUp = () => {
      if (!isDown) return;
      isDown = false;
      setTimeout(() => track.classList.remove('is-dragging'), 40);
    };

    track.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    cleanups.push(() => {
      window.removeEventListener('resize', updateArrows);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    });

    track.addEventListener('click', (e) => {
      if (dragged) {
        e.preventDefault();
        e.stopPropagation();
        dragged = false;
      }
    }, true);

    track.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.shiftKey && track.scrollWidth > track.clientWidth) {
        e.preventDefault();
        track.scrollLeft += e.deltaY;
      }
    }, { passive: false });
  });

  root.querySelectorAll('[data-carousel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const track = document.getElementById(btn.dataset.carousel);
      const dir = Number(btn.dataset.dir || 1);
      if (!track) return;
      const firstCard = track.querySelector('.featured-card, .opp-card, .wide-card, .cat-card');
      const cardStep = firstCard ? firstCard.getBoundingClientRect().width + 18 : Math.round(track.clientWidth * 0.72);
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);

      if (track.id === 'featuredTrack') {
        if (dir > 0 && track.scrollLeft >= maxScroll - 8) {
          track.scrollTo({ left: 0, behavior: 'smooth' });
        } else if (dir < 0 && track.scrollLeft <= 8) {
          track.scrollTo({ left: maxScroll, behavior: 'smooth' });
        } else {
          track.scrollBy({ left: dir * cardStep, behavior: 'smooth' });
        }
        return;
      }
      track.scrollBy({ left: dir * Math.max(cardStep, Math.round(track.clientWidth * 0.65)), behavior: 'smooth' });
    });
  });

  return () => cleanups.forEach((fn) => fn());
}

/**
 * Smooth continuous auto-scroll carousel for Featured (pauses on hover/focus/drag).
 */
function setupFeaturedAutoCarousel() {
  const track = document.getElementById('featuredTrack');
  const stage = track?.closest('.carousel-stage');
  if (!track || !stage) return () => {};

  const cards = [...track.querySelectorAll('.featured-card')];
  if (cards.length <= 4) return () => {};

  const getStep = () => {
    const c = cards[0];
    if (!c) return 260;
    const style = window.getComputedStyle(track);
    const gap = parseFloat(style.gap || '18') || 18;
    return c.getBoundingClientRect().width + gap;
  };

  let paused = false;

  const advance = () => {
    if (paused || document.visibilityState === 'hidden') return;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    if (maxScroll <= 10) return;
    const step = getStep();
    if (track.scrollLeft >= maxScroll - 12) {
      track.scrollTo({ left: 0, behavior: 'smooth' });
    } else {
      track.scrollTo({ left: Math.min(maxScroll, track.scrollLeft + step), behavior: 'smooth' });
    }
  };

  const intervalId = setInterval(advance, 3500);

  const pause = () => { paused = true; };
  const resume = () => { paused = false; };

  stage.addEventListener('mouseenter', pause);
  stage.addEventListener('mouseleave', resume);
  track.addEventListener('focusin', pause);
  track.addEventListener('focusout', resume);

  return () => {
    clearInterval(intervalId);
  };
}

/**
 * Gentle count-up animation for the mega stats row when scrolled into view.
 */
function animateStatCounter(el, target) {
  if (!el || !Number.isFinite(target) || target <= 0) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.textContent = String(target);
    return;
  }
  const duration = 900;
  const start = performance.now();
  const from = Math.max(0, Math.floor(target * 0.45));
  const step = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = String(Math.round(from + (target - from) * eased));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export async function renderHomeView(root) {
  root.innerHTML = `
    <!-- Frame 1: Hero + Squircle Category Strip -->
    <section class="hero-section container">
      <div class="hero-header">
        <h1 class="hero-title">Unlock Your <span class="text-blue">Career!</span></h1>
        <a href="#/bigdata" class="profiles-pill" id="liveScalePill" title="Inspect 126K+ Live SQLite Rows & Benchmarks">
          <span class="material-icons-outlined bolt-icon">bolt</span>
          <span>Access to <strong id="liveDbCountText">126K+</strong> profiles</span>
        </a>
      </div>

      <div class="category-strip-wrap">
        <button class="cat-prev-arrow is-hidden" data-carousel="categoryStripTrack" data-dir="-1" aria-label="Previous categories">
          <span class="material-icons-outlined">chevron_left</span>
        </button>
        <div class="category-strip" id="categoryStripTrack">
          ${CATEGORY_CARDS.map((c) => c.img ? `
            <a href="${c.href}" class="cat-card cat-card-shot" aria-label="${esc(c.title)}">
              <img src="${c.img}" alt="${esc(c.title)}" class="cat-card-img" loading="eager" />
            </a>
          ` : `
            <a href="${c.href}" class="cat-card">
              ${c.ai ? AI_SPARKLE_SVG : ''}
              <span class="cat-card-title">${esc(c.title).replace(/\n/g, '<br/>')}</span>
              ${c.svg}
            </a>
          `).join('')}
        </div>
        <button class="cat-next-arrow" data-carousel="categoryStripTrack" data-dir="1" aria-label="Next categories">
          <span class="material-icons-outlined">chevron_right</span>
        </button>
      </div>
    </section>

    <!-- Frame 1: Featured Vertical 2:3 Posters Carousel -->
    <section class="featured-section container" id="featured">
      <div class="section-head simple-head">
        <div class="section-title-group">
          <span class="blue-bar"></span>
          <h2>Featured</h2>
        </div>
      </div>
      <div class="carousel-stage featured-stage">
        <button class="stage-arrow left feat-arrow" data-carousel="featuredTrack" data-dir="-1" aria-label="Previous featured">
          <span class="material-icons-outlined">chevron_left</span>
        </button>
        <div class="carousel-track featured-track" id="featuredTrack">
          ${[1, 2, 3, 4].map(() => `<div class="featured-skeleton"></div>`).join('')}
        </div>
        <button class="stage-arrow right feat-arrow" data-carousel="featuredTrack" data-dir="1" aria-label="Next featured">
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

    <!-- Frame 5: Upgrade Your Career with AI Banner -->
    <section class="container">
      <div class="pro-banner">
        <svg viewBox="0 0 130 140" class="pro-mascot-svg left" aria-hidden="true">
          <rect x="34" y="28" width="60" height="74" rx="24" fill="url(#uGrad)"/>
          <defs>
            <linearGradient id="uGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#1D4ED8"/></linearGradient>
          </defs>
          <rect x="40" y="16" width="14" height="22" rx="4" fill="#FACC15"/>
          <rect x="74" y="16" width="14" height="22" rx="4" fill="#FACC15"/>
          <rect x="46" y="42" width="36" height="22" rx="10" fill="#0F172A"/>
          <circle cx="56" cy="53" r="5" fill="#FFFFFF"/><circle cx="72" cy="53" r="5" fill="#FFFFFF"/>
          <circle cx="57" cy="53" r="2.2" fill="#0F172A"/><circle cx="73" cy="53" r="2.2" fill="#0F172A"/>
          <path d="M56 76 Q64 84 72 76" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M34 68 L16 54" stroke="#60A5FA" stroke-width="9" stroke-linecap="round"/>
          <path d="M94 68 L112 54" stroke="#60A5FA" stroke-width="9" stroke-linecap="round"/>
          <rect x="42" y="100" width="14" height="22" rx="6" fill="#1E40AF"/>
          <rect x="72" y="100" width="14" height="22" rx="6" fill="#1E40AF"/>
          <ellipse cx="49" cy="124" rx="11" ry="6" fill="#FACC15"/>
          <ellipse cx="79" cy="124" rx="11" ry="6" fill="#FACC15"/>
        </svg>

        <div class="pro-center">
          <h2>Upgrade Your Career <span class="highlight-ai">with AI</span></h2>
          <div class="pro-tags">
            <span>AI-powered mock interviews</span>
            <span>Mock tests</span>
            <span>Career-ready courses</span>
          </div>
          <p class="pro-sub">All included with <strong>Unstop Pro</strong> · Powered by SQLite FTS5 &amp; Node VM</p>
          <a href="#/bigdata" class="go-pro-btn">
            <span class="material-icons-outlined" style="font-size:17px">diamond</span>
            Go Pro
          </a>
        </div>

        <svg viewBox="0 0 130 140" class="pro-mascot-svg right" aria-hidden="true">
          <ellipse cx="66" cy="108" rx="44" ry="20" fill="#475569"/>
          <ellipse cx="66" cy="102" rx="38" ry="15" fill="#64748B"/>
          <rect x="36" y="28" width="58" height="68" rx="22" fill="#FACC15"/>
          <polygon points="40,42 62,42 56,56 44,56" fill="#0F172A"/>
          <polygon points="68,42 90,42 84,56 72,56" fill="#0F172A"/>
          <line x1="62" y1="47" x2="68" y2="47" stroke="#0F172A" stroke-width="3"/>
          <path d="M56 64 Q65 70 74 64" stroke="#78350F" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          <rect x="38" y="70" width="54" height="30" rx="5" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>
          <circle cx="65" cy="85" r="4" fill="#94A3B8"/>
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
          <svg viewBox="0 0 230 160" class="sprint-svg" aria-hidden="true">
            <rect x="44" y="10" width="174" height="40" rx="11" fill="#FFFFFF" stroke="#DBEAFE"/>
            <rect x="52" y="18" width="26" height="24" rx="6" fill="#1D4ED8"/><text x="65" y="33" text-anchor="middle" font-size="9" font-weight="800" fill="#FFF">01</text>
            <text x="86" y="28" font-size="9.5" font-weight="700" fill="#0F172A">Pair of Subarrays</text>
            <text x="86" y="40" font-size="8" fill="#16A34A">● Easy</text>
            <rect x="178" y="21" width="32" height="18" rx="9" fill="#F1F5F9" stroke="#CBD5E1"/><text x="194" y="33" text-anchor="middle" font-size="7.5" font-weight="700" fill="#0F172A">Start</text>

            <g transform="rotate(-3 115 78)">
              <rect x="8" y="56" width="206" height="46" rx="12" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.5"/>
              <rect x="16" y="64" width="30" height="30" rx="8" fill="#0073E6"/><text x="31" y="77" text-anchor="middle" font-size="7" font-weight="700" fill="#DBEAFE">DAY</text><text x="31" y="88" text-anchor="middle" font-size="11" font-weight="800" fill="#FFF">02</text>
              <text x="54" y="77" font-size="10.5" font-weight="800" fill="#0F172A">Sum of Different Bits</text>
              <text x="54" y="90" font-size="8.5" fill="#DC2626">● Hard</text>
              <rect x="172" y="70" width="34" height="19" rx="9.5" fill="#0073E6"/><text x="189" y="82.5" text-anchor="middle" font-size="8" font-weight="700" fill="#FFF">Start</text>
            </g>

            <rect x="44" y="109" width="174" height="38" rx="11" fill="#FFFFFF" stroke="#DBEAFE"/>
            <rect x="52" y="117" width="26" height="22" rx="6" fill="#2563EB"/><text x="65" y="131" text-anchor="middle" font-size="8.5" font-weight="800" fill="#FFF">03</text>
            <text x="86" y="130" font-size="9.5" font-weight="700" fill="#0F172A">Balanced Brackets</text>
            <rect x="178" y="119" width="32" height="18" rx="9" fill="#F1F5F9" stroke="#CBD5E1"/><text x="194" y="131" text-anchor="middle" font-size="7.5" font-weight="700" fill="#0F172A">Start</text>
          </svg>
        </div>

        <div class="sprint-card sprint-yellow">
          <div class="sprint-copy">
            <h3><span class="text-gold-dark">CODE</span><br/>CONQUEST</h3>
            <p>Pick your topics, set your difficulty, and master key concepts with ease!</p>
            <a href="#/practice?slug=code-conquest-lru-eviction-sim" class="sprint-btn">Start Now →</a>
          </div>
          <svg viewBox="0 0 215 160" class="sprint-svg" aria-hidden="true">
            <polygon points="36,36 44,14 58,28 72,10 84,28 96,16 90,42 38,42" fill="#F59E0B" stroke="#92400E" stroke-width="1.5"/>
            <rect x="54" y="34" width="132" height="90" rx="10" fill="#E2E8F0" stroke="#94A3B8" stroke-width="2"/>
            <rect x="64" y="44" width="112" height="68" rx="6" fill="#0F172A"/>
            <text x="72" y="61" font-family="monospace" font-size="9" fill="#38BDF8">import</text>
            <text x="72" y="74" font-family="monospace" font-size="9" fill="#F8FAFC">java.util.*;</text>
            <text x="72" y="87" font-family="monospace" font-size="9" fill="#FACC15">public class Main {</text>
            <text x="72" y="100" font-family="monospace" font-size="9" fill="#34D399">  // Return len</text>
            <rect x="64" y="128" width="112" height="18" rx="5" fill="#F8FAFC" stroke="#CBD5E1"/>
            <rect x="148" y="30" width="32" height="32" rx="9" fill="#3B82F6"/>
            <text x="164" y="51" text-anchor="middle" font-size="13" font-weight="800" fill="#FACC15">Py</text>
            <rect x="30" y="112" width="28" height="28" rx="7" fill="#FDE047" stroke="#EAB308"/>
            <text x="44" y="131" text-anchor="middle" font-size="11" font-weight="900" fill="#1E293B">JS</text>
          </svg>
        </div>
      </div>
    </section>

    <!-- Frame 6: Profiles / Indexed Scale Hero Stat -->
    <section class="container stats-section" id="platformStatsSection">
      <div class="hero-stat-label">Profiles</div>
      <div class="hero-stat-number">
        <span class="text-blue stat-lead" id="statLeadNum">126</span>
        <span class="stat-word">Th<span class="avatar-cluster" aria-hidden="true"><span class="av-c1">AS</span><span class="av-c2">NK</span><span class="av-c3">RV</span></span>usand+</span>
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

  // Fetch live SQLite data in parallel
  const [featRes, compRes, intRes, jobRes, bdRes] = await Promise.all([
    apiFetch('/api/v1/opportunities?featured=1&limit=12'),
    apiFetch('/api/v1/opportunities?category=competition&limit=12&sort=popular'),
    apiFetch('/api/v1/opportunities?category=internship&limit=12&sort=popular'),
    apiFetch('/api/v1/opportunities?category=job&limit=12&sort=popular'),
    apiFetch('/api/v1/bigdata/overview')
  ]);

  // Ensure Featured always has 8+ rich cards so horizontal scrolling & auto-slide move smoothly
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

  // Update real live DB stats & animate mega counter when scrolled into view
  const bd = bdRes.data;
  let statObserver = null;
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

    const statsSection = document.getElementById('platformStatsSection');
    if (statsSection && leadEl && 'IntersectionObserver' in window) {
      let animated = false;
      statObserver = new IntersectionObserver((entries) => {
        if (!animated && entries.some((en) => en.isIntersecting)) {
          animated = true;
          animateStatCounter(leadEl, thousands);
          statObserver.disconnect();
        }
      }, { threshold: 0.35 });
      statObserver.observe(statsSection);
    }
  }

  // Activate horizontal scrollers, drag-to-scroll, arrow controls & auto-carousel
  const cleanupScrollers = setupHorizontalScrollers(root);
  const cleanupAuto = setupFeaturedAutoCarousel();
  window.__unstopCleanup = () => {
    cleanupAuto();
    cleanupScrollers();
    if (statObserver) statObserver.disconnect();
  };
}

function buildPosterInnerHtml(item, t) {
  if (t.kind === 'image') {
    return `
      <img src="${t.img}" alt="" class="poster-bg-img" loading="eager" />
      <div class="poster-img-scrim" style="background:${t.overlay}"></div>
      <div class="poster-top-row">
        <span class="poster-org-pill" style="background:${t.badgeBg};color:${t.badgeColor}">
          <span class="poster-org-dot">${esc(item.orgLogo)}</span>
          ${esc(item.orgName)}
        </span>
      </div>
      <div class="poster-center">
        <div class="poster-kicker" style="color:${t.subColor}">${esc(item.subType || item.category)}</div>
        <div class="poster-headline">${esc(item.title)}</div>
        <div class="poster-meta-mini" style="color:${t.textColor}">
          <span>${esc(item.rewardLabel)}</span>
        </div>
      </div>
      <div class="poster-bottom-row">
        <span class="poster-cta" style="background:${t.accentBg};color:${t.accentColor}">${t.ctaLabel}</span>
      </div>
    `;
  }

  if (t.kind === 'art-quiz') {
    return `
      <div class="poster-art-layer" aria-hidden="true">
        <div class="quiz-spotlight"></div>
        <div class="quiz-confetti qc1"></div>
        <div class="quiz-confetti qc2"></div>
        <div class="quiz-confetti qc3"></div>
      </div>
      <div class="poster-top-row" style="justify-content:space-between">
        <span class="poster-org-pill" style="background:${t.badgeBg};color:${t.badgeColor}">
          <span class="poster-org-dot">${esc(item.orgLogo)}</span>
          ${esc(item.orgName)}
        </span>
        <span class="poster-quiz-badge">QUIZ</span>
      </div>
      <div class="poster-center" style="text-align:center">
        <div class="poster-kicker" style="color:${t.subColor}">CURIOSITY CREATES</div>
        <div class="poster-headline quiz-headline">CHAMPIONS</div>
        <div class="poster-quiz-sub">One Quiz,<br/>Extraordinary Opportunities.</div>
        <div class="poster-prize-box">
          <span class="material-icons-outlined" style="font-size:16px;color:#6D28D9">emoji_events</span>
          <span>${esc(item.rewardLabel || t.prizeChip)}</span>
        </div>
        <div class="poster-mini-title-dark">${esc(item.title)}</div>
      </div>
      <div class="poster-bottom-row">
        <span class="poster-cta" style="background:${t.accentBg};color:${t.accentColor};width:100%;text-align:center">${t.ctaLabel}</span>
      </div>
    `;
  }

  if (t.kind === 'art-speed') {
    return `
      <svg viewBox="0 0 240 360" class="poster-bg-svg" aria-hidden="true">
        <path d="M-20 260 Q80 180 160 245 T270 215" stroke="#EF4444" stroke-width="2.5" fill="none" opacity="0.85"/>
        <path d="M-20 278 Q90 210 175 260 T270 230" stroke="#F87171" stroke-width="1.5" fill="none" opacity="0.6"/>
        <path d="M18 308 L46 292 L46 324 Z" fill="none" stroke="rgba(248,113,113,0.45)" stroke-width="1.8"/>
        <path d="M196 112 L214 102 L214 122 Z" fill="none" stroke="rgba(248,113,113,0.35)" stroke-width="1.5"/>
        <circle cx="152" cy="242" r="56" fill="url(#redGlow)" opacity="0.45"/>
        <defs><radialGradient id="redGlow"><stop offset="0%" stop-color="#EF4444"/><stop offset="100%" stop-color="transparent"/></radialGradient></defs>
      </svg>
      <div class="poster-top-row" style="justify-content:center">
        <span class="poster-org-pill" style="background:${t.badgeBg};color:${t.badgeColor}">
          <span class="poster-org-dot">${esc(item.orgLogo)}</span>
          ${esc(item.orgName)}
        </span>
      </div>
      <div class="poster-center" style="text-align:center;margin-top:12px">
        <div class="poster-headline speed-headline">${esc(item.title)}</div>
        <div class="poster-speed-band">${esc(t.slogan)}</div>
        <div class="poster-speed-pill">Season 2027 registrations open now</div>
      </div>
      <div class="poster-bottom-row">
        <span class="poster-cta" style="background:${t.accentBg};color:${t.accentColor}">${t.ctaLabel}</span>
      </div>
    `;
  }

  // art-pixel (inspired by dark vibrant geometric pixel-grid bootcamp card)
  return `
    <svg viewBox="0 0 240 360" class="poster-bg-svg" aria-hidden="true">
      <rect x="0" y="0" width="44" height="44" fill="#FF9900"/>
      <circle cx="33" cy="11" r="10" fill="#EC4899"/>
      <rect x="44" y="0" width="22" height="22" fill="#A855F7"/>
      <rect x="44" y="22" width="22" height="22" fill="#34D399"/>
      <path d="M90 198 H150 L142 232 C138 248 102 248 98 232 Z" fill="none" stroke="rgba(255,255,255,0.28)" stroke-dasharray="3 4" stroke-width="2"/>
      <rect x="114" y="244" width="12" height="18" fill="none" stroke="rgba(255,255,255,0.28)" stroke-dasharray="3 3" stroke-width="2"/>
      <rect x="96" y="262" width="48" height="10" rx="3" fill="none" stroke="rgba(255,255,255,0.28)" stroke-dasharray="3 3" stroke-width="2"/>
      <rect x="184" y="210" width="56" height="56" fill="#EC4899"/>
      <circle cx="212" cy="238" r="14" fill="#06070B"/>
      <rect x="148" y="266" width="44" height="44" fill="#3B82F6"/>
      <circle cx="170" cy="288" r="12" fill="#A855F7"/>
      <rect x="192" y="266" width="48" height="48" fill="#84CC16"/>
      <circle cx="204" cy="278" r="6" fill="#06070B"/><circle cx="228" cy="278" r="6" fill="#06070B"/><circle cx="216" cy="298" r="6" fill="#06070B"/>
      <rect x="148" y="310" width="44" height="50" fill="#F97316"/>
      <circle cx="170" cy="336" r="12" fill="#06070B"/>
      <rect x="192" y="314" width="48" height="46" fill="#34D399"/>
      <circle cx="205" cy="328" r="6" fill="#06070B"/><circle cx="228" cy="346" r="6" fill="#06070B"/>
    </svg>
    <div class="poster-top-row" style="justify-content:flex-end">
      <span class="poster-org-pill" style="background:${t.badgeBg};color:${t.badgeColor}">
        ${esc(item.orgName)}
      </span>
    </div>
    <div class="poster-center" style="margin-top:16px">
      <div class="poster-headline pixel-headline">${esc(item.title)}</div>
      <div style="font-size:11px;color:#D1D5DB;margin-top:8px;max-width:165px">Want to build the future?<br/>Register now →</div>
    </div>
    <div class="poster-bottom-row" style="justify-content:flex-start">
      <span class="poster-cta" style="background:${t.accentBg};color:${t.accentColor}">${t.ctaLabel}</span>
    </div>
  `;
}

function renderFeaturedCards(items) {
  const track = document.getElementById('featuredTrack');
  if (!track) return;
  track.innerHTML = items.map((item, idx) => {
    const t = POSTER_THEMES[idx % POSTER_THEMES.length];
    const pills = t.pills || [item.mode || 'Online'];
    return `
    <article class="featured-card">
      <a href="#/opportunity/${item.id}" class="featured-poster" style="${t.bg ? `background:${t.bg};` : ''}color:${t.textColor}">
        ${buildPosterInnerHtml(item, t)}
      </a>
      <div class="featured-body">
        <div class="featured-pills-row">
          <div class="mini-pills">
            ${pills.map((p) => `<span class="mini-pill">${esc(p)}</span>`).join('')}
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
      </div>
    </a>
  `).join('');
}
