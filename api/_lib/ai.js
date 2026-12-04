// api/_lib/ai.js — FitStreak AI router (web 1.5.0, free-first providers updated in 1.6.1, Dec 2026)
//
// One place that talks to AI providers. Every AI endpoint calls aiChat(). If a provider is not set up,
// is rate-limited, fails or returns broken JSON, the router quietly tries the next one, and makes one more
// short attempt when the free providers were only busy.
//
// FREE providers, in this order (none of the first three trains on our requests):
//   1. groq       — GroqCloud free plan (GROQ_API_KEY, console.groq.com, no card). Text: openai/gpt-oss-120b,
//                   vision: qwen/qwen3.8-27b. About 30 requests/min and 1,000/day per model. Groq does not train
//                   on API data and does not keep it by default.
//   2. zai        — Z.ai free GLM Flash models (ZAI_API_KEY). Free, 1 request at a time, often busy.
//   3. cloudflare — Cloudflare Workers AI free 10,000 neurons/day (CF_ACCOUNT_ID + CF_API_TOKEN). Optional.
//   4. gemini     — Google AI Studio FREE key (GEMINI_API_KEY). Google may use free-tier data, so ONLY tasks marked
//                   privacy:"anonymous" (e.g. "1 plate dal chawal") go here.
// PAID (only when allowed): openai (OPENAI_API_KEY) and gateway (Vercel AI Gateway, needs a card on Vercel).
//   They are used only if AI_ALLOW_PAID=1 or if AI_ORDER names them.
// AI_ORDER (optional) = preferred order, e.g. "zai,groq". Spaces, quotes or an "AI_ORDER=" prefix are ignored,
// unknown names are skipped, and every free provider that is set up is still tried after the listed ones.
// NVIDIA's API catalog trial is for testing only (not production), so it is intentionally not used.
//
// Files in /api whose names start with "_" are not deployed as endpoints by Vercel.

const FREE_ORDER = ['groq', 'zai', 'cloudflare', 'gemini'];
const PAID = ['openai', 'gateway'];

const PROVIDERS = {
  groq: {
    url: () => 'https://api.groq.com/openai/v1/chat/completions',
    token: () => process.env.GROQ_API_KEY || '',
    model: (vision) => (vision ? process.env.GROQ_VISION_MODEL || 'qwen/qwen3.8-27b' : process.env.GROQ_MODEL || 'openai/gpt-oss-120b'),
    extra: () => ({}),
    // Each Groq model has its own free limits, so on a 429 we move to the next model. Reasoning models spend
    // tokens on thinking first, so they get extra room; the thinking itself is kept out of the answer.
    variants: (vision) => {
      const qwen = process.env.GROQ_VISION_MODEL || 'qwen/qwen3.8-27b';
      const list = vision
        ? [[qwen, { reasoning_format: 'hidden' }, 1200], [qwen, {}, 1500]]
        : [[process.env.GROQ_MODEL || 'openai/gpt-oss-120b', { reasoning_effort: 'low' }, 800],
          [qwen, { reasoning_format: 'hidden' }, 1200],
          ['openai/gpt-oss-20b', { reasoning_effort: 'low' }, 800]];
      return list.map(([model, extra, extraTokens]) => ({ model, extra, extraTokens }));
    },
    cooldown429: 10_000, // limits are per minute; come back soon
  },
  cloudflare: {
    url: () => `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT_ID || 'missing'}/ai/v1/chat/completions`,
    token: () => (process.env.CF_ACCOUNT_ID && process.env.CF_API_TOKEN) || '',
    model: (vision) => (vision ? process.env.CF_VISION_MODEL : process.env.CF_MODEL) || '@cf/qwen/qwen3.8-27b',
    extra: () => ({}),
    extraTokens: 1200,
  },
  gateway: {
    url: () => 'https://ai-gateway.vercel.sh/v1/chat/completions',
    token: (req) => process.env.AI_GATEWAY_API_KEY || (req && req.headers && req.headers['x-vercel-oidc-token']) || process.env.VERCEL_OIDC_TOKEN || '',
    model: (vision) => (vision ? process.env.AI_GATEWAY_VISION_MODEL : process.env.AI_GATEWAY_MODEL) || 'google/gemini-2.5-flash-lite',
    extra: (json) => ({
      providerOptions: { gateway: { disallowPromptTraining: true } },
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }),
  },
  zai: {
    url: () => 'https://api.z.ai/api/paas/v4/chat/completions',
    token: () => process.env.ZAI_API_KEY || '',
    model: (vision) => (vision ? process.env.ZAI_VISION_MODEL || 'glm-4.6v-flash' : process.env.ZAI_MODEL || 'glm-4.7-flash'),
    extra: () => ({ thinking: { type: 'disabled' } }),
    // Tried in order when Z.ai answers 400 or an empty reply. All of these models are free on Z.ai.
    // The `thinking` switch only exists on GLM-4.6 and newer (on GLM-4.5 it is "Invalid API parameter", code 1210).
    // A thinking model writes its reasoning first, so the no-switch fallback gets extra tokens for that.
    variants: (vision) => {
      const off = { thinking: { type: 'disabled' } };
      const list = vision
        ? [[process.env.ZAI_VISION_MODEL || 'glm-4.6v-flash', off, 0], ['glm-4.6v-flash', {}, 1500]]
        : [[process.env.ZAI_MODEL || 'glm-4.7-flash', off, 0], ['glm-4.5-flash', {}, 1500]];
      const seen = new Set();
      return list.filter(([m, x]) => { const k = m + JSON.stringify(x); if (seen.has(k)) return false; seen.add(k); return true; })
        .map(([model, extra, extraTokens]) => ({ model, extra, extraTokens }));
    },
    cooldown429: 5_000, // free tier allows 1 request at a time; a 429 is usually just a busy moment
  },
  gemini: {
    url: () => 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    token: () => process.env.GEMINI_API_KEY || '',
    model: () => process.env.GEMINI_MODEL || 'gemini-flash-lite-latest',
    extra: () => ({}),
    anonymousOnly: true,
  },
  openai: {
    url: () => 'https://api.openai.com/v1/chat/completions',
    token: () => process.env.OPENAI_API_KEY || '',
    model: () => process.env.OPENAI_MODEL || 'gpt-4o-mini',
    extra: (json) => (json ? { response_format: { type: 'json_object' } } : {}),
  },
};

// Providers that just failed are skipped for a while (per warm server instance).
const cooldownUntil = new Map();
function coolDown(name, ms) { cooldownUntil.set(name, Date.now() + ms); }
function isCooling(name) { return (cooldownUntil.get(name) || 0) > Date.now(); }
// Which model/option set last worked for a provider (per warm server instance), so we start there next time.
const goodVariant = new Map();

// Pull a JSON object out of a reply, even if the model wrapped it in ``` fences or added words around it.
export function extractJson(text) {
  if (!text || typeof text !== 'string') return null;
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  try { return JSON.parse(cleaned); } catch (e) { /* fall through */ }
  const a = cleaned.indexOf('{');
  const b = cleaned.lastIndexOf('}');
  if (a >= 0 && b > a) {
    try { return JSON.parse(cleaned.slice(a, b + 1)); } catch (e) { /* fall through */ }
  }
  return null;
}

function contentToText(content) {
  let t = '';
  if (typeof content === 'string') t = content;
  else if (Array.isArray(content)) t = content.map((p) => (typeof p === 'string' ? p : p && p.text ? p.text : '')).join('');
  // Some free reasoning models put their thinking inside <think>…</think>; keep only the answer.
  return t.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/^[\s\S]*<\/think>/i, '');
}

// Which providers to try, in order. Robust to typos in AI_ORDER: it can never switch every provider off.
export function providerOrder(env = process.env) {
  const raw = String(env.AI_ORDER || '').replace(/^\s*AI_ORDER\s*=/i, '');
  const listed = raw.split(/[\s,;|]+/).map((s) => s.replace(/["'`]/g, '').trim().toLowerCase()).filter((n) => PROVIDERS[n]);
  const allowPaid = /^(1|true|yes)$/i.test(String(env.AI_ALLOW_PAID || '').trim());
  const order = [];
  for (const n of [...listed, ...FREE_ORDER, ...(allowPaid ? PAID : [])]) if (!order.includes(n)) order.push(n);
  return order;
}

/**
 * Ask the AI. Returns { text, data, provider, model }.
 * @param {object} req      incoming request (used for the Vercel OIDC token)
 * @param {object} opts
 *   messages     OpenAI-style messages (content can include { type:'image_url', image_url:{ url:'data:...' } })
 *   json         true → we need a JSON object back (data is the parsed object)
 *   vision       true → the messages contain an image
 *   privacy      'personal' (default) or 'anonymous' (allows the free Gemini key)
 *   maxTokens, temperature, timeoutMs
 */
export async function aiChat(req, opts) {
  const { messages, json = false, vision = false, privacy = 'personal', maxTokens = 400, temperature = 0.6, timeoutMs = 20000 } = opts || {};
  const order = providerOrder();
  const tried = [];
  const t0 = Date.now();
  const BUDGET = 45_000; // stay well inside the function time limit

  // Pass 1 tries every provider. If they were only busy (429/413/timeout), pass 2 waits a moment and tries the
  // busy free ones once more — free tiers often clear within seconds.
  for (let pass = 1; pass <= 2; pass++) {
    if (pass === 2) {
      const busy = tried.some((x) => /:(429|413|timeout|empty|bad-json)$/.test(x));
      if (!busy || Date.now() - t0 > 20_000) break;
      await new Promise((r) => setTimeout(r, 2500));
      tried.push('retry');
    }
    for (const name of order) {
      const p = PROVIDERS[name];
      if (p.anonymousOnly && privacy !== 'anonymous') continue;
      const token = p.token(req);
      if (!token) { if (pass === 1) tried.push(name + ':not-set'); continue; }
      if (isCooling(name) && !(pass === 2 && (name === 'groq' || name === 'zai'))) { tried.push(name + ':cooling'); continue; }
      const left = BUDGET - (Date.now() - t0);
      if (left < 4000) break;

      // Variants (model + options) to try when the provider says 400/429. Other providers have one variant.
      let variants = p.variants ? p.variants(vision) : [{ model: p.model(vision), extra: p.extra(json), extraTokens: p.extraTokens || 0 }];
      const start = Math.min(goodVariant.get(name + (vision ? ':v' : '')) || 0, variants.length - 1);
      variants = variants.slice(start).concat(variants.slice(0, start));

      for (let vi = 0; vi < variants.length; vi++) {
        const { model, extra, extraTokens = 0 } = variants[vi];
        const body = { model, messages, max_tokens: maxTokens + extraTokens, temperature, ...extra };
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), Math.min(timeoutMs, Math.max(3000, BUDGET - (Date.now() - t0))));
        let outcome = 'next-provider';
        try {
          const r = await fetch(p.url(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(body),
            signal: ctrl.signal,
          });
          clearTimeout(timer);
          if (!r.ok) {
            // 429/413 = limit reached, 401/403 = key or model not allowed, 5xx = provider trouble
            const st = r.status === 413 ? 429 : r.status;
            if (st === 429) { if (vi === variants.length - 1) coolDown(name, p.cooldown429 || 60_000); }
            else if (st === 401 || st === 403) coolDown(name, 10 * 60_000);
            else if (st >= 500) coolDown(name, 30_000);
            tried.push(`${name}:${r.status}`);
            // Log only the provider's own error code/message (never the user's data) so failures can be diagnosed.
            try {
              const eb = await r.json();
              const e = (eb && (eb.error || (eb.errors && eb.errors[0]) || eb)) || {};
              const msg = String(e.message || e.msg || '').replace(/\s+/g, ' ').slice(0, 160);
              console.warn(`[ai] ${name} ${r.status} model=${model} code=${e.code || e.type || '-'} msg=${msg || '-'}`);
            } catch (_) { console.warn(`[ai] ${name} ${r.status} model=${model} (no error body)`); }
            // 400 = this model rejects an option; 404 = model not available; 429 = this free model is busy or at its
            // limit — try the provider's next model before giving up on it.
            if ((st === 400 || st === 404 || st === 429) && vi < variants.length - 1) outcome = 'next-variant';
          } else {
            const d = await r.json();
            const text = contentToText(d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content).trim();
            if (!text) { tried.push(name + ':empty'); if (vi < variants.length - 1) outcome = 'next-variant'; }
            else {
              let data = null;
              if (json) data = extractJson(text);
              if (json && (!data || typeof data !== 'object')) { tried.push(name + ':bad-json'); if (vi < variants.length - 1) outcome = 'next-variant'; }
              else {
                goodVariant.set(name + (vision ? ':v' : ''), (start + vi) % variants.length);
                console.log(`[ai] ok provider=${name} model=${model} ms=${Date.now() - t0} tried=${tried.join('|') || '-'}`);
                return { text, data, provider: name, model };
              }
            }
          }
        } catch (e) {
          clearTimeout(timer);
          coolDown(name, 30_000);
          tried.push(`${name}:${e && e.name === 'AbortError' ? 'timeout' : 'error'}`);
        }
        if (outcome !== 'next-variant') break;
      }
    }
  }
  console.warn(`[ai] all providers failed: ${tried.join('|') || 'none set up'} order=${order.join(',')} vision=${vision} privacy=${privacy}`);
  const err = new Error('AI is busy right now. Please try again in a minute.');
  err.code = 'AI_UNAVAILABLE';
  err.tried = tried;
  throw err;
}

// ── small helpers shared by the AI endpoints ──
export function cors(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.status(200).end(); return true; }
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return true; }
  return false;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function clientKey(req, body) {
  const id = body && typeof body.deviceId === 'string' && UUID_RE.test(body.deviceId) ? body.deviceId : '';
  const ip = String((req.headers && req.headers['x-forwarded-for']) || 'unknown').split(',')[0].trim();
  return id || ip;
}

// Best-effort limiter (memory of one warm instance). Global daily caps below protect the free credits.
const hits = new Map();
export function limited(key, max, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return false;
}

export function aiErrorResponse(res, e) {
  if (e && e.code === 'AI_UNAVAILABLE') return res.status(503).json({ error: e.message });
  console.error('AI endpoint error:', e && e.message);
  return res.status(500).json({ error: 'Something went wrong. Please try again.' });
}
