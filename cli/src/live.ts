// 编排：按查询类型选源顺序 → 顺序直连 → 首个成功即返回；记录每源接通状态（诚实披露）。
import type { Source, FetchParams, DispatchResult, SourceStatus, SourceAdapter } from "./adapters/types.js";
import espn from "./adapters/espn.js";
import thesportsdb from "./adapters/thesportsdb.js";
import openfootball from "./adapters/openfootball.js";
import offline from "./adapters/offline.js";

export const ADAPTERS: Record<Source, SourceAdapter> = { espn, thesportsdb, openfootball, offline };
export function adapterById(id: string): SourceAdapter | undefined { return (ADAPTERS as Record<string, SourceAdapter>)[id]; }
export function allAdapters(): SourceAdapter[] { return [espn, thesportsdb, openfootball, offline]; }

function orderFor(p: FetchParams, opts: { source?: Source; offline?: boolean }): Source[] {
  if (opts.offline) return ["offline"];
  if (opts.source) return [opts.source];
  if (p.want === "standings") return ["espn", "openfootball", "offline"];
  if (p.date) return ["espn", "thesportsdb", "openfootball", "offline"];
  return ["openfootball", "offline"];
}

export async function dispatch(p: FetchParams, opts: { source?: Source; offline?: boolean } = {}): Promise<DispatchResult> {
  const order = orderFor(p, opts);
  const sources: SourceStatus[] = [];
  for (const id of order) {
    const a = adapterById(id);
    if (!a) continue;
    let res;
    try { res = await a.fetch(p); }
    catch (e: any) { sources.push({ id, ok: false, mode: "", count: 0, error: String(e?.message || e) }); continue; }
    const has = p.want === "standings" ? (res.standings?.length ?? 0) > 0 : (res.matches?.length ?? 0) > 0;
    sources.push({ id, ok: res.ok && has, mode: res.mode, count: (res.matches?.length || 0) + (res.standings?.length || 0), note: res.note, error: res.error });
    if (res.ok && has) {
      let standings = res.standings || [];
      if (p.want === "standings" && p.group) standings = standings.filter((s) => s.group === p.group!.toUpperCase());
      return { ok: true, live: res.mode === "live", mode: res.mode, sources, matches: res.matches || [], standings, note: res.note };
    }
  }
  return { ok: false, live: false, mode: "none", sources, matches: [], standings: [], note: "所有源无数据" };
}

export async function nextMatchDay(after: string): Promise<string | undefined> {
  try {
    const r = await offline.fetch({});
    const dates = (r.matches || []).map((m) => m.date).filter((d) => d > after).sort();
    return dates[0];
  } catch { return undefined; }
}
