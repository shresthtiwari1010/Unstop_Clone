const { hashPassword, verifyPassword, signToken, extractAuthUser, safeJsonParse } = require('../auth');
const { registerOpportunityRoutes } = require('./opportunities');
const { registerApplicationRoutes } = require('./applications');
const { registerPrepRoutes } = require('./prep');
const { registerLearningRoutes } = require('./learning');
const { registerBigDataRoutes } = require('./bigdata');

class Router {
  constructor() {
    this.routes = [];
  }

  add(method, pattern, handler) {
    const segments = pattern.split('/').filter(Boolean);
    this.routes.push({ method, pattern, segments, handler });
  }

  match(method, pathname) {
    const pathSegments = pathname.split('/').filter(Boolean);
    for (const r of this.routes) {
      if (r.method !== method || r.segments.length !== pathSegments.length) continue;
      const params = {};
      let ok = true;
      for (let i = 0; i < r.segments.length; i++) {
        const seg = r.segments[i];
        const actual = pathSegments[i];
        if (seg.startsWith(':')) {
          params[seg.slice(1)] = decodeURIComponent(actual);
        } else if (seg !== actual) {
          ok = false;
          break;
        }
      }
      if (ok) return { handler: r.handler, params };
    }
    return null;
  }
}

function registerAuthRoutes({ router, db }) {
  const buildCookie = (token) =>
    `unstop_edu_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 86400}`;

  const formatUser = (u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    avatar_initials: u.avatar_initials,
    college: u.college,
    degree: u.degree,
    grad_year: u.grad_year,
    city: u.city,
    skills: u.skills || safeJsonParse(u.skills_json, []),
    bio: u.bio,
    streak_days: u.streak_days,
    xp_points: u.xp_points,
    is_pro: Boolean(u.is_pro)
  });

  // POST /api/v1/auth/register
  router.add('POST', '/api/v1/auth/register', ({ body }) => {
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim();
    const password = String(body.password || '');
    const role = ['candidate', 'organizer', 'mentor'].includes(body.role) ? body.role : 'candidate';

    if (!email || !email.includes('@') || !name || password.length < 6) {
      return { status: 400, body: { error: 'Valid name, email, and 6+ character password required.' } };
    }
    const dup = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
    if (dup) {
      return { status: 409, body: { error: 'An account with this email already exists.' } };
    }

    const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'U';
    const res = db.prepare(`
      INSERT INTO users (email, name, password_hash, role, avatar_initials, college, degree, city, skills_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      email, name, hashPassword(password), role, initials,
      String(body.college || 'Indian Institute of Technology'),
      String(body.degree || 'B.Tech'),
      String(body.city || 'Bengaluru'),
      JSON.stringify(Array.isArray(body.skills) ? body.skills : ['JavaScript', 'SQL'])
    );

    const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(Number(res.lastInsertRowid));
    const token = signToken({ userId: user.id, role: user.role });
    return {
      status: 201,
      headers: { 'Set-Cookie': buildCookie(token) },
      body: { user: formatUser(user), token }
    };
  });

  // POST /api/v1/auth/login
  router.add('POST', '/api/v1/auth/login', ({ body }) => {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = db.prepare(`SELECT * FROM users WHERE email = ?`).get(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return { status: 401, body: { error: 'Invalid email or password.' } };
    }
    const token = signToken({ userId: user.id, role: user.role });
    return {
      headers: { 'Set-Cookie': buildCookie(token) },
      body: { user: formatUser(user), token }
    };
  });

  // POST /api/v1/auth/demo — Instant Educational Showcase Role Switcher
  router.add('POST', '/api/v1/auth/demo', ({ body }) => {
    const role = ['candidate', 'organizer', 'mentor'].includes(body.role) ? body.role : 'candidate';
    const emailMap = {
      candidate: 'candidate@unstop-edu.local',
      organizer: 'organizer@unstop-edu.local',
      mentor: 'mentor@unstop-edu.local'
    };
    const user = db.prepare(`SELECT * FROM users WHERE email = ?`).get(emailMap[role]);
    if (!user) return { status: 404, body: { error: 'Demo user not seeded.' } };
    const token = signToken({ userId: user.id, role: user.role });
    return {
      headers: { 'Set-Cookie': buildCookie(token) },
      body: { user: formatUser(user), token }
    };
  });

  // POST /api/v1/auth/logout
  router.add('POST', '/api/v1/auth/logout', () => {
    return {
      headers: { 'Set-Cookie': 'unstop_edu_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' },
      body: { ok: true }
    };
  });

  // GET /api/v1/auth/me
  router.add('GET', '/api/v1/auth/me', ({ user }) => {
    return { body: { user: user ? formatUser(user) : null } };
  });

  // PATCH /api/v1/auth/me
  router.add('PATCH', '/api/v1/auth/me', ({ body, user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required.' } };
    const name = body.name ? String(body.name).trim() : user.name;
    const college = body.college !== undefined ? String(body.college).trim() : user.college;
    const degree = body.degree !== undefined ? String(body.degree).trim() : user.degree;
    const city = body.city !== undefined ? String(body.city).trim() : user.city;
    const bio = body.bio !== undefined ? String(body.bio).trim() : user.bio;
    const skills = Array.isArray(body.skills) ? body.skills : user.skills;
    const isPro = body.is_pro !== undefined ? (body.is_pro ? 1 : 0) : (user.is_pro ? 1 : 0);

    db.prepare(`
      UPDATE users SET name = ?, college = ?, degree = ?, city = ?, bio = ?, skills_json = ?, is_pro = ?
      WHERE id = ?
    `).run(name, college, degree, city, bio, JSON.stringify(skills), isPro, user.id);

    const updated = db.prepare(`SELECT * FROM users WHERE id = ?`).get(user.id);
    return { body: { user: formatUser(updated) } };
  });
}

function createApiDispatcher({ db, cache, metrics, jobs }) {
  const router = new Router();
  registerAuthRoutes({ router, db });
  registerOpportunityRoutes({ router, db, cache, metrics });
  registerApplicationRoutes({ router, db, cache, metrics, jobs });
  registerPrepRoutes({ router, db, metrics });
  registerLearningRoutes({ router, db });
  registerBigDataRoutes({ router, db, cache, metrics, jobs });

  // Healthcheck
  router.add('GET', '/api/v1/health', () => ({
    body: {
      status: 'ok',
      node: process.version,
      uptimeSec: Math.floor(process.uptime())
    }
  }));

  async function readJsonBody(req) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let total = 0;
      req.on('data', (chunk) => {
        total += chunk.length;
        if (total > 1024 * 1024) {
          reject(new Error('Payload too large'));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => {
        if (!chunks.length) return resolve({});
        const raw = Buffer.concat(chunks).toString('utf8');
        try {
          resolve(JSON.parse(raw));
        } catch {
          reject(new Error('Invalid JSON body'));
        }
      });
      req.on('error', reject);
    });
  }

  return async function handleApiRequest(req, res, parsedUrl) {
    const t0 = performance.now();
    const pathname = parsedUrl.pathname;
    const method = req.method.toUpperCase();

    // SSE real-time telemetry stream
    if (method === 'GET' && pathname === '/api/v1/stream') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no'
      });
      res.write(`event: connected\ndata: ${JSON.stringify({ ts: new Date().toISOString(), status: 'streaming' })}\n\n`);
      metrics.addSseClient(res);

      const ticker = setInterval(() => {
        try {
          res.write(`event: telemetry_tick\ndata: ${JSON.stringify({
            cache: cache.snapshot(),
            telemetry: metrics.snapshot()
          })}\n\n`);
        } catch {
          clearInterval(ticker);
        }
      }, 3000);
      if (ticker.unref) ticker.unref();

      req.on('close', () => {
        clearInterval(ticker);
        metrics.removeSseClient(res);
      });
      return;
    }

    // Token-bucket rate limit check
    const clientIp = req.socket?.remoteAddress || 'local';
    const rl = metrics.checkRateLimit(clientIp, 240, 60000);
    if (!rl.allowed) {
      res.writeHead(429, {
        'Content-Type': 'application/json; charset=utf-8',
        'X-RateLimit-Limit': String(rl.limit),
        'X-RateLimit-Remaining': '0'
      });
      res.end(JSON.stringify({ error: 'Rate limit exceeded. Try again shortly.' }));
      return;
    }

    const matched = router.match(method, pathname);
    if (!matched) {
      const durationMs = performance.now() - t0;
      metrics.recordRequest({ method, path: pathname, status: 404, durationMs });
      res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: `API endpoint not found: ${method} ${pathname}` }));
      return;
    }

    try {
      const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await readJsonBody(req) : {};
      const user = extractAuthUser(req, db);
      const out = await matched.handler({
        req,
        res,
        params: matched.params,
        query: parsedUrl.searchParams,
        body,
        user
      });

      const status = out.status || 200;
      const durationMs = performance.now() - t0;
      const cacheStatus = (out.headers && out.headers['X-Cache']) || 'BYPASS';
      metrics.recordRequest({ method, path: pathname, status, durationMs, cacheStatus });

      const headers = {
        'Content-Type': 'application/json; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'X-RateLimit-Limit': String(rl.limit),
        'X-RateLimit-Remaining': String(rl.remaining),
        'X-Response-Time-Ms': String(Number(durationMs.toFixed(2))),
        ...(out.headers || {})
      };

      res.writeHead(status, headers);
      res.end(JSON.stringify(out.body !== undefined ? out.body : {}));
    } catch (err) {
      const status = /Invalid JSON|Payload too large/.test(err.message) ? 400 : 500;
      const durationMs = performance.now() - t0;
      metrics.recordRequest({ method, path: pathname, status, durationMs });
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: err.message || 'Internal Server Error' }));
    }
  };
}

module.exports = { createApiDispatcher };
