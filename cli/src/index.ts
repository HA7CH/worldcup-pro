#!/usr/bin/env node
// worldcup-pro 入口：命令分发。管道/非 TTY 默认输出 JSON（喂给 AI），终端输出表格（给人看）。
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { Source, Stage, FetchParams } from "./adapters/types.js";
import { dispatch, nextMatchDay, allAdapters } from "./live.js";
import { printJson, shouldTable, present } from "./format.js";
import { DISCLAIMER, todayYMD, toYMD } from "./codes.js";

function version(): string {
  try {
    const p = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "package.json"), "utf8"));
    return p.version || "0.0.0";
  } catch { return "0.0.0"; }
}

function parseFlags(argv: string[]) {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      if (eq >= 0) flags[a.slice(2, eq)] = a.slice(eq + 1);
      else {
        const n = argv[i + 1];
        if (n !== undefined && !n.startsWith("--")) { flags[a.slice(2)] = n; i++; }
        else flags[a.slice(2)] = true;
      }
    } else positional.push(a);
  }
  return { positional, flags };
}

const HELP = `worldcup-pro · 用 Claude Code / Codex / Cursor 追 2026 世界杯 (个人工具)

命令:
  today                    今日赛况(无赛则显示下一个比赛日) · 默认实时(ESPN)
  schedule [筛选]          赛程(全 104 场,默认 openfootball)
  standings [--group A]    积分榜(默认实时 ESPN)
  team <队名>              某队赛程/战绩    (如: team Argentina)
  groups                   小组分组(随包离线)
  sources                  列出数据源
  selftest                 各源接通自检
  help | version

筛选 flag:
  --date 2026-06-11        指定日期
  --group A                指定小组(A-L)
  --stage group|round32|round16|quarterfinal|semifinal|thirdplace|final
  --team <name>            指定球队
  --limit N                条数上限

数据源 flag (护栏: 个人使用,直连公开端点,零中心缓存):
  --source espn            实时,非官方(默认查比分用)
  --source openfootball    CC0 公共领域,赛程真源(可再分发)
  --source thesportsdb     免费档,赛后比分(需署名)
  --offline                只用随包 openfootball 快照(离线)
  --format json|table      强制输出格式(管道默认 json)

${DISCLAIMER}`;

function baseParams(flags: Record<string, any>): FetchParams {
  return {
    date: flags.date ? toYMD(String(flags.date)) : undefined,
    group: flags.group ? String(flags.group).toUpperCase() : undefined,
    team: flags.team ? String(flags.team) : undefined,
    stage: flags.stage ? (String(flags.stage) as Stage) : undefined,
    limit: (() => { const n = Number(flags.limit); return flags.limit != null && Number.isInteger(n) && n > 0 ? n : undefined; })(),
  };
}
function dispatchOpts(flags: Record<string, any>) {
  return { source: flags.source ? (String(flags.source) as Source) : undefined, offline: Boolean(flags.offline) };
}
function emit(result: any, flags: Record<string, any>, title: string, kind: "matches" | "standings") {
  if (!shouldTable(flags)) printJson(result);
  else console.log(present(result, title, kind));
}

async function main() {
  const { positional, flags } = parseFlags(process.argv.slice(2));
  const verb = positional[0];
  if (!verb || verb === "help" || flags.help || flags.h) { console.log(HELP); return; }
  if (verb === "version" || flags.version || flags.v) { console.log(version()); return; }

  if (verb === "today") {
    const explicit = baseParams(flags).date;
    let date = explicit ?? todayYMD();
    let r = await dispatch({ ...baseParams(flags), date, want: "matches" }, dispatchOpts(flags));
    if (!explicit && !r.matches.length) {
      const nd = await nextMatchDay(date);
      if (nd) { r = await dispatch({ ...baseParams(flags), date: nd, want: "matches" }, dispatchOpts(flags)); date = nd; r.note = `今日无赛，显示下一个比赛日 ${nd}` + (r.note ? "；" + r.note : ""); }
    }
    return emit(r, flags, `📅 ${date} 世界杯赛况`, "matches");
  }
  if (verb === "schedule") {
    const r = await dispatch({ ...baseParams(flags), want: "matches" }, dispatchOpts(flags));
    return emit(r, flags, "📋 赛程", "matches");
  }
  if (verb === "standings" || verb === "outlook") {
    const r = await dispatch({ ...baseParams(flags), want: "standings" }, dispatchOpts(flags));
    return emit(r, flags, "🏆 积分榜", "standings");
  }
  if (verb === "team") {
    const name = flags.team ? String(flags.team) : positional[1];
    if (!name) { console.error("用法: worldcup-pro team <队名>"); process.exitCode = 1; return; }
    const r = await dispatch({ ...baseParams(flags), team: name, want: "matches" }, dispatchOpts(flags));
    return emit(r, flags, `⚽ ${name} 赛程/战绩`, "matches");
  }
  if (verb === "groups") {
    const r = await dispatch({ want: "standings" }, { offline: true });
    return emit(r, flags, "🔡 小组分组", "standings");
  }
  if (verb === "sources") {
    const list = allAdapters().map((a) => ({ id: a.id, name: a.name, live: a.live, homepage: a.homepage, scopes: a.scopes }));
    if (!shouldTable(flags)) return printJson(list);
    console.log("可用数据源 (--source <id> 切换, --offline 用随包):");
    for (const a of list) console.log(` ${a.id.padEnd(13)} ${a.live ? "实时" : "非实时"}  ${a.name}`);
    console.log("\n" + DISCLAIMER);
    return;
  }
  if (verb === "selftest") {
    const out: any[] = [];
    for (const a of allAdapters()) {
      const t0 = Date.now();
      try { const r = await a.fetch({ date: "2026-06-11", want: "matches" }); out.push({ id: a.id, ok: r.ok, count: r.matches?.length || 0, ms: Date.now() - t0, note: r.note || r.error }); }
      catch (e: any) { out.push({ id: a.id, ok: false, error: String(e?.message || e), ms: Date.now() - t0 }); }
    }
    return printJson(out);
  }
  console.error(`未知命令: ${verb}\n`);
  console.log(HELP);
  process.exitCode = 1;
}
main().catch((e) => { console.error(e?.message || e); process.exitCode = 1; });
