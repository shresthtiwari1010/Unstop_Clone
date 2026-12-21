const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DEFAULT_DB_PATH = path.join(__dirname, '..', 'data', 'unstop_bigdata.db');

/**
 * Initialize SQLite database with WAL mode, performance PRAGMAs,
 * relational schema, composite indexes, and FTS5 virtual search index.
 * @param {string} dbPath
 * @returns {DatabaseSync}
 */
function initDb(dbPath = DEFAULT_DB_PATH) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);

  // High-throughput SQLite tuning for big-data read/write workloads
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA temp_store = MEMORY;
    PRAGMA cache_size = -64000;
    PRAGMA mmap_size = 268435456;
    PRAGMA foreign_keys = ON;
  `);

  db.exec(`
    -- 1. Users & Candidate/Organizer/Mentor Profiles
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'candidate', -- candidate | organizer | mentor | admin
      avatar_initials TEXT NOT NULL,
      college TEXT DEFAULT '',
      degree TEXT DEFAULT '',
      grad_year INTEGER DEFAULT 2027,
      city TEXT DEFAULT 'Bengaluru',
      skills_json TEXT DEFAULT '[]',
      bio TEXT DEFAULT '',
      streak_days INTEGER NOT NULL DEFAULT 1,
      xp_points INTEGER NOT NULL DEFAULT 120,
      is_pro INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 2. Big-Data Candidate Profiles Directory (25,000+ indexed student/professional profiles)
    CREATE TABLE IF NOT EXISTS talent_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      college TEXT NOT NULL,
      degree TEXT NOT NULL,
      grad_year INTEGER NOT NULL,
      city TEXT NOT NULL,
      primary_domain TEXT NOT NULL,
      skills_text TEXT NOT NULL,
      xp_points INTEGER NOT NULL,
      streak_days INTEGER NOT NULL,
      rating_score REAL NOT NULL,
      created_at TEXT NOT NULL
    );

    -- 3. Opportunities (Competitions, Hackathons, Internships, Jobs, Quizzes, Scholarships, Workshops)
    CREATE TABLE IF NOT EXISTS opportunities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      org_name TEXT NOT NULL,
      org_logo TEXT NOT NULL,
      category TEXT NOT NULL,       -- competition | hackathon | internship | job | quiz | scholarship | workshop
      sub_type TEXT NOT NULL,
      domain TEXT NOT NULL,
      mode TEXT NOT NULL,           -- Online | In Office | Hybrid | Work from Home
      location TEXT NOT NULL,
      stipend_min INTEGER NOT NULL DEFAULT 0,
      stipend_max INTEGER NOT NULL DEFAULT 0,
      reward_label TEXT NOT NULL,
      is_paid INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 0,
      difficulty TEXT NOT NULL DEFAULT 'Intermediate',
      team_size_min INTEGER NOT NULL DEFAULT 1,
      team_size_max INTEGER NOT NULL DEFAULT 1,
      eligibility TEXT NOT NULL DEFAULT 'All College Students & Graduates',
      deadline_at TEXT NOT NULL,
      tags_text TEXT NOT NULL DEFAULT '',
      rounds_json TEXT NOT NULL DEFAULT '[]',
      description TEXT NOT NULL DEFAULT '',
      applicants_count INTEGER NOT NULL DEFAULT 0,
      views_count INTEGER NOT NULL DEFAULT 0,
      popularity_score REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'open',
      organizer_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (organizer_id) REFERENCES users(id) ON DELETE SET NULL
    );

    -- External-content FTS5 Full-Text Index for sub-10ms BM25 search across 25K+ opportunities
    CREATE VIRTUAL TABLE IF NOT EXISTS opportunities_fts USING fts5(
      title,
      org_name,
      domain,
      location,
      tags_text,
      description,
      content='opportunities',
      content_rowid='id',
      tokenize='porter unicode61'
    );

    CREATE TRIGGER IF NOT EXISTS opp_ai AFTER INSERT ON opportunities BEGIN
      INSERT INTO opportunities_fts(rowid, title, org_name, domain, location, tags_text, description)
      VALUES (new.id, new.title, new.org_name, new.domain, new.location, new.tags_text, new.description);
    END;

    CREATE TRIGGER IF NOT EXISTS opp_ad AFTER DELETE ON opportunities BEGIN
      INSERT INTO opportunities_fts(opportunities_fts, rowid, title, org_name, domain, location, tags_text, description)
      VALUES ('delete', old.id, old.title, old.org_name, old.domain, old.location, old.tags_text, old.description);
    END;

    CREATE TRIGGER IF NOT EXISTS opp_au AFTER UPDATE ON opportunities BEGIN
      INSERT INTO opportunities_fts(opportunities_fts, rowid, title, org_name, domain, location, tags_text, description)
      VALUES ('delete', old.id, old.title, old.org_name, old.domain, old.location, old.tags_text, old.description);
      INSERT INTO opportunities_fts(rowid, title, org_name, domain, location, tags_text, description)
      VALUES (new.id, new.title, new.org_name, new.domain, new.location, new.tags_text, new.description);
    END;

    -- 4. Teams & Team Members (for Team Competitions & Hackathons)
    CREATE TABLE IF NOT EXISTS teams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      opportunity_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      invite_code TEXT NOT NULL UNIQUE,
      leader_id INTEGER NOT NULL,
      max_size INTEGER NOT NULL DEFAULT 4,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE CASCADE,
      FOREIGN KEY (leader_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS team_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      role_label TEXT NOT NULL DEFAULT 'Member',
      joined_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(team_id, user_id),
      FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 5. Applications / Registrations (50,000+ records for ATS & Funnel analytics)
    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      opportunity_id INTEGER NOT NULL,
      user_id INTEGER,
      applicant_name TEXT NOT NULL,
      applicant_email TEXT NOT NULL,
      applicant_college TEXT NOT NULL DEFAULT '',
      team_id INTEGER,
      status TEXT NOT NULL DEFAULT 'applied', -- applied | shortlisted | round_1_passed | interview | selected | rejected
      current_round INTEGER NOT NULL DEFAULT 1,
      score REAL NOT NULL DEFAULT 0,
      resume_note TEXT DEFAULT '',
      applied_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE SET NULL
    );

    -- 6. Bookmarks / Wishlist
    CREATE TABLE IF NOT EXISTS bookmarks (
      user_id INTEGER NOT NULL,
      opportunity_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, opportunity_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE CASCADE
    );

    -- 7. Coding Practice & 100 Days Coding Sprint Problems
    CREATE TABLE IF NOT EXISTS coding_problems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      difficulty TEXT NOT NULL, -- Easy | Medium | Hard
      topic TEXT NOT NULL,
      sprint_day INTEGER,
      tags_json TEXT NOT NULL DEFAULT '[]',
      description TEXT NOT NULL,
      examples_json TEXT NOT NULL DEFAULT '[]',
      starter_code TEXT NOT NULL,
      function_name TEXT NOT NULL,
      test_cases_json TEXT NOT NULL,
      acceptance_rate REAL NOT NULL DEFAULT 62.5,
      submissions_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS coding_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      problem_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      code TEXT NOT NULL,
      status TEXT NOT NULL,
      passed_count INTEGER NOT NULL,
      total_count INTEGER NOT NULL,
      runtime_ms REAL NOT NULL,
      output_json TEXT NOT NULL,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (problem_id) REFERENCES coding_problems(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 8. Role-Based Mock Tests
    CREATE TABLE IF NOT EXISTS mock_tests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL, -- Tech | Management | General
      role_name TEXT NOT NULL,
      description TEXT NOT NULL,
      companies_json TEXT NOT NULL,
      skills_json TEXT NOT NULL,
      duration_min INTEGER NOT NULL DEFAULT 15,
      questions_json TEXT NOT NULL,
      attempts_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS mock_test_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      test_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      answers_json TEXT NOT NULL,
      score INTEGER NOT NULL,
      max_score INTEGER NOT NULL,
      accuracy_pct REAL NOT NULL,
      time_taken_sec INTEGER NOT NULL,
      topic_breakdown_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (test_id) REFERENCES mock_tests(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 9. Role-Based AI/Guided Mock Interviews
    CREATE TABLE IF NOT EXISTS mock_interviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      role_name TEXT NOT NULL,
      description TEXT NOT NULL,
      companies_json TEXT NOT NULL,
      skills_json TEXT NOT NULL,
      prompts_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS interview_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      interview_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      answers_json TEXT NOT NULL,
      rubric_scores_json TEXT NOT NULL,
      overall_score REAL NOT NULL,
      feedback_summary TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (interview_id) REFERENCES mock_interviews(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 10. Mentors & 1:1 Bookings
    CREATE TABLE IF NOT EXISTS mentors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      domain TEXT NOT NULL,
      rating REAL NOT NULL,
      sessions_count INTEGER NOT NULL,
      price_label TEXT NOT NULL,
      availability_json TEXT NOT NULL,
      bio TEXT NOT NULL,
      skills_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mentorship_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mentor_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      slot TEXT NOT NULL,
      topic TEXT NOT NULL,
      notes TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'confirmed',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (mentor_id) REFERENCES mentors(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 11. Courses & Progress
    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      track TEXT NOT NULL,
      level TEXT NOT NULL,
      instructor TEXT NOT NULL,
      duration_hours INTEGER NOT NULL,
      enrolled_count INTEGER NOT NULL,
      syllabus_json TEXT NOT NULL,
      is_pro INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS course_enrollments (
      user_id INTEGER NOT NULL,
      course_id INTEGER NOT NULL,
      completed_modules_json TEXT NOT NULL DEFAULT '[]',
      progress_pct REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, course_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    -- 12. Notifications & Newsletter
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      link_route TEXT DEFAULT '#/home',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 13. Big-Data Clickstream / Telemetry Events & Materialized Daily Rollups
    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL, -- page_view | search_query | opportunity_view | apply_submit | code_run | test_submit
      entity_type TEXT NOT NULL,
      entity_id INTEGER,
      domain TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      user_id INTEGER,
      latency_ms REAL NOT NULL DEFAULT 0,
      payload_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS daily_aggregates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      metric_date TEXT NOT NULL,
      category TEXT NOT NULL,
      domain TEXT NOT NULL,
      opportunities_count INTEGER NOT NULL,
      applications_count INTEGER NOT NULL,
      views_count INTEGER NOT NULL,
      avg_stipend REAL NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(metric_date, category, domain)
    );

    -- 14. Persistent Async Background Job Queue
    CREATE TABLE IF NOT EXISTS background_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued', -- queued | running | completed | failed
      payload_json TEXT NOT NULL DEFAULT '{}',
      progress_pct INTEGER NOT NULL DEFAULT 0,
      result_json TEXT DEFAULT NULL,
      error_text TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT DEFAULT NULL
    );

    -- Composite & Covering Indexes for Big-Data Faceted Filtering & Keyset Pagination
    CREATE INDEX IF NOT EXISTS idx_opp_cat_pop ON opportunities(category, popularity_score DESC, id DESC);
    CREATE INDEX IF NOT EXISTS idx_opp_cat_created ON opportunities(category, created_at DESC, id DESC);
    CREATE INDEX IF NOT EXISTS idx_opp_domain_loc ON opportunities(domain, location, mode);
    CREATE INDEX IF NOT EXISTS idx_opp_featured ON opportunities(is_featured DESC, popularity_score DESC);
    CREATE INDEX IF NOT EXISTS idx_opp_stipend ON opportunities(stipend_max DESC, id DESC);
    CREATE INDEX IF NOT EXISTS idx_opp_deadline ON opportunities(deadline_at ASC);
    CREATE INDEX IF NOT EXISTS idx_opp_org ON opportunities(organizer_id, created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_app_opp_status ON applications(opportunity_id, status, score DESC);
    CREATE INDEX IF NOT EXISTS idx_app_user ON applications(user_id, applied_at DESC);
    CREATE INDEX IF NOT EXISTS idx_talent_domain_city ON talent_profiles(primary_domain, city, xp_points DESC);
    CREATE INDEX IF NOT EXISTS idx_events_type_date ON analytics_events(event_type, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_events_domain ON analytics_events(domain, location);
    CREATE INDEX IF NOT EXISTS idx_jobs_status ON background_jobs(status, created_at ASC);
    CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, is_read, created_at DESC);
  `);

  return db;
}

module.exports = { initDb, DEFAULT_DB_PATH };
