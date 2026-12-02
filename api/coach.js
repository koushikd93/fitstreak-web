// api/coach.js — Personal AI coach (web 1.5.0)
// action "note"   → today's coach note (headline, message, 2-minute habit, focus, easier/same/harder tweak)
// action "weekly" → weekly review + a personal challenge for next week
// The app sends a small summary ("snapshot") of the user's last 7 days. No name, no photos.
// Coach memory (things the user chose to tell the coach) is included only if the user has some;
// then the request is treated as personal and never goes to the free Gemini tier.
import { aiChat, cors, clientKey, limited, aiErrorResponse } from './_lib/ai.js';

let day = new Date().toDateString();
let dayCount = 0;

const clampStr = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const num = (v, lo, hi, d = 0) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const pick = (v, list, d) => (list.includes(v) ? v : d);

function snapshotText(s) {
  const p = s.profile || {};
  const days = Array.isArray(s.days) ? s.days.slice(-7) : [];
  const lines = [];
  lines.push(`Goal: ${clampStr(p.goal || 'general fitness', 40)} | Level: ${clampStr(p.level || 'beginner', 20)} | Favourite sport: ${clampStr(p.sport || 'none', 20)} | Age band: ${clampStr(p.ageBand || 'unknown', 10)}`);
  lines.push(`Streak: ${num(s.streak, 0, 9999)} days (best ${num(s.longestStreak, 0, 9999)}) | Workouts all time: ${num(s.workoutsCompleted, 0, 99999)} | Level ${num(s.lvl, 1, 999, 1)}`);
  lines.push(`Today (${clampStr(s.weekday, 10)}, local time ${clampStr(s.localTime, 5)}): workout done: ${s.today && s.today.workoutDone ? 'yes' : 'not yet'}, steps ${num(s.today && s.today.steps, 0, 200000)}, sleep last night ${num(s.today && s.today.sleep, 0, 24)} h, food logged ${num(s.today && s.today.kcal, 0, 20000)} kcal`);
  if (days.length) {
    lines.push('Last 7 days (oldest → today): ' + days.map((d) => `${clampStr(d.d, 3)}: ${num(d.w, 0, 9)} workout(s) ${num(d.m, 0, 600)} min, ${num(d.s, 0, 200000)} steps, run ${num(d.r, 0, 200)} km, sleep ${num(d.sl, 0, 24)} h`).join('; '));
  }
  if (Array.isArray(s.effort) && s.effort.length) lines.push(`How recent workouts felt (newest first): ${s.effort.slice(0, 5).map((e) => clampStr(e, 6)).join(', ')}`);
  if (s.mission) lines.push(`Today's planned workout: ${clampStr(s.mission.name, 40)} (${num(s.mission.duration, 0, 120)} min, ${clampStr(s.mission.difficulty, 14)})`);
  if (s.challenge && s.challenge.text) lines.push(`This week's accepted challenge: ${clampStr(s.challenge.text, 100)} — progress: ${clampStr(s.challenge.progress, 60)}`);
  if (s.bestWeek) lines.push(`Best week so far: ${num(s.bestWeek, 0, 50)} workouts`);
  return lines.join('\n');
}

function memoryText(mem) {
  const m = (Array.isArray(mem) ? mem : []).map((x) => clampStr(x, 90)).filter(Boolean).slice(0, 12);
  return m.length ? 'What the user told their coach (use it, never repeat it back word for word):\n- ' + m.join('\n- ') : '';
}

const RULES = (lang) => `You are FitCoach, the personal coach inside FitStreak, a fitness app for people in India aged 18–35.
TONE RULES (very important):
- Always warm, specific and motivating. Celebrate any effort, even small.
- Never shame, guilt or scare. Never use words like "missed", "failed", "lazy", "broke your streak", "last chance".
- If the data shows a quiet day or week, frame it as a fresh start.
- If sleep was under 6 hours, suggest a lighter session or a walk instead of intense training.
- No medical advice, diagnosis or medication. If the user mentioned pain or a health condition, suggest gentle options and seeing a doctor if it continues.
- Use Indian context when natural (dal, roti, chai, cricket, monsoon walks, office commute).
- Talk to the user as "you". Do not use their name.
- Language: ${lang === 'hi' ? 'Hinglish (Hindi written in Roman/English letters, mixed naturally with English), friendly and respectful (use "aap").' : 'simple English.'}`;

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const body = req.body || {};
  const action = body.action;
  const s = body.snapshot && typeof body.snapshot === 'object' ? body.snapshot : null;
  if (!['note', 'weekly'].includes(action) || !s) return res.status(400).json({ error: 'Invalid request' });

  const today = new Date().toDateString();
  if (today !== day) { day = today; dayCount = 0; }
  if (dayCount >= 3000) return res.status(429).json({ error: 'Coach is resting for today. Try tomorrow.' });
  if (limited(`coach:${action}:${clientKey(req, body)}`, 4, 24 * 3600_000)) return res.status(429).json({ error: 'You already got this today.' });
  dayCount++;

  const lang = s.lang === 'hi' ? 'hi' : 'en';
  const memory = memoryText(s.memory);
  // Always 'personal': the snapshot can include step counts read from Health Connect, which must never go to a
  // provider that may train on it (Health Connect Limited Use). So the Gemini free key is never used here.
  const privacy = 'personal';
  const data = snapshotText(s) + (memory ? '\n' + memory : '');

  try {
    if (action === 'note') {
      const out = await aiChat(req, {
        json: true, privacy, maxTokens: 260, temperature: 0.8,
        messages: [
          { role: 'system', content: RULES(lang) },
          { role: 'user', content: `Write TODAY's coach note for this user.\n\n${data}\n\nReturn ONLY a JSON object:\n{"headline":"max 7 words","message":"max 40 words; mention 1-2 real numbers from the data; end with what to do today","micro":"one 2-minute habit for today, max 12 words","focus":"workout|walk|recovery|sleep|nutrition","tweak":"easier|same|harder (adjust today's workout from how recent ones felt and sleep)"}` },
        ],
      });
      const d = out.data || {};
      return res.status(200).json({
        note: {
          headline: clampStr(d.headline, 60),
          message: clampStr(d.message, 300),
          micro: clampStr(d.micro, 100),
          focus: pick(d.focus, ['workout', 'walk', 'recovery', 'sleep', 'nutrition'], 'workout'),
          tweak: pick(d.tweak, ['easier', 'same', 'harder'], 'same'),
        },
        source: 'ai',
      });
    }

    // weekly
    const out = await aiChat(req, {
      json: true, privacy, maxTokens: 520, temperature: 0.7,
      messages: [
        { role: 'system', content: RULES(lang) },
        { role: 'user', content: `Write this user's WEEKLY REVIEW and set ONE personal challenge for next week. The challenge must be achievable: at most 1 more workout than this week (minimum 2, maximum 6) and a step goal close to their recent average rounded to 500.\n\n${data}\n\nReturn ONLY a JSON object:\n{"title":"max 6 words","wins":["3 specific wins with real numbers, max 15 words each"],"pattern":"1 sentence about what works for them (best day/time/habit)","nextWeek":["3 small, specific actions, max 14 words each"],"challenge":{"text":"max 14 words","workouts":3,"stepsGoal":6000,"stepsDays":4}}` },
      ],
    });
    const d = out.data || {};
    const c = d.challenge || {};
    const arr = (a, n, len) => (Array.isArray(a) ? a : []).map((x) => clampStr(x, len)).filter(Boolean).slice(0, n);
    return res.status(200).json({
      review: {
        title: clampStr(d.title, 60),
        wins: arr(d.wins, 3, 120),
        pattern: clampStr(d.pattern, 200),
        nextWeek: arr(d.nextWeek, 3, 120),
        challenge: {
          text: clampStr(c.text, 120),
          workouts: Math.round(num(c.workouts, 2, 6, 3)),
          stepsGoal: Math.round(num(c.stepsGoal, 2000, 20000, 6000) / 500) * 500,
          stepsDays: Math.round(num(c.stepsDays, 0, 7, 4)),
        },
      },
      source: 'ai',
    });
  } catch (e) {
    return aiErrorResponse(res, e);
  }
}
