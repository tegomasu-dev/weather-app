// 全ページ共通の枠(HTMLの外側)
import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "天気予報",
  description: "5日間の天気予報アプリ",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
