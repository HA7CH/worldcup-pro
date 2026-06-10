// openfootball 格式（worldcup.json / worldcup.groups.json）的共享归一化，offline 与 openfootball adapter 复用。
import type { Match, Standing, FetchParams, Source } from "./types.js";
import { normalizeTeam, groupLetter, parseStage, toYMD, teamMatch } from "../codes.js";

export function ofMatch(m: any, idx: number, source: Source): Match {
  const ft = m?.score?.ft;
  return {
    id: `${source}:${idx}`,
    source,
    date: toYMD(m.date || ""),
    kickoff: m.time,
    home: normalizeTeam(m.team1),
    away: normalizeTeam(m.team2),
    homeScore: Array.isArray(ft) && typeof ft[0] === "number" ? ft[0] : null,
    awayScore: Array.isArray(ft) && typeof ft[1] === "number" ? ft[1] : null,
    status: Array.isArray(ft) ? "FT" : "SCHEDULED",
    stage: parseStage(m.round, m.group),
    group: groupLetter(m.group),
    round: m.round,
    venue: m.ground,
  };
}

export function ofStandings(groups: any[], source: Source): Standing[] {
  const out: Standing[] = [];
  for (const g of groups || []) {
    const letter = groupLetter(g.name) || String(g.name || "");
    (g.teams || []).forEach((t: string, i: number) =>
      out.push({ group: letter, team: normalizeTeam(t), played: 0, win: 0, draw: 0, loss: 0, gf: 0, ga: 0, gd: 0, points: 0, rank: i + 1, source }),
    );
  }
  return out;
}

export function filterMatches(all: Match[], p: FetchParams): Match[] {
  let r = all;
  if (p.date) r = r.filter((m) => m.date === toYMD(p.date!));
  if (p.group) r = r.filter((m) => m.group === p.group!.toUpperCase());
  if (p.stage) r = r.filter((m) => m.stage === p.stage);
  if (p.team) r = r.filter((m) => teamMatch(m.home, m.away, p.team));
  if (p.matchId) r = r.filter((m) => m.id === p.matchId);
  if (typeof p.limit === "number") r = r.slice(0, p.limit);
  return r;
}
