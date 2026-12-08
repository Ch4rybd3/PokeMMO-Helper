// Small client for the PokeMMO Helper server API (same origin, session cookie).
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = 'GET', body, raw } = {}) {
  const opts = { method, credentials: 'same-origin', headers: {} };
  if (raw !== undefined) {
    opts.body = raw;
    opts.headers['content-type'] = 'application/zip';
  } else if (body !== undefined) {
    opts.body = JSON.stringify(body);
    opts.headers['content-type'] = 'application/json';
  }
  let r;
  try {
    r = await fetch(`api/${path.replace(/^\//, '')}`, opts);
  } catch {
    throw new ApiError(0, 'Server unreachable');
  }
  const data = (r.headers.get('content-type') || '').includes('json') ? await r.json() : null;
  if (!r.ok) throw new ApiError(r.status, data?.error || `HTTP ${r.status}`);
  return data;
}
