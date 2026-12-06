// node apitest/scores.test.mjs — checks for src/scores.js (FitStreak 1.7.0)
import { trendStats, dk, effortOf, sleepScoreFor, energyFor, trainingStatus, sleepCoach, journalImpact, autoTagsFor, walkingSteps, scoreHistory, effortTarget, energyTweak } from "../src/scores.js";

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const NOW = new Date("2026-12-06T09:00:00");
const K = n => { const d = new Date(NOW); d.setHours(12); d.setDate(d.getDate() - n); return dk(d); };
const iso = (n, h, m) => { const d = new Date(NOW); d.setDate(d.getDate() - n); d.setHours(h, m || 0, 0, 0); return d.toISOString(); };

// ── effort ──
ok(effortOf({ steps: 0, mins: 0, run: 0 }, 10000) === 0, "rest day = 0");
ok(effortOf({ steps: 10000, mins: 0, run: 0 }, 10000) === 45, "10k steps = 45");
ok(effortOf({ steps: 10000, mins: 20, run: 0 }, 10000) === 75, "10k + 20 min = 75");
ok(effortOf({ steps: 20000, mins: 90, run: 10, hard: true }, 10000) === 100, "capped at 100");
ok(effortOf({ steps: 5000, mins: 20, easy: true }, 10000) < effortOf({ steps: 5000, mins: 20 }, 10000), "easy workout counts less");

// ── sleep score ──
const base = { sleepGoal: 8, stepsGoal: 10000, activityLog: [], effortLog: [], dayStats: [] };
const nights = [8, 7.5, 8, 7, 8].map((h, i) => ({ type: "sleep", value: h, date: iso(i, 7, 30), bed: iso(i + 1, 23, 0), wake: iso(i, 7, 0), feel: i === 0 ? "fresh" : "ok" }));
const u1 = { ...base, sleepLog: nights, sleepHours: 8 };
const s1 = sleepScoreFor(u1, K(0));
ok(s1 && s1.score >= 95, "full sleep, same bedtime, fresh ≥95 (" + (s1 && s1.score) + ")");
const u2 = { ...base, sleepLog: [{ type: "sleep", value: 5, date: iso(0, 7), bed: iso(0, 2, 0), wake: iso(0, 7), feel: "tired" }, ...nights.slice(1)] };
const s2 = sleepScoreFor(u2, K(0));
ok(s2 && s2.score < 55, "5 h, 3 h late bedtime, tired < 55 (" + (s2 && s2.score) + ")");
ok(sleepScoreFor({ ...base, sleepLog: [] }, K(0)) === null, "no sleep = null");
ok(sleepScoreFor({ ...base, sleepLog: [], dayStats: [{ d: K(2), sl: 6 }] }, K(2)).score === 73, "hours-only day from dayStats = 45+14+14");

// ── energy ──
const e1 = energyFor(u1, K(0), NOW);
ok(e1 && e1.score >= 75 && !e1.est, "good sleep + fresh = Charged (" + (e1 && e1.score) + ")");
const e2 = energyFor(u2, K(0), NOW);
ok(e2 && e2.score < 45, "5 h + tired = low (" + (e2 && e2.score) + ")");
const u3 = { ...base, sleepLog: nights.slice(1), sleepHours: 0 };
const e3 = energyFor(u3, K(0), NOW);
ok(e3 && e3.est, "no sleep today = estimate from recent nights");
ok(energyFor({ ...base, sleepLog: [] }, K(0), NOW) === null, "never logged sleep = null");
const hardY = { ...u1, dayStats: [{ d: K(1), s: 18000, r: 5 }], activityLog: [{ type: "workout", value: 45, date: iso(1, 18) }], effortLog: [{ d: iso(1, 19), e: "hard" }] };
ok(energyFor(hardY, K(0), NOW).score < e1.score, "big day yesterday lowers energy");
ok(effortTarget(80) === 70 && effortTarget(30) === 25 && effortTarget(null) === 50, "effort target from energy");
ok(energyTweak(20) === "easier" && energyTweak(90) === "harder" && energyTweak(60) === null, "mission tweak from energy");
ok(e1.why.every(w => !/missed|failed|lazy|lose|break/i.test(w.t)), "energy reasons are positive");

// ── sleep coach ──
const c1 = sleepCoach({ ...u1, checkins: { sleep: true, wake: "06:30" } }, NOW);
ok(c1.wakeLabel === "6:30 AM" && c1.need === 8.25, "coach: wake 6:30, need 8h15 with 1.5h debt (" + c1.need + ")");
ok(c1.from === "10:00 PM" && c1.to === "10:30 PM", "coach bedtime window 10:00–10:30 PM (" + c1.from + "–" + c1.to + ")");
const c2 = sleepCoach({ ...base, sleepLog: [] }, NOW);
ok(c2.wakeLabel === "7:00 AM" && /Log a few nights/.test(c2.tip), "coach with no data");

ok(sleepCoach({ ...base, sleepLog: [1,2,3,4,5,6,7].map(i => ({ value: 5, date: iso(i, 7) })) }, NOW).need === 8.75, "big debt: at most 45 min extra");
// ── journal ──
const jr = [];
for (let i = 0; i < 10; i++) jr.push({ d: K(i), sl: i % 2 ? 6.5 : 7.8, f: i % 2 ? "tired" : "fresh", t: i % 2 ? ["caffeine"] : [], a: i % 3 === 0 ? ["workout"] : [], q: true });
const ji = journalImpact({ journal: jr });
const caf = ji.items.find(x => x.key === "caffeine");
ok(caf && caf.diff === -78 && caf.withN === 5, "caffeine nights 78 min shorter (" + (caf && caf.diff) + ")");
ok(caf && caf.feelDiff < 0, "caffeine nights feel worse");
ok(journalImpact({ journal: jr.slice(0, 4) }).items.length === 0, "too few nights → no claims");
ok(journalImpact({ journal: [] }).needMore === 6, "needMore counts down from 6");
const at = autoTagsFor({ stepsGoal: 10000, activityLog: [{ type: "workout", date: iso(1, 18) }], dayStats: [{ d: K(1), s: 12000 }] }, K(0));
ok(at.includes("workout") && at.includes("steps"), "auto tags from yesterday");

// ── training status ──
const ds = []; const al = [];
for (let i = 1; i <= 28; i++) { ds.push({ d: K(i), s: 6000 }); if (i % 3 === 0) al.push({ type: "workout", value: 20, date: iso(i, 18) }); }
const tsSteady = trainingStatus({ ...base, dayStats: ds, activityLog: al }, NOW);
ok(tsSteady.key === "steady", "same every week = steady (" + tsSteady.key + " " + tsSteady.ratio + ")");
const al2 = al.concat([1, 2, 4, 5, 6].map(i => ({ type: "workout", value: 40, date: iso(i, 7) })));
const tsUp = trainingStatus({ ...base, dayStats: ds, activityLog: al2 }, NOW);
ok(tsUp.key === "jump" || tsUp.key === "building", "more this week = building/jump (" + tsUp.key + ")");
const tsNew = trainingStatus({ ...base, dayStats: ds.slice(0, 5), activityLog: [] }, NOW);
ok(tsNew.key === "learning", "new user = learning");
ok(tsSteady.weeks.length === 4, "4 weekly bars");
ok(!/missed|failed|lazy|lose|break|excuse/i.test([tsSteady, tsUp, tsNew].map(t => t.text + t.label).join(" ")), "training texts positive");

// ── history ──
const hst = scoreHistory(u1, 7, NOW);
ok(hst.length === 7 && hst[6].k === K(0), "7 days, today last");

ok(hst[6].steps === 0 && hst[6].known && typeof hst[6].dl === "string", "history has steps + date label");
const hs = [{ v: 100 }, { v: 100 }, { v: null }, { v: 150 }, { v: 200 }].map(x => ({ steps: x.v }));
const tsx = trendStats(hs, "steps", 2);
ok(tsx.avg === 175 && tsx.best === 200 && tsx.change === 75, "trend avg/best/change (" + JSON.stringify(tsx) + ")");
ok(trendStats([{ steps: null }, { steps: 5 }], "steps", 1).change === null, "no change without earlier data");
const tp = trendStats([{ steps: 100 }, { steps: 100 }, { steps: 200 }, { steps: 200 }, { steps: 10 }], "steps", 2, true);
ok(tp.avg === 200 && tp.change === 100, "partial today left out (" + JSON.stringify(tp) + ")");
// ── walking filter ──
const t0 = new Date("2026-12-06T08:00:00").getTime(); const M = 60000;
const pottering = []; for (let i = 0; i < 30; i++) if (i % 2 === 0) pottering.push([t0 + i * M, t0 + (i + 1) * M, 7 + (i % 5)]);
const wp = walkingSteps(pottering);
ok(wp.steps === 0 && wp.ignored > 100, "room pottering (~130 steps, slow) ignored (" + wp.steps + "/" + wp.ignored + ")");
const walk = []; for (let i = 0; i < 6; i++) walk.push([t0 + (40 + i) * M, t0 + (41 + i) * M, 100 + i]);
const ww = walkingSteps(walk);
ok(ww.steps === 615, "6-minute walk counted fully (" + ww.steps + ")");
const both = walkingSteps(pottering.concat(walk));
ok(both.steps === 615 && both.ignored === wp.ignored, "walk counted, pottering ignored");
ok(walkingSteps([[t0, t0 + M, 30]]).steps === 0, "one burst of 30 steps ignored");
ok(walkingSteps([[t0, t0 + 15 * M, 118]]).steps === 0, "coarse 15-min record with 118 steps ignored");
ok(walkingSteps([[t0, t0 + 15 * M, 500]]).steps === 500, "coarse 15-min record with 500 steps counted");
ok(walkingSteps([[t0, t0 + 60 * M, 900]]).steps === 900, "big hourly record counted");
ok(walkingSteps([]).steps === 0 && walkingSteps(null).steps === 0, "empty input");
ok(walkingSteps([{ s: t0, e: t0 + 2 * M, c: 200 }]).steps === 200, "object records accepted");

console.log(`scores: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
