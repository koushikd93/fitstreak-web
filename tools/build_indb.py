"""Build src/foodDbIndb.js for FitStreak from the Indian Nutrient Databank (INDB).

Source: Vijayakumar A, Dubasi HB, Awasthi A, Jaacks LM. Development of an Indian Food
Composition Database. Curr Dev Nutr 2024;8(7):103790. Data: github.com/lindsayjaacks/Indian-Nutrient-Databank-INDB-

Usage: python3 -I build_indb.py <path to INDB.xlsx> <output .js>
"""
import json
import re
import sys

import openpyxl

SRC, OUT = sys.argv[1], sys.argv[2]

# Items that are ingredients, bases or not something a person "eats" as a logged item
EXCLUDE = re.compile(
    r"\b(stock|consomm|white sauce|brown sauce|bread sauce|tartare|barbeque sauce|hot cherry sauce|chocolate sauce|"
    r"icing|filling|short crust|flan pastry|baghar|tadka|garam masala|chat masala|kashmiri masala|rasam powder|"
    r"sambar powder|panch phoran|spice blend|masala$|pav bhaji masala|infant|shishu|cereal mix|pulse mix|"
    r"amylase|premix|vegetable mix|sajina|banana groundnut paste|tomato puree|home made plain noodles|"
    r"home made egg noodles|french dressing|mayonnaise|curd dressing|tomato aspic|green chilli sauce)\b",
    re.I,
)

DRINK = re.compile(r"\b(tea|coffee|chai|kehwa|lassi|milkshake|shake|juice|sharbat|sherbet|squash|punch|smoothie|"
                   r"drink|jal jeera|jaljeera|mintade|gingo|thandai|kanji|canjee|panna|lemonade|buttermilk|chaas|"
                   r"milk$|doodh|cooler|soda|mocktail|water|pani)\b", re.I)
SWEET = re.compile(r"\b(kheer|payasam|halwa|burfi|barfi|ladoo|laddu|ladoos|jamun|rasgulla|rasmalai|chum chum|"
                   r"sandesh|cake|gateau|pastry|pastries|cookie|cookies|biscuit|tart|pie|pudding|custard|ice cream|"
                   r"souffle|mousse|pavlova|jam|jelly|murabba|marmalade|preserves|chikki|brittle|shrikhand|rabri|"
                   r"malpua|kesari|putharekulu|chhena|sweet|dessert|sunday|sundae|whip|fool|melba|alaska|flan|"
                   r"cream buns|cream horns|swiss roll|peda|imarti|jalebi|gujiya|sheera|phirni|firni|candy|"
                   r"butterscotch|delight|bavarian)\b", re.I)
BREAKFAST = re.compile(r"\b(porridge|daliya|dalia|cornflakes|flakes|oats|oatmeal|upma|poha|chiwda|idli|dosa|"
                       r"uttapam|appam|cheela|chilla|omelette|omlet|bhujia \(indian|egg bhurji|bhurji|parantha|"
                       r"paratha|thepla|puttu|pesarattu|pancake|khakhra|handvo|dhokla|sago khitchdi|"
                       r"sabudana khitchdi|muesli|granola|toast)\b", re.I)
SNACK = re.compile(r"\b(sandwich|pakora|pakoda|pakode|samosa|kachori|cutlet|vada|vadas|tikki|kebab|kabab|"
                   r"tikka|patties|puffs|namak paras|mathri|muthias|chaat|chat|sev|papdi|roll|straws|aigrettes|"
                   r"chutney|pickle|achaar|achar|aachar|dip|raita|salad|soup|shoraba|nests|manchurian|65|"
                   r"finger|horns|chips|makhana|murmura|bhel|nuggets)\b", re.I)
FRUIT = re.compile(r"^(stewed fruit|fruit salad|fruit delight)", re.I)


def category(name):
    n = name.lower()
    if FRUIT.search(n):
        return "fruit"
    # meals named with milk desserts first, then drinks
    if SWEET.search(n) and not re.search(r"\b(soup|sandwich|pakora|cutlet)\b", n):
        return "sweet"
    if DRINK.search(n) and not re.search(r"\b(chicken|egg|cake|soup|fish|prawn|mutton|paneer|curry|kofta)\b", n):
        return "drink"
    if BREAKFAST.search(n):
        return "breakfast"
    if SNACK.search(n):
        return "snack"
    return "lunch"  # dals, sabzis, curries, rice, breads: main meals (lunch or dinner)


UNIT_FIX = {
    "tall glass": "glass", "soup bowl": "bowl", "small bowl": "small bowl", "curry bowl": "bowl",
    "tea cup": "cup", "toasted triangle": "triangle", "large slice": "slice", "souffle dish": "dish",
    "souffle cup": "cup", "small mould": "mould", "ice cream cup": "cup", "tablespoon": "tbsp",
}


def clean_name(name):
    n = re.sub(r"\s+", " ", str(name)).strip()
    n = n.replace("omelette/omlet", "omelette").replace("parantha/paratha", "paratha")
    n = n.replace("pakora/pakoda", "pakora").replace("cheela/chilla", "cheela").replace("chilla/cheela", "cheela")
    n = n.replace("khitchdi/khichri", "khichdi").replace("khichdi/khichri", "khichdi").replace("khichri/khichdi", "khichdi")
    n = n.replace("Espreso", "Espresso").replace("Hawain", "Hawaiian").replace("Paaner", "Paneer")
    n = n.replace("chocholate", "chocolate")
    return n[0].upper() + n[1:]


def r1(x):
    return round(float(x or 0), 1)


# ── Quality gates ──
# INDB recipes keep ALL the frying oil and some "servings" are a whole recipe (a whole tandoori
# chicken, an 840 g "plate" of pulao). Those numbers would mislead users, so:
# 1. drop items whose energy per 100 g is above a believable ceiling for their category,
# 2. when one serving weighs more than is believable, show the item per 100 g instead.
FRIED = re.compile(r"\b(poori|puri|pakora|pakode|pakoda|pakodies|samosa|bhatura|cutlet|cutlets|vada|vadas|bonda|"
                   r"kachori|fried|fry|chips|jamun|malpua|mathri|namak paras|kofta|koftas|fritter|scotch egg|"
                   r"finger|crispy|gunjia|gujiya|chop|chops|muthias|manchurian|65|orly|tikki|bhel|papdi)\b", re.I)
BREAD = re.compile(r"\b(chapati|roti|paratha|naan|kulcha|thepla|khakhra|bread|toast|pizza|sandwich|burger)\b", re.I)
DENSE_OK = re.compile(r"\b(burfi|barfi|ladoo|ladoos|laddu|chikki|brittle|biscuit|cookie|cookies|cake|halwa|"
                      r"peanut|almond|walnut|cashew|chutney|pickle|achaar|achar|aachar|jam|murabba|"
                      r"marmalade|preserves|sev|khakhra|granola)\b", re.I)
MAX_PER100 = {"drink": 150, "lunch": 260, "breakfast": 300, "snack": 380, "sweet": 420, "fruit": 150}
MAX_GRAMS = {"bowl": 300, "small bowl": 200, "plate": 400, "dish": 350, "glass": 350, "cup": 250,
             "piece": 120, "biscuit": 40, "cookie": 40, "ladoo": 60, "burfi": 60, "chapati": 60, "roti": 60,
             "idli": 60, "slice": 120, "puff": 120, "sandwich": 200, "egg": 200, "default": 250}


def believable(name, cat, per100):
    if per100 is None:
        return False
    lim = MAX_PER100[cat]
    if BREAD.search(name):
        lim = max(lim, 380)
    if DENSE_OK.search(name):
        lim = max(lim, 560)
    if FRIED.search(name) and per100 > 450:  # oil fully counted
        return False
    return per100 <= lim


wb = openpyxl.load_workbook(SRC, read_only=True)
rows = list(wb.worksheets[0].iter_rows(values_only=True))
h = {k: i for i, k in enumerate(rows[0])}
out, seen, skipped = [], set(), 0
for r in rows[1:]:
    name = r[h["food_name"]]
    if not name or EXCLUDE.search(str(name)):
        skipped += 1
        continue
    nm = clean_name(name)
    cat = category(nm)
    per100 = r[h["energy_kcal"]]
    if not believable(nm, cat, per100):
        skipped += 1
        continue
    unit = r[h["servings_unit"]]
    us = r[h["unit_serving_energy_kcal"]]
    grams = 100 * us / per100 if (unit and us and per100) else None
    unit = UNIT_FIX.get(str(unit).strip().lower(), str(unit).strip().lower()) if unit else None
    if unit in ("ml", "box", "jar", "bottle"):
        unit = None
    if unit and grams and 5 <= grams <= MAX_GRAMS.get(unit, MAX_GRAMS["default"]):
        cal = us
        p, c, f, fib = (r[h["unit_serving_protein_g"]], r[h["unit_serving_carb_g"]],
                        r[h["unit_serving_fat_g"]], r[h["unit_serving_fibre_g"]])
        serving = f"1 {unit} (~{int(round(grams / 5.0) * 5)} g)"
    else:
        cal, p, c, f, fib = (per100, r[h["protein_g"]], r[h["carb_g"]], r[h["fat_g"]], r[h["fibre_g"]])
        serving = "100 g"
    if cal is None or float(cal) <= 0:
        skipped += 1
        continue
    key = nm.lower()
    if key in seen:
        continue
    seen.add(key)
    out.append({
        "name": nm, "serving": serving, "cal": int(round(float(cal))), "protein": r1(p), "carbs": r1(c),
        "fat": r1(f), "fibre": r1(fib), "category": cat, "region": "INDB", "code": r[h["food_code"]],
    })

out.sort(key=lambda x: (x["category"], x["name"]))
cats = {}
for x in out:
    cats[x["category"]] = cats.get(x["category"], 0) + 1

header = (
    "// Generated by tools/build_indb.py — do not edit by hand.\n"
    "// Nutrition per serving from the Indian Nutrient Databank (INDB): Vijayakumar A, Dubasi HB, Awasthi A,\n"
    "// Jaacks LM. Development of an Indian Food Composition Database. Curr Dev Nutr 2024;8(7):103790.\n"
    f"// {len(out)} dishes. Categories: {json.dumps(cats)}\n"
    "// Loaded lazily by the Food tab: const { INDB_FOODS } = await import(\"./foodDbIndb.js\")\n"
)
body = "export const INDB_FOODS=[\n" + ",\n".join(json.dumps(x, ensure_ascii=True, separators=(",", ":")) for x in out) + "\n];\n"
with open(OUT, "w", encoding="utf-8") as fh:
    fh.write(header + body)
print(len(out), "items,", skipped, "skipped", cats)
