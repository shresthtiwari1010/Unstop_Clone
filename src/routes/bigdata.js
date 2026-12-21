function registerBigDataRoutes({ router, db, cache, metrics, jobs }) {
  // GET /api/v1/bigdata/overview — Live Big-Data Inventory, SQLite Internals, Aggregations & Telemetry
  router.add('GET', '/api/v1/bigdata/overview', ({ query }) => {
    const t0 = performance.now();
    const bypassCache = query.get('bypassCache') === '1';
    const cacheKey = 'bigdata:overview:v1';

    let payload = !bypassCache ? cache.get(cacheKey) : null;
    const cacheStatus = payload ? 'HIT' : (bypassCache ? 'BYPASS' : 'MISS');

    if (!payload) {
      const tableCounts = db.prepare(`
        SELECT
          (SELECT COUNT(*) FROM opportunities) AS opportunities,
          (SELECT COUNT(*) FROM talent_profiles) AS talentProfiles,
          (SELECT COUNT(*) FROM applications) AS applications,
          (SELECT COUNT(*) FROM analytics_events) AS analyticsEvents,
          (SELECT COUNT(*) FROM daily_aggregates) AS dailyAggregates,
          (SELECT COUNT(*) FROM coding_submissions) AS codingSubmissions,
          (SELECT COUNT(*) FROM mock_test_attempts) AS mockTestAttempts,
          (SELECT COUNT(*) FROM users) AS registeredUsers
      `).get();

      const totalIndexedRows =
        tableCounts.opportunities +
        tableCounts.talentProfiles +
        tableCounts.applications +
        tableCounts.analyticsEvents +
        tableCounts.dailyAggregates +
        tableCounts.codingSubmissions +
        tableCounts.mockTestAttempts +
        tableCounts.registeredUsers;

      const pageCount = db.prepare(`PRAGMA page_count`).get().page_count || 0;
      const pageSize = db.prepare(`PRAGMA page_size`).get().page_size || 4096;
      const journalMode = db.prepare(`PRAGMA journal_mode`).get().journal_mode || 'wal';

      const byCategory = db.prepare(`
        SELECT category, SUM(opportunities_count) AS count, SUM(applications_count) AS applications
        FROM daily_aggregates
        GROUP BY category
        ORDER BY count DESC
      `).all();

      const byDomain = db.prepare(`
        SELECT domain, SUM(opportunities_count) AS count, SUM(applications_count) AS applications,
               ROUND(AVG(NULLIF(avg_stipend, 0)), 0) AS avgStipend
        FROM daily_aggregates
        GROUP BY domain
        ORDER BY count DESC
        LIMIT 8
      `).all();

      const byLocation = db.prepare(`
        SELECT location, COUNT(*) AS count
        FROM opportunities
        GROUP BY location
        ORDER BY count DESC
        LIMIT 10
      `).all();

      const applicationFunnel = db.prepare(`
        SELECT status, COUNT(*) AS count
        FROM applications
        GROUP BY status
      `).all();

      const eventsByType = db.prepare(`
        SELECT event_type, COUNT(*) AS count, ROUND(AVG(latency_ms), 2) AS avgLatencyMs
        FROM analytics_events
        GROUP BY event_type
        ORDER BY count DESC
      `).all();

      payload = {
        tableCounts,
        totalIndexedRows,
        storage: {
          journalMode,
          pageCount,
          pageSize,
          dbSizeMB: Number(((pageCount * pageSize) / (1024 * 1024)).toFixed(2))
        },
        byCategory,
        byDomain,
        byLocation,
        applicationFunnel,
        eventsByType
      };

      if (!bypassCache) {
        cache.set(cacheKey, payload, 15000);
      }
    }

    const queryTimeMs = Number((performance.now() - t0).toFixed(2));
    return {
      headers: {
        'X-Cache': cacheStatus,
        'X-Query-Time-Ms': String(queryTimeMs)
      },
      body: {
        ...payload,
        cache: cache.snapshot(),
        telemetry: metrics.snapshot(),
        jobs: jobs.listJobs(12),
        queryTimeMs,
        cacheStatus
      }
    };
  });

  // POST /api/v1/bigdata/benchmark — Real SQL & Indexing Speed Comparison Lab
  router.add('POST', '/api/v1/bigdata/benchmark', ({ body }) => {
    const keyword = String(body.keyword || 'Distributed').replace(/[^\p{L}\p{N}\s]/gu, '').trim() || 'Distributed';
    const ftsPattern = `"${keyword.split(/\s+/)[0]}"*`;
    const likePattern = `%${keyword.split(/\s+/)[0]}%`;

    // 1. FTS5 BM25 Inverted Index Search vs LIKE Full Table Scan
    const tFts0 = performance.now();
    const ftsRows = db.prepare(`
      SELECT o.id, o.title FROM opportunities_fts
      JOIN opportunities o ON o.id = opportunities_fts.rowid
      WHERE opportunities_fts MATCH ?
      ORDER BY bm25(opportunities_fts)
      LIMIT 25
    `).all(ftsPattern);
    const ftsMs = Number((performance.now() - tFts0).toFixed(3));
    const ftsPlan = db.prepare(`
      EXPLAIN QUERY PLAN
      SELECT o.id, o.title FROM opportunities_fts
      JOIN opportunities o ON o.id = opportunities_fts.rowid
      WHERE opportunities_fts MATCH ?
      ORDER BY bm25(opportunities_fts) LIMIT 25
    `).all(ftsPattern);

    const tLike0 = performance.now();
    const likeRows = db.prepare(`
      SELECT id, title FROM opportunities
      WHERE title LIKE ? OR tags_text LIKE ? OR description LIKE ?
      LIMIT 25
    `).all(likePattern, likePattern, likePattern);
    const likeMs = Number((performance.now() - tLike0).toFixed(3));
    const likePlan = db.prepare(`
      EXPLAIN QUERY PLAN
      SELECT id, title FROM opportunities
      WHERE title LIKE ? OR tags_text LIKE ? OR description LIKE ?
      LIMIT 25
    `).all(likePattern, likePattern, likePattern);

    // 2. Cursor (Keyset) Pagination at depth vs Deep OFFSET 18000
    const pivotRow = db.prepare(`
      SELECT popularity_score, id FROM opportunities
      ORDER BY popularity_score DESC, id DESC LIMIT 1 OFFSET 18000
    `).get() || { popularity_score: 100, id: 100 };

    const tCur0 = performance.now();
    const cursorRows = db.prepare(`
      SELECT id, title, popularity_score FROM opportunities
      WHERE popularity_score < ? OR (popularity_score = ? AND id < ?)
      ORDER BY popularity_score DESC, id DESC LIMIT 20
    `).all(pivotRow.popularity_score, pivotRow.popularity_score, pivotRow.id);
    const cursorMs = Number((performance.now() - tCur0).toFixed(3));

    const tOff0 = performance.now();
    const offsetRows = db.prepare(`
      SELECT id, title, popularity_score FROM opportunities
      ORDER BY popularity_score DESC, id DESC LIMIT 20 OFFSET 18000
    `).all();
    const offsetMs = Number((performance.now() - tOff0).toFixed(3));

    // 3. Materialized Rollup vs Live 25K GROUP BY Aggregation
    const tRoll0 = performance.now();
    const rollupRows = db.prepare(`
      SELECT domain, SUM(opportunities_count) AS cnt FROM daily_aggregates GROUP BY domain ORDER BY cnt DESC
    `).all();
    const rollupMs = Number((performance.now() - tRoll0).toFixed(3));

    const tRaw0 = performance.now();
    const rawRows = db.prepare(`
      SELECT domain, COUNT(*) AS cnt FROM opportunities GROUP BY domain ORDER BY cnt DESC
    `).all();
    const rawMs = Number((performance.now() - tRaw0).toFixed(3));

    return {
      body: {
        keyword: keyword.split(/\s+/)[0],
        benchmarks: [
          {
            name: 'Full-Text Search (25K+ Rows)',
            fastLabel: 'SQLite FTS5 Inverted Index (BM25)',
            fastMs: ftsMs,
            fastHits: ftsRows.length,
            slowLabel: 'Unindexed LIKE "%term%" Full Scan',
            slowMs: likeMs,
            slowHits: likeRows.length,
            speedup: Number((Math.max(likeMs, 0.01) / Math.max(ftsMs, 0.01)).toFixed(1)),
            fastPlan: ftsPlan.map((p) => p.detail),
            slowPlan: likePlan.map((p) => p.detail)
          },
          {
            name: 'Deep Pagination (Row 18,000+)',
            fastLabel: 'Keyset Cursor Seek (Indexed)',
            fastMs: cursorMs,
            fastHits: cursorRows.length,
            slowLabel: 'OFFSET 18000 Scan & Discard',
            slowMs: offsetMs,
            slowHits: offsetRows.length,
            speedup: Number((Math.max(offsetMs, 0.01) / Math.max(cursorMs, 0.01)).toFixed(1))
          },
          {
            name: 'Analytics Aggregation',
            fastLabel: 'Materialized Rollup (daily_aggregates)',
            fastMs: rollupMs,
            fastHits: rollupRows.length,
            slowLabel: 'Raw 25K+ Row GROUP BY Scan',
            slowMs: rawMs,
            slowHits: rawRows.length,
            speedup: Number((Math.max(rawMs, 0.01) / Math.max(rollupMs, 0.01)).toFixed(1))
          }
        ]
      }
    };
  });

  // POST /api/v1/bigdata/jobs — Trigger Background Worker Jobs
  router.add('POST', '/api/v1/bigdata/jobs', ({ body }) => {
    const jobType = String(body.jobType || 'BULK_OPPORTUNITY_INGEST');
    const allowed = new Set(['BULK_OPPORTUNITY_INGEST', 'ANALYTICS_ROLLUP', 'RECOMPUTE_RANKINGS']);
    if (!allowed.has(jobType)) {
      return { status: 400, body: { error: 'Unsupported job type.' } };
    }
    const job = jobs.enqueue(jobType, { count: Number(body.count || 3000) });
    return { status: 202, body: { job } };
  });

  router.add('GET', '/api/v1/bigdata/jobs', () => {
    return { body: { jobs: jobs.listJobs(20) } };
  });

  router.add('POST', '/api/v1/bigdata/cache/clear', () => {
    const clearedEntries = cache.clear();
    return { body: { clearedEntries, cache: cache.snapshot() } };
  });

  // GET /api/v1/talent — Browse & Filter 25,000+ Indexed Candidate Profiles
  router.add('GET', '/api/v1/talent', ({ query }) => {
    const t0 = performance.now();
    const q = (query.get('q') || '').trim();
    const domain = (query.get('domain') || '').trim();
    const city = (query.get('city') || '').trim();
    const limit = Math.min(Math.max(Number(query.get('limit') || 24), 1), 60);
    const offset = Math.max(0, Number(query.get('offset') || 0));

    const where = ['1=1'];
    const params = [];
    if (domain) {
      where.push('primary_domain = ?');
      params.push(domain);
    }
    if (city) {
      where.push('city = ?');
      params.push(city);
    }
    if (q) {
      where.push('(full_name LIKE ? OR college LIKE ? OR skills_text LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }

    const total = db.prepare(`SELECT COUNT(*) AS cnt FROM talent_profiles WHERE ${where.join(' AND ')}`).get(...params).cnt;
    const profiles = db.prepare(`
      SELECT * FROM talent_profiles
      WHERE ${where.join(' AND ')}
      ORDER BY xp_points DESC, id DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    return {
      headers: { 'X-Query-Time-Ms': String(Number((performance.now() - t0).toFixed(2))) },
      body: {
        total,
        profiles,
        queryTimeMs: Number((performance.now() - t0).toFixed(2))
      }
    };
  });
}

module.exports = { registerBigDataRoutes };
