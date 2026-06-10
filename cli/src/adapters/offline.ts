// 随包离线源（openfootball CC0 快照），永远可用，作为最终兜底。
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { SourceAdapter, FetchResult } from "./types.js";
import { ofMatch, ofStandings, filterMatches } from "./ofshape.js";

function dataDir(): string {
  // dist/adapters/offline.js -> 包根/data
  return join(dirname(fileURLToPath(import.meta.url)), "..", "..", "data");
}
let cache: { matches: any[]; groups: any[] } | null = null;
function load() {
  if (cache) return cache;
  const dir = dataDir();
  const wc = JSON.parse(readFileSync(join(dir, "worldcup-2026.json"), "utf8"));
  const gr = JSON.parse(readFileSync(join(dir, "worldcup-2026.groups.json"), "utf8"));
  cache = { matches: wc.matches || [], groups: gr.groups || [] };
  return cache;
}

const adapter: SourceAdapter = {
  id: "offline",
  name: "随包离线 (openfootball CC0)",
  homepage: "https://github.com/openfootball/worldcup.json",
  live: false,
  scopes: ["today", "schedule", "standings", "match", "team"],
  async fetch(p): Promise<FetchResult> {
    const now = new Date().toISOString();
    try {
      const { matches, groups } = load();
      const all = matches.map((m, i) => ofMatch(m, i, "offline"));
      return {
        ok: true, source: "offline", mode: "offline",
        matches: filterMatches(all, p),
        standings: p.want === "standings" ? ofStandings(groups, "offline") : [],
        note: "随包 openfootball 快照(CC0)", fetchedAt: now,
      };
    } catch (e: any) {
      return { ok: false, source: "offline", mode: "offline", error: e?.message || String(e), fetchedAt: now };
    }
  },
};
export default adapter;
