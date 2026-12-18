// 「傘アラート」の判定ロジック。日付・時刻はすべて日本時間(JST)で見ます。

import { toJstDate, toJstTime } from "@/lib/date";

// 判定に必要な最低限のデータ(画面の Item の一部)
type ForecastItem = { date: string; time: string; pop: number };

export type UmbrellaResult =
  | { status: "finished" } // 今日の残りの予報がない
  | { status: "need" | "maybe" | "none"; maxPop: number };

// nowSec: 現在のUNIX秒(省略すると今)。テストしやすいように引数にしています。
export function judgeUmbrella(
  items: ForecastItem[],
  nowSec: number = Math.floor(Date.now() / 1000)
): UmbrellaResult {
  const today = toJstDate(nowSec);
  const nowTime = toJstTime(nowSec); // "HH:MM"(同じ形式なので文字のまま比べられる)

  // 今日の、現在時刻以降の予報だけ
  const rest = items.filter((i) => i.date === today && i.time >= nowTime);
  if (rest.length === 0) return { status: "finished" };

  const maxPop = Math.max(...rest.map((i) => i.pop));
  if (maxPop >= 60) return { status: "need", maxPop };
  if (maxPop >= 30) return { status: "maybe", maxPop };
  return { status: "none", maxPop };
}

// 画面に出す1行の文章
export function umbrellaMessage(r: UmbrellaResult): string {
  switch (r.status) {
    case "finished":
      return "今日の予報は終了しました";
    case "need":
      return `☔ 傘が必要です(降水確率 最大${r.maxPop}%)`;
    case "maybe":
      return `🌂 折りたたみ傘があると安心です(降水確率 最大${r.maxPop}%)`;
    case "none":
      return `☀️ 傘は不要です(降水確率 最大${r.maxPop}%)`;
  }
}
