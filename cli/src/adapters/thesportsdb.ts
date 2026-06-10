// TheSportsDB 免费档 (key=3)。世界杯 league id 4429。赛后比分，非秒级直播，免费档约返回 15 场。
import type { SourceAdapter, FetchResult, Match, MatchStatus } from "./types.js";
import { normalizeTeam, parseStage, toYMD, teamMatch } from "../codes.js";

const BASE = "https://www.thesportsdb.com/api/v1/json/3";
const LEAGUE = "4429";
const UA = "Mozilla/5.0 (compatible; worldcup-pro/0.1; +personal-use)";

async function getJson(url: string, ms = 9000): Promise<any> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: c.signal });
    const ct = r.headers.get("content-type") || "";
    if (!r.ok) throw new Error("HTTP " + r.status);
    if (!ct.includes("json")) throw new Error("non-json response");
    return await r.json();
  } finally { clearTimeout(t); }
}
function tsdbStatus(s: string | undefined, done: boolean): MatchStatus {
  const x = (s || "").toUpperCase();
  if (["FT", "AET", "PEN", "MATCH FINISHED"].some((k) => x.includes(k))) return "FT";
  if (["NS", "NOT STARTED", ""].includes(x)) return done ? "FT" : "SCHEDULED";
  if (["PP", "POSTP", "CANC", "ABD"].some((k) => x.includes(k))) return "CANCELLED";
  if (["1H", "2H", "ET", "LIVE"].some((k) => x.includes(k))) return "LIVE";
  if (x.includes("HT")) return "HT";
  return done ? "FT" : "SCHEDULED";
}
function toMatch(ev: any): Match {
  const hs = ev.intHomeScore, as = ev.intAwayScore;
  const done = hs !== null && hs !== undefined && hs !== "";
  return {
    id: `thesportsdb:${ev.idEvent}`, source: "thesportsdb",
    date: toYMD(ev.dateEvent || ev.dateEventLocal || ""), kickoff: ev.strTime || ev.strTimestamp,
    home: normalizeTeam(ev.strHomeTeam), away: normalizeTeam(ev.strAwayTeam),
    homeScore: done ? Number(hs) : null, awayScore: done ? Number(as) : null,
    status: tsdbStatus(ev.strStatus, done),
    stage: parseStage(ev.strRound || ("Matchday " + (ev.intRound || ""))),
    round: ev.strRound || (ev.intRound ? "Matchday " + ev.intRound : undefined),
    venue: ev.strVenue || undefined,
  };
}
const adapter: SourceAdapter = {
  id: "thesportsdb", name: "TheSportsDB (免费档)", homepage: "https://www.thesportsdb.com/",
  live: false, scopes: ["today", "schedule", "match", "team"],
  async fetch(p): Promise<FetchResult> {
    const now = new Date().toISOString();
    try {
      const j = await getJson(`${BASE}/eventsseason.php?id=${LEAGUE}&s=2026`);
      let all: Match[] = (j.events || []).map(toMatch);
      if (p.date) all = all.filter((m) => m.date === toYMD(p.date!));
      if (p.team) all = all.filter((m) => teamMatch(m.home, m.away, p.team));
      if (typeof p.limit === "number") all = all.slice(0, p.limit);
      return { ok: all.length > 0, source: "thesportsdb", mode: "cached", matches: all, standings: [], note: "TheSportsDB 免费档(约15场,赛后比分,非完整赛程;需署名)", fetchedAt: now };
    } catch (e: any) {
      return { ok: false, source: "thesportsdb", mode: "cached", error: e?.message || String(e), fetchedAt: now };
    }
  },
};
export default adapter;
