// FitStreak 1.7.0 — daily scores, sleep coach, habit journal, training status, walking-step filter.
// Pure functions only (no React, no storage) so they can be tested with node (apitest/scores.test.mjs).
// Everything is worked out on the phone from what the user logged; no wearable, no sensors, no AI.

export const dk = d => { const x = new Date(d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const daysAgo = (now, n) => { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return dk(d); };
const bedMin = iso => { const d = new Date(iso); let m = d.getHours() * 60 + d.getMinutes(); if (m < 720) m += 1440; return m; };
const FEEL_PTS = { fresh: 20, ok: 14, tired: 7 };

// ── One day's numbers, from today's live values or the saved daily totals ──
export const dayData = (u, k, now) => {
  const today = dk(now || new Date());
  const st = k === today ? { s: u.steps || 0, r: u.runKm || 0, sl: u.sleepHours || 0, wt: u.water || 0, k: u.foodLogTotal || 0 } : ((u.dayStats || []).find(x => x && x.d === k) || null);
  const ws = (u.activityLog || []).filter(a => a && a.type === "workout" && a.date && dk(a.date) === k);
  const ef = (u.effortLog || []).filter(x => x && x.d && dk(x.d) === k).map(x => x.e);
  const sleepE = (u.sleepLog || []).find(s => s && s.date && Number(s.value) > 0 && dk(s.date) === k) || null;
  return {
    k, known: !!st || ws.length > 0,
    steps: st ? (st.s || 0) : 0, run: st ? (st.r || 0) : 0, water: st ? (st.wt || 0) : 0, kcal: st ? (st.k || 0) : 0,
    sleep: sleepE ? Number(sleepE.value) : (st ? (st.sl || 0) : 0), sleepE,
    mins: ws.reduce((a, b) => a + Number(b.value || 0), 0), workouts: ws.length,
    hard: ef.includes("hard"), easy: ef.length > 0 && ef.every(e => e === "easy"),
  };
};

// ── Effort (0-100): steps + workout minutes + run km. Like a "strain" score, from phone data only ──
export const effortOf = (d, goal) => {
  const G = Number(goal) || 10000;
  const steps = 45 * Math.min((d.steps || 0) / G, 1.3);
  let work = d.mins > 0 ? 15 + 30 * Math.min(d.mins / 40, 1.3) : 0;
  if (d.hard) work *= 1.2; else if (d.easy) work *= 0.85;
  const run = Math.min(25, (d.run || 0) * 6);
  return Math.round(clamp(steps + work + run, 0, 100));
};
export const effortLabel = s => s >= 80 ? "Peak" : s >= 55 ? "Strong" : s >= 25 ? "Moderate" : "Light";

// ── Sleep score (0-100): duration 60 + bedtime rhythm 20 + how you felt 20 ──
export const sleepScoreFor = (u, k) => {
  const goal = Number(u.sleepGoal) || 8;
  const log = (u.sleepLog || []).filter(s => s && s.date && Number(s.value) > 0);
  const e = log.find(s => dk(s.date) === k);
  let h = e ? Number(e.value) : 0;
  if (!h) { const st = (u.dayStats || []).find(x => x && x.d === k); h = st ? Number(st.sl) || 0 : 0; }
  if (!h) return null;
  const dur = 60 * Math.min(1, h / goal);
  let rhythm = 14, dev = null;
  if (e && e.bed) {
    const prev = log.filter(s => s !== e && s.bed && dk(s.date) < k).slice(0, 7).map(s => bedMin(s.bed));
    if (prev.length >= 2) { const mu = prev.reduce((a, b) => a + b, 0) / prev.length; dev = Math.abs(bedMin(e.bed) - mu); rhythm = 20 * clamp(1 - (dev - 20) / 100, 0, 1); }
  }
  const feel = e && e.feel ? (FEEL_PTS[e.feel] || 14) : 14;
  const score = Math.round(clamp(dur + rhythm + feel, 0, 100));
  return { score, hours: h, goal, dur: Math.round(dur), rhythm: Math.round(rhythm), feel: e && e.feel || null, dev: dev === null ? null : Math.round(dev), bed: e && e.bed || null, wake: e && e.wake || null };
};
export const sleepLabel = s => s >= 85 ? "Great" : s >= 70 ? "Good" : s >= 50 ? "Fair" : "Short night";

// Hours below goal over the 7 nights before day k (not counting k)
const debtBefore = (u, k) => {
  const goal = Number(u.sleepGoal) || 8;
  return (u.sleepLog || []).filter(s => s && s.date && Number(s.value) > 0 && dk(s.date) < k).slice(0, 6).reduce((a, s) => a + Math.max(0, goal - Number(s.value)), 0);
};

// ── Energy (0-100): a phone-only readiness score. Sleep vs need, sleep debt, how you felt, yesterday's load ──
export const energyFor = (u, k, now) => {
  const goal = Number(u.sleepGoal) || 8;
  const n = now || new Date();
  const d = dayData(u, k, n);
  let h = d.sleep, est = false;
  if (!h) {
    const recent = (u.sleepLog || []).filter(s => s && s.date && Number(s.value) > 0 && dk(s.date) < k).slice(0, 3);
    if (!recent.length) return null;
    h = recent.reduce((a, s) => a + Number(s.value), 0) / recent.length; est = true;
  }
  const why = [];
  let score = 25 + 45 * Math.min(h / goal, 1.1);
  why.push({ t: (est ? "Recent sleep about " : "Slept ") + fmtH(h) + " (goal " + goal + " h)", g: h >= goal - 0.25 });
  const debt = debtBefore(u, k);
  if (debt >= 1) { score -= Math.min(15, debt * 2); why.push({ t: "Sleep to catch up this week: " + debt.toFixed(1) + " h", g: false }); }
  const feel = d.sleepE && d.sleepE.feel;
  if (feel === "fresh") { score += 12; why.push({ t: "You woke up fresh", g: true }); }
  else if (feel === "ok") score += 3;
  else if (feel === "tired") { score -= 10; why.push({ t: "You woke up tired", g: false }); }
  const yk = prevKey(k);
  const y = dayData(u, yk, n);
  const yEf = effortOf(y, u.stepsGoal);
  if (y.known) {
    if (yEf >= 80) { score -= 10; why.push({ t: "Yesterday was a big day (effort " + yEf + ")", g: false }); }
    else if (yEf >= 60) { score -= 5; why.push({ t: "Solid effort yesterday (" + yEf + ")", g: true }); }
    else if (yEf < 25) { score += 6; why.push({ t: "Easy day yesterday, good for recovery", g: true }); }
  }
  let run = 0, kk = yk;
  for (let i = 0; i < 6; i++) { if (effortOf(dayData(u, kk, n), u.stepsGoal) >= 60) { run++; kk = prevKey(kk); } else break; }
  if (run >= 3) { score -= 6; why.push({ t: run + " hard days in a row", g: false }); }
  score = Math.round(clamp(score, 5, 100));
  return { score, est, why, hours: h };
};
export const energyLabel = s => s >= 75 ? "Charged" : s >= 55 ? "Good to go" : s >= 35 ? "Go easy" : "Recharge";
export const energyColor = s => s >= 75 ? "#7BD88F" : s >= 55 ? "#8CC8FF" : s >= 35 ? "#FFB84D" : "#F5A3C7";
// Effort to aim for today, from Energy (Whoop-style target)
export const effortTarget = e => e === null || e === undefined ? 50 : e >= 75 ? 70 : e >= 55 ? 55 : e >= 35 ? 40 : 25;
// Mission tweak: lighter workout when Energy is low, longer when charged
export const energyTweak = e => e === null || e === undefined ? null : e < 35 ? "easier" : e >= 85 ? "harder" : null;

const prevKey = k => { const d = new Date(k + "T12:00:00"); d.setDate(d.getDate() - 1); return dk(d); };
export const fmtH = h => { const t = Math.round(h * 60); return Math.floor(t / 60) + "h " + String(t % 60).padStart(2, "0") + "m"; };
const fmtClock = m => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60; const ap = h < 12 ? "AM" : "PM"; const h12 = h % 12 === 0 ? 12 : h % 12; return h12 + ":" + String(mm).padStart(2, "0") + " " + ap; };

// ── Last n days of all three scores, oldest first (for trend bars) ──
export const scoreHistory = (u, n, now) => {
  const N = now || new Date(); const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const k = daysAgo(N, i); const d = dayData(u, k, N);
    const ss = sleepScoreFor(u, k); const en = energyFor(u, k, N);
    const dt = new Date(k + "T12:00:00"); const has = d.known || i === 0;
    out.push({ k, wd: ["S", "M", "T", "W", "T", "F", "S"][dt.getDay()], dl: dt.getDate() + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][dt.getMonth()], known: has,
      effort: has ? effortOf(d, u.stepsGoal) : null, sleep: ss ? ss.score : null, energy: en && !en.est ? en.score : null,
      water: has ? (d.water || 0) : null, hours: d.sleep || null, steps: has ? (d.steps || 0) : null, mins: has ? (d.mins || 0) : null, kcal: has && d.kcal ? d.kcal : null });
  }
  return out;
};

// ── Sleep coach: how much sleep tonight and when to go to bed ──
export const sleepCoach = (u, now) => {
  const N = now || new Date();
  const goal = Number(u.sleepGoal) || 8;
  const log = (u.sleepLog || []).filter(s => s && s.date && Number(s.value) > 0);
  const debt = log.slice(0, 7).reduce((a, s) => a + Math.max(0, goal - Number(s.value)), 0);
  const ck = u.checkins || {};
  let wake = null, wakeSrc = "default";
  if (ck.sleep && /^\d{2}:\d{2}$/.test(ck.wake || "")) { const [a, b] = ck.wake.split(":").map(Number); wake = a * 60 + b; wakeSrc = "set"; }
  if (wake === null) { const ws = log.filter(s => s.wake).slice(0, 5).map(s => { const d = new Date(s.wake); return d.getHours() * 60 + d.getMinutes(); }); if (ws.length >= 2) { wake = Math.round(ws.reduce((a, b) => a + b, 0) / ws.length / 5) * 5; wakeSrc = "log"; } }
  if (wake === null) wake = 420;
  const todayEf = effortOf(dayData(u, dk(N), N), u.stepsGoal);
  let need = goal + Math.min(0.75, debt / 6) + (todayEf >= 70 ? 0.25 : 0); // catch up slowly: at most 45 min extra a night
  need = Math.round(need * 4) / 4;
  const bed = wake - Math.round(need * 60);
  const beds = log.filter(s => s.bed).slice(0, 7).map(s => bedMin(s.bed));
  let spread = null; if (beds.length >= 3) { const mu = beds.reduce((a, b) => a + b, 0) / beds.length; spread = Math.round(Math.sqrt(beds.reduce((a, b) => a + (b - mu) ** 2, 0) / beds.length)); }
  let tip;
  if (!log.length) tip = "Log a few nights and your coach will suggest the best bedtime for you.";
  else if (spread !== null && spread > 45) tip = "Your bedtime moves by about " + spread + " minutes from night to night. Going to bed within the same 30 minutes most nights helps you wake up fresher.";
  else if (debt > 3) tip = "You have " + debt.toFixed(1) + " h of sleep to catch up. Going to bed 20 to 30 minutes earlier for the next few nights is the easiest way.";
  else if (todayEf >= 70) tip = "Big day today. A little extra sleep tonight helps your body recover.";
  else tip = "Your rhythm looks good. Keep the same bedtime tonight.";
  return { need, wake, wakeSrc, bed, from: fmtClock(bed - 15), to: fmtClock(bed + 15), wakeLabel: fmtClock(wake), debt, spread, tip };
};

// ── Habit journal: what happened yesterday, and how it lines up with sleep ──
export const JOURNAL_TAGS = [
  ["late_dinner", "Late dinner", "Late dinner", "\u{1F37D}️"],
  ["caffeine", "Chai/coffee after 6 PM", "6 baje ke baad chai/coffee", "☕"],
  ["screen", "Phone in bed", "Bistar mein phone", "\u{1F4F1}"],
  ["stress", "Stressful day", "Tension wala din", "\u{1F62E}‍\u{1F4A8}"],
  ["nap", "Daytime nap", "Din mein jhapki", "\u{1F4A4}"],
  ["walk_dinner", "Walk after dinner", "Dinner ke baad walk", "\u{1F6B6}"],
];
export const AUTO_TAGS = [["workout", "Workout days", "Workout wale din"], ["steps", "Step-goal days", "Step goal wale din"]];
// Tags FitStreak can fill in by itself for the day before day k
export const autoTagsFor = (u, k) => {
  const y = prevKey(k); const t = [];
  if ((u.activityLog || []).some(a => a && a.type === "workout" && a.date && dk(a.date) === y)) t.push("workout");
  const st = (u.dayStats || []).find(x => x && x.d === y);
  if (st && (st.s || 0) >= (u.stepsGoal || 10000)) t.push("steps");
  return t;
};
const FEEL_N = { fresh: 2, ok: 1, tired: 0 };
// For each tag: average sleep on nights after a day with it vs without it. Needs ≥3 nights each way.
export const journalImpact = (u) => {
  const jr = (u.journal || []).filter(j => j && j.d && Number(j.sl) > 0);
  const asked = jr.filter(j => j.q);
  const res = [];
  const cmp = (key, label, labelHi, list, has) => {
    const w = list.filter(has), wo = list.filter(j => !has(j));
    if (w.length < 3 || wo.length < 3) return;
    const avg = a => a.reduce((s, j) => s + Number(j.sl), 0) / a.length;
    const diff = Math.round((avg(w) - avg(wo)) * 60);
    const fw = w.filter(j => j.f in FEEL_N), fwo = wo.filter(j => j.f in FEEL_N);
    let feelDiff = null; if (fw.length >= 2 && fwo.length >= 2) feelDiff = fw.reduce((s, j) => s + FEEL_N[j.f], 0) / fw.length - fwo.reduce((s, j) => s + FEEL_N[j.f], 0) / fwo.length;
    res.push({ key, label, labelHi, diff, withN: w.length, withoutN: wo.length, feelDiff });
  };
  JOURNAL_TAGS.forEach(([k, l, lh]) => cmp(k, l, lh, asked, j => (j.t || []).includes(k)));
  AUTO_TAGS.forEach(([k, l, lh]) => cmp(k, l, lh, jr, j => (j.a || []).includes(k)));
  res.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
  return { items: res.filter(r => Math.abs(r.diff) >= 10), answered: asked.length, nights: jr.length, needMore: Math.max(0, 6 - asked.length) };
};

// ── Training status: this week's total effort vs your average week over the 3 weeks before ──
export const trainingStatus = (u, now) => {
  const N = now || new Date();
  const ef = []; let known = 0;
  for (let i = 1; i <= 28; i++) { const d = dayData(u, daysAgo(N, i), N); if (d.known) known++; ef.push(d.known ? effortOf(d, u.stepsGoal) : 0); }
  const acute = ef.slice(0, 7).reduce((a, b) => a + b, 0);
  const olderKnown = (() => { let c = 0; for (let i = 8; i <= 28; i++) if (dayData(u, daysAgo(N, i), N).known) c++; return c; })();
  const chronic = ef.slice(7).reduce((a, b) => a + b, 0) / 3;
  const weeks = [3, 2, 1, 0].map(w => ({ label: w === 0 ? "This wk" : w === 1 ? "Last wk" : w + " wks ago", total: Math.round(ef.slice(w * 7, w * 7 + 7).reduce((a, b) => a + b, 0)) }));
  if (olderKnown < 7) return { key: "learning", label: "Getting to know you", color: "#8CC8FF", text: "Keep using FitStreak for " + Math.max(1, 7 - olderKnown) + " more day" + (7 - olderKnown === 1 ? "" : "s") + " and you'll see how this week compares with your usual.", acute, chronic, ratio: null, weeks, known };
  const ratio = chronic > 0 ? acute / chronic : (acute > 0 ? 2 : 1);
  let key, label, color, text;
  if (chronic < 20 && acute < 40) { key = "start"; label = "Fresh start"; color = "#8CC8FF"; text = "A couple of workouts this week will start building your rhythm."; }
  else if (ratio > 1.4) { key = "jump"; label = "Big jump"; color = "#FFB84D"; text = "This week is much busier than your usual. Add one easier day so the progress sticks."; }
  else if (ratio > 1.1) { key = "building"; label = "Building"; color = "#7BD88F"; text = "You're doing more than your usual week. This is how fitness grows."; }
  else if (ratio >= 0.85) { key = "steady"; label = "Steady"; color = "#8CC8FF"; text = "Same rhythm as your last 3 weeks. Steady weeks build habits."; }
  else if (ratio >= 0.6) { key = "lighter"; label = "Lighter week"; color = "#8CC8FF"; text = "A lighter week than usual. Good for recovery; one more workout keeps you on track."; }
  else { key = "recharge"; label = "Recharging"; color = "#F5A3C7"; text = "Much lighter than usual. One short workout today gets you moving again."; }
  return { key, label, color, text, acute: Math.round(acute), chronic: Math.round(chronic), ratio: Math.round(ratio * 100) / 100, weeks, known };
};

// ── Walking-step filter ──
// Health Connect gives step records [startMs, endMs, count]. Small movements around a room show up as
// short, slow bursts. A record counts as walking when its pace is at least minCad steps/min (or it is a
// big record from an app that saves coarse blocks). Walking records close together form a bout; a bout
// counts only when it has at least minSteps steps.
export const walkingSteps = (recs, o) => {
  const opt = { gap: 60000, minSteps: 40, minCad: 20, big: 300, ...(o || {}) };
  const rs = (Array.isArray(recs) ? recs : []).map(r => Array.isArray(r) ? { s: Number(r[0]), e: Number(r[1]), c: Number(r[2]) } : { s: Number(r.s), e: Number(r.e), c: Number(r.c) })
    .filter(r => r.c > 0 && isFinite(r.s) && isFinite(r.e)).sort((a, b) => a.s - b.s);
  const bouts = []; let cur = null;
  for (const r of rs) {
    const mins = Math.max(1, (r.e - r.s) / 60000);
    const walk = r.c >= opt.big || r.c / mins >= opt.minCad;
    if (cur && cur.walk === walk && r.s - cur.e <= opt.gap) { cur.e = Math.max(cur.e, r.e); cur.c += r.c; }
    else { cur = { s: r.s, e: r.e, c: r.c, walk }; bouts.push(cur); }
  }
  let steps = 0, ignored = 0;
  const out = bouts.map(b => { const ok = b.walk && b.c >= opt.minSteps; if (ok) steps += b.c; else ignored += b.c; return { s: b.s, e: b.e, c: b.c, ok }; });
  return { steps: Math.round(steps), ignored: Math.round(ignored), bouts: out };
};

// ── Trend numbers for a chart: average of the known days, best day, change vs the period before ──
// partial=true: today is not finished yet (steps, effort, water…), so it is left out of the numbers (the chart still shows it)
export const trendStats = (hist2n, key, n, partial) => {
  const cur = partial ? hist2n.slice(-n, -1) : hist2n.slice(-n), prev = partial ? hist2n.slice(-2 * n - 1, -n - 1) : hist2n.slice(0, hist2n.length - n);
  const vals = a => a.map(h => h[key]).filter(v => v !== null && v !== undefined);
  const cv = vals(cur), pv = vals(prev);
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const ca = avg(cv), pa = avg(pv);
  const best = cv.length ? Math.max(...cv) : null;
  const change = ca !== null && pa && pv.length >= Math.ceil(n / 2) && cv.length >= Math.ceil(n / 3) ? Math.round((ca - pa) / pa * 100) : null;
  return { avg: ca, best, change, days: cv.length, total: cv.reduce((x, y) => x + y, 0) };
};
