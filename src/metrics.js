/**
 * Real-time Request Telemetry, Latency Percentiles, Rate-Limiting & SSE Broadcaster.
 */
class MetricsEngine {
  constructor() {
    this.startedAt = Date.now();
    this.totalRequests = 0;
    this.apiRequests = 0;
    this.errorCount = 0;
    this.latenciesMs = [];
    this.recentLogs = [];
    this.sseClients = new Set();
    this.rateBuckets = new Map(); // key -> { tokens, lastRefill }
  }

  recordRequest({ method, path, status, durationMs, cacheStatus = 'BYPASS' }) {
    this.totalRequests++;
    if (path.startsWith('/api/')) {
      this.apiRequests++;
      this.latenciesMs.push(durationMs);
      if (this.latenciesMs.length > 500) this.latenciesMs.shift();
      if (status >= 400) this.errorCount++;

      const entry = {
        ts: new Date().toISOString(),
        method,
        path,
        status,
        durationMs: Number(durationMs.toFixed(2)),
        cacheStatus
      };
      this.recentLogs.unshift(entry);
      if (this.recentLogs.length > 60) this.recentLogs.pop();
    }
  }

  checkRateLimit(clientKey, limit = 180, windowMs = 60000) {
    const now = Date.now();
    let bucket = this.rateBuckets.get(clientKey);
    if (!bucket) {
      bucket = { tokens: limit, lastRefill: now };
      this.rateBuckets.set(clientKey, bucket);
    }
    const elapsed = now - bucket.lastRefill;
    if (elapsed > 0) {
      const refill = (elapsed / windowMs) * limit;
      bucket.tokens = Math.min(limit, bucket.tokens + refill);
      bucket.lastRefill = now;
    }
    if (bucket.tokens < 1) {
      return { allowed: false, remaining: 0, limit };
    }
    bucket.tokens -= 1;
    return { allowed: true, remaining: Math.floor(bucket.tokens), limit };
  }

  addSseClient(res) {
    this.sseClients.add(res);
  }

  removeSseClient(res) {
    this.sseClients.delete(res);
  }

  broadcast(event, data) {
    if (this.sseClients.size === 0) return;
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const res of this.sseClients) {
      try {
        res.write(payload);
      } catch {
        this.sseClients.delete(res);
      }
    }
  }

  snapshot() {
    const sorted = [...this.latenciesMs].sort((a, b) => a - b);
    const pct = (p) => {
      if (!sorted.length) return 0;
      const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
      return Number(sorted[idx].toFixed(2));
    };
    const avg = sorted.length
      ? Number((sorted.reduce((s, v) => s + v, 0) / sorted.length).toFixed(2))
      : 0;

    return {
      uptimeSec: Math.floor((Date.now() - this.startedAt) / 1000),
      totalRequests: this.totalRequests,
      apiRequests: this.apiRequests,
      errorCount: this.errorCount,
      activeSseClients: this.sseClients.size,
      latency: { avgMs: avg, p50Ms: pct(50), p95Ms: pct(95), p99Ms: pct(99) },
      recentLogs: this.recentLogs.slice(0, 20)
    };
  }
}

module.exports = { MetricsEngine };
