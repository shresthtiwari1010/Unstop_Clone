const { safeJsonParse } = require('../auth');

/**
 * Sanitize user search input into safe FTS5 prefix MATCH expression.
 * Strips FTS5 syntax operators that could throw query parse errors.
 */
function buildFtsQuery(raw) {
  const tokens = String(raw || '')
    .trim()
    .replace(/[^\p{L}\p{N}\s_-]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .slice(0, 6);
  if (!tokens.length) return null;
  return tokens.map((t) => `"${t}"*`).join(' AND ');
}

function encodeCursor(obj) {
  return Buffer.from(JSON.stringify(obj)).toString('base64url');
}

function decodeCursor(token) {
  if (!token) return null;
  try {
    return JSON.parse(Buffer.from(String(token), 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function formatOpportunityRow(row, bookmarkedSet = null) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    orgName: row.org_name,
    orgLogo: row.org_logo,
    category: row.category,
    subType: row.sub_type,
    domain: row.domain,
    mode: row.mode,
    location: row.location,
    stipendMin: row.stipend_min,
    stipendMax: row.stipend_max,
    rewardLabel: row.reward_label,
    isPaid: Boolean(row.is_paid),
    isFeatured: Boolean(row.is_featured),
    difficulty: row.difficulty,
    teamSizeMin: row.team_size_min,
    teamSizeMax: row.team_size_max,
    eligibility: row.eligibility,
    deadlineAt: row.deadline_at,
    tags: String(row.tags_text || '').split(/\s+/).filter(Boolean).slice(0, 8),
    rounds: safeJsonParse(row.rounds_json, []),
    description: row.description,
    applicantsCount: row.applicants_count,
    viewsCount: row.views_count,
    popularityScore: row.popularity_score,
    status: row.status,
    organizerId: row.organizer_id,
    createdAt: row.created_at,
    snippet: row.snippet || undefined,
    bookmarked: bookmarkedSet ? bookmarkedSet.has(row.id) : false
  };
}

function registerOpportunityRoutes({ router, db, cache, metrics }) {
  // GET /api/v1/opportunities — Big-Data FTS5 Search + Multi-Facet Filter + Keyset Cursor Pagination
  router.add('GET', '/api/v1/opportunities', ({ query, user }) => {
    const t0 = performance.now();

    const q = (query.get('q') || '').trim();
    const category = (query.get('category') || 'all').trim().toLowerCase();
    const domain = (query.get('domain') || '').trim();
    const mode = (query.get('mode') || '').trim();
    const location = (query.get('location') || '').trim();
    const difficulty = (query.get('difficulty') || '').trim();
    const paidOnly = query.get('paidOnly') === '1';
    const featuredOnly = query.get('featured') === '1';
    const sort = (query.get('sort') || (q ? 'relevance' : 'popular')).trim();
    const limit = Math.min(Math.max(Number(query.get('limit') || 20), 1), 60);
    const cursorToken = query.get('cursor') || '';
    const includeExplain = query.get('explain') === '1';
    const bypassCache = query.get('bypassCache') === '1';

    const cacheKey = `opp:search:${JSON.stringify({
      q, category, domain, mode, location, difficulty, paidOnly, featuredOnly, sort, limit, cursorToken, includeExplain
    })}`;

    let result = !bypassCache ? cache.get(cacheKey) : null;
    let cacheStatus = result ? 'HIT' : (bypassCache ? 'BYPASS' : 'MISS');

    if (!result) {
      const ftsMatch = buildFtsQuery(q);
      const useFts = Boolean(ftsMatch);

      const where = [`o.status = 'open'`];
      const params = [];

      if (useFts) {
        where.push(`opportunities_fts MATCH ?`);
        params.push(ftsMatch);
      }
      if (category && category !== 'all') {
        where.push(`o.category = ?`);
        params.push(category);
      }
      if (domain) {
        where.push(`o.domain = ?`);
        params.push(domain);
      }
      if (mode) {
        where.push(`o.mode = ?`);
        params.push(mode);
      }
      if (location) {
        where.push(`LOWER(o.location) = LOWER(?)`);
        params.push(location);
      }
      if (difficulty) {
        where.push(`o.difficulty = ?`);
        params.push(difficulty);
      }
      if (paidOnly) {
        where.push(`o.is_paid = 1`);
      }
      if (featuredOnly) {
        where.push(`o.is_featured = 1`);
      }

      const decoded = decodeCursor(cursorToken);

      // Keyset cursor predicate for O(log N) deep pagination without OFFSET scans
      let orderClause = 'o.popularity_score DESC, o.id DESC';
      let cursorCol = 'o.popularity_score';
      let cursorDir = '<';
      if (useFts && sort === 'relevance') {
        orderClause = 'rank_score ASC, o.id DESC';
      } else if (sort === 'latest') {
        orderClause = 'o.created_at DESC, o.id DESC';
        cursorCol = 'o.created_at';
        cursorDir = '<';
      } else if (sort === 'stipend') {
        orderClause = 'o.stipend_max DESC, o.id DESC';
        cursorCol = 'o.stipend_max';
        cursorDir = '<';
      } else if (sort === 'deadline') {
        orderClause = 'o.deadline_at ASC, o.id ASC';
        cursorCol = 'o.deadline_at';
        cursorDir = '>';
      }

      const cursorWhere = [...where];
      const cursorParams = [...params];

      if (decoded && decoded.id !== undefined) {
        if (useFts && sort === 'relevance' && decoded.rank !== undefined) {
          cursorWhere.push(`(bm25(opportunities_fts) > ? OR (bm25(opportunities_fts) = ? AND o.id < ?))`);
          cursorParams.push(decoded.rank, decoded.rank, decoded.id);
        } else if (sort === 'deadline' && decoded.val !== undefined) {
          cursorWhere.push(`(${cursorCol} > ? OR (${cursorCol} = ? AND o.id > ?))`);
          cursorParams.push(decoded.val, decoded.val, decoded.id);
        } else if (decoded.val !== undefined) {
          cursorWhere.push(`(${cursorCol} < ? OR (${cursorCol} = ? AND o.id < ?))`);
          cursorParams.push(decoded.val, decoded.val, decoded.id);
        }
      }

      const fromClause = useFts
        ? `FROM opportunities_fts JOIN opportunities o ON o.id = opportunities_fts.rowid`
        : `FROM opportunities o`;

      const selectExtra = useFts
        ? `, bm25(opportunities_fts) AS rank_score, snippet(opportunities_fts, 0, '<mark>', '</mark>', '...', 10) AS snippet`
        : `, 0 AS rank_score, NULL AS snippet`;

      const listSql = `
        SELECT o.* ${selectExtra}
        ${fromClause}
        WHERE ${cursorWhere.join(' AND ')}
        ORDER BY ${orderClause}
        LIMIT ?
      `;
      const rows = db.prepare(listSql).all(...cursorParams, limit + 1);
      const hasMore = rows.length > limit;
      const sliced = hasMore ? rows.slice(0, limit) : rows;

      let nextCursor = null;
      if (hasMore && sliced.length) {
        const last = sliced[sliced.length - 1];
        if (useFts && sort === 'relevance') {
          nextCursor = encodeCursor({ rank: last.rank_score, id: last.id });
        } else if (sort === 'latest') {
          nextCursor = encodeCursor({ val: last.created_at, id: last.id });
        } else if (sort === 'stipend') {
          nextCursor = encodeCursor({ val: last.stipend_max, id: last.id });
        } else if (sort === 'deadline') {
          nextCursor = encodeCursor({ val: last.deadline_at, id: last.id });
        } else {
          nextCursor = encodeCursor({ val: last.popularity_score, id: last.id });
        }
      }

      const countSql = `SELECT COUNT(*) AS cnt ${fromClause} WHERE ${where.join(' AND ')}`;
      const totalMatched = db.prepare(countSql).get(...params).cnt;

      // Cached global or query facets
      let facets = cache.get('opp:facets:global');
      if (!facets && !useFts && category === 'all' && !domain && !mode && !location) {
        facets = {
          categories: db.prepare(`SELECT category AS key, COUNT(*) AS count FROM opportunities WHERE status='open' GROUP BY category ORDER BY count DESC`).all(),
          domains: db.prepare(`SELECT domain AS key, COUNT(*) AS count FROM opportunities WHERE status='open' GROUP BY domain ORDER BY count DESC LIMIT 10`).all(),
          modes: db.prepare(`SELECT mode AS key, COUNT(*) AS count FROM opportunities WHERE status='open' GROUP BY mode ORDER BY count DESC`).all(),
          locations: db.prepare(`SELECT location AS key, COUNT(*) AS count FROM opportunities WHERE status='open' GROUP BY location ORDER BY count DESC LIMIT 12`).all()
        };
        cache.set('opp:facets:global', facets, 60000);
      } else if (!facets) {
        facets = cache.get('opp:facets:global') || {
          categories: db.prepare(`SELECT category AS key, COUNT(*) AS count FROM opportunities WHERE status='open' GROUP BY category ORDER BY count DESC`).all(),
          domains: db.prepare(`SELECT domain AS key, COUNT(*) AS count FROM opportunities WHERE status='open' GROUP BY domain ORDER BY count DESC LIMIT 10`).all(),
          modes: db.prepare(`SELECT mode AS key, COUNT(*) AS count FROM opportunities WHERE status='open' GROUP BY mode ORDER BY count DESC`).all(),
          locations: db.prepare(`SELECT location AS key, COUNT(*) AS count FROM opportunities WHERE status='open' GROUP BY location ORDER BY count DESC LIMIT 12`).all()
        };
        cache.set('opp:facets:global', facets, 60000);
      }

      let explainPlan = null;
      if (includeExplain) {
        explainPlan = db.prepare(`EXPLAIN QUERY PLAN ${listSql}`).all(...cursorParams, limit + 1);
      }

      result = {
        items: sliced.map((r) => formatOpportunityRow(r)),
        nextCursor,
        hasMore,
        totalMatched,
        facets,
        explainPlan
      };

      if (!bypassCache) {
        cache.set(cacheKey, result, 20000);
      }
    }

    // Attach user's live bookmarks cleanly on top of cached results
    let finalItems = result.items;
    if (user && finalItems.length) {
      const bmRows = db.prepare(`SELECT opportunity_id FROM bookmarks WHERE user_id = ?`).all(user.id);
      const bmSet = new Set(bmRows.map((b) => b.opportunity_id));
      finalItems = finalItems.map((item) => ({ ...item, bookmarked: bmSet.has(item.id) }));
    }

    const queryTimeMs = Number((performance.now() - t0).toFixed(2));

    if (q) {
      db.prepare(`
        INSERT INTO analytics_events (event_type, entity_type, entity_id, domain, location, user_id, latency_ms, payload_json)
        VALUES ('search_query', 'opportunity', NULL, ?, ?, ?, ?, ?)
      `).run(domain || 'all', location || 'all', user ? user.id : null, queryTimeMs, JSON.stringify({ q, totalMatched: result.totalMatched }));
    }

    return {
      headers: {
        'X-Cache': cacheStatus,
        'X-Query-Time-Ms': String(queryTimeMs)
      },
      body: {
        ...result,
        items: finalItems,
        queryTimeMs,
        cacheStatus
      }
    };
  });

  // GET /api/v1/opportunities/:idOrSlug — Full Detail, Rounds, Teams, User Application & Related
  router.add('GET', '/api/v1/opportunities/:idOrSlug', ({ params, user }) => {
    const t0 = performance.now();
    const idOrSlug = params.idOrSlug;
    const isNumeric = /^\d+$/.test(idOrSlug);
    const row = isNumeric
      ? db.prepare(`SELECT * FROM opportunities WHERE id = ?`).get(Number(idOrSlug))
      : db.prepare(`SELECT * FROM opportunities WHERE slug = ?`).get(idOrSlug);

    if (!row) {
      return { status: 404, body: { error: 'Opportunity not found' } };
    }

    db.prepare(`UPDATE opportunities SET views_count = views_count + 1 WHERE id = ?`).run(row.id);
    db.prepare(`
      INSERT INTO analytics_events (event_type, entity_type, entity_id, domain, location, user_id, latency_ms)
      VALUES ('opportunity_view', 'opportunity', ?, ?, ?, ?, ?)
    `).run(row.id, row.domain, row.location, user ? user.id : null, Number((performance.now() - t0).toFixed(2)));

    let bookmarked = false;
    let userApplication = null;
    let userTeam = null;

    if (user) {
      bookmarked = Boolean(db.prepare(`SELECT 1 FROM bookmarks WHERE user_id = ? AND opportunity_id = ?`).get(user.id, row.id));
      userApplication = db.prepare(`
        SELECT * FROM applications WHERE opportunity_id = ? AND user_id = ? ORDER BY id DESC LIMIT 1
      `).get(row.id, user.id) || null;

      userTeam = db.prepare(`
        SELECT t.*, (SELECT COUNT(*) FROM team_members tm2 WHERE tm2.team_id = t.id) AS member_count
        FROM teams t
        JOIN team_members tm ON tm.team_id = t.id
        WHERE t.opportunity_id = ? AND tm.user_id = ?
        LIMIT 1
      `).get(row.id, user.id) || null;

      if (userTeam) {
        userTeam.members = db.prepare(`
          SELECT u.id, u.name, u.avatar_initials, u.college, tm.role_label
          FROM team_members tm
          JOIN users u ON u.id = tm.user_id
          WHERE tm.team_id = ?
        `).all(userTeam.id);
      }
    }

    const relatedRows = db.prepare(`
      SELECT * FROM opportunities
      WHERE domain = ? AND id != ? AND status = 'open'
      ORDER BY popularity_score DESC LIMIT 4
    `).all(row.domain, row.id);

    const formatted = formatOpportunityRow(row);
    formatted.bookmarked = bookmarked;

    return {
      headers: { 'X-Query-Time-Ms': String(Number((performance.now() - t0).toFixed(2))) },
      body: {
        opportunity: formatted,
        userApplication,
        userTeam,
        related: relatedRows.map((r) => formatOpportunityRow(r))
      }
    };
  });

  // POST /api/v1/opportunities — Host / Publish New Opportunity
  router.add('POST', '/api/v1/opportunities', ({ body, user }) => {
    if (!user) return { status: 401, body: { error: 'Please sign in to host an opportunity.' } };

    const title = String(body.title || '').trim();
    const orgName = String(body.orgName || '').trim();
    const category = String(body.category || 'competition').trim().toLowerCase();
    const domain = String(body.domain || 'AI & Machine Learning').trim();
    const mode = String(body.mode || 'Online').trim();
    const location = String(body.location || 'Online').trim();
    const rewardLabel = String(body.rewardLabel || 'Certificate + Prizes').trim();
    const difficulty = String(body.difficulty || 'Intermediate').trim();
    const teamSizeMax = Math.min(Math.max(Number(body.teamSizeMax || 1), 1), 10);
    const stipendMax = Math.max(0, Number(body.stipendMax || 0));
    const description = String(body.description || `Hosted by ${orgName} on Unstop Educational Showcase.`).trim();
    const daysLeft = Math.min(Math.max(Number(body.daysLeft || 14), 1), 180);

    if (!title || !orgName) {
      return { status: 400, body: { error: 'Title and Organization Name are required.' } };
    }

    const allowedCats = new Set(['competition', 'hackathon', 'internship', 'job', 'quiz', 'scholarship', 'workshop']);
    if (!allowedCats.has(category)) {
      return { status: 400, body: { error: 'Invalid opportunity category.' } };
    }

    const slugBase = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
    const slug = `${slugBase}-${Date.now().toString(36)}`;
    const orgLogo = orgName.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'ORG';
    const deadlineAt = new Date(Date.now() + daysLeft * 86400000).toISOString().slice(0, 19).replace('T', ' ');
    const rounds = Array.isArray(body.rounds) && body.rounds.length
      ? body.rounds
      : [
          { round: 1, name: 'Registration & Screening', status: 'Live', window: `Closes in ${daysLeft}d` },
          { round: 2, name: category === 'job' || category === 'internship' ? 'Technical Interview' : 'Final Jury Pitch', status: 'Upcoming', window: 'Next Stage' }
        ];
    const tagsText = `${category} ${domain} ${mode} ${location} ${title} ${orgName}`;

    const res = db.prepare(`
      INSERT INTO opportunities (
        slug, title, org_name, org_logo, category, sub_type, domain, mode, location,
        stipend_min, stipend_max, reward_label, is_paid, is_featured, difficulty,
        team_size_min, team_size_max, eligibility, deadline_at, tags_text, rounds_json,
        description, applicants_count, views_count, popularity_score, status, organizer_id, created_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, 0, 1, ?, 'open', ?, datetime('now')
      )
    `).run(
      slug, title, orgName, orgLogo, category,
      String(body.subType || 'Featured Listing'),
      domain, mode, location, stipendMax, rewardLabel,
      stipendMax > 0 || rewardLabel.includes('₹') ? 1 : 0,
      body.isFeatured ? 1 : 0,
      difficulty,
      teamSizeMax,
      String(body.eligibility || 'Open to All Students & Professionals'),
      deadlineAt,
      tagsText,
      JSON.stringify(rounds),
      description,
      body.isFeatured ? 1500 : 120,
      user.id
    );

    const newOpp = db.prepare(`SELECT * FROM opportunities WHERE id = ?`).get(Number(res.lastInsertRowid));
    cache.invalidatePrefix('opp:');
    cache.invalidatePrefix('bigdata:');

    const formatted = formatOpportunityRow(newOpp);
    metrics.broadcast('opportunity_created', {
      id: formatted.id,
      title: formatted.title,
      orgName: formatted.orgName,
      category: formatted.category
    });

    return { status: 201, body: { opportunity: formatted } };
  });

  // POST /api/v1/opportunities/:id/bookmark — Toggle Wishlist Bookmark
  router.add('POST', '/api/v1/opportunities/:id/bookmark', ({ params, user }) => {
    if (!user) return { status: 401, body: { error: 'Please sign in to bookmark opportunities.' } };
    const oppId = Number(params.id);
    const exists = db.prepare(`SELECT id FROM opportunities WHERE id = ?`).get(oppId);
    if (!exists) return { status: 404, body: { error: 'Opportunity not found' } };

    const bm = db.prepare(`SELECT 1 FROM bookmarks WHERE user_id = ? AND opportunity_id = ?`).get(user.id, oppId);
    if (bm) {
      db.prepare(`DELETE FROM bookmarks WHERE user_id = ? AND opportunity_id = ?`).run(user.id, oppId);
      return { body: { bookmarked: false } };
    } else {
      db.prepare(`INSERT INTO bookmarks (user_id, opportunity_id) VALUES (?, ?)`).run(user.id, oppId);
      return { body: { bookmarked: true } };
    }
  });
}

module.exports = { registerOpportunityRoutes, formatOpportunityRow };
