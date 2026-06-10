// ESPN 公开端点赔率（无 key）。三路 moneyLine + 自算去 vig 隐含概率 + 大小球。
// 个人使用、直连：赛前/进行中有盘口，赛后 ESPN 清盘。隐含概率为自算、非官方预测。
import { httpsGetJson } from "./http.js";
import { normalizeTeam } from "./codes.js";

const HOST = "site.api.espn.com";

export interface MatchOdds {
  matchId: string;
  home: string;
  away: string;
  provider: string;
  homeML: number | null; // 美式 moneyLine
  drawML: number | null;
  awayML: number | null;
  overUnder: number | null;
  impliedHome: number | null; // 去 vig 后 %
  impliedDraw: number | null;
  impliedAway: number | null;
  note?: string;
}

function impliedFromML(ml: number | null): number | null {
  if (ml == null) return null;
  return ml < 0 ? -ml / (-ml + 100) : 100 / (ml + 100);
}
function devig(h: number | null, d: number | null, a: number | null): [number | null, number | null, number | null] {
  const ih = impliedFromML(h), id = impliedFromML(d), ia = impliedFromML(a);
  if (ih == null || id == null || ia == null) return [null, null, null];
  const s = ih + id + ia;
  return [ih / s, id / s, ia / s];
}

// 单场赔率：summary 的 pickcenter[] 含完整三路 moneyLine
export async function oddsForMatch(eventId: string): Promise<MatchOdds | null> {
  const j = await httpsGetJson(HOST, `/apis/site/v2/sports/soccer/fifa.world/summary?event=${eventId}`);
  const pc = j?.pickcenter?.[0];
  const head = j?.header?.competitions?.[0]?.competitors || [];
  const home = head.find((c: any) => c.homeAway === "home") || head[0] || {};
  const away = head.find((c: any) => c.homeAway === "away") || head[1] || {};
  const homeName = normalizeTeam(home.team?.displayName);
  const awayName = normalizeTeam(away.team?.displayName);
  if (!pc) return { matchId: eventId, home: homeName, away: awayName, provider: "", homeML: null, drawML: null, awayML: null, overUnder: null, impliedHome: null, impliedDraw: null, impliedAway: null, note: "无盘口(赛后清盘或未挂盘)" };
  const homeML = pc.homeTeamOdds?.moneyLine ?? null;
  const drawML = pc.drawOdds?.moneyLine ?? null;
  const awayML = pc.awayTeamOdds?.moneyLine ?? null;
  const [ih, id, ia] = devig(homeML, drawML, awayML);
  return {
    matchId: eventId, home: homeName, away: awayName,
    provider: pc.provider?.name || "",
    homeML, drawML, awayML, overUnder: pc.overUnder ?? null,
    impliedHome: ih, impliedDraw: id, impliedAway: ia,
  };
}

// 某日全部赛事赔率：scoreboard 取 event 列表 → 逐场 summary 取三路
export async function oddsForDate(ymd: string): Promise<MatchOdds[]> {
  const date = ymd.replace(/-/g, "");
  const sb = await httpsGetJson(HOST, `/apis/site/v2/sports/soccer/fifa.world/scoreboard?dates=${date}`);
  const ids: string[] = (sb?.events || []).map((e: any) => String(e.id));
  const out: MatchOdds[] = [];
  for (const id of ids) {
    try { const o = await oddsForMatch(id); if (o) out.push(o); } catch { /* 单场失败跳过 */ }
  }
  return out;
}
