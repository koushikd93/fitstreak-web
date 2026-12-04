// src/smartNotify.js — FitStreak smart notifications (web 1.5.0, check-ins + summaries in 1.6.0)
//
// Builds the next 7 days of reminders from the user's own habits. Pure function: no React, no network.
// Rules:
//  • Reminder time = the user's chosen time, or learned from when they usually work out (30 min before).
//  • Always positive. Never "missed", "lose", "break", "last chance", no guilt (tested in tests).
//  • Default: at most 2 notifications a day, never before 7:00 or after 21:30.
//  • 1.6.0: a user who switches ON sleep and/or meal check-ins gets at most 4 a day.
//    Priority: workout reminder > daily summary > wake check-in > lunch > breakfast > bedtime check-in > the rest.
//    Bedtime / wake check-ins use the times the user typed in (may be outside 7:00–21:30). Nothing else may.
//  • Daily summary for everyone in the evening; Pro users get their weekly goal summary in the same slot.
//  • Check-ins are skipped when already answered, or when the app was opened in the last 60 minutes.
//    After 3 ignored check-ins of one type, that type is sent only every other day.
//  • If the user stays away, we ping less: days 0–4, then day 6 only.
//  • Same day → same message (stable when rescheduled), different message every day.
//  • English or Hinglish.
// The native app cancels everything and schedules this list each time the app opens or goes to the background.

const MILESTONES = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 250, 300, 365];
const QUIET_START = 7 * 60;       // 07:00
const QUIET_END = 21 * 60 + 30;   // 21:30
const DAY = 86400000;

const E = { fire: '\u{1F525}', muscle: '\u{1F4AA}', star: '⭐', sun: '☀️', trophy: '\u{1F3C6}', walk: '\u{1F6B6}', sparkle: '✨', wave: '\u{1F44B}', target: '\u{1F3AF}', seed: '\u{1F331}', moon: '\u{1F319}', chart: '\u{1F4C8}', gift: '\u{1F381}', egg: '\u{1F373}', plate: '\u{1F35B}', sleep: '\u{1F634}' };

// ── Message library ──  {name} {streak} {next} {best} {wk} {left} {sport}
const LIB = {
  en: {
    first: {
      t: [`Your first workout is waiting ${E.seed}`, `Day 1 starts with 10 minutes`],
      b: [
        '{name}, one short workout today and your streak begins. You can do this.',
        'Start small: 10 minutes, no equipment. Your future self says thank you.',
        'Everyone starts at day 1. Today can be yours, {name}.',
        "Press play on today's mission. The first step is the biggest one.",
      ],
    },
    streak: {
      t: [`Day {next} is ready ${E.fire}`, `{streak} days strong ${E.muscle}`, `Your streak is glowing ${E.fire}`],
      b: [
        '{name}, {streak} days in a row! One short workout makes it {next}.',
        "You've shown up {streak} days straight. Today's mission takes just a few minutes.",
        'Small steps, every day. That is how {streak} days happened. Keep the fire going.',
        "{streak}-day streak, {name}! Today's workout is waiting for you.",
        'Consistency looks good on you. Day {next} is one workout away.',
        "Your body is getting stronger every day. Let's add day {next}.",
      ],
    },
    milestone: {
      t: [`Day {next} unlocks today ${E.trophy}`, `Big day: {next} days ${E.star}`],
      b: [
        "{name}, one workout today and you hit a {next}-day streak. That's huge!",
        '{next} days of showing up is within reach today. Go get it.',
        'Milestone alert: today can be day {next}. Proud of you already.',
      ],
    },
    record: {
      t: [`New personal best today ${E.trophy}`, `Beat your best: day {next}`],
      b: [
        'Your best streak is {best} days. One workout today and you set a new record, {name}!',
        'Today you can go further than ever before: day {next}. Let\'s do it.',
      ],
    },
    challenge: {
      t: [`Weekly challenge: {left} to go ${E.target}`, `Challenge check-in ${E.target}`],
      b: [
        '{left} more workout(s) and this week\'s challenge is yours, {name}.',
        "You're close to your weekly challenge. Today's mission brings you nearer.",
      ],
    },
    keeper: {
      t: [`Still time today ${E.moon}`, `A quick one tonight? ${E.sparkle}`],
      b: [
        'Even 10 minutes counts. Your {streak}-day streak would love one more.',
        'Quick evening session? A short workout keeps day {next} on track.',
        'No pressure, {name}. A gentle 10-minute stretch also counts today.',
      ],
    },
    comeback1: {
      t: [`Fresh start today ${E.sun}`, `Ready when you are ${E.wave}`],
      b: [
        'Every day is a new chance. A 10-minute workout today feels great, {name}.',
        "Today's mission is short and fun. Your progress is right where you left it.",
        'Start again today. Small steps add up fast.',
      ],
    },
    comeback2: {
      t: [`We saved your spot ${E.sparkle}`, `Your plan is ready ${E.seed}`],
      b: [
        '{name}, your progress is safe. One easy workout today restarts your rhythm.',
        'Coming back is the strongest move. Try a gentle 10-minute session today.',
        'Life gets busy. FitStreak is here whenever you are ready, even for 5 minutes.',
      ],
    },
    comeback3: {
      t: [`Welcome back anytime ${E.wave}`, `A new beginning ${E.seed}`],
      b: [
        'Your workouts, XP and badges are all here, {name}. Start fresh with 5 minutes.',
        "New week, new energy. Today's mission is an easy one to begin with.",
        'Feeling ready? One short workout and a brand-new streak begins.',
      ],
    },
    walk: {
      t: [`Evening walk? ${E.walk}`, `Steps check-in ${E.walk}`],
      b: [
        'A 15-minute walk after dinner is great for digestion and your step goal.',
        'Phone call coming up? Take it on a walk and collect easy steps.',
        'A short walk tonight helps you sleep better too.',
      ],
    },
    morning: {
      t: [`Good morning, {name} ${E.sun}`, `Your coach's note is ready ${E.sparkle}`],
      b: [
        "Your coach left today's plan for you. Open FitStreak to see it.",
        "New day, new note from your coach. It's made for your week.",
        'Your personal coach note for today is waiting.',
      ],
    },
    weekly: {
      t: [`Your weekly review is ready ${E.chart}`],
      b: ['See what went well this week and your next personal challenge.', 'Your wins of the week are in. Open to see your new challenge.'],
    },
    trial: {
      t: [`Your Pro trial ends soon ${E.gift}`],
      b: ['Coach notes, weekly reviews and your AI coach continue with Pro from \u20B91.64/day. Thanks for training with us, {name}!'],
    },
    // \u2500\u2500 1.6.0 check-ins + summaries \u2500\u2500
    wake: {
      t: [`Good morning, {name} ${E.sun}`, `Rise and shine ${E.sun}`],
      b: ['How did you sleep? Tap to log last night in one tap.', 'Confirm last night\'s sleep in 2 seconds and start the day fresh.', 'New day! One tap logs your sleep, and your coach plans around it.'],
    },
    bed: {
      t: [`Winding down? ${E.moon}`, `Sleep time soon ${E.moon}`],
      b: ['Tap Good night and FitStreak counts your sleep. Sweet dreams, {name}.', 'Phone down soon? Tap Good night first and we do the rest.', 'A calm evening and a good night\'s sleep make tomorrow\'s workout easy.'],
    },
    breakfast: {
      t: [`Breakfast check-in ${E.egg}`, `What was breakfast? ${E.egg}`],
      b: ['Your usual picks are one tap away.', 'Log it in 2 taps and see your protein for the day.', 'A good breakfast powers your whole day. Tap to log it.'],
    },
    lunch: {
      t: [`Lunch check-in ${E.plate}`, `How was lunch? ${E.plate}`],
      b: ['Log lunch in 2 taps and see how much protein you have had today.', 'Dal, roti, rice or something new? One tap logs it.', 'Quick lunch log keeps your day\'s picture complete.'],
    },
    sumT: { t: [`Your day so far ${E.moon}`, `Today's summary ${E.chart}`] },
    sumGeneric: {
      t: [`Your daily summary ${E.moon}`, `How did today go? ${E.chart}`],
      b: ['Tap to see your steps, workouts and food for today in one place.', 'Your day in one screen: steps, workouts, food and sleep.'],
    },
    sumTail: {
      dinner: 'What was dinner? Log it in 2 taps.',
      keep: 'Still time for a quick 10-minute session.',
      walk: 'A short walk after dinner adds about 2,000 easy steps.',
      good: 'Nice work today, {name}!',
      empty: 'Tap to see your day and plan tomorrow.',
    },
    goalT: { t: [`Week goal: {wk}/{wkT} workouts ${E.target}`] },
    goalGeneric: {
      t: [`Your goal summary ${E.target}`],
      b: ['See your workouts, steps and food against this week\'s targets.', 'Your weekly targets, updated. Tap to see how close you are.'],
    },
    goalTail: { done: 'Weekly goal reached, superb!', left: '{n} more workout(s) to reach your goal.' },
    parts: { steps: '{v} steps', workouts: '{v} workout(s)', kcal: '{v} kcal logged', sleep: 'slept {v} h', run: '{v} km run', sw: '{v} of {t} steps this week', sd: 'step goal hit {v} day(s)' },
    sport: { cricket: 'Like a long innings, it is built one run at a time.', football: 'Champions train when no one is watching.', tennis: 'One point at a time, one day at a time.', default: '' },
  },
  hi: {
    first: {
      t: [`Aapka pehla workout ready hai ${E.seed}`, `Day 1, bas 10 minute`],
      b: [
        '{name}, aaj ek chhota sa workout aur aapki streak shuru! Aap kar sakte ho.',
        'Shuruaat chhoti rakho: 10 minute, koi equipment nahi. Future aap thank you bolenge.',
        'Har champion day 1 se shuru karta hai. Aaj aapka din hai, {name}.',
      ],
    },
    streak: {
      t: [`Day {next} ready hai ${E.fire}`, `{streak} din strong ${E.muscle}`, `Streak chamak rahi hai ${E.fire}`],
      b: [
        '{name}, lagaatar {streak} din! Aaj ek chhota workout aur ho jayega {next}.',
        '{streak} din se aap roz aa rahe ho, kamaal hai! Aaj ka mission bas kuch minute ka hai.',
        'Roz thoda thoda, aise hi {streak} din bane. Aag jalti rahe!',
        '{streak}-din ki streak, {name}! Aaj ka workout aapka intezaar kar raha hai.',
        'Aapki body roz strong ho rahi hai. Chalo day {next} add karte hain.',
      ],
    },
    milestone: {
      t: [`Aaj day {next} unlock hoga ${E.trophy}`, `Bada din: {next} din ${E.star}`],
      b: ['{name}, aaj ek workout aur {next}-din ki streak complete! Zabardast.', '{next} din bas ek workout door hain. Chalo kar dikhate hain!'],
    },
    record: {
      t: [`Aaj naya personal best ${E.trophy}`],
      b: ['Aapka best {best} din hai. Aaj ek workout aur naya record, {name}!', 'Aaj aap pehle se bhi aage ja sakte ho: day {next}. Let\'s go!'],
    },
    challenge: {
      t: [`Weekly challenge: {left} baaki ${E.target}`],
      b: ['Bas {left} workout aur, aur is hafte ka challenge aapka, {name}.', 'Weekly challenge kareeb hai. Aaj ka mission aapko aur paas le jayega.'],
    },
    keeper: {
      t: [`Aaj abhi bhi time hai ${E.moon}`, `Raat ko ek quick session? ${E.sparkle}`],
      b: ['10 minute bhi count hote hain. {streak}-din ki streak ko ek aur din chahiye.', 'Ek chhota evening session? Day {next} on track rahega.', 'Koi pressure nahi, {name}. 10 minute ki stretching bhi aaj count hogi.'],
    },
    comeback1: {
      t: [`Aaj fresh start ${E.sun}`, `Jab aap ready ho ${E.wave}`],
      b: ['Har din ek naya mauka hai. Aaj 10 minute ka workout mast lagega, {name}.', 'Aaj ka mission chhota aur mazedaar hai. Aapki progress wahin hai jahan chhodi thi.', 'Aaj phir se shuru karo. Chhote steps jaldi jud jaate hain.'],
    },
    comeback2: {
      t: [`Aapki jagah safe hai ${E.sparkle}`, `Aapka plan ready hai ${E.seed}`],
      b: ['{name}, aapki progress safe hai. Aaj ek easy workout se rhythm wapas.', 'Wapas aana hi sabse strong move hai. Aaj ek halka 10-minute session try karo.', 'Life busy hoti hai. FitStreak yahin hai, 5 minute ke liye bhi.'],
    },
    comeback3: {
      t: [`Kabhi bhi welcome back ${E.wave}`, `Nayi shuruaat ${E.seed}`],
      b: ['Aapke workouts, XP aur badges sab yahin hain, {name}. 5 minute se fresh start karo.', 'Naya hafta, nayi energy. Aaj ka mission shuruaat ke liye easy hai.'],
    },
    walk: {
      t: [`Evening walk? ${E.walk}`, `Steps check-in ${E.walk}`],
      b: ['Dinner ke baad 15 minute ki walk, digestion aur step goal dono ke liye badhiya.', 'Phone call aane wala hai? Walk karte hue baat karo, steps free mein!', 'Raat ki chhoti walk se neend bhi achhi aati hai.'],
    },
    morning: {
      t: [`Good morning, {name} ${E.sun}`, `Coach ka note ready hai ${E.sparkle}`],
      b: ['Aapke coach ne aaj ka plan bheja hai. FitStreak kholke dekho.', 'Naya din, coach ka naya note. Sirf aapke hafte ke hisaab se bana hai.'],
    },
    weekly: {
      t: [`Aapka weekly review ready hai ${E.chart}`],
      b: ['Dekho is hafte kya achha gaya aur aapka naya personal challenge.'],
    },
    trial: {
      t: [`Pro trial jaldi khatam hoga ${E.gift}`],
      b: ['Coach notes, weekly review aur AI coach Pro mein sirf \u20B91.64/din se chalte rahenge. Saath train karne ke liye thanks, {name}!'],
    },
    wake: {
      t: [`Good morning, {name} ${E.sun}`, `Uth gaye? ${E.sun}`],
      b: ['Neend kaisi rahi? Ek tap mein raat ki neend log karo.', '2 second mein kal raat ki neend confirm karo aur din fresh shuru karo.', 'Naya din! Ek tap se neend log, coach uske hisaab se plan karega.'],
    },
    bed: {
      t: [`Sone ki taiyari? ${E.moon}`, `Neend ka time ${E.moon}`],
      b: ['Good night tap karo, FitStreak aapki neend count karega. Sweet dreams, {name}.', 'Phone rakhne se pehle Good night tap karo, baaki hum sambhal lenge.', 'Shaant shaam aur achhi neend, kal ka workout aasaan.'],
    },
    breakfast: {
      t: [`Nashta check-in ${E.egg}`, `Nashte mein kya khaya? ${E.egg}`],
      b: ['Aapke usual options ek tap door hain.', '2 tap mein log karo aur din ka protein dekho.', 'Achha nashta, achha din. Tap karke log karo.'],
    },
    lunch: {
      t: [`Lunch check-in ${E.plate}`, `Lunch kaisa raha? ${E.plate}`],
      b: ['2 tap mein lunch log karo aur dekho aaj kitna protein hua.', 'Dal, roti, chawal ya kuch naya? Ek tap mein log.', 'Lunch log karo, din ki picture poori ho jayegi.'],
    },
    sumT: { t: [`Aaj ka summary ${E.moon}`, `Aapka din ${E.chart}`] },
    sumGeneric: {
      t: [`Aapka daily summary ${E.moon}`, `Aaj ka din kaisa raha? ${E.chart}`],
      b: ['Tap karke aaj ke steps, workouts aur khana ek jagah dekho.', 'Poora din ek screen mein: steps, workout, khana aur neend.'],
    },
    sumTail: {
      dinner: 'Dinner mein kya khaya? 2 tap mein log karo.',
      keep: 'Abhi bhi 10 minute ka quick session ho sakta hai.',
      walk: 'Dinner ke baad chhoti walk se lagbhag 2,000 steps aur.',
      good: 'Badhiya din, {name}!',
      empty: 'Tap karke apna din dekho aur kal ka plan banao.',
    },
    goalT: { t: [`Week goal: {wk}/{wkT} workouts ${E.target}`] },
    goalGeneric: {
      t: [`Aapka goal summary ${E.target}`],
      b: ['Is hafte ke targets ke saamne workouts, steps aur khana dekho.', 'Weekly targets update ho gaye. Tap karke dekho kitne paas ho.'],
    },
    goalTail: { done: 'Weekly goal poora, shabaash!', left: 'Goal ke liye {n} workout aur.' },
    parts: { steps: '{v} steps', workouts: '{v} workout', kcal: '{v} kcal log', sleep: '{v} h neend', run: '{v} km run', sw: 'is hafte {v} / {t} steps', sd: 'step goal {v} din hit' },
    sport: { cricket: 'Lambi innings ek-ek run se banti hai.', football: 'Champions tab train karte hain jab koi dekh nahi raha hota.', tennis: 'Ek point, ek din, ek step.', default: '' },
  },
};

// Words we never send (checked by tests too).
export const BANNED = /\b(miss(ed|ing)?|lose|losing|lost|break(ing)?|broke|fail(ed|ing)?|lazy|guilt|last chance|hurry|don't|dont|never|shame|disappoint\w*|mat|haar|kho)\b/i;

const pad = (n) => String(n).padStart(2, '0');
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const daySerial = (d) => Math.floor((startOfDay(d).getTime() - startOfDay(d).getTimezoneOffset() * 60000) / DAY);
const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / DAY);

// Reminder time in minutes after midnight.
export function reminderMinutes(state) {
  const pref = state.prefs && state.prefs.time;
  if (pref && /^\d{1,2}:\d{2}$/.test(pref)) {
    const [h, m] = pref.split(':').map(Number);
    return Math.min(21 * 60, Math.max(QUIET_START, h * 60 + m));
  }
  const mins = (state.workoutTimes || []).slice(0, 10).map((iso) => { const d = new Date(iso); return d.getHours() * 60 + d.getMinutes(); }).filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (mins.length < 3) return 19 * 60; // default 7 PM until we learn their habit
  const median = mins[Math.floor(mins.length / 2)];
  const t = Math.round((median - 30) / 15) * 15; // 30 min before they usually train, on a 15-min grid
  return Math.min(21 * 60, Math.max(QUIET_START, t));
}

// "HH:MM" → minutes after midnight (or null)
export function hmToMin(s) {
  if (!s || !/^\d{1,2}:\d{2}$/.test(String(s))) return null;
  const [h, m] = String(s).split(':').map(Number);
  return h >= 0 && h < 24 && m >= 0 && m < 60 ? h * 60 + m : null;
}

export const MEAL_DEFAULT = { breakfast: 9 * 60 + 30, lunch: 14 * 60 };

// When each check-in fires. Wake/bed come from the user; meal times are learned (median log time + 45 min).
export function checkinTimes(state) {
  const c = state.checkins || {};
  const wake = hmToMin(c.wake), bed = hmToMin(c.bed);
  const mt = state.mealTimes || {};
  const learn = (arr, def, lo, hi) => {
    const a = (arr || []).filter((x) => Number.isFinite(x)).slice(-7).sort((x, y) => x - y);
    if (a.length < 3) return def;
    const t = Math.round((a[Math.floor(a.length / 2)] + 45) / 15) * 15;
    return Math.min(hi, Math.max(lo, t));
  };
  return {
    wake: wake === null ? 7 * 60 : wake,
    bed: bed === null ? 23 * 60 : bed,
    breakfast: learn(mt.breakfast, MEAL_DEFAULT.breakfast, 8 * 60, 11 * 60),
    lunch: learn(mt.lunch, MEAL_DEFAULT.lunch, 13 * 60, 15 * 60 + 30),
  };
}

export function formatTime(mins) {
  const h = Math.floor(mins / 60), m = mins % 60;
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
}

function fill(tpl, v) {
  let s = tpl.replace(/\{(\w+)\}/g, (_, k) => (v[k] === undefined || v[k] === null ? '' : String(v[k])));
  s = s.replace(/^\s*,\s*/, '').replace(/\s+([,.!?])/g, '$1').replace(/,\s*([.!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function choose(arr, seed) { return arr[((seed % arr.length) + arr.length) % arr.length]; }

const num = (v) => Number(v || 0).toLocaleString('en-IN');
const part = (tpl, v) => tpl.replace(/\{(\w+)\}/g, (_, k) => (v[k] === undefined || v[k] === null ? '' : String(v[k]))); // no capitalising

/**
 * @param {object} state  {name, streak, longestStreak, workoutsCompleted, lastActiveDate, doneToday, workoutTimes[],
 *                         stepsToday, stepsGoal, sport, isPro, trialEndsAt, challenge:{left}, prefs:{time,lang,morning},
 *                         1.6.0: checkins:{sleep,meals,wake,bed}, mealTimes:{breakfast[],lunch[]},
 *                         answered:{sleep,bed,breakfast,lunch,dinner} (today), ignored:{sleep,meal},
 *                         summary:{steps,workouts,kcal,sleep,run} (today so far), goal:{wk,wkT,sw,swT,sd} (Pro)}
 * @param {Date} now
 * @returns {Array<{identifier,title,body,fireDate,kind}>}
 */
export function buildPlan(state, now = new Date()) {
  const lang = state.prefs && state.prefs.lang === 'hi' ? 'hi' : 'en';
  const L = LIB[lang];
  const name = String(state.name || '').trim().split(/\s+/)[0] || '';
  const T = reminderMinutes(state);
  const today0 = startOfDay(now);
  const serial = daySerial(now);
  const streak = Math.max(0, state.streak || 0);
  const best = Math.max(0, state.longestStreak || 0);
  const gapToday = state.doneToday ? 0 : (state.lastActiveDate ? Math.max(0, daysBetween(new Date(state.lastActiveDate), now)) : 99);
  const out = [];
  const ck = state.checkins || {};
  const sleepOn = !!ck.sleep, mealsOn = !!ck.meals;
  const cap = sleepOn || mealsOn ? 4 : 2;
  const CT = checkinTimes(state);
  const ans = state.answered || {};
  const ign = state.ignored || {};
  const sum = state.summary || {};

  const at = (d, mins) => { const x = new Date(today0); x.setDate(x.getDate() + d); x.setHours(Math.floor(mins / 60), mins % 60, 0, 0); return x; };
  const ok = (date) => { const m = date.getHours() * 60 + date.getMinutes(); return date.getTime() > now.getTime() + 2 * 60000 && m >= QUIET_START && m <= QUIET_END; };
  const msg = (cat, d, vars, kind, date, salt = 0) => {
    const c = L[cat];
    const seed = serial + d + salt; // the fire day's own number: stable on reschedule, rotates daily
    let body = fill(choose(c.b, seed + 1), vars);
    if (cat === 'streak' && vars.sport && seed % 2 === 0) body += ' ' + vars.sport; // favourite-sport flavour on some days
    return { kind, title: fill(choose(c.t, seed), vars), body, fireDate: date };
  };

  for (let d = 0; d < 7; d++) {
    if (d === 5) continue; // ping less when someone stays away
    const gap = state.doneToday ? d : gapToday + d; // days since last workout on that day, if they don't come back
    const vars = { name, streak, next: streak + 1, best, wk: state.weekWorkouts || 0, left: state.challenge && state.challenge.left, sport: L.sport[state.sport] || L.sport.default };
    const cands = [];

    // Main reminder
    if (!(d === 0 && state.doneToday)) {
      let cat;
      if ((state.workoutsCompleted || 0) === 0) cat = 'first';
      else if (gap <= 1 && streak >= 1) {
        if (MILESTONES.includes(streak + 1)) cat = 'milestone';
        else if (best >= 3 && streak + 1 > best) cat = 'record';
        else if (state.challenge && state.challenge.left > 0 && d % 2 === 1) cat = 'challenge';
        else cat = 'streak';
      } else if (gap <= 2) cat = 'comeback1';
      else if (gap <= 4) cat = 'comeback2';
      else cat = 'comeback3';
      const date = at(d, T);
      if (ok(date)) cands.push({ p: 1, ...msg(cat, d, vars, 'main:' + cat, date) });

    }

    // ── Daily summary (everyone) / weekly goal summary (Pro) — same evening slot, no extra ping ──
    const mainToday = !(d === 0 && state.doneToday);
    let sAt = T > 20 * 60 + 30 ? 21 * 60 + 30 : 21 * 60 + 15;
    const sDate = at(d, sAt);
    let hasSummary = false;
    if (ok(sDate) && !(mainToday && Math.abs(sAt - T) < 30)) {
      const seed = serial + d + 19;
      const dinnerTail = mealsOn && !(d === 0 && ans.dinner) ? L.sumTail.dinner : '';
      let title, body;
      if (state.isPro) {
        const g = state.goal || {};
        if (d === 0 && g.wkT) {
          title = fill(choose(L.goalT.t, seed), { wk: g.wk || 0, wkT: g.wkT });
          const parts = [];
          if (g.swT) parts.push(part(L.parts.sw, { v: num(g.sw), t: num(g.swT) }));
          if (g.sd) parts.push(part(L.parts.sd, { v: g.sd }));
          const left = Math.max(0, (g.wkT || 0) - (g.wk || 0));
          const tail = left === 0 ? L.goalTail.done : fill(L.goalTail.left, { n: left });
          body = [parts.length ? parts.join(' · ') + '.' : '', tail, dinnerTail].filter(Boolean).join(' ');
        } else {
          title = fill(choose(L.goalGeneric.t, seed), vars);
          body = [fill(choose(L.goalGeneric.b, seed + 1), vars), dinnerTail].filter(Boolean).join(' ');
        }
      } else if (d === 0) {
        const parts = [];
        if (sum.steps) parts.push(part(L.parts.steps, { v: num(sum.steps) }));
        if (sum.workouts) parts.push(part(L.parts.workouts, { v: sum.workouts }));
        if (sum.run) parts.push(part(L.parts.run, { v: sum.run }));
        if (sum.kcal) parts.push(part(L.parts.kcal, { v: num(sum.kcal) }));
        if (sum.sleep) parts.push(part(L.parts.sleep, { v: sum.sleep }));
        let tail;
        if (dinnerTail) tail = dinnerTail;
        else if (!state.doneToday && streak >= 1 && gap <= 1) tail = L.sumTail.keep;
        else if (state.stepsGoal > 0 && (sum.steps || 0) < state.stepsGoal * 0.6) tail = L.sumTail.walk;
        else tail = parts.length ? fill(L.sumTail.good, vars) : L.sumTail.empty;
        title = fill(choose(L.sumT.t, seed), vars);
        body = [parts.length ? parts.join(' · ') + '.' : '', tail].filter(Boolean).join(' ');
      } else {
        title = fill(choose(L.sumGeneric.t, seed), vars);
        body = [fill(choose(L.sumGeneric.b, seed + 1), vars), dinnerTail].filter(Boolean).join(' ');
      }
      body = body.charAt(0).toUpperCase() + body.slice(1);
      cands.push({ p: 2, kind: state.isPro ? 'goal' : 'summary', title, body, fireDate: sDate });
      hasSummary = true;
    }

    // A gentle second ping later the same evening, only today, only to keep a live streak going.
    // 1.6.0: when the evening summary goes out, its text carries this nudge instead (one ping, not two).
    if (!hasSummary && d === 0 && mainToday && gap === 1 && streak >= 1) {
      const k = at(0, Math.min(21 * 60, T + 150));
      const date = at(d, T);
      if (ok(k) && k.getTime() - date.getTime() >= 60 * 60000) cands.push({ p: 6, ...msg('keeper', d, vars, 'keeper', k, 5) });
    }

    // ── Opt-in check-ins (1.6.0) ──
    const soon = (dt) => d === 0 && dt.getTime() - now.getTime() < 60 * 60000; // app was just used → skip
    const future = (dt) => dt.getTime() > now.getTime() + 2 * 60000;
    if (sleepOn && !(ign.sleep >= 3 && (serial + d) % 2 === 1)) {
      const w = at(d, CT.wake + 10);
      if (future(w) && !soon(w) && !(d === 0 && ans.sleep)) cands.push({ p: 3, ...msg('wake', d, vars, 'wake', w, 23) });
      const bedMin = (CT.bed < 4 * 60 ? CT.bed + 1440 : CT.bed) - 15; // after midnight = still "tonight"
      const b = at(d, bedMin);
      // With meal check-ins also on, the lunch check-in outranks the bedtime one (the morning sheet can still
      // guess bedtime from when the app was last used). Order: workout > summary > wake > lunch > breakfast > bed.
      if (future(b) && !soon(b) && !(d === 0 && ans.bed)) cands.push({ p: mealsOn ? 4.5 : 3.5, ...msg('bed', d, vars, 'bed', b, 29) });
    }
    if (mealsOn && !(ign.meal >= 3 && (serial + d) % 2 === 1)) {
      for (const [meal, salt] of [['breakfast', 31], ['lunch', 37]]) {
        const m = at(d, CT[meal]);
        if (ok(m) && !soon(m) && !(d === 0 && ans[meal])) cands.push({ p: meal === 'breakfast' ? 4.2 : 4, ...msg(meal, d, vars, 'meal:' + meal, m, salt) });
      }
    }

    // Morning coach note (Pro), days 0–3
    if (state.isPro && state.prefs && state.prefs.morning !== false && d <= 3 && gap <= 2) {
      const m = at(d, 8 * 60);
      if (ok(m) && Math.abs(T - 8 * 60) >= 90) cands.push({ p: 5.5, ...msg('morning', d, vars, 'morning', m, 7) });
    }

    // Evening walk nudge, today only, when steps are well below goal
    if (!hasSummary && d === 0 && state.stepsGoal > 0 && (state.stepsToday || 0) < state.stepsGoal * 0.6) {
      const w = at(0, Math.min(21 * 60, Math.max(18 * 60 + 30, T + 90)));
      if (ok(w)) cands.push({ p: 6.5, ...msg('walk', d, vars, 'walk', w, 11) });
    }

    // Weekly review (Pro), Sunday 10:00
    const dayDate = at(d, 10 * 60);
    if (state.isPro && dayDate.getDay() === 0 && ok(dayDate) && Math.abs(T - 10 * 60) >= 60) cands.push({ p: 5, ...msg('weekly', d, vars, 'weekly', dayDate, 13) });

    // Trial ending (about 20 hours before)
    if (state.trialEndsAt) {
      const te = new Date(state.trialEndsAt - 20 * 3600000);
      if (startOfDay(te).getTime() === at(d, 0).getTime()) {
        const tm = Math.min(20 * 60, Math.max(10 * 60, te.getHours() * 60));
        const td = at(d, tm);
        if (ok(td)) cands.push({ p: 2, ...msg('trial', d, vars, 'trial', td, 17) });
      }
    }

    cands.sort((a, b) => a.p - b.p).slice(0, cap).forEach((c, i) => {
      out.push({ identifier: `fs-${d}-${i}-${c.kind.replace(/[^a-z0-9]/gi, '')}`, title: c.title, body: c.body, fireDate: c.fireDate.toISOString(), kind: c.kind });
    });
  }
  return out.sort((a, b) => a.fireDate.localeCompare(b.fireDate));
}

// Every template, filled with sample values — used by tests to check the tone.
export function allTemplates() {
  const vars = { name: 'Asha', streak: 6, next: 7, best: 9, wk: 3, wkT: 4, left: 2, sport: '' };
  const res = [];
  for (const lang of Object.keys(LIB)) for (const [cat, c] of Object.entries(LIB[lang])) {
    if (Array.isArray(c.t) || Array.isArray(c.b)) {
      for (const t of c.t || []) res.push({ lang, cat, text: fill(t, vars) });
      for (const b of c.b || []) res.push({ lang, cat, text: fill(b, vars) });
    } else for (const v of Object.values(c)) if (v) res.push({ lang, cat, text: fill(v, { ...vars, v: 5, t: 70000, n: 2, wkT: 4 }) });
  }
  return res;
}
