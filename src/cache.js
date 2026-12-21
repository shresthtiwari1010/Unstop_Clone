/**
 * In-memory LRU + TTL Cache with namespace invalidation and telemetry counters.
 * Simulates a Redis-like caching tier sitting in front of SQLite FTS5 big-data queries.
 */
class LRUCache {
  constructor(maxEntries = 500, defaultTtlMs = 30000) {
    this.maxEntries = maxEntries;
    this.defaultTtlMs = defaultTtlMs;
    this.store = new Map();
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      evictions: 0,
      invalidations: 0
    };
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) {
      this.stats.misses++;
      return null;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.stats.misses++;
      return null;
    }
    // Move to most-recently-used tail
    this.store.delete(key);
    this.store.set(key, entry);
    this.stats.hits++;
    return entry.value;
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
        this.stats.evictions++;
      }
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs
    });
    this.stats.sets++;
  }

  invalidatePrefix(prefix) {
    let removed = 0;
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
        removed++;
      }
    }
    this.stats.invalidations += removed;
    return removed;
  }

  clear() {
    const count = this.store.size;
    this.store.clear();
    this.stats.invalidations += count;
    return count;
  }

  snapshot() {
    const total = this.stats.hits + this.stats.misses;
    const hitRate = total > 0 ? Number(((this.stats.hits / total) * 100).toFixed(1)) : 0;
    return {
      entries: this.store.size,
      maxEntries: this.maxEntries,
      defaultTtlMs: this.defaultTtlMs,
      ...this.stats,
      hitRatePct: hitRate
    };
  }
}

module.exports = { LRUCache };
