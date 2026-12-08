#!/usr/bin/env python3
"""
scripts/collect_sleep_data.py
Repeatable data collector for Pokemon Sleep Optimizer:
  1. Collects all ~257 species from RaenonX Pokedex (https://pks.raenonx.cc/en/pokedex)
     including empirical ingredientSplit & skillPercent from /en/pokedex/<id>.
  2. Downloads all missing Pokemon sprites from Serebii (https://www.serebii.net/pokemonsleep/pokemon.shtml)
     into assets/pokemon/.
  3. Collects all 7 Research Areas (Snorlax Rank Basic 1 - Master 20 thresholds, unlock goals,
     and available Pokemon by Sleep Type) from Serebii into src/researchAreasData.js.
"""

import os
import re
import json
import time
import html as html_mod
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
CACHE_DIR = os.environ.get("SLEEP_COLLECT_CACHE", "/tmp/sleep_collect_cache")
os.makedirs(CACHE_DIR, exist_ok=True)

SPECIALTY_MAP = {
    "berry": "Berries",
    "ingredient": "Ingredients",
    "skill": "Skills",
    "all": "All",
}

# Canonical mapping from RaenonX MainSkill.Name -> our codebase MAIN_SKILLS_DATA names
SKILL_NAME_NORMALIZE = {
    "Charge Strength S": "Charge Strength S",
    "Charge Strength M": "Charge Strength M",
    "Dream Shard Magnet S": "Dream Shard Magnet S",
    "Energizing Cheer S": "Energizing Cheer S",
    "Charge Energy S": "Charge Energy S",
    "Energy for Everyone S": "Energy for Everyone S",
    "Extra Helpful S": "Extra Helpful S",
    "Ingredient Magnet S": "Ingredient Magnet S",
    "Cooking Power-Up S": "Cooking Power-Up S",
    "Metronome": "Metronome",
    "Tasty Chance S": "Tasty Chance S",
    "Helper Boost": "Helper Boost",
    "Stockpile": "Stockpile (Charge Strength S)",
    "Berry Burst": "Berry Burst",
    "Moonlight": "Moonlight (Charge Energy S)",
    "Skill Copy": "Skill Copy",
    "Transform": "Transform (Skill Copy)",
    "Mimic": "Mimic (Skill Copy)",
    "Disguise": "Disguise (Berry Burst)",
    "Lunar Blessing": "Lunar Blessing (Energy for Everyone S)",
    "Bad Dreams": "Bad Dreams (Charge Strength M)",
    "Super Luck": "Super Luck (Ingredient Draw S)",
    "Hyper Cutter": "Hyper Cutter (Ingredient Draw S)",
    "Plus": "Plus (Ingredient Magnet S)",
    "Minus": "Minus (Cooking Power-Up S)",
    "Ingredient Draw S": "Ingredient Draw S",
    "Present": "Present (Ingredient Magnet S)",
    "Nuzzle": "Nuzzle (Energizing Cheer S)",
    "Bulk Up": "Bulk Up (Cooking Assist S)",
    "Berry Juice": "Berry Juice (Energy for Everyone S)",
    "Heal Pulse": "Heal Pulse (Energizing Cheer S)",
    "Draco Meteor": "Draco Meteor (Berry Burst)",
    "Aura Sphere": "Aura Sphere (Dream Shard Magnet S)",
    "Psystrike": "Psystrike (Berry Zone)",
    "Mystical Fire": "Mystical Fire (Cooking Advance S)",
    "Skillful Help S": "Skillful Help S",
    "Versatile": "Versatile (Metronome)",
}

# Serebii Research Areas metadata
RESEARCH_AREAS_META = [
    {
        "name": "Greengrass Isle",
        "slug": "greengrassisle",
        "unlockGoal": 0,
        "favoriteBerries": [],
        "isRandomBerries": True,
        "art": "assets/Islands/Greengrass_Isle.png",
    },
    {
        "name": "Cyan Beach",
        "slug": "cyanbeach",
        "unlockGoal": 20,
        "favoriteBerries": ["Oran", "Pecha", "Pamtre"],
        "isRandomBerries": False,
        "art": "assets/Islands/Cyan_Beach.png",
    },
    {
        "name": "Taupe Hollow",
        "slug": "taupehollow",
        "unlockGoal": 70,
        "favoriteBerries": ["Figy", "Leppa", "Sitrus"],
        "isRandomBerries": False,
        "art": "assets/Islands/Taupe_Hollow.png",
    },
    {
        "name": "Snowdrop Tundra",
        "slug": "snowdroptundra",
        "unlockGoal": 150,
        "favoriteBerries": ["Wiki", "Persim", "Rawst"],
        "isRandomBerries": False,
        "art": "assets/Islands/Snowdrop_Tundra.png",
    },
    {
        "name": "Lapis Lakeside",
        "slug": "lapislakeside",
        "unlockGoal": 240,
        "favoriteBerries": ["Mago", "Durin", "Cheri"],
        "isRandomBerries": False,
        "art": "assets/Islands/Lapis_Lakeside.png",
    },
    {
        "name": "Old Gold Power Plant",
        "slug": "oldgoldpowerplant",
        "unlockGoal": 340,
        "favoriteBerries": ["Grepa", "Bluk", "Belue"],
        "isRandomBerries": False,
        "art": "assets/Islands/Old_Gold_Power_Plant.png",
    },
    {
        "name": "Amber Canyon",
        "slug": "ambercanyon",
        "unlockGoal": 450,
        "favoriteBerries": ["Chesto", "Lum", "Yache"],
        "isRandomBerries": False,
        "art": "assets/Islands/Amber_Canyon.png",
    },
]


def http_get(url, timeout=20, binary=False):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        data = r.read()
        return data if binary else data.decode("utf-8", errors="replace")


def decode_rsc(html_text):
    chunks = re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)', html_text, re.S)
    parts = []
    for c in chunks:
        try:
            parts.append(json.loads('"' + c + '"'))
        except Exception:
            pass
    return "".join(parts)


def make_key(name):
    s = name.lower().strip()
    s = s.replace("'", "").replace("’", "").replace(".", "")
    s = re.sub(r"[^a-z0-9]+", "_", s).strip("_")
    return s


def load_existing_pokemon_keys():
    with open("src/pokemonData.js", "r", encoding="utf-8") as f:
        txt = f.read()
    # Extract existing keys and their dex/name
    keys = set(re.findall(r'^  "([^"]+)": \{\n    "id":', txt, re.M))
    dex_names = {}
    for m in re.finditer(r'^  "([^"]+)": \{\n    "id": ([^,\n]+),\n    "dex": ([^,\n]+),\n    "name": "([^"]+)"', txt, re.M):
        k, pid, dex, nm = m.group(1), m.group(2).strip('"'), m.group(3).strip('"'), m.group(4)
        dex_names[k] = {"id": pid, "dex": dex, "name": nm}
    return keys, dex_names


def fetch_raenonx_params(pokemon_id):
    cache_file = os.path.join(CACHE_DIR, f"rx_{pokemon_id}.json")
    if os.path.exists(cache_file):
        with open(cache_file, "r", encoding="utf-8") as f:
            return json.load(f)
    url = f"https://pks.raenonx.cc/en/pokedex/{pokemon_id}"
    try:
        html_text = http_get(url, timeout=20)
        full = decode_rsc(html_text)
        m = re.search(r'"pokemonProducingParams":(\{[^}]+\})', full)
        if m:
            obj = json.loads(m.group(1))
            with open(cache_file, "w", encoding="utf-8") as f:
                json.dump(obj, f)
            return obj
    except Exception as e:
        return {"error": str(e), "pokemonId": str(pokemon_id)}
    return {"pokemonId": str(pokemon_id), "ingredientSplit": 0.20, "skillPercent": 2.0}


def collect_raenonx():
    print("[1/3] Fetching RaenonX Pokedex master list...")
    html_text = http_get("https://pks.raenonx.cc/en/pokedex", timeout=25)
    full = decode_rsc(html_text)
    dec = json.JSONDecoder()

    p_idx = full.find('"pokedexData":[')
    pokedex_arr, _ = dec.raw_decode(full, p_idx + len('"pokedexData":'))

    pn_idx = full.find('"PokemonName":{')
    g_idx = full.rfind('"Game":{', 0, pn_idx)
    game_i18n, _ = dec.raw_decode(full, g_idx + len('"Game":'))

    berry_map = {k: v.replace(" Berry", "").strip() for k, v in game_i18n.get("Berry", {}).items()}
    food_map = game_i18n.get("Food", {}).get("Name", {})
    skill_map = game_i18n.get("MainSkill", {}).get("Name", {})
    sleep_map = game_i18n.get("SleepType", {})
    name_map = game_i18n.get("PokemonName", {})
    pattern_map = game_i18n.get("PokemonPattern", {})

    existing_keys, existing_meta = load_existing_pokemon_keys()
    # Build lookup by existing name (normalized) and existing id/dex
    existing_by_norm_name = {make_key(v["name"]): k for k, v in existing_meta.items()}

    all_entries = []
    missing_ids = []

    for item in pokedex_arr:
        rx_id = str(item.get("id"))
        pokedex_id = item.get("pokedexId")
        base_dex = item.get("basePokedexId") or pokedex_id
        cur_pat = item.get("currentPattern") or {}
        i18n_id = str(cur_pat.get("i18nId") or pokedex_id)
        base_name = name_map.get(i18n_id) or name_map.get(str(pokedex_id)) or f"Pokemon {pokedex_id}"

        # Detect regional / costume / size variants from pattern_map or i18nId
        pat_name = pattern_map.get(i18n_id) or pattern_map.get(rx_id) or ""
        display_name = base_name.strip()
        if pat_name and pat_name.lower() not in display_name.lower():
            display_name = f"{display_name} ({pat_name})"

        key = make_key(display_name)
        ssd = item.get("serverSideData") or {}
        stats = item.get("stats") or {}
        evo = item.get("evolution") or {}

        berry_name = berry_map.get(str(item.get("berry")), "Grepa")
        sleep_type = sleep_map.get(str(item.get("sleepType")), "Dozing")
        raw_spec = (ssd.get("specialty") or "berry").lower()
        specialty = SPECIALTY_MAP.get(raw_spec, "Berries")
        raw_skill = skill_map.get(str(ssd.get("mainSkillId")), "Charge Strength S")
        main_skill = SKILL_NAME_NORMALIZE.get(raw_skill, raw_skill)

        # Ingredients Lv.1 / Lv.30 / Lv.60
        raw_ings = ssd.get("ingredients") or {}
        ing_out = {"lvl1": [], "lvl30": [], "lvl60": []}
        for lv_key, out_key in [("1", "lvl1"), ("30", "lvl30"), ("60", "lvl60")]:
            for ing in raw_ings.get(lv_key, []):
                ing_name = food_map.get(str(ing.get("id")), "Fancy Apple")
                ing_out[out_key].append({"name": ing_name, "count": int(ing.get("qty") or 1)})

        freq_s = int(ssd.get("helpFrequencyBaseSec") or 3600)
        carry = int(stats.get("maxCarry") or 12)
        stage = int(evo.get("stage") or 1)
        stage_to_final = int(evo.get("stageToFinal") or 0)
        evo_line_id = evo.get("evoLineId")

        # Determine dex string (handle form variants like Alolan Vulpix, Hisuian Growlithe, Pumpkaboo sizes, etc.)
        dex_val = base_dex
        if rx_id != str(base_dex):
            # Keep form tag for sprite resolution
            dex_val = f"{str(base_dex).zfill(3)}-{rx_id}"

        already_exists = (key in existing_keys) or (key in existing_by_norm_name)
        # Special alias checks for existing variants
        alias_checks = [
            key.replace("vulpix_alolan", "alolan_vulpix"),
            key.replace("ninetales_alolan", "alolan_ninetales"),
            key.replace("wooper_paldean", "paldean_wooper"),
            key.replace("toxtricity_amped", "toxtricity_amped"),
            key.replace("toxtricity_low_key", "toxtricity_low_key"),
            key.replace("spheal_holiday", "spheal_holiday"),
        ]
        if any(a in existing_keys or a in existing_by_norm_name for a in alias_checks):
            already_exists = True

        entry = {
            "rx_id": rx_id,
            "key": key,
            "id": int(base_dex) if str(dex_val).isdigit() else dex_val,
            "dex": int(base_dex) if str(dex_val).isdigit() else dex_val,
            "base_dex": int(base_dex),
            "name": display_name,
            "specialty": specialty,
            "berry": berry_name,
            "base_freq_s": freq_s,
            "base_inventory": carry,
            "sleep_type": sleep_type,
            "main_skill": main_skill,
            "ingredients": ing_out,
            "evo_stage": stage,
            "stage_to_final": stage_to_final,
            "evo_line_id": evo_line_id,
            "already_exists": already_exists,
        }
        all_entries.append(entry)
        if not already_exists:
            missing_ids.append(rx_id)

    print(f"  RaenonX total entries: {len(all_entries)} | Existing matched: {len(all_entries) - len(missing_ids)} | Missing to fetch params: {len(missing_ids)}")

    # Fetch producing params concurrently for missing entries
    params_by_id = {}
    with ThreadPoolExecutor(max_workers=8) as ex:
        futs = {ex.submit(fetch_raenonx_params, rid): rid for rid in missing_ids}
        done_cnt = 0
        for fut in as_completed(futs):
            rid = futs[fut]
            res = fut.result()
            params_by_id[rid] = res
            done_cnt += 1
            if done_cnt % 30 == 0 or done_cnt == len(missing_ids):
                print(f"  Fetched params {done_cnt}/{len(missing_ids)}")

    for entry in all_entries:
        if not entry["already_exists"]:
            p = params_by_id.get(entry["rx_id"], {})
            ing_split = float(p.get("ingredientSplit") or 0.20)
            skill_pct = float(p.get("skillPercent") or 2.0)
            entry["base_ing_rate"] = round(ing_split, 4)
            entry["base_skill_rate"] = round(skill_pct / 100.0, 4)
            # Canonical pity proc count: 40 (or 144000/freq) for Skills, 78 for others
            if entry["specialty"] == "Skills":
                entry["pity_proc_count"] = max(40, int(144000 // max(1, entry["base_freq_s"])))
            else:
                entry["pity_proc_count"] = 78

    out_path = os.path.join(CACHE_DIR, "raenonx_collected.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(all_entries, f, indent=2)
    print(f"  Saved RaenonX collection to {out_path}")
    return all_entries


def download_serebii_sprites(raenonx_entries):
    print("[2/3] Checking & downloading missing Pokemon sprites from Serebii...")
    html_pk = http_get("https://www.serebii.net/pokemonsleep/pokemon.shtml", timeout=20)
    # Extract all icon filenames from Serebii
    icons = sorted(set(re.findall(r'/pokemonsleep/pokemon/icon/([^"\']+\.png)', html_pk)))
    print(f"  Serebii lists {len(icons)} unique icon PNGs")

    # Map Serebii icon filename -> local assets/pokemon/ filename
    os.makedirs("assets/pokemon", exist_ok=True)
    existing_files = set(os.listdir("assets/pokemon"))

    downloads = []
    serebii_map = {}  # icon_name -> local_filename
    for ic in icons:
        local_name = ic
        # Standard numeric e.g. 001.png -> 001.png
        serebii_map[ic] = local_name
        if local_name not in existing_files:
            downloads.append((ic, os.path.join("assets/pokemon", local_name)))

    print(f"  Missing sprites to download: {len(downloads)}")

    def dl_one(pair):
        ic, dest = pair
        url = f"https://www.serebii.net/pokemonsleep/pokemon/icon/{ic}"
        try:
            data = http_get(url, timeout=15, binary=True)
            if len(data) > 100:
                with open(dest, "wb") as f:
                    f.write(data)
                return True, ic
        except Exception as e:
            return False, f"{ic}: {e}"
        return False, ic

    ok_cnt = 0
    fails = []
    with ThreadPoolExecutor(max_workers=8) as ex:
        for ok, info in ex.map(dl_one, downloads):
            if ok:
                ok_cnt += 1
            else:
                fails.append(info)

    print(f"  Downloaded {ok_cnt}/{len(downloads)} sprites (failures: {len(fails)})")
    if fails:
        print("  Sprite failures:", fails[:10])
    return icons


def strip_tags(s):
    return html_mod.unescape(re.sub(r"<[^>]+>", "", s)).strip()


def collect_serebii_research_areas():
    print("[3/3] Collecting all 7 Research Areas from Serebii...")
    areas_out = {}
    pokemon_to_islands = {}

    for meta in RESEARCH_AREAS_META:
        url = f"https://www.serebii.net/pokemonsleep/locations/{meta['slug']}.shtml"
        page = http_get(url, timeout=20)

        # 1. Parse Snorlax Ranks (Basic 1 .. Master 20)
        snorlax_ranks = []
        # Find the Sleep Style Unlock Chart table starting with Basic 1
        rank_pattern = re.compile(
            r'<tr>\s*<td class="fooinfo"[^>]*>((?:Basic|Great|Ultra|Master)\s+\d+)</td>\s*'
            r'<td class="fooinfo"[^>]*>([0-9,]+)</td>\s*'
            r'<td class="fooinfo"[^>]*>(.*?)</td>\s*</tr>',
            re.S | re.I,
        )
        for m in rank_pattern.finditer(page):
            rank_label = strip_tags(m.group(1))
            strength_val = int(m.group(2).replace(",", ""))
            styles_html = m.group(3)
            # Count unlocked sleep styles at this rank
            style_links = re.findall(r'<a href="/pokemonsleep/pokemon/[^"]+"><u>([^<]+)</u></a>\s*-\s*([^<]+)', styles_html)
            unlocked_mons = []
            seen_m = set()
            for mon_nm, _ in style_links:
                clean_nm = html_mod.unescape(mon_nm).strip()
                if clean_nm not in seen_m:
                    seen_m.add(clean_nm)
                    unlocked_mons.append(clean_nm)
            snorlax_ranks.append({
                "rank": rank_label,
                "strength": strength_val,
                "newStylesCount": len(style_links),
                "sampleMons": unlocked_mons[:6],
            })

        # 2. Parse Available Pokemon by Sleep Type (Dozing, Snoozing, Slumbering)
        spawns_by_type = {"Dozing": [], "Snoozing": [], "Slumbering": []}
        # Split page into sections by <h3>Dozing</h3>, <h3>Snoozing</h3>, <h3>Slumbering</h3>
        sec_markers = []
        for st in ["Dozing", "Snoozing", "Slumbering"]:
            idx = page.find(f"<h3>{st}</h3>")
            if idx >= 0:
                sec_markers.append((idx, st))
        sec_markers.sort()

        for si, (start_idx, st_name) in enumerate(sec_markers):
            end_idx = sec_markers[si + 1][0] if si + 1 < len(sec_markers) else page.find("Sleep Style Unlock Chart", start_idx)
            if end_idx < 0:
                end_idx = len(page)
            chunk = page[start_idx:end_idx]
            row_pat = re.compile(
                r'<tr>\s*<td class="cen"><a href="/pokemonsleep/pokemon/[^"]+"><img src="/pokemonsleep/pokemon/icon/([^"]+)"[^>]*></a></td>\s*'
                r'<td class="cen"><a href="/pokemonsleep/pokemon/[^"]+"><u>([^<]+)</u></a></td>\s*'
                r'<td class="cen"[^>]*>.*?</td>\s*'
                r'<td class="cen"[^>]*>.*?</td>\s*'
                r'<td class="fooinfo"[^>]*>(.*?)</td>\s*</tr>',
                re.S | re.I,
            )
            seen_sp = set()
            for rm in row_pat.finditer(chunk):
                icon_file = rm.group(1).strip()
                mon_name = html_mod.unescape(rm.group(2)).strip()
                styles_cell = rm.group(3)
                stars = re.findall(r'(\d+)\s*Star', styles_cell)
                star_nums = sorted(set(int(x) for x in stars))
                sp_key = make_key(mon_name)
                if sp_key in seen_sp:
                    continue
                seen_sp.add(sp_key)
                spawns_by_type[st_name].append({
                    "key": sp_key,
                    "name": mon_name,
                    "sprite": f"assets/pokemon/{icon_file}",
                    "stars": star_nums,
                })
                pokemon_to_islands.setdefault(sp_key, [])
                if meta["name"] not in pokemon_to_islands[sp_key]:
                    pokemon_to_islands[sp_key].append(meta["name"])

        total_spawns = sum(len(v) for v in spawns_by_type.values())
        print(f"  {meta['name']}: {len(snorlax_ranks)} ranks (M20={snorlax_ranks[-1]['strength'] if snorlax_ranks else 0:,}), {total_spawns} spawns (D={len(spawns_by_type['Dozing'])}, Sn={len(spawns_by_type['Snoozing'])}, Sl={len(spawns_by_type['Slumbering'])})")

        areas_out[meta["name"]] = {
            "name": meta["name"],
            "slug": meta["slug"],
            "unlockGoal": meta["unlockGoal"],
            "favoriteBerries": meta["favoriteBerries"],
            "isRandomBerries": meta["isRandomBerries"],
            "art": meta["art"],
            "snorlaxRanks": snorlax_ranks,
            "spawnsBySleepType": spawns_by_type,
            "totalAvailablePokemon": total_spawns,
        }

    # Write src/researchAreasData.js
    js_lines = [
        "// ============================================================================",
        "// src/researchAreasData.js",
        "// Auto-generated from Serebii Pokemon Sleep Research Areas",
        "// Contains all 7 Research Areas: unlock goals, Basic 1 - Master 20 Snorlax",
        "// Rank strength thresholds, and available Pokemon by Sleep Type.",
        "// ============================================================================",
        "",
        "export const RESEARCH_AREAS_DATA = " + json.dumps(areas_out, indent=2) + ";",
        "",
        "export const POKEMON_TO_ISLANDS = " + json.dumps(pokemon_to_islands, indent=2) + ";",
        "",
        "export const EXPERT_AREA_BASE_MAP = {",
        '  "Greengrass Expert": "Greengrass Isle",',
        '  "Cyan Expert": "Cyan Beach"',
        "};",
        "",
        "export function getResearchAreaData(islandName) {",
        "  if (!islandName) return RESEARCH_AREAS_DATA['Greengrass Isle'];",
        "  const baseName = EXPERT_AREA_BASE_MAP[islandName] || islandName;",
        "  return RESEARCH_AREAS_DATA[baseName] || RESEARCH_AREAS_DATA['Greengrass Isle'];",
        "}",
        "",
        "export function getSnorlaxRankForStrength(islandName, weeklyStrength) {",
        "  const area = getResearchAreaData(islandName);",
        "  if (!area || !Array.isArray(area.snorlaxRanks) || area.snorlaxRanks.length === 0) {",
        "    return { rank: 'Basic 1', strength: 0, nextRank: null, nextStrength: null };",
        "  }",
        "  const str = Math.max(0, Number(weeklyStrength) || 0);",
        "  let current = area.snorlaxRanks[0];",
        "  let next = area.snorlaxRanks[1] || null;",
        "  for (let i = 0; i < area.snorlaxRanks.length; i++) {",
        "    if (str >= area.snorlaxRanks[i].strength) {",
        "      current = area.snorlaxRanks[i];",
        "      next = area.snorlaxRanks[i + 1] || null;",
        "    } else {",
        "      break;",
        "    }",
        "  }",
        "  return {",
        "    rank: current.rank,",
        "    strength: current.strength,",
        "    nextRank: next ? next.rank : null,",
        "    nextStrength: next ? next.strength : null,",
        "    isMaxRank: !next",
        "  };",
        "}",
        "",
        "export function getPokemonIslands(speciesKeyOrName) {",
        "  if (!speciesKeyOrName) return [];",
        "  const k = String(speciesKeyOrName).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');",
        "  if (POKEMON_TO_ISLANDS[k]) return POKEMON_TO_ISLANDS[k];",
        "  const compact = k.replace(/_/g, '');",
        "  for (const [pk, islands] of Object.entries(POKEMON_TO_ISLANDS)) {",
        "    if (pk.replace(/_/g, '') === compact) return islands;",
        "  }",
        "  return [];",
        "}",
        "",
    ]
    with open("src/researchAreasData.js", "w", encoding="utf-8") as f:
        f.write("\n".join(js_lines))
    print(f"  Generated src/researchAreasData.js ({len(areas_out)} areas, {len(pokemon_to_islands)} species indexed)")


if __name__ == "__main__":
    rx_entries = collect_raenonx()
    download_serebii_sprites(rx_entries)
    collect_serebii_research_areas()
    print("ALL DATA COLLECTION COMPLETE.")
