// api/ai-coach.js — AI coach chat (web 1.5.0: AI router + personal context + coach memory)
// The app sends the user's 7-day summary and coach memory, so answers are about THEIR week.
// The reply can include up to 2 short "remember" facts the user just shared (e.g. "trains in the morning");
// the app shows them in "What your coach knows", where the user can delete them.
import { aiChat, cors, clientKey, limited, extractJson, aiErrorResponse } from './_lib/ai.js';

let day = new Date().toDateString();
let dayCount = 0;
const clampStr = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const num = (v, lo, hi, d = 0) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

function snapshotText(s) {
  if (!s || typeof s !== 'object') return '';
  const p = s.profile || {};
  const days = Array.isArray(s.days) ? s.days.slice(-7) : [];
  const out = [
    `Goal: ${clampStr(p.goal || 'general fitness', 40)}, level: ${clampStr(p.level || 'beginner', 20)}, sport: ${clampStr(p.sport || 'none', 20)}, age band: ${clampStr(p.ageBand || 'unknown', 10)}`,
    `Streak ${num(s.streak, 0, 9999)} days (best ${num(s.longestStreak, 0, 9999)}), ${num(s.workoutsCompleted, 0, 99999)} workouts all time`,
    `Today: workout ${s.today && s.today.workoutDone ? 'done' : 'not yet'}, ${num(s.today && s.today.steps, 0, 200000)} steps, slept ${num(s.today && s.today.sleep, 0, 24)} h, ate ${num(s.today && s.today.kcal, 0, 20000)} kcal logged`,
  ];
  if (days.length) out.push('Last 7 days: ' + days.map((d) => `${clampStr(d.d, 3)} ${num(d.w, 0, 9)}w/${num(d.s, 0, 200000)} steps/sleep ${num(d.sl, 0, 24)}h`).join(', '));
  if (Array.isArray(s.effort) && s.effort.length) out.push('Recent workouts felt: ' + s.effort.slice(0, 5).map((e) => clampStr(e, 6)).join(', '));
  if (s.mission) out.push(`Today's planned workout: ${clampStr(s.mission.name, 40)} (${num(s.mission.duration, 0, 120)} min)`);
  if (s.challenge && s.challenge.text) out.push(`Weekly challenge: ${clampStr(s.challenge.text, 100)} (${clampStr(s.challenge.progress, 60)})`);
  const mem = (Array.isArray(s.memory) ? s.memory : []).map((x) => clampStr(x, 90)).filter(Boolean).slice(0, 12);
  if (mem.length) out.push('What the user told you before:\n- ' + mem.join('\n- '));
  return out.join('\n');
}

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const body = req.body || {};
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > 600) return res.status(400).json({ error: 'Invalid message' });

  const today = new Date().toDateString();
  if (today !== day) { day = today; dayCount = 0; }
  if (dayCount >= 2000) return res.status(429).json({ error: 'Coach is resting for today. Try tomorrow.' });
  const key = clientKey(req, body);
  if (limited(`chat:h:${key}`, 25, 3600_000)) return res.status(429).json({ error: 'Lots of questions! Take a short break and try again in an hour.' });
  if (limited(`chat:d:${key}`, 60, 24 * 3600_000)) return res.status(429).json({ error: "That's today's coaching done. See you tomorrow!" });
  dayCount++;

  const lang = body.snapshot && body.snapshot.lang === 'hi' ? 'hi' : 'en';
  // Old app versions send a plain "context" string instead of a snapshot.
  const ctx = body.snapshot ? snapshotText(body.snapshot) : clampStr(body.context, 600);

  const system = `You are FitCoach, the personal fitness coach inside FitStreak (users in India, 18–35).
USER DATA:
${ctx || 'No data yet.'}

HOW TO ANSWER:
- 2–5 short sentences, like a friend who is a great coach texting back. At most 1 emoji.
- Use their real numbers and what they told you before, so it feels personal.
- Always encouraging. Never shame, guilt or scare. A quiet day is a fresh start.
- Give one clear next step they can do today.
- Indian context when natural (dal, roti, paneer, chai, cricket).
- No medical advice, diagnosis or medicines. For pain, injury or a health condition: suggest gentle options and seeing a doctor.
- Reply in the language the user writes in (English, Hindi or Hinglish). Default: ${lang === 'hi' ? 'Hinglish' : 'English'}.
- If the user just shared a lasting fact about themselves that would help coaching (schedule, preferences, equipment, sport, an injury to work around), add it to "remember" as a short note, max 2 items, max 12 words each. Otherwise leave "remember" empty. Never store anything they ask you not to.
Return ONLY JSON: {"reply":"your message","remember":["..."]}`;

  const history = (Array.isArray(body.history) ? body.history : []).slice(-8)
    .map((h) => ({ role: h && h.role === 'user' ? 'user' : 'assistant', content: clampStr(h && h.content, 600) }))
    .filter((h) => h.content);
  // The last history item is usually the same message — avoid sending it twice.
  if (history.length && history[history.length - 1].role === 'user' && history[history.length - 1].content === clampStr(message, 600)) history.pop();

  try {
    const out = await aiChat(req, {
      json: true, privacy: 'personal', maxTokens: 320, temperature: 0.7,
      messages: [{ role: 'system', content: system }, ...history, { role: 'user', content: message }],
    });
    const d = out.data || extractJson(out.text) || {};
    const reply = clampStr(d.reply || out.text, 900) || "I'm here for you! What would you like to work on today?";
    const remember = (Array.isArray(d.remember) ? d.remember : []).map((x) => clampStr(x, 90)).filter(Boolean).slice(0, 2);
    return res.status(200).json({ reply, remember });
  } catch (e) {
    return aiErrorResponse(res, e);
  }
}
