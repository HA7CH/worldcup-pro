// 预测：自算 Elo 中立场胜平负概率 + (可选)ESPN 赔率去 vig 隐含。仅供参考，非投注建议。
import { eloOf } from "./strength.js";
import { oddsForMatch } from "./odds.js";
import { normalizeTeam } from "./codes.js";

export interface Probs { winA: number; draw: number; winB: number; }
export interface Predict {
  a: string; b: string; eloA: number | null; eloB: number | null;
  model: Probs | null; market: (Probs & { provider: string }) | null; note: string;
}
function eloProbs(ra: number, rb: number): Probs {
  const eA = 1 / (1 + Math.pow(10, (rb - ra) / 400)); // 中立场期望得分(无主场加成)
  const pDraw = 0.26 * (1 - Math.abs(2 * eA - 1)) + 0.08;
  let winA = Math.max(0, eA - pDraw / 2), winB = Math.max(0, 1 - eA - pDraw / 2);
  const s = winA + pDraw + winB;
  return { winA: winA / s, draw: pDraw / s, winB: winB / s };
}
export async function predict(a: string, b: string, eventId?: string): Promise<Predict> {
  const ea = eloOf(a), eb = eloOf(b);
  const model = ea && eb ? eloProbs(ea.elo, eb.elo) : null;
  let market: (Probs & { provider: string }) | null = null;
  if (eventId) {
    try {
      const o = await oddsForMatch(eventId);
      if (o && o.impliedHome != null && o.impliedDraw != null && o.impliedAway != null) {
        market = { winA: o.impliedHome, draw: o.impliedDraw, winB: o.impliedAway, provider: o.provider };
      }
    } catch { /* 赔率取不到则只给 model */ }
  }
  return {
    a: normalizeTeam(a), b: normalizeTeam(b),
    eloA: ea?.elo ?? null, eloB: eb?.elo ?? null,
    model, market,
    note: "model=自算Elo中立场概率; market=ESPN赔率(DraftKings)去vig隐含, 需 --event <id>; 仅供参考, 非投注建议",
  };
}
