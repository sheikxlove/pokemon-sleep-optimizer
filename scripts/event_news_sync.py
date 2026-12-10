#!/usr/bin/env python3
"""
scripts/event_news_sync.py
Queries https://www.pokemonsleep.net/en/news/ at most once every 24 hours
(cached in eventNewsCache.json) and parses official Pokemon Sleep event
announcements (title, dates, live/upcoming status, and gameplay bonuses)
into canonical Event Planner config objects.
"""

import os
import re
import json
import time
import html as html_mod
import urllib.request
from datetime import datetime, date

NEWS_INDEX_URL = "https://www.pokemonsleep.net/en/news/"
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE_FILE = os.path.join(ROOT_DIR, "eventNewsCache.json")
STATIC_FEED_FILE = os.path.join(ROOT_DIR, "data", "officialEvents.json")
CACHE_TTL_SEC = 86400  # 24 hours (once per day)
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

MONTH_MAP = {
    "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
    "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12
}

TYPE_TO_BERRY = {
    "normal": "Persim", "fire": "Leppa", "water": "Oran", "electric": "Grepa",
    "grass": "Durin", "ice": "Rawst", "fighting": "Cheri", "poison": "Chesto",
    "ground": "Figy", "flying": "Pamtre", "psychic": "Mago", "bug": "Lum",
    "rock": "Sitrus", "ghost": "Bluk", "dragon": "Yache", "dark": "Wiki",
    "steel": "Belue", "fairy": "Pecha"
}


def http_get(url, timeout=15):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def clean_html_lines(raw_html):
    txt = re.sub(r"<script[^>]*>.*?</script>", "", raw_html, flags=re.S | re.I)
    txt = re.sub(r"<style[^>]*>.*?</style>", "", txt, flags=re.S | re.I)
    txt = re.sub(r"<(br|p|div|li|h[1-6]|tr)[^>]*>", "\n", txt, flags=re.I)
    txt = re.sub(r"<[^>]+>", " ", txt)
    txt = html_mod.unescape(txt)
    lines = []
    for line in txt.splitlines():
        s = re.sub(r"\s+", " ", line).strip()
        if s:
            lines.append(s)
    return lines


def parse_event_period(text, ref_year):
    """Extract start/end dates from 'Event Period: ... Dec. 21 (Mon) at 4:00 a.m. to Dec. 28 (Mon) at 3:59 a.m.'"""
    # Anchor right after "Event Period" when present so earlier dates (e.g. Dream Gift dates in Outline) aren't matched
    ep_idx = text.lower().find("event period")
    search_text = text[ep_idx:ep_idx + 220] if ep_idx != -1 else text
    m = re.search(
        r"([A-Z][a-z]{2,8})\.?\s+(\d{1,2})\s*\([^)]+\)[^•]{0,40}?(?:to|[-–—])\s*([A-Z][a-z]{2,8})\.?\s+(\d{1,2})\s*\([^)]+\)",
        search_text, re.I
    )
    if not m and ep_idx != -1:
        m = re.search(
            r"([A-Z][a-z]{2,8})\.?\s+(\d{1,2})\s*\([^)]+\).*?(?:to|[-–—])\s*([A-Z][a-z]{2,8})\.?\s+(\d{1,2})\s*\([^)]+\)",
            text, re.I
        )
    if not m:
        return None, None, ""
    m1_s, d1_s, m2_s, d2_s = m.group(1)[:3].lower(), int(m.group(2)), m.group(3)[:3].lower(), int(m.group(4))
    m1 = MONTH_MAP.get(m1_s)
    m2 = MONTH_MAP.get(m2_s)
    if not m1 or not m2:
        return None, None, ""
    y1 = ref_year
    y2 = ref_year + (1 if m2 < m1 else 0)
    try:
        start_d = date(y1, m1, d1_s)
        end_d = date(y2, m2, d2_s)
        label = f"{m.group(1).title()[:3]} {d1_s} - {m.group(3).title()[:3]} {d2_s}"
        return start_d.isoformat(), end_d.isoformat(), label
    except Exception:
        return None, None, ""


def extract_bonus_bullets(lines):
    """Collect bullet lines under 'Bonuses' up to the next major section."""
    bullets = []
    in_bonuses = False
    stop_headers = {"greater appearance rates", "details", "notes", "how to progress", "special missions", "limited-time"}
    for line in lines:
        low = line.lower().strip()
        if low == "bonuses" or low.startswith("bonuses "):
            in_bonuses = True
            continue
        if in_bonuses:
            if low in stop_headers or any(low.startswith(h) for h in stop_headers):
                break
            if line.startswith("•") or line.startswith("-") or line.startswith("—"):
                clean = line.lstrip("•- ").strip()
                if clean and not clean.startswith("—"):
                    bullets.append(clean)
            elif len(bullets) > 0 and len(line) < 180 and not line.endswith(":"):
                # Continuation of wrapped inline span inside a bullet
                bullets[-1] = (bullets[-1] + " " + line).strip()
    return bullets[:14]


def parse_bonuses_to_event_config(title, bullets):
    """Map official English event bonus bullet lines into our canonical eventPlanner.js config."""
    joined = " | ".join(bullets)
    low_all = (title + " " + joined).lower()

    rules = []
    cooking = {
        "dishStrengthMult": 1.0,
        "potSizeMult": 1.0,
        "potFlatBonus": 0,
        "basePotSize": 87,
        "bonusMealEnergy": False,
        "forcedDishCategory": "",
        "featuredIngredient": "",
        "featuredIngDishMult": 1.0,
        "extraTastyChanceBonus": 0
    }
    research = {
        "candyMult": 1.0,
        "dreamShardMult": 1.0,
        "sleepExpMult": 1.0,
        "drowsyPowerMult": 1.0,
        "candyBoostMode": "none"
    }
    berry_override = {
        "enabled": False,
        "useExpertSlots": False,
        "pinnedBerries": [],
        "expertMainBerry": "",
        "expertSubBerries": []
    }
    summary_chips = []

    # Detect target specialty or Pokémon type(s) across bullets
    # Canonical in-game rule: "All" specialty Pokemon (Mew, Darkrai) ALSO receive Berries/Ingredients/Skills specialty bonuses!
    def detect_rule_target(text_low):
        found_berries = []
        for t_name, b_name in TYPE_TO_BERRY.items():
            if re.search(rf"\b{t_name}-type\b", text_low):
                found_berries.append(b_name)
        if found_berries:
            return "berry_type", found_berries, []
        specs = []
        if re.search(r"\bskills?\s+specialty\b|\bskill\s+specialist", text_low):
            specs.extend(["Skills", "All"])
        if re.search(r"\bingredients?\s+specialty\b|\bingredient\s+specialist", text_low):
            specs.extend(["Ingredients", "All"])
        if re.search(r"\bberr(?:y|ies)\s+specialty\b|\bberry\s+specialist", text_low):
            specs.extend(["Berries", "All"])
        if specs:
            dedup_specs = []
            for s in specs:
                if s not in dedup_specs:
                    dedup_specs.append(s)
            return "specialty", [], dedup_specs
        return "all", [], []

    def target_prefix(t_mode, berries, specs):
        if t_mode == "berry_type" and berries:
            berry_to_type = {v: k.title() for k, v in TYPE_TO_BERRY.items()}
            return "/".join(berry_to_type.get(b, b) for b in berries) + ": "
        if t_mode == "specialty" and specs:
            return "/".join(specs) + ": "
        return ""

    # Aggregate rule modifiers by target key
    rule_buckets = {}

    def get_bucket(t_mode, berries, specs, skill_effects=None):
        se_tuple = tuple(sorted(skill_effects or []))
        key = (t_mode, tuple(sorted(berries)), tuple(sorted(specs)), se_tuple)
        if key not in rule_buckets:
            rule_buckets[key] = {
                "id": f"official_rule_{len(rule_buckets) + 1}",
                "enabled": True,
                "badgeEmoji": "",
                "targetMode": t_mode,
                "berries": list(berries),
                "specialties": list(specs),
                "skillEffects": list(skill_effects) if skill_effects else ["ingredients"],
                "berryStrengthMult": 1.0,
                "extraBerryDrop": 0,
                "extraIngDrop": 0,
                "extraSpecificIng": "",
                "extraSpecificIngQty": 0,
                "carryLimitBonus": 0,
                "carryLimitMult": 1.0,
                "helpingSpeedMult": 1.0,
                "skillTriggerMult": 1.0,
                "skillLevelBoost": 0,
                "skillEffectMult": 1.0,
                "skillEffectTarget": "all"
            }
        return rule_buckets[key]

    for b in bullets:
        bl = b.lower()
        t_mode, berries, specs = detect_rule_target(bl)
        pfx = target_prefix(t_mode, berries, specs)

        # 1. Main skill trigger chance multiplier (e.g. "multiplied by 1.5", "1.5 times", "×1.5", "x1.25")
        if "main skill" in bl and ("chance" in bl or "trigger" in bl or "activated" in bl) and "level" not in bl:
            m = re.search(r"(?:×|x|by)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*times", bl)
            if m:
                val = float(m.group(1) or m.group(2))
                if 1.05 <= val <= 5.0:
                    bk = get_bucket(t_mode, berries, specs)
                    bk["skillTriggerMult"] = max(bk["skillTriggerMult"], val)
                    summary_chips.append(f"{pfx}{val:g}x Skill Trigger")

        # 2. Main skill level boost (e.g. "Main skill level +3" or "boosted by 3")
        if "main skill" in bl and ("level" in bl or "lv." in bl):
            m = re.search(r"\+\s*(\d+)|by\s+(\d+)", bl)
            if m:
                val = int(m.group(1) or m.group(2))
                if 1 <= val <= 5:
                    bk = get_bucket(t_mode, berries, specs)
                    bk["skillLevelBoost"] = max(bk["skillLevelBoost"], val)
                    summary_chips.append(f"{pfx}+{val} Skill Lv")

        # 3. Dream Shards obtained through main skills multiplier (e.g. Dream Shard Week 1.5x; exclude sleep research bonuses)
        if "dream shard" in bl and "main skill" in bl and "researching" not in bl and "sleep research" not in bl:
            m = re.search(r"(?:×|x|by)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*times", bl)
            if m:
                val = float(m.group(1) or m.group(2))
                if 1.05 <= val <= 5.0:
                    bk = get_bucket("skill_effect", [], [], ["dream_shards"])
                    bk["skillEffectMult"] = max(bk["skillEffectMult"], val)
                    bk["skillEffectTarget"] = "dream_shards"
                    summary_chips.append(f"{val:g}x Skill Shards")

        # 4. Extra ingredient drops ("1 extra", "+1 ingredient", "extra ingredient") — exclude pot & sleep research
        if "ingredient" in bl and "researching" not in bl and "pot" not in bl and re.search(r"\+\s*[12]\b|\b[12]\s+extra\b|\bextra\s+ingredient", bl):
            val = 2 if re.search(r"\+\s*2\b|\b2\s+extra\b", bl) else 1
            bk = get_bucket(t_mode, berries, specs)
            bk["extraIngDrop"] = max(bk["extraIngDrop"], val)
            summary_chips.append(f"{pfx}+{val} Ing")

        # 4b. Extra specific ingredient drop (e.g. "bring an additional Snackable Nuts ×1")
        for ing_name in [
            "Snackable Nuts", "Glossy Avocado", "Plump Pumpkin", "Rousing Coffee",
            "Greengrass Corn", "Slowpoke Tail", "Large Leek", "Tasty Mushroom",
            "Soothing Cacao", "Fiery Herb", "Soft Potato", "Pure Oil",
            "Fancy Egg", "Snoozy Tomato", "Warming Ginger", "Bean Sausage",
            "Honey", "Greengrass Soybeans", "Moomoo Milk", "Fancy Apple"
        ]:
            if ing_name.lower() in bl and ("additional" in bl or "also bring" in bl) and ("×" in b or "x1" in bl or "1 " in bl):
                bk = get_bucket(t_mode, berries, specs)
                bk["extraSpecificIng"] = ing_name
                bk["extraSpecificIngQty"] = max(bk["extraSpecificIngQty"], 1)
                summary_chips.append(f"{pfx}+1 {ing_name}")

        # 4c. Extra berry drops (e.g. Buncha Berries "+1 extra Berry")
        if ("berry" in bl or "berries" in bl) and "favorite" not in bl and "carry" not in bl and re.search(r"\+\s*[12]\b|\b[12]\s+extra\b", bl):
            val = 2 if re.search(r"\+\s*2\b|\b2\s+extra\b", bl) else 1
            bk = get_bucket(t_mode, berries, specs)
            bk["extraBerryDrop"] = max(bk["extraBerryDrop"], val)
            summary_chips.append(f"{pfx}+{val} Berry")

        # 4d. Berry Burst / Skill Effect Multiplier (e.g. Buncha Berries "Berry Burst ... multiplied by 1.4")
        if "berry burst" in bl and ("multiplied" in bl or "times" in bl):
            m_bb = re.search(r"(?:×|x|by)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*times", bl)
            if m_bb:
                val = float(m_bb.group(1) or m_bb.group(2))
                if 1.05 <= val <= 4.0:
                    bk = get_bucket("skill_effect", [], [], ["berries"])
                    bk["skillEffectMult"] = max(bk["skillEffectMult"], val)
                    bk["skillEffectTarget"] = "berries"
                    summary_chips.append(f"{val:g}x Berry Burst")

        # 5. Favorite Berry pinning (e.g. "have Bluk Berries ... set as one of its favorite Berries")
        if "favorite berr" in bl:
            for b_name in TYPE_TO_BERRY.values():
                if re.search(rf"\b{b_name.lower()}\s+berr", bl):
                    berry_override["enabled"] = True
                    if b_name not in berry_override["pinnedBerries"]:
                        berry_override["pinnedBerries"].append(b_name)
                        summary_chips.append(f"{b_name} Fav")

        # 6. Dish strength multiplier — distinguish conditional featured-ingredient dishes (e.g. Bountiful Banquet Snackable Nuts) from global dish multipliers
        if ("dish" in bl or "meal" in bl or "cooking" in bl) and ("strength" in bl or "power" in bl) and "recipe list" not in bl and "example " not in bl:
            m = re.search(r"(?:×|x|by)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*times", bl)
            if m:
                val = float(m.group(1) or m.group(2))
                if 1.05 <= val <= 4.0:
                    matched_feat = None
                    for ing_name in [
                        "Snackable Nuts", "Glossy Avocado", "Plump Pumpkin", "Rousing Coffee",
                        "Greengrass Corn", "Slowpoke Tail", "Large Leek", "Tasty Mushroom",
                        "Soothing Cacao", "Fiery Herb", "Soft Potato", "Pure Oil",
                        "Fancy Egg", "Snoozy Tomato", "Warming Ginger", "Bean Sausage",
                        "Honey", "Greengrass Soybeans", "Moomoo Milk", "Fancy Apple"
                    ]:
                        if ing_name.lower() in bl:
                            matched_feat = ing_name
                            break
                    if matched_feat:
                        cooking["featuredIngredient"] = matched_feat
                        cooking["featuredIngDishMult"] = max(cooking["featuredIngDishMult"], val)
                        summary_chips.append(f"{matched_feat}: {val:g}x Dish")
                    elif not cooking["featuredIngredient"]:
                        cooking["dishStrengthMult"] = max(cooking["dishStrengthMult"], val)
                        summary_chips.append(f"{val:g}x Dish Str")

        # 7. Pot size multiplier ("pot capacity ... 1.5 times" / "2 times larger") and flat pot bonus ("fit 30 extra ingredients")
        if "pot" in bl and ("capacity" in bl or "size" in bl or "expand" in bl or "larger" in bl or "extra ingredient" in bl or "fit " in bl):
            # Strip parenthetical Sunday note (e.g. "(or 4 times larger on Sunday only)") so weekday 2.0x is captured cleanly
            bl_pot = re.sub(r"\([^)]*sunday[^)]*\)", "", bl)
            m_mult = re.search(r"(?:×|x|by)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*times", bl_pot)
            if m_mult:
                val = float(m_mult.group(1) or m_mult.group(2))
                if 1.1 <= val <= 4.0:
                    cooking["potSizeMult"] = max(cooking["potSizeMult"], val)
                    summary_chips.append(f"{val:g}x Pot")
            m_flat = re.search(r"(?:fit|add|plus|\+)\s*(\d{1,3})\s*(?:extra|more|additional)?\s*ingredient", bl)
            if m_flat:
                fval = int(m_flat.group(1))
                if 5 <= fval <= 100:
                    cooking["potFlatBonus"] = max(cooking["potFlatBonus"], fval)
                    summary_chips.append(f"+{fval} Pot")

        # 7b. Forced Dish Category ("Anything!" / "Salads" / "Desserts" / "Curries")
        if ("anything!" in bl or "any dish" in bl) and ("dish" in bl or "snorlax" in bl):
            cooking["forcedDishCategory"] = "ALL"
            summary_chips.append("All Dishes")
        elif "set to" in bl and ("salad" in bl or "dessert" in bl or "curr" in bl):
            if "salad" in bl:
                cooking["forcedDishCategory"] = "Salad"
                summary_chips.append("Salad Only")
            elif "dessert" in bl:
                cooking["forcedDishCategory"] = "Dessert"
                summary_chips.append("Dessert Only")
            elif "curr" in bl:
                cooking["forcedDishCategory"] = "Curry"
                summary_chips.append("Curry Only")

        # 8. Carry limit bonus (flat +N or multiplier 1.5x)
        if "carry limit" in bl or "can carry" in bl:
            m_mult = re.search(r"(?:multiplied\s+by|×|x)\s*(\d+\.\d+)|(\d+\.\d+)\s*times", bl)
            if m_mult:
                cval = float(m_mult.group(1) or m_mult.group(2))
                if 1.1 <= cval <= 3.0:
                    bk = get_bucket(t_mode, berries, specs)
                    bk["carryLimitMult"] = max(bk["carryLimitMult"], cval)
                    summary_chips.append(f"{pfx}{cval:g}x Carry")
            else:
                m = re.search(r"\+\s*(\d+)|by\s+(\d+)", bl)
                if m:
                    val = int(m.group(1) or m.group(2))
                    if 1 <= val <= 30:
                        bk = get_bucket(t_mode, berries, specs)
                        bk["carryLimitBonus"] = max(bk["carryLimitBonus"], val)
                        summary_chips.append(f"{pfx}+{val} Carry")

        # 9. Meal energy recovery bonus ("recover 5 additional Energy from dishes / meals")
        if "energy" in bl and ("meal" in bl or "cook" in bl or "dish" in bl) and ("+5" in bl or "5 additional" in bl or "recover" in bl):
            cooking["bonusMealEnergy"] = True
            summary_chips.append("+5 Meal En")

        # 10. Informational Sleep Research & Candy Boost bonuses (do not alter Snorlax Strength math)
        if "mini candy boost" in bl:
            research["candyBoostMode"] = "mini"
        elif "candy boost" in bl and research["candyBoostMode"] == "none":
            research["candyBoostMode"] = "full"
        if ("candies" in bl or "candy" in bl) and ("research" in bl or "researching" in bl or "sleep research" in bl):
            m_rc = re.search(r"(?:×|x|by)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*times", bl)
            if m_rc:
                val = float(m_rc.group(1) or m_rc.group(2))
                if 1.1 <= val <= 5.0:
                    research["candyMult"] = max(research["candyMult"], val)
        if "dream shard" in bl and ("research" in bl or "researching" in bl or "sleep research" in bl) and "main skill" not in bl:
            m_rs = re.search(r"(?:×|x|by)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*times", bl)
            if m_rs:
                val = float(m_rs.group(1) or m_rs.group(2))
                if 1.1 <= val <= 5.0:
                    research["dreamShardMult"] = max(research["dreamShardMult"], val)
        if "sleep exp" in bl:
            m_se = re.search(r"(?:×|x|by)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*times", bl)
            if m_se:
                val = float(m_se.group(1) or m_se.group(2))
                if 1.1 <= val <= 5.0:
                    research["sleepExpMult"] = max(research["sleepExpMult"], val)
        if "drowsy power" in bl:
            m_dp = re.search(r"(?:×|x|by)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*times", bl)
            if m_dp:
                val = float(m_dp.group(1) or m_dp.group(2))
                if 1.1 <= val <= 5.0:
                    research["drowsyPowerMult"] = max(research["drowsyPowerMult"], val)

    rules = list(rule_buckets.values())
    has_gameplay_bonus = (
        len(rules) > 0
        or berry_override["enabled"]
        or cooking["dishStrengthMult"] > 1.0
        or cooking["potSizeMult"] > 1.0
        or cooking["potFlatBonus"] > 0
        or cooking["bonusMealEnergy"]
        or cooking["forcedDishCategory"] != ""
        or (cooking["featuredIngredient"] != "" and cooking["featuredIngDishMult"] > 1.0)
    )

    # Deduplicate summary chips preserving order
    dedup_chips = []
    for c in summary_chips:
        if c not in dedup_chips:
            dedup_chips.append(c)

    config = {
        "presetId": "official:" + re.sub(r"[^a-z0-9]+", "_", title.lower()).strip("_")[:48],
        "officialTitle": title,
        "spotlightTypes": ["Ghost"],
        "rules": rules,
        "berryOverride": berry_override,
        "cooking": cooking,
        "research": research
    }
    return config, has_gameplay_bonus, dedup_chips


def extract_event_banner_image(raw_html):
    """Extract the official Pokemon Sleep event banner artwork URL from the article HTML."""
    m = re.search(r'https://view\.sleep\.pokemon\.co\.jp/news/image/[^"\'\s>]+?\.(?:png|jpg|jpeg|webp)', raw_html, re.I)
    if m:
        return m.group(0)
    return ""


def sync_official_events(force=False):
    now_ts = time.time()
    if not force and os.path.exists(CACHE_FILE):
        try:
            with open(CACHE_FILE, "r", encoding="utf-8") as f:
                cached = json.load(f)
            if (now_ts - float(cached.get("fetchedAt", 0))) < CACHE_TTL_SEC:
                return cached
        except Exception:
            pass

    today = date.today()
    events = []
    error_msg = None
    try:
        index_urls = [
            NEWS_INDEX_URL,
            "https://www.pokemonsleep.net/en/news/category/event/",
            "https://www.pokemonsleep.net/en/news/category/campaign/"
        ]
        seen_urls = set()
        candidates = []
        for idx_url in index_urls:
            try:
                index_html = http_get(idx_url, timeout=12)
            except Exception:
                continue
            for m in re.finditer(r'<a[^>]+href="(https://www\.pokemonsleep\.net/en/news/\d+/)"[^>]*>(.*?)</a>', index_html, re.S):
                url = m.group(1)
                if url in seen_urls:
                    continue
                seen_urls.add(url)
                inner = html_mod.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", m.group(2)))).strip()
                low = inner.lower()
                if "bundle" in low:
                    continue
                is_event_cat = ("new events" in low) or ("special campaigns" in low) or ("event:" in low) or ("/category/event/" in idx_url) or ("/category/campaign/" in idx_url)
                if not is_event_cat:
                    continue
                date_m = re.search(r"(\d{4})/(\d{2})/(\d{2})", inner)
                pub_year = int(date_m.group(1)) if date_m else today.year
                pub_date = f"{date_m.group(1)}-{date_m.group(2)}-{date_m.group(3)}" if date_m else today.isoformat()
                title = re.sub(r"^.*?-->\s*", "", inner).strip()
                title = re.sub(r"^(?:New Events|Special Campaigns)\s*\d{4}/\d{2}/\d{2}\s*", "", title, flags=re.I).strip()
                title = re.sub(r"^Event:\s*", "", title, flags=re.I).strip()
                candidates.append((url, title, pub_date, pub_year))
                if len(candidates) >= 16:
                    break
            if len(candidates) >= 16:
                break

        for url, title, pub_date, pub_year in candidates:
            try:
                page_html = http_get(url, timeout=15)
                lines = clean_html_lines(page_html)
                joined_text = " ".join(lines[:120])
                start_iso, end_iso, period_label = parse_event_period(joined_text, pub_year)
                bullets = extract_bonus_bullets(lines)
                image_url = extract_event_banner_image(page_html)
                config, has_gameplay_bonus, summary_chips = parse_bonuses_to_event_config(title, bullets)

                status = "upcoming"
                if start_iso and end_iso:
                    sd = date.fromisoformat(start_iso)
                    ed = date.fromisoformat(end_iso)
                    if sd <= today <= ed:
                        status = "live"
                    elif today > ed:
                        status = "ended"
                    else:
                        status = "upcoming"

                events.append({
                    "id": config["presetId"],
                    "title": title,
                    "url": url,
                    "imageUrl": image_url,
                    "publishedDate": pub_date,
                    "startDate": start_iso,
                    "endDate": end_iso,
                    "periodLabel": period_label or pub_date,
                    "status": status,
                    "hasGameplayBonus": has_gameplay_bonus,
                    "summaryChips": summary_chips,
                    "rawBonuses": bullets[:6],
                    "config": config
                })
            except Exception:
                continue
    except Exception as e:
        error_msg = str(e)

    # Sort: live first, then upcoming (soonest first), then ended (most recent first)
    def sort_key(ev):
        st = ev["status"]
        sd = ev.get("startDate") or "0000-00-00"
        if st == "live":
            return (0, sd)
        if st == "upcoming":
            return (1, sd)
        # Ended: invert date string so most recent appears first
        inv = "".join(chr(255 - ord(c)) for c in sd)
        return (2, inv)
    events.sort(key=sort_key)

    payload = {
        "fetchedAt": now_ts,
        "fetchedAtIso": datetime.now().isoformat(timespec="seconds"),
        "sourceUrl": NEWS_INDEX_URL,
        "ttlSeconds": CACHE_TTL_SEC,
        "error": error_msg,
        "events": events
    }
    try:
        with open(CACHE_FILE, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
    except Exception:
        pass
    try:
        os.makedirs(os.path.dirname(STATIC_FEED_FILE), exist_ok=True)
        with open(STATIC_FEED_FILE, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
    except Exception:
        pass
    return payload


if __name__ == "__main__":
    import sys
    force_flag = "--force" in sys.argv
    res = sync_official_events(force=force_flag)
    print(f"Synced {len(res.get('events', []))} official events (error={res.get('error')})")
    for ev in res.get("events", []):
        print(f"  [{ev['status'].upper():8}] {ev['title']} ({ev['periodLabel']}) -> chips={ev['summaryChips']} gameplay={ev['hasGameplayBonus']}")
