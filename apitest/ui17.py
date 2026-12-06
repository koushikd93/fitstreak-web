# Headless phone test for web 1.7.0 (not shipped to users). python3 apitest/ui17.py
import json, datetime, sys
from playwright.sync_api import sync_playwright

TZ = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
NOW = datetime.datetime(2026, 12, 6, 9, 30, tzinfo=TZ)
def at(days, h, m=0): return (NOW - datetime.timedelta(days=days)).replace(hour=h, minute=m, second=0).isoformat()
def key(days): return (NOW - datetime.timedelta(days=days)).strftime("%Y-%m-%d")

def user(sleep_today=True):
    sl = []
    for i in range(0 if sleep_today else 1, 10):
        h = [7.5, 6.5, 8, 6, 7.8, 6.2, 7.9, 6.4, 8.1, 7.0][i]
        sl.append({"type": "sleep", "value": h, "date": at(i, 7, 30), "bed": at(i + 1, 23, 0), "wake": at(i, 7, 0), "feel": "fresh" if h > 7 else "tired"})
    ds = [{"d": key(i), "s": 6000 + (i % 4) * 1500, "sl": 7, "r": 0, "k": 1800} for i in range(1, 30)]
    al = [{"type": "workout", "value": 20, "date": at(i, 18), "name": "Core"} for i in range(1, 30) if i % 2 == 1]
    jr = [{"d": key(i), "sl": [7.5, 6.5, 8, 6, 7.8, 6.2, 7.9, 6.4, 8.1, 7.0][i], "f": None, "t": (["caffeine"] if i % 2 else []), "a": [], "q": True} for i in range(1, 10)]
    u = {"name": "Koushik", "goal": "Get fit", "level": "beginner", "duration": 15, "sport": "cricket", "xp": 1200, "streak": 4, "longestStreak": 9,
         "freezeTokens": 1, "lastActiveDate": at(1, 18), "lastOpenedDate": NOW.isoformat(), "workoutsCompleted": 20, "totalMinutes": 400, "badges": ["early_bird"],
         "fitnessAge": 0, "realAge": 33, "foodLog": [], "foodLogTotal": 0, "steps": 1200, "stepsGoal": 10000, "runKm": 0,
         "sleepHours": 7.5 if sleep_today else 0, "sleepGoal": 8, "sleepLog": sl, "activityLog": al, "dayStats": ds, "effortLog": [],
         "coachPrefs": {"time": "auto", "lang": "en", "morning": True}, "checkins": {"sleep": True, "meals": False, "wake": "07:00", "bed": "23:00", "asked": True, "dismissed": {}, "ignored": {"sleep": 0, "meal": 0}},
         "sleepCheck": None if sleep_today else {"start": at(1, 23, 10)}, "journal": jr, "onboarded": True}
    return u

T0 = int(NOW.replace(hour=8, minute=0).timestamp() * 1000); M = 60000
recs = [[T0 + i * M, T0 + (i + 1) * M, 7 + i % 5] for i in range(0, 30, 2)] + [[T0 + (40 + i) * M, T0 + (41 + i) * M, 100 + i] for i in range(6)]
raw = sum(r[2] for r in recs)

INIT = """
(() => {
  const u = %s;
  try { localStorage.setItem('fs-v4', JSON.stringify(u)); localStorage.setItem('fs-app-version','1.7.1'); localStorage.setItem('fs-pro','free');
        localStorage.setItem('fs-device-id','11111111-2222-4333-8444-555555555555'); localStorage.setItem('fs-cloud-ready','1'); } catch(e) {}
  window.__FITSTREAK_NATIVE__ = true; window.__FITSTREAK_HC__ = true; window.__FITSTREAK_NOTIFICATIONS__ = true;
  window.ReactNativeWebView = { postMessage: (m) => { const d = JSON.parse(m);
    if (d.type === 'hcStatus' || d.type === 'hcReadSteps') setTimeout(() => window.postMessage(JSON.stringify({type:'hcResult',available:true,granted:true,steps:%d,sources:1,ok:true,recs:%s})), 50);
  } };
  window.fetch = async () => new Response('{}', {status: 503});
})();
"""

errors = []; ok = 0; bad = 0; native = []
def check(c, msg):
    global ok, bad
    if c: ok += 1
    else: bad += 1; print("FAIL:", msg)

with sync_playwright() as p:
    b = p.chromium.launch()
    for scen in ["A", "B"]:
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, timezone_id="Asia/Kolkata", is_mobile=True, has_touch=True)
        u = user(sleep_today=(scen == "A"))
        ctx.add_init_script(INIT % (json.dumps(u), raw, json.dumps(recs)))
        pg = ctx.new_page()
        pg.clock.install(time=NOW.replace(hour=9 if scen == "A" else 7, minute=30).isoformat())
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.on("dialog", lambda d: (native.append(d.message), d.dismiss()))
        pg.goto("http://localhost:4173/")
        pg.wait_for_timeout(2500)
        if scen == "A":
            body = pg.inner_text("body")
            check("TODAY'S SCORES" in body, "scores row on Home")
            check("ENERGY" in body and "SLEEP" in body and "EFFORT" in body, "three rings")
            pg.screenshot(path="/tmp/home17.png", full_page=False)
            pg.get_by_label("Add one glass of water").click(); pg.get_by_label("Add one glass of water").click()
            check("2 of 8 glasses" in pg.inner_text("body"), "water +2")
            pg.get_by_label("Remove one glass").click()
            check("1 of 8 glasses" in pg.inner_text("body"), "water -1")
            # v1.7.1 Your week → Trends
            pg.get_by_label("Your week: open trends").click(); pg.wait_for_timeout(500)
            body = pg.inner_text("body")
            check("Your trends" in body and "Goal reached" in body and "% vs previous 7 days" in body, "trends 7 days with change pill")
            pg.screenshot(path="/tmp/trends7.png", full_page=True)
            pg.get_by_role("radio", name="30 days").click(); pg.wait_for_timeout(500)
            body = pg.inner_text("body")
            check("of 30 days" in body and "Today" in body, "trends 30 days")
            pg.screenshot(path="/tmp/trends30.png", full_page=True)
            try: pg.get_by_label("Back to home").dispatch_event("click")
            except Exception:
                pg.screenshot(path="/tmp/blocked.png"); print("BLOCKED", pg.inner_text("body")[:300]); raise
            pg.wait_for_timeout(300)
            pg.locator("button", has_text="ENERGY").first.click(); pg.wait_for_timeout(400)
            body = pg.inner_text("body")
            check("What's behind it" in body and "TODAY'S PLAN" in body.upper(), "energy details")
            check("Slept 7h 30m" in body, "energy reason mentions sleep")
            pg.screenshot(path="/tmp/energy17.png", full_page=True)
            pg.get_by_role("tab", name="Sleep").click(); pg.wait_for_timeout(300)
            body = pg.inner_text("body")
            check("Sleep coach" in body.replace("SLEEP COACH", "Sleep coach") and "Bed between" in body, "sleep coach")
            check("Chai/coffee after 6 PM" in body and "min" in body, "journal impact shows caffeine")
            pg.screenshot(path="/tmp/sleep17.png", full_page=True)
            pg.get_by_role("button", name="Phone in bed").click(); pg.wait_for_timeout(200)
            st = json.loads(pg.evaluate("localStorage.getItem('fs-v4')") or "{}")
            jt = [j for j in st.get("journal", []) if j.get("d") == key(0)]
            check(jt and "screen" in jt[0].get("t", []) and jt[0].get("q"), "today's journal tag saved")
            pg.get_by_role("tab", name="Effort").click(); pg.wait_for_timeout(300)
            body = pg.inner_text("body")
            check("Training status" in body.replace("TRAINING STATUS", "Training status") and any(x in body for x in ["Steady", "Building", "Big jump", "Lighter week", "Recharging", "Fresh start", "Getting to know you"]), "training status")
            pg.screenshot(path="/tmp/effort17.png", full_page=True)
            check(pg.locator("nav[aria-label=Main]").count() == 0, "bottom menu hidden on insights")
            pg.get_by_label("Back to home").dispatch_event("click"); pg.wait_for_timeout(300)
            # steps
            st = json.loads(pg.evaluate("localStorage.getItem('fs-v4')") or "{}")
            check(st.get("steps") == 615, "walking-only steps = 615 (got %s, raw %s)" % (st.get("steps"), raw))
            pg.evaluate("document.querySelector('button[aria-label^=\"Steps\"]') || 0")
            pg.locator("button").filter(has_text="steps").filter(has_not_text="AVG").first.click(); pg.wait_for_timeout(500)
            body = pg.inner_text("body")
            check("Ignore small movements" in body and "Counting walking only: 615" in body, "filter card")
            pg.get_by_role("button", name="Show step details").click(); pg.wait_for_timeout(200)
            check("ignored" in pg.inner_text("body") and "walking" in pg.inner_text("body"), "step details list")
            check("Steps by hour" in pg.inner_text("body"), "steps by hour chart")
            pg.screenshot(path="/tmp/walk17.png", full_page=True)
            pg.get_by_role("switch", name="Ignore small movements").click(); pg.wait_for_timeout(200)
            st = json.loads(pg.evaluate("localStorage.getItem('fs-v4')") or "{}")
            check(st.get("steps") == raw and st.get("stepFilter") is False, "filter off = raw %s (got %s)" % (raw, st.get("steps")))
            pg.get_by_role("switch", name="Ignore small movements").click(); pg.wait_for_timeout(200)
            st = json.loads(pg.evaluate("localStorage.getItem('fs-v4')") or "{}")
            check(st.get("steps") == 615, "filter back on")
            # sleep coach card in Activity > Sleep
            pg.get_by_role("tab", name="Sleep").click(); pg.wait_for_timeout(200)
            check("SLEEP COACH" in pg.inner_text("body"), "coach card in sleep tab")
            # v1.7.1 in-app dialog instead of the browser box
            pg.screenshot(path="/tmp/beforeback.png")
            pg.get_by_label("Back to home").dispatch_event("click"); pg.wait_for_timeout(300)
            pg.locator("nav button", has_text="Pro AI").first.click(); pg.wait_for_timeout(500)
            pg.locator("button", has_text="AI Form Check").first.click(); pg.wait_for_timeout(300)
            dl = pg.get_by_role("dialog")
            check(dl.count() == 1 and "AI Form Check" in dl.inner_text() and "Choose a workout" in dl.inner_text(), "form check uses in-app dialog")
            pg.screenshot(path="/tmp/dialog171.png")
            pg.get_by_role("button", name="Choose a workout").click(); pg.wait_for_timeout(300)
            check(pg.get_by_role("dialog").count() == 0 and "TODAY'S SCORES" in pg.inner_text("body"), "dialog action goes home")
            pg.locator("nav button", has_text="Profile").first.click(); pg.wait_for_timeout(400)
            rb = pg.locator("button", has_text="Reset")
            if rb.count():
                rb.last.click(); pg.wait_for_timeout(300)
                check("Reset all data?" in pg.get_by_role("dialog").inner_text(), "reset asks in-app")
                pg.get_by_role("button", name="Cancel").click(); pg.wait_for_timeout(200)
                st = json.loads(pg.evaluate("localStorage.getItem('fs-v4')") or "{}")
                check(st.get("onboarded") is True, "cancel keeps data")
            else:
                check(False, "reset button found")
        else:
            pg.wait_for_timeout(800)
            body = pg.inner_text("body")
            check("Good morning" in body and "Yesterday (tap any that happened)" in body, "wake sheet with journal")
            pg.get_by_role("button", name="Late dinner").click()
            pg.get_by_role("button", name="Stressful day").click()
            pg.locator("button[aria-pressed]", has_text="Fresh").click()
            pg.screenshot(path="/tmp/wake17.png", full_page=True)
            pg.get_by_role("button", name="Save sleep").click(); pg.wait_for_timeout(400)
            st = json.loads(pg.evaluate("localStorage.getItem('fs-v4')") or "{}")
            jt = [j for j in st.get("journal", []) if j.get("d") == key(0)]
            check(st.get("sleepHours", 0) > 7, "sleep saved (%s)" % st.get("sleepHours"))
            check(jt and set(jt[0]["t"]) == {"late_dinner", "stress"} and jt[0]["q"] and jt[0]["f"] == "fresh", "journal tags saved with sleep: %s" % jt)
            check("workout" in (jt[0].get("a") if jt else []), "auto tag workout yesterday")
        ctx.close()
    b.close()
print("UI: %d passed, %d failed, page errors: %d, native popups: %d" % (ok, bad, len(errors), len(native)))
for m in native[:5]: print("NATIVE POPUP:", m)
for e in errors[:5]: print("ERR", e)
