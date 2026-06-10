import type { Match, Standing, SourceStatus, DispatchResult } from "./adapters/types.js";
import { STAGE_LABELS } from "./codes.js";

export function isTty(): boolean { return Boolean(process.stdout.isTTY); }
export function shouldTable(flags: Record<string, unknown>): boolean {
  if (flags.format === "json" || flags.json) return false;
  if (flags.format === "table") return true;
  return isTty();
}
export function printJson(v: unknown): void { console.log(JSON.stringify(v, null, 2)); }

function width(s: string): number { let w = 0; for (const ch of s) w += ch.charCodeAt(0) > 255 ? 2 : 1; return w; }
function pad(s: string, n: number): string {
  if (width(s) > n) {
    let out = "", w = 0;
    for (const ch of s) { const cw = ch.charCodeAt(0) > 255 ? 2 : 1; if (w + cw > n - 1) break; out += ch; w += cw; }
    return out + "…" + " ".repeat(Math.max(0, n - w - 1));
  }
  return s + " ".repeat(Math.max(0, n - width(s)));
}
function scoreCell(m: Match): string {
  if (m.status === "SCHEDULED" || m.homeScore == null || m.awayScore == null) return " vs ";
  return ` ${m.homeScore}-${m.awayScore} `;
}
function statusTag(m: Match): string {
  switch (m.status) {
    case "LIVE": return "🔴" + (m.minute || "LIVE");
    case "HT": return "中场";
    case "FT": return "完";
    case "CANCELLED": return "取消";
    case "SCHEDULED": return m.kickoff ? "开球 " + m.kickoff : "未开";
    default: return "";
  }
}
export function renderMatches(matches: Match[]): string {
  if (!matches.length) return "（无比赛）";
  return matches.map((m) => {
    const tag = m.group ? `[${m.group}]` : `[${STAGE_LABELS[m.stage]}]`;
    return `${m.date} ${pad(tag, 8)} ${pad(m.home, 18)}${pad(scoreCell(m), 7)}${pad(m.away, 18)} ${statusTag(m)}`;
  }).join("\n");
}
export function renderStandings(rows: Standing[]): string {
  if (!rows.length) return "（无积分榜）";
  const byG: Record<string, Standing[]> = {};
  for (const r of rows) (byG[r.group] ??= []).push(r);
  return Object.keys(byG).sort().map((g) => {
    const head = `小组 ${g}   ${pad("队", 18)} 赛 胜 平 负  进 失  净  分`;
    const body = byG[g].sort((a, b) => a.rank - b.rank).map((r) =>
      `  ${r.rank}. ${pad(r.team, 18)} ${r.played}  ${r.win}  ${r.draw}  ${r.loss}   ${r.gf}  ${r.ga}  ${r.gd >= 0 ? "+" + r.gd : r.gd}  ${r.points}`,
    ).join("\n");
    return head + "\n" + body;
  }).join("\n\n");
}
export function renderSources(sources: SourceStatus[]): string {
  if (!sources.length) return "";
  return "源: " + sources.map((s) => `${s.id}${s.ok ? "✓" : "✗"}${s.count ? "(" + s.count + ")" : ""}`).join("  ");
}
export function present(r: DispatchResult, title: string, kind: "matches" | "standings"): string {
  const body = kind === "standings" ? renderStandings(r.standings) : renderMatches(r.matches);
  const lines = [title, body, "", renderSources(r.sources)];
  if (r.note) lines.push("· " + r.note);
  return lines.join("\n");
}
