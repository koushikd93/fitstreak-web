// Tests for src/smartNotify.js — run: node apitest/notify.test.mjs
import { buildPlan, allTemplates, BANNED, checkinTimes } from '../src/smartNotify.js';

let fails = 0, passes = 0;
const ok = (cond, msg) => { if (cond) passes++; else { fails++; console.log('FAIL:', msg); } };
const mins = (iso) => { const d = new Date(iso); return d.getHours() * 60 + d.getMinutes(); };
const dayOf = (iso) => new Date(iso).toDateString();
const perDay = (plan) => { const m = {}; for (const n of plan) m[dayOf(n.fireDate)] = (m[dayOf(n.fireDate)] || 0) + 1; return m; };
const at = (h, m = 0, dayOffset = 0) => { const d = new Date(2026, 11, 7 + dayOffset, h, m, 0, 0); return d; }; // Mon 7 Dec 2026

// 1. Tone: every template passes the banned-word test and has no unfilled {placeholders}
const T = allTemplates();
ok(T.length > 150, 'template count ' + T.length);
for (const t of T) {
  ok(!BANNED.test(t.text), `banned word in [${t.lang}/${t.cat}] ${t.text}`);
  ok(!/[{}]/.test(t.text), `placeholder left in [${t.lang}/${t.cat}] ${t.text}`);
}

const base = {
  name: 'Asha Kumari', streak: 5, longestStreak: 9, workoutsCompleted: 20, lastActiveDate: at(19, 0, -1).toISOString(),
  doneToday: false, workoutTimes: [], stepsToday: 3000, stepsGoal: 10000, sport: 'cricket', isPro: false, trialEndsAt: null,
  challenge: null, prefs: { time: null, lang: 'en', morning: true },
  summary: { steps: 3000, workouts: 0, kcal: 1200, sleep: 7, run: 0 },
};

// 2. Default user: max 2 a day, all inside 07:00–21:30, 6 of the next 7 days
for (const lang of ['en', 'hi']) for (const isPro of [false, true]) {
  const plan = buildPlan({ ...base, isPro, prefs: { ...base.prefs, lang }, goal: { wk: 2, wkT: 4, sw: 30000, swT: 70000, sd: 2 } }, at(8));
  const pd = perDay(plan);
  ok(Object.values(pd).every((c) => c <= 2), `default max 2/day (${lang}, pro=${isPro}) ${JSON.stringify(pd)}`);
  ok(plan.every((n) => mins(n.fireDate) >= 420 && mins(n.fireDate) <= 1290), `default quiet hours (${lang}, pro=${isPro})`);
  ok(plan.some((n) => n.kind === (isPro ? 'goal' : 'summary')), `has ${isPro ? 'goal' : 'daily'} summary (${lang})`);
  for (const n of plan) ok(!BANNED.test(n.title + ' ' + n.body), 'banned in plan: ' + n.title + ' ' + n.body);
}

// 3. Summary text today uses today's numbers (free) / weekly goal (Pro)
{
  const plan = buildPlan(base, at(8));
  const s = plan.find((n) => n.kind === 'summary' && dayOf(n.fireDate) === at(8).toDateString());
  ok(s && /3,000 steps/.test(s.body) && /1,200 kcal/.test(s.body), 'free summary numbers: ' + (s && s.body));
  ok(s && /10-minute/.test(s.body), 'summary carries the streak nudge when no workout yet: ' + (s && s.body));
  ok(!plan.some((n) => n.kind === 'keeper' || n.kind === 'walk'), 'keeper/walk merged into summary');
  const pro = buildPlan({ ...base, isPro: true, goal: { wk: 2, wkT: 4, sw: 30000, swT: 70000, sd: 2 } }, at(8));
  const g = pro.find((n) => n.kind === 'goal' && dayOf(n.fireDate) === at(8).toDateString());
  ok(g && /2\/4 workouts/.test(g.title) && /30,000 of 70,000/.test(g.body) && /2 more/.test(g.body), 'pro goal summary: ' + (g && g.title + ' | ' + g.body));
  const done = buildPlan({ ...base, isPro: true, goal: { wk: 4, wkT: 4, sw: 72000, swT: 70000, sd: 6 } }, at(8));
  ok(done.some((n) => n.kind === 'goal' && /reached/.test(n.body)), 'goal reached text');
}

// 4. Check-ins on: max 4 a day; only wake/bed may be outside quiet hours, at the user's own times
const ck = { ...base, checkins: { sleep: true, meals: true, wake: '06:15', bed: '23:15' } };
for (const lang of ['en', 'hi']) {
  const plan = buildPlan({ ...ck, prefs: { ...base.prefs, lang } }, at(5, 0));
  const pd = perDay(plan);
  ok(Object.values(pd).every((c) => c <= 4), `check-ins max 4/day (${lang}) ${JSON.stringify(pd)}`);
  ok(Object.values(pd).some((c) => c > 2), `check-ins add pings (${lang}) ${JSON.stringify(pd)}`);
  for (const n of plan) {
    const m = mins(n.fireDate);
    if (m < 420 || m > 1290) ok(n.kind === 'wake' || n.kind === 'bed', `only sleep check-ins outside quiet hours: ${n.kind} ${new Date(n.fireDate).toString()}`);
    if (n.kind === 'wake') ok(m === 6 * 60 + 25, 'wake check-in 10 min after wake time');
    if (n.kind === 'bed') ok(m === 23 * 60, 'bed check-in 15 min before bedtime');
    ok(!BANNED.test(n.title + ' ' + n.body), 'banned in check-in plan: ' + n.body);
  }
  ok(plan.some((n) => n.kind === 'meal:breakfast') || plan.some((n) => n.kind === 'meal:lunch'), 'meal check-ins present');
  // priority: the workout reminder and summary are never dropped for a check-in
  const days = [...new Set(plan.map((n) => dayOf(n.fireDate)))];
  const noCk = buildPlan({ ...base, prefs: { ...base.prefs, lang } }, at(5, 0));
  for (const n of noCk) ok(plan.some((x) => x.kind === n.kind && x.fireDate === n.fireDate), 'kept with check-ins on: ' + n.kind + ' ' + n.fireDate);
  ok(days.length >= 6, 'spans the week');
}

// 5. Answered today → skipped today; just opened → no ping within 60 min
{
  const plan = buildPlan({ ...ck, answered: { sleep: true, breakfast: true } }, at(5, 0));
  const today = at(5).toDateString();
  ok(!plan.some((n) => dayOf(n.fireDate) === today && (n.kind === 'wake' || n.kind === 'meal:breakfast')), 'answered check-ins skipped today');
  ok(plan.some((n) => n.kind === 'wake' && dayOf(n.fireDate) !== today), 'wake check-in still on other days');
  const p2 = buildPlan(ck, at(13, 30));
  ok(!p2.some((n) => dayOf(n.fireDate) === at(13).toDateString() && n.kind === 'meal:lunch'), 'lunch check-in skipped right after app use');
}

// 6. Bedtime after midnight belongs to the same night; ignored 3x → every other day
{
  const plan = buildPlan({ ...ck, checkins: { ...ck.checkins, meals: false, bed: '00:30' } }, at(8));
  const beds = plan.filter((n) => n.kind === 'bed');
  ok(beds.length >= 4 && beds.every((n) => mins(n.fireDate) === 15), 'bed 00:30 → check-in 00:15: ' + beds.map((n) => n.fireDate).join(','));
  const ckS = { ...ck, checkins: { ...ck.checkins, meals: false } };
  const full = buildPlan(ckS, at(5)).filter((n) => n.kind === 'wake').length;
  const less = buildPlan({ ...ckS, ignored: { sleep: 3, meal: 0 } }, at(5)).filter((n) => n.kind === 'wake').length;
  ok(less < full && less >= 2, `back-off after ignored check-ins ${full} → ${less}`);
}

// 7. Stable text when rescheduled the same day; learned meal times
{
  const a = buildPlan(ck, at(5)), b = buildPlan(ck, at(5, 1));
  ok(JSON.stringify(a.map((n) => n.title + n.body)) === JSON.stringify(b.map((n) => n.title + n.body)), 'stable on reschedule');
  const t = checkinTimes({ mealTimes: { breakfast: [480, 485, 490], lunch: [790, 800, 805] } });
  ok(t.breakfast === 8 * 60 + 45 && t.lunch === 14 * 60, 'learned meal times ' + JSON.stringify(t));
  const d = checkinTimes({});
  ok(d.breakfast === 570 && d.lunch === 840 && d.wake === 420 && d.bed === 1380, 'default check-in times');
}

// 8. Workout already done today → no main reminder today, summary still goes
{
  const plan = buildPlan({ ...base, doneToday: true, lastActiveDate: at(7).toISOString(), summary: { ...base.summary, workouts: 1 } }, at(8));
  const today = plan.filter((n) => dayOf(n.fireDate) === at(8).toDateString());
  ok(!today.some((n) => n.kind.startsWith('main')), 'no workout reminder after workout');
  ok(today.some((n) => n.kind === 'summary' && /1 workout/.test(n.body)), 'summary after workout: ' + today.map((n) => n.body).join(' | '));
}

console.log(`\n${passes} passed, ${fails} failed`);
const sample = buildPlan({ ...ck, isPro: false, prefs: { ...base.prefs, lang: 'en' } }, at(5));
for (const n of sample.slice(0, 8)) console.log(new Date(n.fireDate).toString().slice(0, 21), '|', n.kind, '|', n.title, '|', n.body);
process.exit(fails ? 1 : 0);
