// 「服装アドバイス」の判定ロジック。日付はすべて日本時間(JST)で見ます。

import { todayJst } from "@/lib/date";

// 判定に必要な最低限のデータ(画面の Item の一部)
type ForecastItem = { date: string; temp: number };

// ========== ここを書き換えれば基準を変えられます ==========

// 今日の「最高気温」による服装の基準。
// 上から順に調べて、最初に当てはまったものが使われます。
// minTemp = 「この気温以上なら」
export const CLOTHING_RULES: { minTemp: number; message: string }[] = [
  { minTemp: 28, message: "半袖で過ごせます" },
  { minTemp: 22, message: "長袖1枚くらいがちょうどいいです" },
  { minTemp: 16, message: "薄手の上着があると安心です" },
  { minTemp: 10, message: "コートやしっかりした上着が必要です" },
];

// 上のどれにも当てはまらない(9℃以下)ときの文章
export const CLOTHING_COLDEST_MESSAGE = "コート+マフラーなど、防寒をしっかり";

// 最低気温が最高気温より何℃以上低いと「朝晩の冷え」を追加するか
export const BIG_GAP_DEGREES = 8;

// 朝晩の冷えの追加メッセージ
export const BIG_GAP_MESSAGE =
  "朝晩は冷えます。羽織るものを1枚持っていくと安心です";

// =========================================================

export type ClothingAdvice = {
  maxTemp: number;
  minTemp: number;
  message: string; // 服装の1行
  extra?: string; // 気温差が大きい日だけの追加の1行
};

// items: 全予報。今日(JST)の分だけを使います。
// 今日の予報がなければ null を返します。
export function judgeClothing(
  items: ForecastItem[],
  today: string = todayJst()
): ClothingAdvice | null {
  const temps = items.filter((i) => i.date === today).map((i) => i.temp);
  if (temps.length === 0) return null;

  const maxTemp = Math.max(...temps);
  const minTemp = Math.min(...temps);

  const rule = CLOTHING_RULES.find((r) => maxTemp >= r.minTemp);
  const message = rule ? rule.message : CLOTHING_COLDEST_MESSAGE;
  const extra =
    maxTemp - minTemp >= BIG_GAP_DEGREES ? BIG_GAP_MESSAGE : undefined;

  return { maxTemp, minTemp, message, extra };
}
