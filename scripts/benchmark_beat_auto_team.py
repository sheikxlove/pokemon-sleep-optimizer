#!/usr/bin/env python3
"""
scripts/benchmark_beat_auto_team.py
Headless Chrome CDP benchmark harness comparing Auto Team Generator's #1
recommendation against an adversarial Team Analysis (exact simulateTeam)
challenger across islands & dish categories.

Usage:
  python3 scripts/benchmark_beat_auto_team.py --quick
  python3 scripts/benchmark_beat_auto_team.py --full
"""

import argparse
import base64
import json
import os
import socket
import struct
import subprocess
import sys
import time
import urllib.request

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
APP_URL = "http://localhost:1997/"


class MiniWS:
    def __init__(self, url):
        hostport, path = url[5:].split("/", 1)
        host, port = hostport.split(":")
        self.sock = socket.create_connection((host, int(port)), timeout=90)
        key = base64.b64encode(os.urandom(16)).decode()
        req = (
            f"GET /{path} HTTP/1.1\r\nHost: {hostport}\r\nUpgrade: websocket\r\n"
            f"Connection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            buf += self.sock.recv(4096)
        self.buf = buf.split(b"\r\n\r\n", 1)[1]

    def _read_exact(self, n):
        while len(self.buf) < n:
            c = self.sock.recv(65536)
            if not c:
                raise EOFError("WS closed")
            self.buf += c
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def send(self, text):
        data = text.encode("utf-8")
        mask = os.urandom(4)
        hdr = bytearray([0x81])
        L = len(data)
        if L < 126:
            hdr.append(0x80 | L)
        elif L < 65536:
            hdr.append(0x80 | 126)
            hdr.extend(struct.pack("!H", L))
        else:
            hdr.append(0x80 | 127)
            hdr.extend(struct.pack("!Q", L))
        hdr.extend(mask)
        self.sock.sendall(bytes(hdr) + bytes(b ^ mask[i & 3] for i, b in enumerate(data)))

    def recv(self):
        chunks = []
        while True:
            b1, b2 = self._read_exact(2)
            fin, op, L = (b1 & 0x80) != 0, b1 & 0x0F, b2 & 0x7F
            if L == 126:
                L = struct.unpack("!H", self._read_exact(2))[0]
            elif L == 127:
                L = struct.unpack("!Q", self._read_exact(8))[0]
            payload = self._read_exact(L)
            if op == 8:
                raise EOFError("Close")
            if op == 9:
                continue
            chunks.append(payload)
            if fin:
                return b"".join(chunks).decode("utf-8", errors="replace")

    def close(self):
        try:
            self.sock.close()
        except Exception:
            pass


def run_benchmark(scenarios, speed_preset="balanced", benchmark_level="60"):
    s = socket.socket()
    s.bind(("", 0))
    port = s.getsockname()[1]
    s.close()

    proc = subprocess.Popen(
        [
            CHROME, "--headless=new", "--disable-gpu", "--no-sandbox",
            f"--remote-debugging-port={port}", "--window-size=1440,960", APP_URL
        ],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
    )
    try:
        ws_url = None
        for _ in range(40):
            try:
                tabs = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{port}/json").read())
                for t in tabs:
                    if t.get("type") == "page" and "localhost:1997" in t.get("url", ""):
                        ws_url = t["webSocketDebuggerUrl"]
                        break
                if ws_url:
                    break
            except Exception:
                pass
            time.sleep(0.25)
        if not ws_url:
            raise RuntimeError("Could not connect to Headless Chrome on localhost:1997")

        ws = MiniWS(ws_url)
        msg_id = 0

        def send(method, params=None):
            nonlocal msg_id
            msg_id += 1
            cid = msg_id
            ws.send(json.dumps({"id": cid, "method": method, "params": params or {}}))
            while True:
                d = json.loads(ws.recv())
                if d.get("id") == cid:
                    return d

        send("Runtime.enable")
        time.sleep(2.4)

        js_payload = f"""
        (async () => {{
          const vMatch = [...document.querySelectorAll('script[src*="main.js"]')][0]?.src?.match(/\\?v=(\\d+)/);
          const v = vMatch ? vMatch[1] : '134';
          const stateMod = await import(`./src/state.js?v=${{v}}`);
          const taMod = await import(`./src/teamAnalysis.js?v=${{v}}`);
          const optMod = await import(`./src/teamOptimizer.js?v=${{v}}`);
          const epMod = await import(`./src/excelParser.js?v=${{v}}`);
          const pdMod = await import(`./src/pokemonData.js?v=${{v}}`);

          const roster = epMod.getCurrentRoster();
          const scenarios = {json.dumps(scenarios)};
          const speedPreset = {json.dumps(speed_preset)};
          const benchLvl = {json.dumps(benchmark_level)};
          const results = [];

          for (const sc of scenarios) {{
            const islandDef = stateMod.ISLAND_DB[sc.island] || stateMod.ISLAND_DB['Cyan Beach'];
            const favBerries = sc.favBerries || (Array.isArray(islandDef.berries) ? [...islandDef.berries] : ['Oran', 'Pecha', 'Pamtre']);
            const areaBonus = sc.areaBonus !== undefined ? sc.areaBonus : (stateMod.getSavedIslandAreaBonus(sc.island) || 75);

            // 1. Run Auto Team Generator
            const optRes = await new Promise((resolve, reject) => {{
              optMod.runExhaustiveTeamOptimizer({{
                candidates: roster,
                island: sc.island,
                category: sc.category,
                pinnedMonIds: [],
                excludedMonIds: [],
                favoriteBerries: favBerries,
                areaBonus,
                expertBonus: 'none',
                expertSettings: null,
                eventConfig: null,
                isGoodCamp: false,
                isMaxSkillInvestment: false,
                benchmarkLevel: benchLvl,
                speedPreset,
                objective: 'total',
                targetRecipe: null,
                enforceBedtimeEnergy: false,
                morningTriggerBank: false,
                forceMaxEnergy: false,
                basePotSize: 87
              }}, {{
                onProgress: () => {{}},
                onDone: resolve,
                onError: reject
              }});
            }});

            const simOpts = {{
              island: sc.island,
              favoriteBerries: favBerries,
              areaBonus,
              isMaxSkillInvestment: false,
              activeMealIngredients: {{}},
              expertSettings: null,
              period: 'daily',
              benchmarkLevel: benchLvl,
              eventConfig: null,
              isGoodCamp: false,
              sleepSwapMode: false,
              morningTriggerBank: false,
              forceMaxEnergy: false,
              basePotSize: 87,
              category: sc.category
            }};

            const evalExact = (members) => {{
              const flags = members.map(m => optMod.getSpecialFlag(m.Pokemon, pdMod.getPokemonStats(m.Pokemon))).filter(f => f > 0);
              if (!optMod.isLegalSpecialTeam(flags)) return -1;
              const sim = taMod.simulateTeam(members.map(m => ({{ mon: m, overrideLevel: null }})), simOpts);
              return Math.round(sim.dailyEquivalentStrength || 0);
            }};

            const autoTop = (optRes.topTeams && optRes.topTeams[0]) || null;
            if (!autoTop) continue;
            const autoExact = evalExact(autoTop.members);
            const autoNames = autoTop.members.map(m => `${{m.Nickname || m.Pokemon}} (${{m.Pokemon}})`);

            // 2. Adversarial Team Analysis Challenger: 1-swap exact coordinate ascent across ALL roster mons from top 2 seeds
            let bestTeam = [...autoTop.members];
            let bestExact = autoExact;
            const seeds = (optRes.topTeams || []).slice(0, 2).map(t => [...t.members]);

            for (const seed of seeds) {{
              let cur = [...seed];
              let curScore = evalExact(cur);
              if (curScore > bestExact) {{ bestExact = curScore; bestTeam = [...cur]; }}
              for (let slot = 0; slot < 5; slot++) {{
                const orig = cur[slot];
                let slotBest = orig;
                let slotScore = curScore;
                const usedIds = new Set(cur.map(x => x.id));
                for (let ci = 0; ci < roster.length; ci++) {{
                  const cand = roster[ci];
                  if (usedIds.has(cand.id)) continue;
                  cur[slot] = cand;
                  const s = evalExact(cur);
                  if (s > slotScore) {{
                    slotScore = s;
                    slotBest = cand;
                  }}
                }}
                cur[slot] = slotBest;
                curScore = slotScore;
                if (curScore > bestExact) {{
                  bestExact = curScore;
                  bestTeam = [...cur];
                }}
              }}
            }}

            const delta = bestExact - autoExact;
            const deltaPct = autoExact > 0 ? Math.round((delta / autoExact) * 10000) / 100 : 0;
            results.push({{
              scenario: `${{sc.island}} / ${{sc.category}}`,
              autoWorkerStr: Math.round(autoTop.totalStr || autoTop.score || 0),
              autoExactStr: autoExact,
              challengerExactStr: bestExact,
              deltaStr: delta,
              deltaPct,
              beaten: deltaPct > 0.5,
              autoTeam: autoNames,
              challengerTeam: bestTeam.map(m => `${{m.Nickname || m.Pokemon}} (${{m.Pokemon}})`)
            }});
          }}
          return results;
        }})()
        """
        r = send("Runtime.evaluate", {"expression": js_payload, "returnByValue": True, "awaitPromise": True})
        if "exceptionDetails" in r.get("result", {}):
            print("EVAL ERROR:", json.dumps(r["result"]["exceptionDetails"], indent=2), file=sys.stderr)
            sys.exit(1)
        out = r["result"]["result"]["value"]
        ws.close()
        return out
    finally:
        proc.terminate()
        proc.wait()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--quick", action="store_true", help="Run 2 fast scenarios (Cyan Beach Curries, Lapis Salads)")
    ap.add_argument("--full", action="store_true", help="Run full 8-scenario matrix")
    ap.add_argument("--speed", default="balanced", choices=["fast", "balanced", "deep"])
    ap.add_argument("--bench", default="60")
    args = ap.parse_args()

    if args.full:
        scenarios = [
            {"island": "Cyan Beach", "category": "Curry"},
            {"island": "Cyan Beach", "category": "Salad"},
            {"island": "Lapis Lakeside", "category": "Salad"},
            {"island": "Lapis Lakeside", "category": "Dessert"},
            {"island": "Old Gold Power Plant", "category": "Curry"},
            {"island": "Old Gold Power Plant", "category": "Dessert"},
            {"island": "Taupe Hollow", "category": "Curry"},
            {"island": "Amber Canyon", "category": "ALL"},
        ]
    else:
        scenarios = [
            {"island": "Cyan Beach", "category": "Curry"},
            {"island": "Lapis Lakeside", "category": "Salad"},
        ]

    rows = run_benchmark(scenarios, speed_preset=args.speed, benchmark_level=args.bench)
    beaten_cnt = sum(1 for r in rows if r["beaten"])
    print(f"\n=== AUTO TEAM vs EXACT TEAM ANALYSIS CHALLENGER ({args.speed}, Bench Lv.{args.bench}) ===")
    for r in rows:
        flag = "BEATEN" if r["beaten"] else "PASS  "
        print(
            f"[{flag}] {r['scenario']:32} | Auto(exact)={r['autoExactStr']:9,} | "
            f"Challenger={r['challengerExactStr']:9,} | Delta=+{r['deltaStr']:,} (+{r['deltaPct']:.2f}%)"
        )
        if r["beaten"]:
            print("   Auto Team:      ", ", ".join(r["autoTeam"]))
            print("   Challenger Team:", ", ".join(r["challengerTeam"]))
    print(f"\nSummary: {beaten_cnt}/{len(rows)} scenarios beaten by >0.5%")


if __name__ == "__main__":
    main()
