// openfootball 源（jsDelivr CDN, CC0, 可再分发）。赛程/分组真源；赛后比分（赛果填充后）。
import type { SourceAdapter, FetchResult } from "./types.js";
import { ofMatch, ofStandings, filterMatches } from "./ofshape.js";

const WC = "https://cdn.jsdelivr.net/gh/openfootball/worldcup.json@master/2026/worldcup.json";
const GROUPS = "https://cdn.jsdelivr.net/gh/openfootball/worldcup.json@master/2026/worldcup.groups.json";
const UA = "Mozilla/5.0 (compatible; worldcup-pro/0.1; +personal-use)";

async function getJson(url: string, ms = 8000): Promise<any> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: c.signal });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

const adapter: SourceAdapter = {
  id: "openfootball",
  name: "openfootball (CC0, jsDelivr)",
  homepage: "https://github.com/openfootball/worldcup.json",
  live: false,
  scopes: ["today", "schedule", "standings", "match", "team"],
  async fetch(p): Promise<FetchResult> {
    const now = new Date().toISOString();
    try {
      const wc = await getJson(WC);
      let groups: any[] = [];
      if (p.want === "standings") { try { groups = (await getJson(GROUPS)).groups || []; } catch {} }
      const all = (wc.matches || []).map((m: any, i: number) => ofMatch(m, i, "openfootball"));
      return {
        ok: true, source: "openfootball", mode: "cached",
        matches: filterMatches(all, p),
        standings: ofStandings(groups, "openfootball"),
        note: "openfootball CDN(CC0,赛后更新,非实时)", fetchedAt: now,
      };
    } catch (e: any) {
      return { ok: false, source: "openfootball", mode: "cached", error: e?.message || String(e), fetchedAt: now };
    }
  },
};
export default adapter;
