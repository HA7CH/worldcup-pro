"use client";

import { useState } from "react";

const PROMPT = `跑 \`npx @ha7ch/worldcup-pro@latest help\` 把命令摸清楚，帮我追 2026 世界杯。

先问我：支持/想追哪支球队、关注小组赛还是淘汰赛、所在时区。
然后用 CLI 拉真实数据：today 看今日赛况、schedule 查赛程、standings 看积分榜、team 追我的队。
比分默认走 ESPN 实时(非官方)；要可再分发的干净源用 --source openfootball(CC0)；离线用 --offline。
每条结论都引用 CLI 返回的真实数字，别凭记忆编。`;

type Status = "clean" | "live" | "none";
type DataRow = { name: string; source: string; route: Status; routeText: string };

const DATA: DataRow[] = [
  { name: "赛程 / 分组 / 球场", source: "openfootball (CC0)", route: "clean", routeText: "随包·可再分发" },
  { name: "积分榜 / 出线形势", source: "本地计算", route: "clean", routeText: "本机·算出来" },
  { name: "实时比分 / 事件 / 首发", source: "ESPN (非官方)", route: "live", routeText: "直连·实时" },
  { name: "赛后比分", source: "TheSportsDB", route: "live", routeText: "直连·备源" },
  { name: "实力评级 / 交手史", source: "自算 Elo · martj42 (CC0)", route: "clean", routeText: "随包·可再分发" },
  { name: "赔率 / 隐含胜率", source: "ESPN/DraftKings (非官方)", route: "live", routeText: "直连·赛前" },
  { name: "离线兜底", source: "随包快照 (CC0)", route: "clean", routeText: "永远可用" },
];

const ARCH = [
  {
    kind: "可再分发层（随包 / CC0）",
    items: ["赛程 / 分组 / 球场 (openfootball, 公共领域)", "积分榜 / 出线形势 (本地计算)", "随包离线快照"],
    note: "唯一可放心再分发、能直接打进 CLI 的层——装好即查、离线永远可用。赛程/分组是真源，赛果赛后更新。",
  },
  {
    kind: "实时直连层（运行时拉）",
    items: ["实时比分 / 进球 / 红黄牌", "首发阵容 / 单场事件", "赛后比分备源 (TheSportsDB)"],
    note: "在你本机直连各源公开端点取数，零中心缓存 / 零转发；ESPN 为非官方端点，个人使用、随时可换源 (--source) 或离线 (--offline)。",
  },
];

const SIBLINGS = [
  { name: "大厂 JOB", href: "https://job.ha7ch.com", desc: "50 家公司在招岗位 + 投递" },
  { name: "考公 PRO", href: "https://kaogong.ha7ch.com", desc: "国考省考职位 + 进面分" },
  { name: "高考 PRO", href: "https://gaokao.ha7ch.com", desc: "招生数据 + 冲稳保" },
  { name: "国央企 PRO", href: "https://guoyang.ha7ch.com", desc: "央企名录 + 在招岗位" },
];

function RouteBadge({ status, text }: { status: Status; text: string }) {
  const color =
    status === "clean"
      ? "var(--success)"
      : status === "live"
        ? "var(--warning)"
        : "var(--muted-foreground)";
  return <span style={{ color }}>{text}</span>;
}

export default function Home() {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(PROMPT);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main className="page">
      {/* Hero */}
      <h1 className="brand">世界杯 Pro</h1>
      <p className="lede">$ npx @ha7ch/worldcup-pro@latest help</p>
      <p className="tagline">
        2026 世界杯（美·加·墨，6/11–7/19，48 队 104 场）。<strong>直连各源、零中心缓存</strong>——
        赛程、分组、积分这些随包带走、离线可查；实时比分在你本机直连 ESPN 等公开源、只看当下。
        CLI 拉真实数据，<strong>AI 当场陪你写战报</strong>。零依赖、零 token，<code>npx</code> 即开即用。
      </p>

      {/* Prompt Card */}
      <div className="prompt-card">
        <div className="prompt-header">
          <span>复制到 Claude Code / Codex / Cursor</span>
          <button className="copy-btn" onClick={handleCopy}>
            {copied ? "✓ 已复制" : "⧉ 复制"}
          </button>
        </div>
        <div className="prompt-body">{PROMPT}</div>
      </div>

      {/* Architecture */}
      <p className="section-label">Source Tiers · 数据源分层</p>
      <div className="arch-grid">
        {ARCH.map((a) => (
          <div className="arch-card" key={a.kind}>
            <div className="arch-kind">{a.kind}</div>
            <ul className="arch-list">
              {a.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
            <p className="arch-note">{a.note}</p>
          </div>
        ))}
      </div>

      {/* Data Routing */}
      <p className="section-label">Data Routing</p>
      <table className="status-table">
        <thead>
          <tr>
            <th>数据</th>
            <th>来源</th>
            <th>路线</th>
          </tr>
        </thead>
        <tbody>
          {DATA.map((d) => (
            <tr key={d.name}>
              <td>{d.name}</td>
              <td>{d.source}</td>
              <td>
                <RouteBadge status={d.route} text={d.routeText} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Commands */}
      <p className="section-label">Commands</p>
      <pre className="code-block">{`npx @ha7ch/worldcup-pro@latest today                 # 今日赛况
npx @ha7ch/worldcup-pro@latest schedule --date 2026-06-11
npx @ha7ch/worldcup-pro@latest standings --group A   # 积分榜
npx @ha7ch/worldcup-pro@latest team Argentina        # 追某队
npx @ha7ch/worldcup-pro@latest strength              # WC48 实力评级(自算 Elo)
npx @ha7ch/worldcup-pro@latest h2h Argentina Brazil  # 交手史
npx @ha7ch/worldcup-pro@latest predict Spain France  # 预测胜平负
npx @ha7ch/worldcup-pro@latest odds --date 2026-06-11 # 赔率+隐含胜率`}</pre>

      {/* Siblings */}
      <p className="section-label">同系列</p>
      <div className="siblings">
        {SIBLINGS.map((s) => (
          <a className="sibling" key={s.href} href={s.href}>
            <span>
              <span className="sibling-name">{s.name}</span>
              <span className="sibling-desc">{s.desc}</span>
            </span>
            <span className="sibling-arrow">↗</span>
          </a>
        ))}
      </div>

      {/* Footer */}
      <footer className="footer">
        <a href="https://github.com/HA7CH/worldcup-pro">GitHub</a>
        <span style={{ margin: "0 0.5rem" }}>&middot;</span>
        <a href="https://www.npmjs.com/package/@ha7ch/worldcup-pro">npm</a>
        <span style={{ margin: "0 0.5rem" }}>&middot;</span>
        <a href="https://worldcup.ha7ch.com">worldcup.ha7ch.com</a>
        <span style={{ margin: "0 0.5rem" }}>&middot;</span>
        <a href="https://ha7ch.com">ha7ch.com</a>
      </footer>

      <p className="disclaimer">
        非 FIFA / ESPN 官方、未获授权；数据来自各源公开端点，仅供个人参考、可能延迟或失效。
      </p>
    </main>
  );
}
