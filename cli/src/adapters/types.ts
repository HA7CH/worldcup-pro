// 世界杯PRO — 共享类型契约（冻结，所有模块以此为准）。数据源直连，归一化到统一模型；个人使用。
export type Source = "espn" | "thesportsdb" | "openfootball" | "offline";
export type MatchStatus = "SCHEDULED" | "LIVE" | "HT" | "FT" | "CANCELLED" | "UNKNOWN";
export type Stage = "group" | "round32" | "round16" | "quarterfinal" | "semifinal" | "thirdplace" | "final";

export interface Match {
  id: string;            // `${source}:${nativeId}`
  source: Source;
  date: string;          // YYYY-MM-DD
  kickoff?: string;      // 原始开球时间串或 ISO
  home: string;          // 规范英文队名
  away: string;
  homeScore: number | null;
  awayScore: number | null;
  status: MatchStatus;
  minute?: string;
  stage: Stage;
  group?: string;        // "A".."L"
  round?: string;        // 原始轮次标签
  venue?: string;
  note?: string;
}

export interface Standing {
  group: string; team: string;
  played: number; win: number; draw: number; loss: number;
  gf: number; ga: number; gd: number; points: number; rank: number;
  source: Source;
}

export interface FetchParams {
  date?: string; group?: string; team?: string; stage?: Stage;
  matchId?: string; limit?: number;
  want?: "matches" | "standings";
}

export interface FetchResult {
  ok: boolean; source: Source; mode: "live" | "cached" | "offline";
  matches?: Match[]; standings?: Standing[];
  error?: string; note?: string; fetchedAt: string;
}

export interface SourceAdapter {
  id: Source; name: string; homepage: string; live: boolean;
  scopes: ReadonlyArray<"today" | "schedule" | "standings" | "match" | "team">;
  fetch(params: FetchParams): Promise<FetchResult>;
}

export interface SourceStatus { id: Source; ok: boolean; mode: string; count: number; note?: string; error?: string; }
export interface DispatchResult { ok: boolean; live: boolean; mode: string; sources: SourceStatus[]; matches: Match[]; standings: Standing[]; note?: string; }
