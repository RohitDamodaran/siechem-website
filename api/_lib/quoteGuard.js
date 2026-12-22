// Request-guard helpers for the public quote form (api/quote.js).
// Dependency-free so the rules can be unit-tested with node:test.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FIELD_LIMITS = {
  name: 200,
  phone: 60,
  company: 200,
  email: 254,
  part_number: 200,
  cable_type: 200,
  quantity: 100,
  delivery: 200,
  message: 5000,
  subject: 300,
  cable_spec: 200000,
};

// Every field below comes straight from the public POST body and gets
// interpolated into HTML emails sent to Siechem's real sales inbox (and back
// to the submitter). Unescaped, an attacker could inject arbitrary HTML/links
// into a notification that looks like a legitimate internal email.
function esc(t) {
  return String(t == null ? '' : t)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Keeps only known fields, trims strings and clips them to sane maximums.
function cleanQuoteBody(body) {
  const raw = body && typeof body === 'object' ? body : {};
  const out = {};
  for (const [key, limit] of Object.entries(FIELD_LIMITS)) {
    let v = raw[key];
    if (v == null) continue;
    if (typeof v !== 'string') {
      v = key === 'cable_spec' && typeof v === 'object' ? JSON.stringify(v) : String(v);
    }
    v = v.trim();
    if (v.length > limit) v = v.slice(0, limit);
    out[key] = v;
  }
  return out;
}

// Returns an error message when the submission is invalid, otherwise null.
function validateQuote(quote) {
  if (!quote.name) return 'Name is required';
  if (!quote.email || quote.email.length > 254 || !EMAIL_RE.test(quote.email)) {
    return 'A valid email address is required';
  }
  return null;
}

// Best-effort in-memory rate limit (per serverless instance): at most `limit`
// submissions per IP within `windowMs`, to curb burst abuse of the mail form.
function createRateLimiter({ limit = 5, windowMs = 10 * 60 * 1000 } = {}) {
  const hits = new Map();

  function check(ip, now = Date.now()) {
    const key = ip || 'unknown';
    const cutoff = now - windowMs;
    const recent = (hits.get(key) || []).filter(t => t > cutoff);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) {
      for (const [k, v] of hits) {
        if (!v.length || v.every(t => t <= cutoff)) hits.delete(k);
      }
    }
    return true;
  }

  function reset() {
    hits.clear();
  }

  return { check, reset };
}

module.exports = { esc, cleanQuoteBody, validateQuote, createRateLimiter, EMAIL_RE, FIELD_LIMITS };
