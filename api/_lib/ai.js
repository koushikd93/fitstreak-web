// api/_lib/ai.js — FitStreak AI router (web 1.5.0, Dec 2026)
//
// One place that talks to AI providers. Every AI endpoint calls aiChat(). If a provider is not set up,
// is rate-limited, fails or returns broken JSON, the router quietly tries the next one.
//
// Order (change with env AI_ORDER, e.g. "zai,gateway,openai"). Free first:
//   1. zai     — Z.ai free GLM Flash models (ZAI_API_KEY). Free, does not train on API data, 1 request at a time.
//                Text: glm-4.7-flash (thinking off); vision: glm-4.6v-flash. On a 400 or empty reply we retry
//                with the next model/option set in its list (glm-4.5-flash with room for its reasoning).
//   2. gateway — Vercel AI Gateway ($5 free credits per 30 days, but Vercel only serves them once a payment card
//                is on the account). Works with no key on Vercel (OIDC) or with AI_GATEWAY_API_KEY. We ask the
//                Gateway to use only providers that do not train on prompts (disallowPromptTraining).
//   3. gemini  — Google AI Studio key (GEMINI_API_KEY) on the FREE tier. Google may use free-tier data to
//                improve its products, so this provider is ONLY used for tasks marked privacy:"anonymous"
//                (no name, no photos, no chat text, no coach memory — e.g. "1 plate dal chawal").
//   4. openai  — existing paid key (OPENAI_API_KEY), last resort.
// NVIDIA's API catalog trial is for testing only (not production), so it is intentionally not used.
//
// Files in /api whose names start with "_" are not deployed as endpoints by Vercel.

// Gateway is left out by default: Vercel only serves its free credit once a payment card is on the account
// (403 customer_verification_required). Add it back with AI_ORDER=zai,gateway,gemini,openai after adding a card.
const DEFAULT_ORDER = ['zai', 'gemini', 'openai'];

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

    // Variants (model + options) to try when the provider says 400. Others providers have one variant.
    let variants = p.variants ? p.variants(vision) : [{ model: p.model(vision), extra: p.extra(json) }];
    const start = Math.min(goodVariant.get(name + (vision ? ':v' : '')) || 0, variants.length - 1);
    variants = variants.slice(start).concat(variants.slice(0, start));

    for (let vi = 0; vi < variants.length; vi++) {
      const { model, extra, extraTokens = 0 } = variants[vi];
      const body = { model, messages, max_tokens: maxTokens + extraTokens, temperature, ...extra };
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      let outcome = 'next-provider';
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
          if (r.status === 429) { if (vi === variants.length - 1) coolDown(name, p.cooldown429 || 60_000); }
          else if (r.status === 401 || r.status === 403) coolDown(name, 10 * 60_000);
          else if (r.status >= 500) coolDown(name, 30_000);
          tried.push(`${name}:${r.status}`);
          // Log only the provider's own error code/message (never the user's data) so failures can be diagnosed.
          try {
            const eb = await r.json();
            const e = (eb && (eb.error || eb)) || {};
            const msg = String(e.message || e.msg || '').replace(/\s+/g, ' ').slice(0, 160);
            console.warn(`[ai] ${name} ${r.status} model=${model} code=${e.code || e.type || '-'} msg=${msg || '-'}`);
          } catch (_) { console.warn(`[ai] ${name} ${r.status} model=${model} (no error body)`); }
          // 400 = this model rejects an option; 429 from Z.ai is often one free model being overloaded (code 1305),
          // so try the next free model before giving up on the provider.
          if ((r.status === 400 || r.status === 429) && vi < variants.length - 1) outcome = 'next-variant';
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
              console.log(`[ai] ok provider=${name} model=${model} tried=${tried.join('|') || '-'}`);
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
