// ESPN 公开端点直连 (无 key, slug=fifa.world)。实时比分/赛程/积分。个人使用，零中心缓存。
// 护栏：可识别 UA、超时、仅读公开端点；非官方、未授权，随时可能失效。
import { request } from "node:https";
import { gunzipSync, inflateSync, brotliDecompressSync } from "node:zlib";
import type { SourceAdapter, FetchResult, Match, Standing, MatchStatus } from "./types.js";
import { normalizeTeam, toEspnDate, toYMD, todayYMD, groupLetter, stageForDate, teamMatch } from "../codes.js";

const HOST = "site.api.espn.com";
const UA = "Mozilla/5.0 (compatible; worldcup-pro/0.1; +personal-use)";

function get(path: string, ms = 12000): Promise<any> {
  return new Promise((resolve, reject) => {
    const req = request(
      { hostname: HOST, path, method: "GET", headers: { "Accept-Encoding": "gzip, deflate, br", "User-Agent": UA, Accept: "application/json" } },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => {
          try {
            let buf = Buffer.concat(chunks);
            const enc = res.headers["content-encoding"];
            if (enc === "gzip") buf = gunzipSync(buf);
            else if (enc === "deflate") buf = inflateSync(buf);
            else if (enc === "br") buf = brotliDecompressSync(buf);
            const txt = buf.toString("utf8");
            resolve(txt ? JSON.parse(txt) : null);
          } catch (e) { reject(e); }
        });
      },
    );
    req.on("error", reject);
    req.setTimeout(ms, () => req.destroy(new Error("timeout")));
    req.end();
  });
}

function statusOf(state?: string, name?: string): MatchStatus {
  const s = (state || "").toLowerCase();
  const n = (name || "").toUpperCase();
  if (s === "post" || n.includes("FT") || n.includes("FULL")) return "FT";
  if (n.includes("HALF")) return "HT";
  if (s === "in") return "LIVE";
  if (s === "pre") return "SCHEDULED";
  return "UNKNOWN";
}
// queriedDate：用查询日覆盖 ESPN 的 UTC 日期，避免深夜场跨日漂移、保证与用户查询一致
function toMatch(ev: any, queriedDate?: string): Match {
  const comp = ev.competitions?.[0] || {};
  const cs = comp.competitors || [];
  const home = cs.find((c: any) => c.homeAway === "home") || cs[0] || {};
  const away = cs.find((c: any) => c.homeAway === "away") || cs[1] || {};
  const st = comp.status || ev.status || {};
  const state = st.type?.state as string | undefined;
  const status = statusOf(state, st.type?.name);
  const started = state === "in" || state === "post" || status === "LIVE" || status === "HT" || status === "FT";
  const num = (v: any) => (v != null && v !== "" ? Number(v) : null);
  const date = queriedDate || toYMD(ev.date || "");
  return {
    id: `espn:${ev.id}`, source: "espn",
    date, kickoff: ev.date,
    home: normalizeTeam(home.team?.displayName), away: normalizeTeam(away.team?.displayName),
    homeScore: started ? num(home.score) : null,
    awayScore: started ? num(away.score) : null,
    status,
    minute: status === "LIVE" || status === "HT" ? st.displayClock : undefined,
    stage: stageForDate(date), // scoreboard 无可靠轮次字段，按官方日程边界推断
    group: undefined,
    round: undefined,
    venue: comp.venue?.fullName,
  };
}
function toStandings(json: any): Standing[] {
  const out: Standing[] = [];
  for (const child of json.children || []) {
    const letter = groupLetter(child.name) || String(child.name || "").replace(/Group\s*/i, "");
    for (const e of child.standings?.entries || []) {
      const by: Record<string, any> = {};
      for (const s of e.stats || []) by[s.type || s.name] = s;
      const n = (k: string) => { const v = by[k]; return v ? Number(v.value ?? v.displayValue ?? 0) : 0; };
      out.push({ group: letter, team: normalizeTeam(e.team?.displayName), played: n("gamesplayed"), win: n("wins"), draw: n("ties"), loss: n("losses"), gf: n("pointsfor"), ga: n("pointsagainst"), gd: n("pointdifferential"), points: n("points"), rank: n("rank"), source: "espn" });
    }
  }
  return out;
}

const adapter: SourceAdapter = {
  id: "espn", name: "ESPN (实时, 非官方)", homepage: "https://www.espn.com/soccer/",
  live: true, scopes: ["today", "schedule", "standings", "match", "team"],
  async fetch(p): Promise<FetchResult> {
    const now = new Date().toISOString();
    try {
      if (p.want === "standings") {
        const json = await get("/apis/v2/sports/soccer/fifa.world/standings");
        const standings = toStandings(json);
        return { ok: standings.length > 0, source: "espn", mode: "live", standings, matches: [], note: "ESPN 实时积分榜", fetchedAt: now };
      }
      const ymd = p.date ? toYMD(p.date) : todayYMD();
      const json = await get(`/apis/site/v2/sports/soccer/fifa.world/scoreboard?dates=${toEspnDate(ymd)}`);
      let matches: Match[] = (json.events || []).map((e: any) => toMatch(e, ymd));
      if (p.team) matches = matches.filter((m) => teamMatch(m.home, m.away, p.team));
      if (typeof p.limit === "number") matches = matches.slice(0, p.limit);
      return { ok: matches.length > 0, source: "espn", mode: "live", matches, standings: [], note: "ESPN scoreboard(实时,非官方)", fetchedAt: now };
    } catch (e: any) {
      return { ok: false, source: "espn", mode: "live", error: e?.message || String(e), fetchedAt: now };
    }
  },
};
export default adapter;
