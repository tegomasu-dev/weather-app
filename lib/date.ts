// 日付まわりの便利関数。すべて「日本時間(JST)」で判定します。

const JST_OFFSET_MS = 9 * 60 * 60 * 1000; // 日本は UTC+9

// 秒単位のUNIX時間(unix秒) → "2025-01-31" 形式の日本の日付
export function toJstDate(unixSec: number): string {
  const d = new Date(unixSec * 1000 + JST_OFFSET_MS);
  return d.toISOString().slice(0, 10); // UTCとして読むとJSTの日付になる
}

// 秒単位のUNIX時間 → "09:00" 形式の日本の時刻
export function toJstTime(unixSec: number): string {
  const d = new Date(unixSec * 1000 + JST_OFFSET_MS);
  return d.toISOString().slice(11, 16);
}

// 今日の日本の日付("YYYY-MM-DD")
export function todayJst(): string {
  return toJstDate(Math.floor(Date.now() / 1000));
}

// "YYYY-MM-DD" に日数を足す(カレンダーの最大日付の計算に使う)
export function addDays(date: string, days: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// "2025-01-31" → "1月31日(金)"
export function formatJa(date: string): string {
  const d = new Date(date + "T00:00:00Z");
  const w = ["日", "月", "火", "水", "木", "金", "土"][d.getUTCDay()];
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日(${w})`;
}
