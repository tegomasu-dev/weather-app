// サーバー側の窓口: /api/weather
// ブラウザ → ここ → OpenWeatherMap の順に通信します。
// APIキーはここ(サーバー)だけで使うので、ブラウザには見えません。

import { NextRequest, NextResponse } from "next/server";
import { toJstDate, toJstTime } from "@/lib/date";
import { hasJapanese, lookupJapaneseCity } from "@/lib/ja-cities";

export const dynamic = "force-dynamic"; // 毎回最新の天気を取る

// 表にない日本語の都市名を、緯度・経度に変換する(失敗したら null)
async function geocodeJapanese(name: string, apiKey: string) {
  for (const q of [`${name},JP`, name]) {
    try {
      const u = new URL("https://api.openweathermap.org/geo/1.0/direct");
      u.searchParams.set("q", q);
      u.searchParams.set("limit", "1");
      u.searchParams.set("appid", apiKey);
      const r = await fetch(u, { cache: "no-store" });
      if (!r.ok) continue;
      const list = await r.json();
      if (!Array.isArray(list)) continue;
      // 日本語名が入力と合うものだけ採用(違う場所を返さないため)
      const base = name.replace(/[都道府県市]$/, "");
      const hit = list.find((p: any) => {
        const ja = p.local_names?.ja;
        return typeof ja === "string" && base !== "" && ja.startsWith(base);
      });
      if (hit) return { lat: hit.lat, lon: hit.lon };
    } catch {
      // 次の候補へ
    }
  }
  return null;
}

export async function GET(req: NextRequest) {
  // 環境変数からAPIキーを読む(NEXT_PUBLIC_ なし = サーバー専用)
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "サーバーの設定がまだ完了していません。.env.local にAPIキーを書いてください。" },
      { status: 500 }
    );
  }

  const params = req.nextUrl.searchParams;
  const city = params.get("city")?.trim();
  const lat = params.get("lat");
  const lon = params.get("lon");

  // OpenWeatherMap に渡す条件を作る(日本語・摂氏)
  const url = new URL("https://api.openweathermap.org/data/2.5/forecast");
  url.searchParams.set("appid", apiKey);
  url.searchParams.set("lang", "ja");
  url.searchParams.set("units", "metric");

  if (city) {
    if (city.length > 100) {
      return NextResponse.json({ error: "都市名が長すぎます。" }, { status: 400 });
    }
    let query = city;
    if (hasJapanese(city)) {
      // 日本語 → 英語に変換。表にない都市は、無料の「地名検索」で探す
      const known = lookupJapaneseCity(city);
      if (known) {
        query = known;
      } else {
        const place = await geocodeJapanese(city, apiKey);
        if (!place) {
          return NextResponse.json(
            { error: "その都市が見つかりませんでした。別の書き方(例: 東京、とうきょう、Tokyo)で試してみてください。" },
            { status: 404 }
          );
        }
        url.searchParams.set("lat", String(place.lat));
        url.searchParams.set("lon", String(place.lon));
        query = "";
      }
    }
    if (query) url.searchParams.set("q", query);
  } else if (lat && lon && !isNaN(Number(lat)) && !isNaN(Number(lon))) {
    url.searchParams.set("lat", lat);
    url.searchParams.set("lon", lon);
  } else {
    return NextResponse.json({ error: "都市名を入力してください。" }, { status: 400 });
  }

  try {
    const res = await fetch(url, { cache: "no-store" });

    if (res.status === 404) {
      return NextResponse.json(
        { error: "その都市が見つかりませんでした。別の名前(例: Tokyo)で試してみてください。" },
        { status: 404 }
      );
    }
    if (!res.ok) {
      // 401(キー無効)なども、詳細は隠してやさしく返す
      return NextResponse.json(
        { error: "天気の取得に失敗しました。しばらくしてからもう一度お試しください。" },
        { status: 502 }
      );
    }

    const data = await res.json();

    // 画面で使う情報だけに整える(3時間ごとのデータ)
    const items = data.list.map((it: any) => ({
      date: toJstDate(it.dt), // 日本の日付 "YYYY-MM-DD"
      time: toJstTime(it.dt), // 日本の時刻 "HH:MM"
      temp: Math.round(it.main.temp),
      humidity: it.main.humidity,
      pop: Math.round((it.pop ?? 0) * 100), // 0〜1 を % に
      main: it.weather[0].main,
      description: it.weather[0].description,
      icon: it.weather[0].icon,
    }));

    return NextResponse.json({
      city: data.city.name,
      country: data.city.country,
      items,
    });
  } catch {
    return NextResponse.json(
      { error: "通信に失敗しました。ネットワークを確認して、もう一度お試しください。" },
      { status: 502 }
    );
  }
}
