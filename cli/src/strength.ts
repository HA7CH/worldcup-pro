// 实力评级：读随包自算 Elo（基于 martj42 CC0），离线。非 eloratings 官方数值。
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { normalizeTeam } from "./codes.js";

export interface TeamElo { team: string; elo: number; rank: number; played: number; }

function dataDir(): string { return join(dirname(fileURLToPath(import.meta.url)), "..", "data"); }
let cache: { teams: TeamElo[]; note: string } | null = null;
function load() {
  if (cache) return cache;
  const j = JSON.parse(readFileSync(join(dataDir(), "elo.json"), "utf8"));
  cache = { teams: j.teams || [], note: j.generatedNote || j.source || "" };
  return cache;
}
let wcSetCache: Set<string> | null = null;
function wcSet(): Set<string> {
  if (wcSetCache) return wcSetCache;
  const g = JSON.parse(readFileSync(join(dataDir(), "worldcup-2026.groups.json"), "utf8"));
  const s = new Set<string>();
  for (const grp of g.groups || []) for (const t of grp.teams || []) s.add(normalizeTeam(t));
  wcSetCache = s;
  return s;
}

export function eloNote(): string { return load().note; }
export function eloOf(team: string): TeamElo | undefined {
  const t = normalizeTeam(team).toLowerCase();
  const teams = load().teams;
  return teams.find((x) => x.team.toLowerCase() === t) || (t.length >= 3 ? teams.find((x) => x.team.toLowerCase().includes(t)) : undefined);
}
// WC2026 48 队按 Elo 排（在 WC 集合内重排名次）
export function wcEloTable(): TeamElo[] {
  const set = wcSet();
  return load().teams.filter((x) => set.has(x.team)).map((x, i) => ({ ...x, rank: i + 1 }));
}
