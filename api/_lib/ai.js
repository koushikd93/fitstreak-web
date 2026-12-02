// api/_lib/ai.js — FitStreak AI router (web 1.5.0, Dec 2026)
//
// One place that talks to AI providers. Every AI endpoint calls aiChat(). If a provider is not set up,
// is rate-limited, fails or returns broken JSON, the router quietly tries the next one.
//
// Order (change with env AI_ORDER, e.g. "zai,gateway,openai"):
//   1. gateway — Vercel AI Gateway. Every Vercel team gets $5 of free credits per month. Works with no key
//                on Vercel (OIDC) or with AI_GATEWAY_API_KEY. We ask the Gateway to use only providers
//                that do not train on prompts (disallowPromptTraining).
//   2. zai     — Z.ai free GLM Flash models (ZAI_API_KEY). Free, does not train on API data, 1 request at a time.
//   3. gemini  — Google AI Studio key (GEMINI_API_KEY) on the FREE tier. Google may use free-tier data to
//                improve its products, so this provider is ONLY used for tasks marked privacy:"anonymous"
//                (no name, no photos, no chat text, no coach memory — e.g. "1 plate dal chawal").
//   4. openai  — existing paid key (OPENAI_API_KEY), last resort.
// NVIDIA's API catalog trial is for testing only (not production), so it is intentionally not used.
//
// Files in /api whose names start with "_" are not deployed as endpoints by Vercel.

const DEFAULT_ORDER = ['gateway', 'zai', 'gemini', 'openai'];

const PROVIDERS = {
  gateway: {
    url: 'https://ai-gateway.vercel.sh/v1/chat/completions',
    token: (req) => process.env.AI_GATEWAY_API_KEY || (req && req.headers && req.headers['x-vercel-oidc-token']) || process.env.VERCEL_OIDC_TOKEN || '',
    model: (vision) => (vision ? process.env.AI_GATEWAY_VISION_MODEL : process.env.AI_GATEWAY_MODEL) || 'google/gemini-2.5-flash-lite',
    extra: (json) => ({
      providerOptions: { gateway: { disallowPromptTraining: true } },
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }),
  },
  zai: {
    url: 'https://api.z.ai/api/paas/v4/chat/completions',
    token: () => process.env.ZAI_API_KEY || '',
    model: (vision) => (vision ? process.env.ZAI_VISION_MODEL || 'glm-4.6v-flash' : process.env.ZAI_MODEL || 'glm-4.5-flash'),
    extra: () => ({ thinking: { type: 'disabled' } }),
  },
  gemini: {
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    token: () => process.env.GEMINI_API_KEY || '',
    model: () => process.env.GEMINI_MODEL || 'gemini-flash-lite-latest',
    extra: () => ({}),
    anonymousOnly: true,
  },
  openai: {
    url: 'https://api.openai.com/v1/chat/completions',
    token: () => process.env.OPENAI_API_KEY || '',
    model: () => process.env.OPENAI_MODEL || 'gpt-4o-mini',
    extra: (json) => (json ? { response_format: { type: 'json_object' } } : {}),
  },
};

// Providers that just failed are skipped for a while (per warm server instance).
const cooldownUntil = new Map();
function coolDown(name, ms) { cooldownUntil.set(name, Date.now() + ms); }
function isCooling(name) { return (cooldownUntil.get(name) || 0) > Date.now(); }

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
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((p) => (typeof p === 'string' ? p : p && p.text ? p.text : '')).join('');
  return '';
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
  const order = (process.env.AI_ORDER || DEFAULT_ORDER.join(','))
    .split(',').map((s) => s.trim().toLowerCase()).filter((n) => PROVIDERS[n]);
  const tried = [];

  for (const name of order) {
    const p = PROVIDERS[name];
    if (p.anonymousOnly && privacy !== 'anonymous') continue;
    const token = p.token(req);
    if (!token) { tried.push(name + ':not-set'); continue; }
    if (isCooling(name)) { tried.push(name + ':cooling'); continue; }

    const model = p.model(vision);
    const body = { model, messages, max_tokens: maxTokens, temperature, ...p.extra(json) };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetch(p.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!r.ok) {
        // 429 = limit reached, 401/403 = key or free-tier model not allowed, 5xx = provider trouble
        if (r.status === 429) coolDown(name, 60_000);
        else if (r.status === 401 || r.status === 403) coolDown(name, 10 * 60_000);
        else if (r.status >= 500) coolDown(name, 30_000);
        tried.push(`${name}:${r.status}`);
        continue;
      }
      const d = await r.json();
      const text = contentToText(d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content).trim();
      if (!text) { tried.push(name + ':empty'); continue; }
      let data = null;
      if (json) {
        data = extractJson(text);
        if (!data || typeof data !== 'object') { tried.push(name + ':bad-json'); continue; }
      }
      console.log(`[ai] ok provider=${name} model=${model} tried=${tried.join('|') || '-'}`);
      return { text, data, provider: name, model };
    } catch (e) {
      clearTimeout(timer);
      coolDown(name, 30_000);
      tried.push(`${name}:${e && e.name === 'AbortError' ? 'timeout' : 'error'}`);
    }
  }
  console.warn(`[ai] all providers failed: ${tried.join('|')}`);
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
