// 交手史 / 近期状态：读随包 martj42 CC0 子集（近年含世界杯队的比赛），离线。
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { normalizeTeam } from "./codes.js";

export interface Row { date: string; home: string; away: string; hs: number; as: number; tournament: string; neutral: number; }
let rows: Row[] | null = null;
function load(): Row[] {
  if (rows) return rows;
  const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
  const j = JSON.parse(gunzipSync(readFileSync(join(dir, "intl-recent.json.gz"))).toString("utf8"));
  rows = (j.rows || []).map((r: any[]) => ({ date: r[0], home: r[1], away: r[2], hs: r[3], as: r[4], tournament: r[5], neutral: r[6] }));
  return rows!;
}
// 把用户输入解析成数据集里的规范队名
export function resolveTeam(input: string): string | undefined {
  const q = normalizeTeam(input).toLowerCase();
  if (!q) return undefined;
  const names = new Set<string>();
  for (const r of load()) { names.add(r.home); names.add(r.away); }
  const arr = [...names];
  return arr.find((n) => n.toLowerCase() === q) || (q.length >= 3 ? arr.find((n) => n.toLowerCase().includes(q)) : undefined);
}
export interface H2H { a: string; b: string; played: number; aWins: number; draws: number; bWins: number; aGoals: number; bGoals: number; recent: Row[]; note?: string; }
export function h2h(a: string, b: string): H2H {
  const na = resolveTeam(a) || normalizeTeam(a);
  const nb = resolveTeam(b) || normalizeTeam(b);
  const ms = load().filter((r) => (r.home === na && r.away === nb) || (r.home === nb && r.away === na)).sort((x, y) => (x.date < y.date ? 1 : -1));
  let aw = 0, d = 0, bw = 0, ag = 0, bg = 0;
  for (const r of ms) {
    const as = r.home === na ? r.hs : r.as;
    const bs = r.home === na ? r.as : r.hs;
    ag += as; bg += bs;
    if (as > bs) aw++; else if (as < bs) bw++; else d++;
  }
  return { a: na, b: nb, played: ms.length, aWins: aw, draws: d, bWins: bw, aGoals: ag, bGoals: bg, recent: ms.slice(0, 8), note: ms.length ? undefined : "子集内(2010至今,含WC队)无交手记录" };
}
export interface Form { team: string; n: number; record: string; formString: string; matches: Row[]; }
export function form(team: string, n = 8): Form {
  const t = resolveTeam(team) || normalizeTeam(team);
  const ms = load().filter((r) => r.home === t || r.away === t).sort((x, y) => (x.date < y.date ? 1 : -1)).slice(0, n);
  let w = 0, d = 0, l = 0;
  const seq = ms.map((r) => {
    const us = r.home === t ? r.hs : r.as, them = r.home === t ? r.as : r.hs;
    if (us > them) { w++; return "W"; } if (us < them) { l++; return "L"; } d++; return "D";
  });
  return { team: t, n: ms.length, record: `${w}W-${d}D-${l}L`, formString: seq.join(""), matches: ms };
}
