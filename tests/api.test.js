const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createAppServer } = require('../server');

let server;
let baseUrl;
let appCtx;

async function request(path, options = {}) {
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {})
  };
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, data };
}

describe('Unstop Educational Clone API & Big-Data Engine', () => {
  before(async () => {
    appCtx = createAppServer({
      dbPath: ':memory:',
      seedScale: 'compact',
      enableWorker: false
    });
    server = appCtx.server;
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    appCtx.jobs.stop();
    await new Promise((resolve) => server.close(resolve));
    appCtx.db.close();
  });

  it('serves health check and static frontend shell', async () => {
    const health = await request('/api/v1/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');

    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.match(html, /Unstop Educational Clone/);
  });

  it('authenticates via demo switcher, registration, login, and profile PATCH', async () => {
    const demoCand = await request('/api/v1/auth/demo', {
      method: 'POST',
      body: { role: 'candidate' }
    });
    assert.equal(demoCand.status, 200);
    assert.equal(demoCand.data.user.role, 'candidate');
    assert.ok(demoCand.data.token);

    const token = demoCand.data.token;
    const me = await request('/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, 'candidate@unstop-edu.local');

    const patched = await request('/api/v1/auth/me', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: { city: 'Hyderabad', skills: ['JavaScript', 'SQLite', 'FTS5'] }
    });
    assert.equal(patched.status, 200);
    assert.equal(patched.data.user.city, 'Hyderabad');
    assert.deepEqual(patched.data.user.skills, ['JavaScript', 'SQLite', 'FTS5']);

    // Register a brand new user and verify duplicate check
    const reg = await request('/api/v1/auth/register', {
      method: 'POST',
      body: {
        name: 'Priya Nair',
        email: 'priya.test@college.edu',
        password: 'Password123',
        role: 'candidate',
        college: 'BITS Pilani'
      }
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.name, 'Priya Nair');

    const dupReg = await request('/api/v1/auth/register', {
      method: 'POST',
      body: {
        name: 'Priya Nair',
        email: 'priya.test@college.edu',
        password: 'Password123'
      }
    });
    assert.equal(dupReg.status, 409);
  });

  it('performs FTS5 BM25 search, LRU caching, and keyset cursor pagination', async () => {
    // First search: cache MISS
    const page1 = await request('/api/v1/opportunities?limit=5&explain=1');
    assert.equal(page1.status, 200);
    assert.equal(page1.data.cacheStatus, 'MISS');
    assert.equal(page1.data.items.length, 5);
    assert.ok(page1.data.nextCursor);
    assert.ok(Array.isArray(page1.data.explainPlan));

    // Identical search: cache HIT
    const page1Cached = await request('/api/v1/opportunities?limit=5&explain=1');
    assert.equal(page1Cached.status, 200);
    assert.equal(page1Cached.data.cacheStatus, 'HIT');

    // Cursor page 2: strictly non-overlapping IDs
    const page2 = await request(`/api/v1/opportunities?limit=5&cursor=${encodeURIComponent(page1.data.nextCursor)}`);
    assert.equal(page2.status, 200);
    assert.equal(page2.data.items.length, 5);
    const p1Ids = new Set(page1.data.items.map((x) => x.id));
    for (const item of page2.data.items) {
      assert.ok(!p1Ids.has(item.id), 'Cursor pagination returned duplicate item');
    }

    // FTS5 keyword search
    const fts = await request('/api/v1/opportunities?q=Brandstorm&limit=10');
    assert.equal(fts.status, 200);
    assert.ok(fts.data.totalMatched >= 1);
    assert.match(fts.data.items[0].title, /Brandstorm/i);
  });

  it('hosts a new opportunity, invalidates cache, creates teams, and enforces idempotent apply', async () => {
    const orgAuth = await request('/api/v1/auth/demo', {
      method: 'POST',
      body: { role: 'organizer' }
    });
    const orgToken = orgAuth.data.token;

    const hosted = await request('/api/v1/opportunities', {
      method: 'POST',
      headers: { Authorization: `Bearer ${orgToken}` },
      body: {
        title: 'Quantum Stream Processing Hackathon',
        orgName: 'HyperGrid Data',
        category: 'hackathon',
        domain: 'Data Engineering & Big Data',
        mode: 'Online',
        location: 'Bengaluru',
        rewardLabel: '₹3,00,000 Prize',
        teamSizeMax: 4,
        daysLeft: 10,
        isFeatured: true
      }
    });
    assert.equal(hosted.status, 201);
    const oppId = hosted.data.opportunity.id;

    // Newly hosted opportunity should immediately be searchable via FTS5
    const fts = await request('/api/v1/opportunities?q=Quantum%20Stream');
    assert.equal(fts.status, 200);
    assert.ok(fts.data.items.some((x) => x.id === oppId));

    // Candidate creates team, joins with a second user, and applies idempotently
    const candAuth = await request('/api/v1/auth/demo', {
      method: 'POST',
      body: { role: 'candidate' }
    });
    const candToken = candAuth.data.token;

    const teamRes = await request(`/api/v1/opportunities/${oppId}/teams`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${candToken}` },
      body: { name: 'Stream Ninjas' }
    });
    assert.equal(teamRes.status, 201);
    assert.ok(teamRes.data.team.invite_code.startsWith('UNS-'));

    const joinRes = await request('/api/v1/teams/join', {
      method: 'POST',
      headers: { Authorization: `Bearer ${orgToken}` },
      body: { inviteCode: teamRes.data.team.invite_code }
    });
    assert.equal(joinRes.status, 200);
    assert.equal(joinRes.data.team.members.length, 2);

    const apply1 = await request(`/api/v1/opportunities/${oppId}/apply`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${candToken}` },
      body: { teamId: teamRes.data.team.id, resumeNote: 'Built FTS5 search engine in Node.js 24' }
    });
    assert.equal(apply1.status, 201);

    // Duplicate apply returns 409
    const applyDup = await request(`/api/v1/opportunities/${oppId}/apply`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${candToken}` },
      body: {}
    });
    assert.equal(applyDup.status, 409);

    // Bookmark toggle
    const bmOn = await request(`/api/v1/opportunities/${oppId}/bookmark`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${candToken}` }
    });
    assert.equal(bmOn.status, 200);
    assert.equal(bmOn.data.bookmarked, true);

    // Organizer ATS inspection & stage advancement
    const atsUnauthorized = await request(`/api/v1/organizer/opportunities/${oppId}/applicants`, {
      headers: { Authorization: `Bearer ${candToken}` }
    });
    assert.equal(atsUnauthorized.status, 403);

    const atsList = await request(`/api/v1/organizer/opportunities/${oppId}/applicants`, {
      headers: { Authorization: `Bearer ${orgToken}` }
    });
    assert.equal(atsList.status, 200);
    assert.equal(atsList.data.applicants.length, 1);

    const appId = atsList.data.applicants[0].id;
    const atsAdvance = await request(`/api/v1/organizer/applications/${appId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${orgToken}` },
      body: { status: 'shortlisted', currentRound: 2, score: 94.5 }
    });
    assert.equal(atsAdvance.status, 200);
    assert.equal(atsAdvance.data.application.status, 'shortlisted');
  });

  it('executes coding submissions inside isolated node:vm sandbox with timeout protection', async () => {
    const listRes = await request('/api/v1/coding/problems');
    assert.equal(listRes.status, 200);
    assert.ok(listRes.data.problems.length >= 4);

    const problemSlug = listRes.data.problems[0].slug;
    assert.equal(problemSlug, 'day-01-two-sum-indices');
    const twoSum = await request(`/api/v1/coding/problems/${problemSlug}`);
    assert.equal(twoSum.status, 200);
    assert.ok(twoSum.data.problem.visibleTests.length >= 1);

    // Run valid solution on visible cases
    const validCode = `
      function twoSum(nums, target) {
        const seen = new Map();
        for (let i = 0; i < nums.length; i++) {
          const need = target - nums[i];
          if (seen.has(need)) return [seen.get(need), i];
          seen.set(nums[i], i);
        }
        return [];
      }
    `;
    const runRes = await request(`/api/v1/coding/problems/${problemSlug}/run`, {
      method: 'POST',
      body: { code: validCode }
    });
    assert.equal(runRes.status, 200);
    assert.equal(runRes.data.evaluation.status, 'Accepted');

    // Submit valid solution as authenticated user
    const candAuth = await request('/api/v1/auth/demo', {
      method: 'POST',
      body: { role: 'candidate' }
    });
    const submitRes = await request(`/api/v1/coding/problems/${problemSlug}/submit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${candAuth.data.token}` },
      body: { code: validCode }
    });
    assert.equal(submitRes.status, 200);
    assert.equal(submitRes.data.evaluation.status, 'Accepted');
    assert.ok(submitRes.data.xpEarned > 0);

    // Verify infinite loop protection
    const tleRes = await request(`/api/v1/coding/problems/${problemSlug}/run`, {
      method: 'POST',
      body: { code: 'function twoSum() { while (true) {} }' }
    });
    assert.equal(tleRes.status, 200);
    assert.equal(tleRes.data.evaluation.status, 'Time Limit Exceeded');
  });

  it('grades mock tests server-side, evaluates mock interviews, and persists mentorships & courses', async () => {
    const candAuth = await request('/api/v1/auth/demo', {
      method: 'POST',
      body: { role: 'candidate' }
    });
    const token = candAuth.data.token;

    // Mock Tests: verify answerIndex is stripped on GET
    const testsRes = await request('/api/v1/mock-tests');
    assert.equal(testsRes.status, 200);
    const slug = testsRes.data.tests[0].slug;

    const testDetail = await request(`/api/v1/mock-tests/${slug}`);
    assert.equal(testDetail.status, 200);
    assert.equal(testDetail.data.test.questions[0].answerIndex, undefined);

    const answers = {};
    for (const q of testDetail.data.test.questions) answers[q.id] = 0;
    const testSubmit = await request(`/api/v1/mock-tests/${slug}/submit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: { answers, timeTakenSec: 95 }
    });
    assert.equal(testSubmit.status, 200);
    assert.equal(testSubmit.data.maxScore, testDetail.data.test.questions.length);

    // Mock Interviews
    const interviewsRes = await request('/api/v1/mock-interviews');
    assert.equal(interviewsRes.status, 200);
    const miSlug = interviewsRes.data.interviews[0].slug;
    const evalRes = await request(`/api/v1/mock-interviews/${miSlug}/evaluate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: {
        responses: [
          'Use FTS5 inverted index with BM25 ranking, keyset cursor pagination, read replicas, partitioning, and LRU cache invalidation reducing P95 latency by 85%.',
          'Apply TTL fallback, version tags, and event-driven purge on write.',
          'Situation: search latency spiked. Task: fix it. Action: added composite index. Result: reduced P95 latency by 70%.'
        ]
      }
    });
    assert.equal(evalRes.status, 200);
    assert.ok(evalRes.data.overallScore > 50);

    // Mentorships
    const mentorsRes = await request('/api/v1/mentors');
    assert.equal(mentorsRes.status, 200);
    const mentor = mentorsRes.data.mentors[0];
    const bookRes = await request(`/api/v1/mentors/${mentor.id}/book`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: { slot: mentor.availability[0], topic: 'System Design Review' }
    });
    assert.equal(bookRes.status, 201);

    // Courses
    const coursesRes = await request('/api/v1/courses', {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(coursesRes.status, 200);
    const course = coursesRes.data.courses[0];
    const progRes = await request(`/api/v1/courses/${course.slug}/progress`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: { moduleId: course.syllabus[1].id }
    });
    assert.equal(progRes.status, 200);
    assert.ok(progRes.data.progressPct > 0);
  });

  it('runs Big-Data overview, SQL benchmarks, async background jobs, and newsletter persistence', async () => {
    const overview = await request('/api/v1/bigdata/overview');
    assert.equal(overview.status, 200);
    assert.ok(overview.data.totalIndexedRows > 0);

    const bench = await request('/api/v1/bigdata/benchmark', {
      method: 'POST',
      body: { keyword: 'Distributed' }
    });
    assert.equal(bench.status, 200);
    assert.equal(bench.data.benchmarks.length, 3);

    // Enqueue and process async background job
    const jobRes = await request('/api/v1/bigdata/jobs', {
      method: 'POST',
      body: { jobType: 'ANALYTICS_ROLLUP' }
    });
    assert.equal(jobRes.status, 202);
    await appCtx.jobs.processNext();

    const jobsList = await request('/api/v1/bigdata/jobs');
    assert.equal(jobsList.status, 200);
    assert.equal(jobsList.data.jobs[0].status, 'completed');

    // Newsletter subscription
    const newsRes = await request('/api/v1/newsletter', {
      method: 'POST',
      body: { email: 'student@unstop-edu.local' }
    });
    assert.equal(newsRes.status, 201);
    assert.equal(newsRes.data.subscribed, true);
  });
});
