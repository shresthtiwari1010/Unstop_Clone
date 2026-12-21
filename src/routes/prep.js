const { safeJsonParse } = require('../auth');
const { executeJavaScriptSolution } = require('../judge');

function registerPrepRoutes({ router, db, metrics }) {
  // GET /api/v1/coding/problems
  router.add('GET', '/api/v1/coding/problems', ({ user }) => {
    const problems = db.prepare(`
      SELECT id, slug, title, difficulty, topic, sprint_day, tags_json, acceptance_rate, submissions_count
      FROM coding_problems
      ORDER BY COALESCE(sprint_day, 999) ASC, id ASC
    `).all();

    let solvedSet = new Set();
    if (user) {
      const solved = db.prepare(`
        SELECT DISTINCT problem_id FROM coding_submissions WHERE user_id = ? AND status = 'Accepted'
      `).all(user.id);
      solvedSet = new Set(solved.map((s) => s.problem_id));
    }

    return {
      body: {
        problems: problems.map((p) => ({
          ...p,
          tags: safeJsonParse(p.tags_json, []),
          solved: solvedSet.has(p.id)
        }))
      }
    };
  });

  // GET /api/v1/coding/problems/:slug
  router.add('GET', '/api/v1/coding/problems/:slug', ({ params, user }) => {
    const row = db.prepare(`SELECT * FROM coding_problems WHERE slug = ?`).get(params.slug);
    if (!row) return { status: 404, body: { error: 'Problem not found.' } };

    const allTests = safeJsonParse(row.test_cases_json, []);
    const visibleTests = allTests.filter((tc) => !tc.hidden);
    const recentSubmissions = user
      ? db.prepare(`
          SELECT id, status, passed_count, total_count, runtime_ms, submitted_at
          FROM coding_submissions
          WHERE problem_id = ? AND user_id = ?
          ORDER BY id DESC LIMIT 8
        `).all(row.id, user.id)
      : [];

    return {
      body: {
        problem: {
          id: row.id,
          slug: row.slug,
          title: row.title,
          difficulty: row.difficulty,
          topic: row.topic,
          sprint_day: row.sprint_day,
          tags: safeJsonParse(row.tags_json, []),
          description: row.description,
          examples: safeJsonParse(row.examples_json, []),
          starter_code: row.starter_code,
          function_name: row.function_name,
          visibleTests,
          totalTestCount: allTests.length,
          acceptance_rate: row.acceptance_rate,
          submissions_count: row.submissions_count
        },
        recentSubmissions
      }
    };
  });

  // POST /api/v1/coding/problems/:slug/run — Visible test execution in isolated VM
  router.add('POST', '/api/v1/coding/problems/:slug/run', ({ params, body }) => {
    const row = db.prepare(`SELECT * FROM coding_problems WHERE slug = ?`).get(params.slug);
    if (!row) return { status: 404, body: { error: 'Problem not found.' } };
    const testCases = safeJsonParse(row.test_cases_json, []);
    const evalRes = executeJavaScriptSolution(body.code, row.function_name, testCases, { visibleOnly: true });
    return { body: { evaluation: evalRes } };
  });

  // POST /api/v1/coding/problems/:slug/submit — All tests + persist submission + XP
  router.add('POST', '/api/v1/coding/problems/:slug/submit', ({ params, body, user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required to submit coding solutions.' } };
    const row = db.prepare(`SELECT * FROM coding_problems WHERE slug = ?`).get(params.slug);
    if (!row) return { status: 404, body: { error: 'Problem not found.' } };

    const testCases = safeJsonParse(row.test_cases_json, []);
    const evalRes = executeJavaScriptSolution(body.code, row.function_name, testCases, { visibleOnly: false });

    const alreadySolved = Boolean(db.prepare(`
      SELECT 1 FROM coding_submissions WHERE problem_id = ? AND user_id = ? AND status = 'Accepted'
    `).get(row.id, user.id));

    db.prepare(`
      INSERT INTO coding_submissions (problem_id, user_id, code, status, passed_count, total_count, runtime_ms, output_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(row.id, user.id, String(body.code || ''), evalRes.status, evalRes.passedCount, evalRes.totalCount, evalRes.runtimeMs, JSON.stringify(evalRes.results));

    db.prepare(`UPDATE coding_problems SET submissions_count = submissions_count + 1 WHERE id = ?`).run(row.id);

    let xpEarned = 0;
    if (evalRes.status === 'Accepted' && !alreadySolved) {
      xpEarned = row.difficulty === 'Hard' ? 100 : row.difficulty === 'Medium' ? 70 : 50;
      db.prepare(`UPDATE users SET xp_points = xp_points + ?, streak_days = streak_days + 1 WHERE id = ?`).run(xpEarned, user.id);
    }

    db.prepare(`
      INSERT INTO analytics_events (event_type, entity_type, entity_id, domain, location, user_id, latency_ms)
      VALUES ('code_run', 'coding_problem', ?, ?, 'Online', ?, ?)
    `).run(row.id, row.topic, user.id, evalRes.runtimeMs);

    if (evalRes.status === 'Accepted') {
      metrics.broadcast('code_accepted', { userName: user.name, problemTitle: row.title, runtimeMs: evalRes.runtimeMs });
    }

    return { body: { evaluation: evalRes, xpEarned } };
  });

  // GET /api/v1/coding/leaderboard
  router.add('GET', '/api/v1/coding/leaderboard', () => {
    const topUsers = db.prepare(`
      SELECT id, name, college, xp_points, streak_days, 'Registered User' AS source
      FROM users ORDER BY xp_points DESC LIMIT 5
    `).all();
    const topProfiles = db.prepare(`
      SELECT id, full_name AS name, college, primary_domain, xp_points, streak_days, '25K Talent Index' AS source
      FROM talent_profiles ORDER BY xp_points DESC LIMIT 15
    `).all();
    return { body: { topUsers, topProfiles } };
  });

  // GET /api/v1/mock-tests
  router.add('GET', '/api/v1/mock-tests', ({ query }) => {
    const category = (query.get('category') || '').trim();
    const rows = category && category !== 'All'
      ? db.prepare(`SELECT * FROM mock_tests WHERE category = ? ORDER BY id ASC`).all(category)
      : db.prepare(`SELECT * FROM mock_tests ORDER BY id ASC`).all();

    return {
      body: {
        tests: rows.map((t) => ({
          id: t.id,
          slug: t.slug,
          title: t.title,
          category: t.category,
          roleName: t.role_name,
          description: t.description,
          companies: safeJsonParse(t.companies_json, []),
          skills: safeJsonParse(t.skills_json, []),
          durationMin: t.duration_min,
          questionCount: safeJsonParse(t.questions_json, []).length,
          attemptsCount: t.attempts_count
        }))
      }
    };
  });

  // GET /api/v1/mock-tests/:slug — Strip answerIndex so client cannot cheat
  router.add('GET', '/api/v1/mock-tests/:slug', ({ params }) => {
    const row = db.prepare(`SELECT * FROM mock_tests WHERE slug = ?`).get(params.slug);
    if (!row) return { status: 404, body: { error: 'Mock test not found.' } };
    const questions = safeJsonParse(row.questions_json, []).map((q) => ({
      id: q.id,
      topic: q.topic,
      prompt: q.prompt,
      options: q.options
    }));
    return {
      body: {
        test: {
          id: row.id,
          slug: row.slug,
          title: row.title,
          category: row.category,
          roleName: row.role_name,
          description: row.description,
          companies: safeJsonParse(row.companies_json, []),
          skills: safeJsonParse(row.skills_json, []),
          durationMin: row.duration_min,
          questions
        }
      }
    };
  });

  // POST /api/v1/mock-tests/:slug/submit — Server-side Grading & Topic Breakdown
  router.add('POST', '/api/v1/mock-tests/:slug/submit', ({ params, body, user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required to submit mock test.' } };
    const row = db.prepare(`SELECT * FROM mock_tests WHERE slug = ?`).get(params.slug);
    if (!row) return { status: 404, body: { error: 'Mock test not found.' } };

    const questions = safeJsonParse(row.questions_json, []);
    const answers = body.answers || {};
    const timeTakenSec = Math.max(1, Number(body.timeTakenSec || 60));

    let score = 0;
    const topicMap = {};
    const detailed = questions.map((q) => {
      const selectedIdx = answers[q.id] !== undefined ? Number(answers[q.id]) : -1;
      const isCorrect = selectedIdx === q.answerIndex;
      if (isCorrect) score++;
      if (!topicMap[q.topic]) topicMap[q.topic] = { total: 0, correct: 0 };
      topicMap[q.topic].total++;
      if (isCorrect) topicMap[q.topic].correct++;
      return {
        id: q.id,
        topic: q.topic,
        prompt: q.prompt,
        selectedIdx,
        correctIdx: q.answerIndex,
        isCorrect,
        explanation: q.explanation
      };
    });

    const maxScore = questions.length;
    const accuracyPct = maxScore > 0 ? Number(((score / maxScore) * 100).toFixed(1)) : 0;

    db.prepare(`
      INSERT INTO mock_test_attempts (test_id, user_id, answers_json, score, max_score, accuracy_pct, time_taken_sec, topic_breakdown_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(row.id, user.id, JSON.stringify(answers), score, maxScore, accuracyPct, timeTakenSec, JSON.stringify(topicMap));

    db.prepare(`UPDATE mock_tests SET attempts_count = attempts_count + 1 WHERE id = ?`).run(row.id);
    db.prepare(`UPDATE users SET xp_points = xp_points + ? WHERE id = ?`).run(20 + score * 10, user.id);
    db.prepare(`
      INSERT INTO analytics_events (event_type, entity_type, entity_id, domain, location, user_id, latency_ms)
      VALUES ('test_submit', 'mock_test', ?, ?, 'Online', ?, 2.1)
    `).run(row.id, row.category, user.id);

    return {
      body: {
        score,
        maxScore,
        accuracyPct,
        timeTakenSec,
        topicBreakdown: topicMap,
        detailed
      }
    };
  });

  // GET /api/v1/mock-interviews & /:slug
  router.add('GET', '/api/v1/mock-interviews', ({ query }) => {
    const category = (query.get('category') || '').trim();
    const rows = category && category !== 'All'
      ? db.prepare(`SELECT * FROM mock_interviews WHERE category = ? ORDER BY id ASC`).all(category)
      : db.prepare(`SELECT * FROM mock_interviews ORDER BY id ASC`).all();
    return {
      body: {
        interviews: rows.map((mi) => ({
          id: mi.id,
          slug: mi.slug,
          title: mi.title,
          category: mi.category,
          roleName: mi.role_name,
          description: mi.description,
          companies: safeJsonParse(mi.companies_json, []),
          skills: safeJsonParse(mi.skills_json, []),
          prompts: safeJsonParse(mi.prompts_json, [])
        }))
      }
    };
  });

  router.add('POST', '/api/v1/mock-interviews/:slug/evaluate', ({ params, body, user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required to evaluate mock interview.' } };
    const row = db.prepare(`SELECT * FROM mock_interviews WHERE slug = ?`).get(params.slug);
    if (!row) return { status: 404, body: { error: 'Mock interview not found.' } };

    const prompts = safeJsonParse(row.prompts_json, []);
    const responses = Array.isArray(body.responses) ? body.responses : [];

    const rubricResults = prompts.map((p, idx) => {
      const text = String(responses[idx] || '').trim();
      const lower = text.toLowerCase();
      const matchedKeywords = (p.expectedKeywords || []).filter((kw) => lower.includes(kw.toLowerCase()));
      const wordCount = text ? text.split(/\s+/).length : 0;
      const depthScore = Math.min(40, Math.round((wordCount / 45) * 40));
      const keywordScore = p.expectedKeywords && p.expectedKeywords.length
        ? Math.round((matchedKeywords.length / Math.min(4, p.expectedKeywords.length)) * 45)
        : 30;
      const quantBonus = /\d+%|\dms|\d+k|\d+x|\d+/.test(lower) ? 15 : 5;
      const total = Math.min(100, depthScore + keywordScore + quantBonus);
      const missing = (p.expectedKeywords || []).filter((kw) => !matchedKeywords.includes(kw)).slice(0, 3);

      return {
        promptId: p.id,
        prompt: p.prompt,
        wordCount,
        score: total,
        matchedKeywords,
        suggestedAdditions: missing,
        tip: p.tip
      };
    });

    const overallScore = rubricResults.length
      ? Number((rubricResults.reduce((s, r) => s + r.score, 0) / rubricResults.length).toFixed(1))
      : 0;
    const feedbackSummary = overallScore >= 80
      ? 'Strong architectural clarity and concrete domain vocabulary. Ready for bar-raiser rounds.'
      : overallScore >= 55
        ? 'Solid foundation. Deepen trade-off explanations with metrics, caching/indexing specifics, and STAR outcomes.'
        : 'Brief response detected. Expand your technical trade-offs, system bottlenecks, and measurable impact.';

    db.prepare(`
      INSERT INTO interview_sessions (interview_id, user_id, answers_json, rubric_scores_json, overall_score, feedback_summary)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(row.id, user.id, JSON.stringify(responses), JSON.stringify(rubricResults), overallScore, feedbackSummary);

    db.prepare(`UPDATE users SET xp_points = xp_points + 40 WHERE id = ?`).run(user.id);

    return {
      body: {
        overallScore,
        feedbackSummary,
        rubricResults
      }
    };
  });
}

module.exports = { registerPrepRoutes };
