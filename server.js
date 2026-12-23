const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const { initDb, DEFAULT_DB_PATH } = require('./src/db');
const { seedDatabase, ingestSyntheticBatch } = require('./src/seed');
const { LRUCache } = require('./src/cache');
const { MetricsEngine } = require('./src/metrics');
const { BackgroundJobRunner } = require('./src/jobs');
const { createApiDispatcher } = require('./src/routes/api');

const ROOT_DIR = __dirname;
const JS_DIR = path.join(ROOT_DIR, 'js');
const ASSETS_DIR = path.join(ROOT_DIR, 'assets');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#1C4980"/><text x="32" y="42" text-anchor="middle" font-family="Arial,sans-serif" font-size="28" font-weight="800" fill="#FFFFFF">un</text></svg>`;

function resolveSafeStaticFile(pathname) {
  let reqPath = pathname === '/' ? '/index.html' : pathname;
  // Whitelist only root frontend assets, /js/*, and /assets/*
  const allowedRoot = new Set(['/index.html', '/styles.css', '/app.js']);
  if (allowedRoot.has(reqPath)) {
    return path.join(ROOT_DIR, reqPath.slice(1));
  }
  if (reqPath.startsWith('/js/')) {
    const candidate = path.resolve(ROOT_DIR, reqPath.slice(1));
    if (candidate.startsWith(JS_DIR + path.sep) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  if (reqPath.startsWith('/assets/')) {
    const candidate = path.resolve(ROOT_DIR, reqPath.slice(1));
    if (candidate.startsWith(ASSETS_DIR + path.sep) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function createAppServer(options = {}) {
  const {
    dbPath = DEFAULT_DB_PATH,
    seedScale = 'full',
    enableWorker = true
  } = options;

  const db = initDb(dbPath);
  const seedInfo = seedDatabase(db, { scale: seedScale });
  const cache = new LRUCache(600, 30000);
  const metrics = new MetricsEngine();
  const jobs = new BackgroundJobRunner(db, cache, metrics, { ingestSyntheticBatch });

  if (enableWorker) {
    jobs.start(800);
  }

  const dispatchApi = createApiDispatcher({ db, cache, metrics, jobs });

  const server = http.createServer((req, res) => {
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (parsedUrl.pathname.startsWith('/api/')) {
      dispatchApi(req, res, parsedUrl);
      return;
    }

    if (parsedUrl.pathname === '/favicon.ico') {
      res.writeHead(200, {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=86400'
      });
      res.end(FAVICON_SVG);
      return;
    }

    const staticFile = resolveSafeStaticFile(parsedUrl.pathname);
    if (staticFile && fs.existsSync(staticFile)) {
      const ext = path.extname(staticFile);
      const mime = MIME_TYPES[ext] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': mime,
        'Cache-Control': ext === '.jpg' || ext === '.png' || ext === '.webp' ? 'public, max-age=3600' : 'no-cache',
        'X-Content-Type-Options': 'nosniff'
      });
      fs.createReadStream(staticFile).pipe(res);
      return;
    }

    // SPA Fallback to index.html for clean frontend routes
    const indexPath = path.join(ROOT_DIR, 'index.html');
    if (req.method === 'GET' && !path.extname(parsedUrl.pathname) && fs.existsSync(indexPath)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(indexPath).pipe(res);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  });

  return { server, db, cache, metrics, jobs, seedInfo };
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const { server, seedInfo } = createAppServer({ seedScale: 'full', enableWorker: true });
  server.listen(port, '127.0.0.1', () => {
    console.log(`[Unstop Educational Clone] Listening on http://127.0.0.1:${port}`);
    console.log(`[Big-Data Engine] Seed summary:`, JSON.stringify(seedInfo));
  });
}

module.exports = { createAppServer };
