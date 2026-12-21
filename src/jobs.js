const { safeJsonParse } = require('./auth');

/**
 * Persistent SQLite Async Background Job Queue.
 * Demonstrates decoupled backend ingestion, ranking recomputation,
 * batch ATS scoring, and daily analytics rollups without blocking HTTP threads.
 */
class BackgroundJobRunner {
  constructor(db, cache, metrics, seedHelper) {
    this.db = db;
    this.cache = cache;
    this.metrics = metrics;
    this.seedHelper = seedHelper;
    this.isProcessing = false;
    this.timer = null;
  }

  start(pollIntervalMs = 800) {
    if (this.timer) return;
    this.timer = setInterval(() => {
      this.processNext().catch(() => {});
    }, pollIntervalMs);
    if (this.timer.unref) this.timer.unref();
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  enqueue(jobType, payload = {}) {
    const res = this.db.prepare(`
      INSERT INTO background_jobs (job_type, status, payload_json, progress_pct)
      VALUES (?, 'queued', ?, 0)
    `).run(jobType, JSON.stringify(payload));
    const jobId = Number(res.lastInsertRowid);
    const job = this.getJob(jobId);
    this.metrics.broadcast('job_update', job);
    // Trigger immediate async tick
    setImmediate(() => this.processNext().catch(() => {}));
    return job;
  }

  getJob(id) {
    const row = this.db.prepare(`SELECT * FROM background_jobs WHERE id = ?`).get(id);
    if (!row) return null;
    return {
      ...row,
      payload: safeJsonParse(row.payload_json, {}),
      result: row.result_json ? safeJsonParse(row.result_json, null) : null
    };
  }

  listJobs(limit = 20) {
    return this.db.prepare(`
      SELECT * FROM background_jobs ORDER BY id DESC LIMIT ?
    `).all(limit).map((row) => ({
      ...row,
      payload: safeJsonParse(row.payload_json, {}),
      result: row.result_json ? safeJsonParse(row.result_json, null) : null
    }));
  }

  async processNext() {
    if (this.isProcessing) return;
    const nextJob = this.db.prepare(`
      SELECT * FROM background_jobs WHERE status = 'queued' ORDER BY id ASC LIMIT 1
    `).get();
    if (!nextJob) return;

    this.isProcessing = true;
    const t0 = performance.now();
    try {
      this.db.prepare(`UPDATE background_jobs SET status = 'running', progress_pct = 15 WHERE id = ?`).run(nextJob.id);
      this.metrics.broadcast('job_update', this.getJob(nextJob.id));

      const payload = safeJsonParse(nextJob.payload_json, {});
      let result = {};

      if (nextJob.job_type === 'BULK_OPPORTUNITY_INGEST') {
        const count = Math.min(Math.max(Number(payload.count || 2500), 100), 20000);
        result = this.seedHelper.ingestSyntheticBatch(this.db, count, (pct) => {
          this.db.prepare(`UPDATE background_jobs SET progress_pct = ? WHERE id = ?`).run(pct, nextJob.id);
          this.metrics.broadcast('job_update', this.getJob(nextJob.id));
        });
        this.cache.invalidatePrefix('opp:');
        this.cache.invalidatePrefix('bigdata:');
      } else if (nextJob.job_type === 'ANALYTICS_ROLLUP') {
        result = this.runAnalyticsRollup();
        this.cache.invalidatePrefix('bigdata:');
      } else if (nextJob.job_type === 'RECOMPUTE_RANKINGS') {
        result = this.recomputePopularityRankings();
        this.cache.invalidatePrefix('opp:');
      } else if (nextJob.job_type === 'BATCH_ATS_SCORING') {
        result = this.runBatchAtsScoring(Number(payload.opportunityId));
      } else {
        result = { message: `Completed unknown job type ${nextJob.job_type}` };
      }

      const elapsedMs = Number((performance.now() - t0).toFixed(2));
      result.elapsedMs = elapsedMs;

      this.db.prepare(`
        UPDATE background_jobs
        SET status = 'completed', progress_pct = 100, result_json = ?, completed_at = datetime('now')
        WHERE id = ?
      `).run(JSON.stringify(result), nextJob.id);

      this.metrics.broadcast('job_update', this.getJob(nextJob.id));
    } catch (err) {
      this.db.prepare(`
        UPDATE background_jobs
        SET status = 'failed', error_text = ?, completed_at = datetime('now')
        WHERE id = ?
      `).run(String(err && err.message ? err.message : err), nextJob.id);
      this.metrics.broadcast('job_update', this.getJob(nextJob.id));
    } finally {
      this.isProcessing = false;
    }
  }

  runAnalyticsRollup() {
    this.db.exec('BEGIN');
    try {
      this.db.exec(`
        DELETE FROM daily_aggregates;
        INSERT INTO daily_aggregates (metric_date, category, domain, opportunities_count, applications_count, views_count, avg_stipend)
        SELECT
          date(created_at) AS metric_date,
          category,
          domain,
          COUNT(*) AS opportunities_count,
          SUM(applicants_count) AS applications_count,
          SUM(views_count) AS views_count,
          COALESCE(ROUND(AVG(CASE WHEN stipend_max > 0 THEN stipend_max ELSE NULL END), 0), 0) AS avg_stipend
        FROM opportunities
        GROUP BY date(created_at), category, domain;
      `);
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
    const row = this.db.prepare(`SELECT COUNT(*) AS rollupRows FROM daily_aggregates`).get();
    return { rollupRows: row.rollupRows };
  }

  recomputePopularityRankings() {
    const info = this.db.prepare(`
      UPDATE opportunities
      SET popularity_score = ROUND((applicants_count * 2.4) + (views_count * 0.15) + (is_featured * 500), 2)
    `).run();
    return { updatedRows: info.changes };
  }

  runBatchAtsScoring(opportunityId) {
    if (!opportunityId) return { updatedRows: 0 };
    const info = this.db.prepare(`
      UPDATE applications
      SET score = ROUND(55 + ((id * 37) % 45) + (CASE WHEN length(resume_note) > 20 THEN 5 ELSE 0 END), 1),
          updated_at = datetime('now')
      WHERE opportunity_id = ?
    `).run(opportunityId);
    return { opportunityId, scoredApplicants: info.changes };
  }
}

module.exports = { BackgroundJobRunner };
