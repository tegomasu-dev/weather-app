// お気に入りの都市: 保存・読み込み・追加・削除のロジック。
// 保存先はブラウザの localStorage だけ(サーバー・DBは使わない)。
// localStorage は画面の描画中ではなく、useEffect や操作の中でだけ呼ぶこと。

// 天気を呼び出すときの検索条件: 都市名、または緯度・経度
export type FavoriteSearch =
  | { type: "city"; city: string }
  | { type: "coords"; lat: number; lon: number };

export type Favorite = {
  name: string; // 表示用の都市名(例: "Sendai(JP)")
  search: FavoriteSearch; // 検索に使う値
};

export const FAVORITES_KEY = "weather-favorites";
export const FAVORITES_MAX = 5;
export const FAVORITES_LIMIT_MESSAGE = "お気に入りは5件までです";

// /api/weather に渡すクエリ文字列にする
export function toQueryString(s: FavoriteSearch): string {
  return s.type === "city"
    ? `city=${encodeURIComponent(s.city)}`
    : `lat=${s.lat}&lon=${s.lon}`;
}

// 同じ検索かどうか判定するためのキー(都市名は大文字小文字・前後の空白を無視)
function searchKey(s: FavoriteSearch): string {
  return s.type === "city"
    ? `city:${s.city.trim().toLowerCase()}`
    : `coords:${s.lat.toFixed(2)},${s.lon.toFixed(2)}`;
}

// 同じ都市か: 検索条件が同じ、または表示名が同じ
export function isSameFavorite(a: Favorite, b: Favorite): boolean {
  return (
    searchKey(a.search) === searchKey(b.search) ||
    a.name.trim().toLowerCase() === b.name.trim().toLowerCase()
  );
}

export function isFavorite(list: Favorite[], target: Favorite): boolean {
  return list.some((f) => isSameFavorite(f, target));
}

// 保存データが壊れていても落ちないよう、1件ずつ形を確かめる
function parseFavorite(v: unknown): Favorite | null {
  if (typeof v !== "object" || v === null) return null;
  const { name, search } = v as { name?: unknown; search?: unknown };
  if (typeof name !== "string" || !name.trim()) return null;
  if (typeof search !== "object" || search === null) return null;
  const s = search as Record<string, unknown>;
  if (s.type === "city" && typeof s.city === "string" && s.city.trim()) {
    return { name, search: { type: "city", city: s.city } };
  }
  if (
    s.type === "coords" &&
    typeof s.lat === "number" &&
    typeof s.lon === "number" &&
    Number.isFinite(s.lat) &&
    Number.isFinite(s.lon)
  ) {
    return { name, search: { type: "coords", lat: s.lat, lon: s.lon } };
  }
  return null;
}

// 読み込み。読めない・壊れている場合は空の配列(例外は出さない)
export function loadFavorites(): Favorite[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const result: Favorite[] = [];
    for (const v of parsed) {
      const fav = parseFavorite(v);
      if (fav && !isFavorite(result, fav)) result.push(fav);
      if (result.length >= FAVORITES_MAX) break;
    }
    return result;
  } catch {
    return [];
  }
}

// 保存。書けなかったら false(プライベートブラウズ・容量超過など)
export function saveFavorites(list: Favorite[]): boolean {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export type AddResult =
  | { ok: true; list: Favorite[] }
  | { ok: false; reason: "full" | "duplicate" };

// 追加した新しい配列を返す(元の配列は変えない)。5件を超える・重複はエラー
export function addFavorite(list: Favorite[], fav: Favorite): AddResult {
  if (isFavorite(list, fav)) return { ok: false, reason: "duplicate" };
  if (list.length >= FAVORITES_MAX) return { ok: false, reason: "full" };
  return { ok: true, list: [...list, fav] };
}

export function removeFavorite(list: Favorite[], target: Favorite): Favorite[] {
  return list.filter((f) => !isSameFavorite(f, target));
}
