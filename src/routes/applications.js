const crypto = require('node:crypto');
const { formatOpportunityRow } = require('./opportunities');

function registerApplicationRoutes({ router, db, cache, metrics, jobs }) {
  // POST /api/v1/opportunities/:id/apply — Idempotent Candidate Application
  router.add('POST', '/api/v1/opportunities/:id/apply', ({ params, body, user }) => {
    if (!user) return { status: 401, body: { error: 'Please sign in to apply.' } };
    const oppId = Number(params.id);
    const opp = db.prepare(`SELECT * FROM opportunities WHERE id = ?`).get(oppId);
    if (!opp) return { status: 404, body: { error: 'Opportunity not found.' } };

    const dup = db.prepare(`
      SELECT id FROM applications WHERE opportunity_id = ? AND user_id = ?
    `).get(oppId, user.id);
    if (dup) {
      return { status: 409, body: { error: 'You have already applied to this opportunity.' } };
    }

    const teamId = body.teamId ? Number(body.teamId) : null;
    const resumeNote = String(body.resumeNote || '').trim().slice(0, 1000);
    const initialScore = Number((70 + Math.min(20, (user.skills || []).length * 3) + (resumeNote.length > 25 ? 5 : 0)).toFixed(1));

    const res = db.prepare(`
      INSERT INTO applications (
        opportunity_id, user_id, applicant_name, applicant_email, applicant_college,
        team_id, status, current_round, score, resume_note
      ) VALUES (?, ?, ?, ?, ?, ?, 'applied', 1, ?, ?)
    `).run(oppId, user.id, user.name, user.email, user.college || 'Independent Builder', teamId, initialScore, resumeNote);

    db.prepare(`
      UPDATE opportunities
      SET applicants_count = applicants_count + 1,
          popularity_score = popularity_score + 2.4
      WHERE id = ?
    `).run(oppId);

    db.prepare(`
      INSERT INTO analytics_events (event_type, entity_type, entity_id, domain, location, user_id, latency_ms)
      VALUES ('apply_submit', 'opportunity', ?, ?, ?, ?, 1.5)
    `).run(oppId, opp.domain, opp.location, user.id);

    db.prepare(`
      INSERT INTO notifications (user_id, title, body, link_route)
      VALUES (?, ?, ?, ?)
    `).run(
      user.id,
      `Application Confirmed: ${opp.title}`,
      `You applied to ${opp.org_name}. Track round status from your profile.`,
      `#/opportunity/${opp.id}`
    );

    cache.invalidatePrefix('opp:');
    cache.invalidatePrefix('bigdata:');

    const appRow = db.prepare(`SELECT * FROM applications WHERE id = ?`).get(Number(res.lastInsertRowid));
    metrics.broadcast('application_submitted', {
      opportunityId: opp.id,
      opportunityTitle: opp.title,
      applicantName: user.name
    });

    return { status: 201, body: { application: appRow } };
  });

  // POST /api/v1/opportunities/:id/teams — Create Hackathon/Competition Team
  router.add('POST', '/api/v1/opportunities/:id/teams', ({ params, body, user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required to create a team.' } };
    const oppId = Number(params.id);
    const opp = db.prepare(`SELECT id, team_size_max FROM opportunities WHERE id = ?`).get(oppId);
    if (!opp) return { status: 404, body: { error: 'Opportunity not found' } };

    const teamName = String(body.name || '').trim();
    if (!teamName) return { status: 400, body: { error: 'Team name is required.' } };

    const alreadyInTeam = db.prepare(`
      SELECT t.id FROM teams t
      JOIN team_members tm ON tm.team_id = t.id
      WHERE t.opportunity_id = ? AND tm.user_id = ?
    `).get(oppId, user.id);
    if (alreadyInTeam) {
      return { status: 409, body: { error: 'You are already in a team for this opportunity.' } };
    }

    const inviteCode = `UNS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const maxSize = Math.max(2, Number(opp.team_size_max || 4));
    const res = db.prepare(`
      INSERT INTO teams (opportunity_id, name, invite_code, leader_id, max_size)
      VALUES (?, ?, ?, ?, ?)
    `).run(oppId, teamName, inviteCode, user.id, maxSize);
    const teamId = Number(res.lastInsertRowid);

    db.prepare(`INSERT INTO team_members (team_id, user_id, role_label) VALUES (?, ?, 'Team Leader')`).run(teamId, user.id);
    const team = db.prepare(`SELECT * FROM teams WHERE id = ?`).get(teamId);
    team.members = db.prepare(`
      SELECT u.id, u.name, u.avatar_initials, u.college, tm.role_label
      FROM team_members tm JOIN users u ON u.id = tm.user_id WHERE tm.team_id = ?
    `).all(teamId);

    return { status: 201, body: { team } };
  });

  // POST /api/v1/teams/join — Join Team via Invite Code
  router.add('POST', '/api/v1/teams/join', ({ body, user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required to join a team.' } };
    const code = String(body.inviteCode || '').trim().toUpperCase();
    if (!code) return { status: 400, body: { error: 'Invite code is required.' } };

    const team = db.prepare(`SELECT * FROM teams WHERE invite_code = ?`).get(code);
    if (!team) return { status: 404, body: { error: 'Team invite code not found.' } };

    const countRow = db.prepare(`SELECT COUNT(*) AS cnt FROM team_members WHERE team_id = ?`).get(team.id);
    if (countRow.cnt >= team.max_size) {
      return { status: 409, body: { error: 'Team is already at maximum capacity.' } };
    }

    const exists = db.prepare(`SELECT 1 FROM team_members WHERE team_id = ? AND user_id = ?`).get(team.id, user.id);
    if (exists) {
      return { status: 409, body: { error: 'You are already a member of this team.' } };
    }

    db.prepare(`INSERT INTO team_members (team_id, user_id, role_label) VALUES (?, ?, 'Member')`).run(team.id, user.id);
    const members = db.prepare(`
      SELECT u.id, u.name, u.avatar_initials, u.college, tm.role_label
      FROM team_members tm JOIN users u ON u.id = tm.user_id WHERE tm.team_id = ?
    `).all(team.id);

    return { body: { team: { ...team, members } } };
  });

  // GET /api/v1/my/applications — Candidate Portfolio Applications
  router.add('GET', '/api/v1/my/applications', ({ user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required.' } };
    const rows = db.prepare(`
      SELECT a.*, o.title AS opp_title, o.org_name, o.org_logo, o.category, o.mode, o.location, o.reward_label, o.deadline_at
      FROM applications a
      JOIN opportunities o ON o.id = a.opportunity_id
      WHERE a.user_id = ?
      ORDER BY a.applied_at DESC
    `).all(user.id);
    return { body: { applications: rows } };
  });

  // GET /api/v1/my/bookmarks — Candidate Bookmarks
  router.add('GET', '/api/v1/my/bookmarks', ({ user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required.' } };
    const rows = db.prepare(`
      SELECT o.* FROM bookmarks b
      JOIN opportunities o ON o.id = b.opportunity_id
      WHERE b.user_id = ?
      ORDER BY b.created_at DESC
    `).all(user.id);
    return { body: { items: rows.map((r) => ({ ...formatOpportunityRow(r), bookmarked: true })) } };
  });

  // GET /api/v1/organizer/opportunities — Organizer's Posted Listings + Stats
  router.add('GET', '/api/v1/organizer/opportunities', ({ user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required.' } };
    const orderSql = `CASE WHEN slug NOT LIKE 'syn-%' THEN 1 ELSE 0 END DESC, is_featured DESC, created_at DESC, id DESC`;
    const rows = user.role === 'admin'
      ? db.prepare(`SELECT * FROM opportunities ORDER BY ${orderSql} LIMIT 30`).all()
      : db.prepare(`SELECT * FROM opportunities WHERE organizer_id = ? ORDER BY ${orderSql} LIMIT 30`).all(user.id);

    return {
      body: {
        opportunities: rows.map((r) => formatOpportunityRow(r))
      }
    };
  });

  // GET /api/v1/organizer/opportunities/:id/applicants — Full ATS Pipeline
  router.add('GET', '/api/v1/organizer/opportunities/:id/applicants', ({ params, query, user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required.' } };
    const oppId = Number(params.id);
    const opp = db.prepare(`SELECT * FROM opportunities WHERE id = ?`).get(oppId);
    if (!opp) return { status: 404, body: { error: 'Opportunity not found.' } };

    if (opp.organizer_id !== user.id && user.role !== 'admin') {
      return { status: 403, body: { error: 'Only the opportunity organizer can view ATS applicants.' } };
    }

    const statusFilter = (query.get('status') || '').trim();
    const q = (query.get('q') || '').trim();
    const limit = Math.min(Math.max(Number(query.get('limit') || 50), 1), 200);

    const where = ['opportunity_id = ?'];
    const args = [oppId];
    if (statusFilter && statusFilter !== 'all') {
      where.push('status = ?');
      args.push(statusFilter);
    }
    if (q) {
      where.push('(applicant_name LIKE ? OR applicant_email LIKE ? OR applicant_college LIKE ?)');
      args.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }

    const applicants = db.prepare(`
      SELECT * FROM applications
      WHERE ${where.join(' AND ')}
      ORDER BY score DESC, id DESC
      LIMIT ?
    `).all(...args, limit);

    const funnel = db.prepare(`
      SELECT status, COUNT(*) AS count
      FROM applications
      WHERE opportunity_id = ?
      GROUP BY status
    `).all(oppId);

    return {
      body: {
        opportunity: formatOpportunityRow(opp),
        applicants,
        funnel
      }
    };
  });

  // PATCH /api/v1/organizer/applications/:id — Advance Candidate Round / Update Status
  router.add('PATCH', '/api/v1/organizer/applications/:id', ({ params, body, user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required.' } };
    const appId = Number(params.id);
    const app = db.prepare(`
      SELECT a.*, o.organizer_id, o.title AS opp_title
      FROM applications a JOIN opportunities o ON o.id = a.opportunity_id
      WHERE a.id = ?
    `).get(appId);

    if (!app) return { status: 404, body: { error: 'Application not found.' } };
    if (app.organizer_id !== user.id && user.role !== 'admin') {
      return { status: 403, body: { error: 'Unauthorized ATS modification.' } };
    }

    const validStatuses = new Set(['applied', 'shortlisted', 'round_1_passed', 'interview', 'selected', 'rejected']);
    const nextStatus = body.status && validStatuses.has(body.status) ? body.status : app.status;
    const nextRound = body.currentRound !== undefined ? Number(body.currentRound) : app.current_round;
    const nextScore = body.score !== undefined ? Number(body.score) : app.score;

    db.prepare(`
      UPDATE applications
      SET status = ?, current_round = ?, score = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(nextStatus, nextRound, nextScore, appId);

    if (app.user_id) {
      db.prepare(`
        INSERT INTO notifications (user_id, title, body, link_route)
        VALUES (?, ?, ?, ?)
      `).run(
        app.user_id,
        `ATS Update: ${app.opp_title}`,
        `Your application status moved to "${nextStatus.replace(/_/g, ' ')}" (Round ${nextRound}).`,
        `#/opportunity/${app.opportunity_id}`
      );
    }

    const updated = db.prepare(`SELECT * FROM applications WHERE id = ?`).get(appId);
    return { body: { application: updated } };
  });

  // POST /api/v1/organizer/opportunities/:id/batch-score — Trigger Async Background ATS Scoring
  router.add('POST', '/api/v1/organizer/opportunities/:id/batch-score', ({ params, user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required.' } };
    const oppId = Number(params.id);
    const opp = db.prepare(`SELECT id, organizer_id FROM opportunities WHERE id = ?`).get(oppId);
    if (!opp) return { status: 404, body: { error: 'Opportunity not found.' } };
    if (opp.organizer_id !== user.id && user.role !== 'admin') {
      return { status: 403, body: { error: 'Unauthorized.' } };
    }
    const job = jobs.enqueue('BATCH_ATS_SCORING', { opportunityId: oppId });
    return { status: 202, body: { job } };
  });
}

module.exports = { registerApplicationRoutes };
