import type { Stage } from "./adapters/types.js";

export const GROUPS = ["A","B","C","D","E","F","G","H","I","J","K","L"] as const;
export const STAGES: Stage[] = ["group","round32","round16","quarterfinal","semifinal","thirdplace","final"];
export const STAGE_LABELS: Record<Stage,string> = {
  group:"小组赛", round32:"32强", round16:"16强", quarterfinal:"八强",
  semifinal:"半决赛", thirdplace:"季军赛", final:"决赛",
};

const TEAM_ALIASES: Record<string,string> = {
  "Korea Republic":"South Korea","Republic of Korea":"South Korea","Korea, Republic of":"South Korea",
  "Czechia":"Czech Republic",
  "USA":"United States","United States of America":"United States",
  "IR Iran":"Iran","Iran (Islamic Republic of)":"Iran",
  "Türkiye":"Turkey","Turkiye":"Turkey",
  "Côte d'Ivoire":"Ivory Coast","Cote d'Ivoire":"Ivory Coast",
  "China PR":"China",
  "Bosnia & Herzegovina":"Bosnia and Herzegovina","Bosnia-Herzegovina":"Bosnia and Herzegovina",
  "Korea DPR":"North Korea","Korea Republic ":"South Korea",
  "Congo DR":"DR Congo","Democratic Republic of the Congo":"DR Congo","DR Congo (Congo DR)":"DR Congo","Congo-Kinshasa":"DR Congo",
  "Cape Verde Islands":"Cape Verde","Cabo Verde":"Cape Verde",
};
export function normalizeTeam(name?: string): string {
  if (!name) return "";
  const t = name.trim();
  return TEAM_ALIASES[t] ?? t;
}
// 队名匹配：规范化后精确优先，再退子串；单字符忽略以免误命中
export function teamMatch(home: string, away: string, query?: string): boolean {
  if (!query) return true;
  const q = normalizeTeam(query).toLowerCase().trim();
  if (q.length < 2) return false;
  const h = home.toLowerCase(), a = away.toLowerCase();
  if (h === q || a === q) return true;
  return h.includes(q) || a.includes(q);
}
export function groupLetter(g?: string): string | undefined {
  if (!g) return undefined;
  const m = g.match(/Group\s+([A-L])/i) ?? g.match(/^([A-L])$/i);
  return m ? m[1].toUpperCase() : undefined;
}
export function parseStage(round?: string, group?: string): Stage {
  const r = (round || "").toLowerCase();
  if (r.startsWith("matchday") || (group && groupLetter(group))) return "group";
  if (r.includes("round of 32") || r.includes("round-of-32")) return "round32";
  if (r.includes("round of 16") || r.includes("round-of-16")) return "round16";
  if (r.includes("quarter")) return "quarterfinal";
  if (r.includes("semi")) return "semifinal";
  if (r.includes("third")) return "thirdplace";
  if (r.includes("final")) return "final";
  return "group";
}
// 按 WC2026 官方日程边界从日期推断阶段（ESPN scoreboard 无可靠轮次字段时用）
export function stageForDate(ymd: string): Stage {
  const d = toYMD(ymd);
  if (d <= "2026-06-27") return "group";
  if (d <= "2026-07-03") return "round32";
  if (d <= "2026-07-08") return "round16";
  if (d <= "2026-07-13") return "quarterfinal";
  if (d <= "2026-07-16") return "semifinal";
  if (d === "2026-07-18") return "thirdplace";
  return "final";
}
export function todayYMD(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
export function toYMD(s: string): string {
  const x = String(s).replace(/\//g, "-");
  const m = x.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!m) return String(s);
  return `${m[1]}-${m[2].padStart(2,"0")}-${m[3].padStart(2,"0")}`;
}
export function toEspnDate(ymd: string): string { return toYMD(ymd).replace(/-/g,""); }

export const DISCLAIMER =
  "worldcup-pro 为个人非商业工具，非 FIFA/ESPN 官方、未获授权；数据来自各源公开端点，可能延迟或失效，仅供参考。--source espn(实时,默认查比分) / openfootball(CC0) / thesportsdb 可切，--offline 用随包数据。";
