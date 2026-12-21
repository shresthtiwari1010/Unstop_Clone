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

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function resolveSafeStaticFile(pathname) {
  let reqPath = pathname === '/' ? '/index.html' : pathname;
  // Whitelist only root frontend assets and /js/*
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

    const staticFile = resolveSafeStaticFile(parsedUrl.pathname);
    if (staticFile && fs.existsSync(staticFile)) {
      const ext = path.extname(staticFile);
      const mime = MIME_TYPES[ext] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': mime,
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
