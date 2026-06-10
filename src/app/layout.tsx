import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "worldcup.pro — 用 Claude Code 追 2026 世界杯",
  description:
    "2026 FIFA 世界杯(美·加·墨,6/11–7/19,48队104场)的零依赖直连 CLI。赛程/实时比分/积分榜/出线形势/某队战绩，CLI 拉真实数据、AI 当场写战报。个人工具。",
  metadataBase: new URL("https://worldcup.ha7ch.com"),
  openGraph: {
    title: "worldcup.pro · 世界杯 PRO",
    description: "直连各源取数、零中心缓存——用 Claude Code 追 2026 世界杯赛程与实时比分",
    url: "https://worldcup.ha7ch.com",
  },
  keywords: [
    "世界杯", "2026世界杯", "世界杯赛程", "世界杯比分", "实时比分", "积分榜",
    "worldcup-pro", "世界杯 Pro", "CLI", "Claude Code",
    "world cup 2026", "fixtures", "live score", "npx @ha7ch/worldcup-pro",
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Noto+Serif+SC:wght@400;700&family=Geist+Mono&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
