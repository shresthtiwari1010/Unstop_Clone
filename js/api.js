export const state = {
  user: null,
  notifications: [],
  unreadCount: 0,
  latestTelemetry: null,
  sseListeners: new Set()
};

export function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('show'), 2800);
}

export async function apiFetch(url, options = {}) {
  const opts = {
    method: options.method || 'GET',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    },
    credentials: 'same-origin'
  };
  if (options.body) {
    opts.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
  }

  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return {
    data,
    status: res.status,
    queryTimeMs: res.headers.get('X-Query-Time-Ms') || res.headers.get('X-Response-Time-Ms'),
    cacheStatus: res.headers.get('X-Cache') || 'BYPASS'
  };
}

export function daysRemainingLabel(deadlineAt) {
  if (!deadlineAt) return 'Rolling';
  const diff = Math.ceil((new Date(deadlineAt).getTime() - Date.now()) / 86400000);
  if (diff <= 0) return 'Closing today';
  if (diff === 1) return '1 day left';
  return `${diff} days left`;
}

export function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-IN');
}

export function onSseEvent(fn) {
  state.sseListeners.add(fn);
  return () => state.sseListeners.delete(fn);
}

export function connectSseStream() {
  if (typeof EventSource === 'undefined') return;
  const es = new EventSource('/api/v1/stream');
  const labelEl = document.getElementById('sseStatusLabel');

  es.addEventListener('connected', () => {
    if (labelEl) labelEl.title = 'Live SSE Connected';
  });

  es.addEventListener('telemetry_tick', (ev) => {
    try {
      const parsed = JSON.parse(ev.data);
      state.latestTelemetry = parsed;
      if (labelEl && parsed.telemetry) {
        labelEl.title = `Live SSE · ${parsed.telemetry.latency.p95Ms}ms P95`;
      }
      for (const fn of state.sseListeners) fn('telemetry_tick', parsed);
    } catch {}
  });

  for (const evtName of ['opportunity_created', 'application_submitted', 'job_update', 'code_accepted']) {
    es.addEventListener(evtName, (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        for (const fn of state.sseListeners) fn(evtName, parsed);
      } catch {}
    });
  }

  es.onerror = () => {
    if (labelEl) labelEl.title = 'SSE Reconnecting';
  };
}
