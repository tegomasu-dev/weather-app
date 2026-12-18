"use client"; // ブラウザ側で動く画面(ボタン操作などがあるため)

import { useEffect, useState } from "react";
import { addDays, formatJa, todayJst } from "@/lib/date";
import { getBackground } from "@/lib/weatherTheme";
import { judgeUmbrella, umbrellaMessage } from "@/lib/umbrella";
import { judgeClothing } from "@/lib/clothing";
import {
  FAVORITES_LIMIT_MESSAGE,
  addFavorite,
  isFavorite,
  loadFavorites,
  removeFavorite,
  saveFavorites,
  toQueryString,
  type Favorite,
  type FavoriteSearch,
} from "@/lib/favorites";

// /api/weather から返ってくる1件分(3時間ごと)のデータの形
type Item = {
  date: string;
  time: string;
  temp: number;
  humidity: number;
  pop: number;
  main: string;
  description: string;
  icon: string;
};

export default function Home() {
  const [query, setQuery] = useState(""); // 入力中の都市名
  const [items, setItems] = useState<Item[]>([]); // 全予報
  const [cityName, setCityName] = useState(""); // 表示する都市名
  const [selected, setSelected] = useState(todayJst()); // 選んだ日付
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [favorites, setFavorites] = useState<Favorite[]>([]); // お気に入りの都市
  const [favMessage, setFavMessage] = useState(""); // お気に入りの案内(5件まで など)
  // 今表示している結果を呼び出した検索条件(お気に入り登録に使う)
  const [currentSearch, setCurrentSearch] = useState<FavoriteSearch | null>(null);

  // localStorage はサーバー描画中は触れないので、ブラウザで表示されたあとに読む
  useEffect(() => {
    setFavorites(loadFavorites());
  }, []);

  const minDate = todayJst(); // 選べる最初の日 = 今日(JST)
  const maxDate = addDays(minDate, 4); // 今日から5日間

  // 自分のAPI Route(/api/weather)だけを呼ぶ
  // keepQuery: true なら検索欄の文字を残す(検索ボタンのとき)。
  // false なら、表示中の都市と食い違わないよう検索欄を空にする(現在地・お気に入り)
  async function load(search: FavoriteSearch, keepQuery: boolean) {
    setLoading(true);
    setError("");
    setFavMessage("");
    try {
      const res = await fetch(`/api/weather?${toQueryString(search)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "うまく取得できませんでした。");
        setItems([]);
        return;
      }
      setItems(data.items);
      setCityName(`${data.city}(${data.country})`);
      setCurrentSearch(search);
      if (!keepQuery) setQuery("");
      setSelected(minDate); // 検索したら今日に戻す
    } catch {
      setError("通信に失敗しました。ネットワークを確認して、もう一度お試しください。");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  // 検索ボタン
  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) {
      setError("都市名を入力してください。");
      return;
    }
    load({ type: "city", city: query.trim() }, true);
  }

  // 現在地ボタン
  function handleLocation() {
    if (!navigator.geolocation) {
      setError("お使いのブラウザでは現在地を取得できません。");
      return;
    }
    setLoading(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        load(
          { type: "coords", lat: pos.coords.latitude, lon: pos.coords.longitude },
          false
        ),
      () => {
        setLoading(false);
        setError("現在地を取得できませんでした。位置情報の許可を確認してください。");
      }
    );
  }

  // 表示中の都市をお気に入りに追加 / 外す
  const currentFavorite: Favorite | null =
    currentSearch && cityName ? { name: cityName, search: currentSearch } : null;
  const isCurrentFavorite = currentFavorite
    ? isFavorite(favorites, currentFavorite)
    : false;

  function handleToggleFavorite() {
    if (!currentFavorite) return;
    if (isCurrentFavorite) {
      const next = removeFavorite(favorites, currentFavorite);
      setFavorites(next);
      saveFavorites(next);
      setFavMessage("");
      return;
    }
    const result = addFavorite(favorites, currentFavorite);
    if (!result.ok) {
      setFavMessage(
        result.reason === "full" ? FAVORITES_LIMIT_MESSAGE : "すでに登録されています。"
      );
      return;
    }
    setFavorites(result.list);
    saveFavorites(result.list); // 保存できなくても画面は動かし続ける
    setFavMessage("");
  }

  // カレンダーで選んだ日の予報だけを取り出す
  const dayItems = items.filter((i) => i.date === selected);
  // 背景色は、その日のお昼ごろ(なければ最初)の天気で決める
  const mainItem =
    dayItems.find((i) => i.time >= "12:00") ?? dayItems[0];
  const background = getBackground(mainItem?.main);
  // 服装アドバイスは、カレンダーの選択に関係なく「今日」の予報で決める
  const clothing = judgeClothing(items);

  return (
    <main className="page" style={{ background }}>
      <div className="container">
        <h1 className="title">天気予報</h1>

        {/* 傘アラート: 予報を取得できたときだけ、検索・カレンダーより上に1行出す */}
        {!loading && items.length > 0 && (
          <p className="umbrella">{umbrellaMessage(judgeUmbrella(items))}</p>
        )}

        {/* 服装アドバイス: 傘アラートの直下。今日の予報がないときは出さない */}
        {!loading && clothing && (
          <p className="umbrella">
            👕 {clothing.message}(最高{clothing.maxTemp}℃ / 最低{clothing.minTemp}℃)
            {clothing.extra && (
              <>
                <br />
                {clothing.extra}
              </>
            )}
          </p>
        )}

        {/* 検索カード */}
        <section className="card">
          <form onSubmit={handleSearch} className="row">
            <input
              className="input"
              type="text"
              placeholder="都市名(例: Tokyo、大阪ならOsaka)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className="btn" type="submit" disabled={loading}>
              検索
            </button>
          </form>
          <button className="btn sub" onClick={handleLocation} disabled={loading}>
            📍 現在地の天気
          </button>

          {/* お気に入りの都市: 押すとその都市の天気を表示 */}
          {favorites.length > 0 && (
            <ul className="favorites" aria-label="お気に入りの都市">
              {favorites.map((f) => (
                <li key={`${f.name}-${toQueryString(f.search)}`}>
                  <button
                    type="button"
                    className="fav-chip"
                    onClick={() => load(f.search, false)}
                    disabled={loading}
                  >
                    ★ {f.name}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* カレンダー: min/max で5日間の外は選べない */}
          <label className="label">
            日付を選ぶ(今日から5日間)
            <input
              className="input"
              type="date"
              value={selected}
              min={minDate}
              max={maxDate}
              onChange={(e) => {
                // 範囲外が入力されても無視する(念のため)
                if (e.target.value >= minDate && e.target.value <= maxDate) {
                  setSelected(e.target.value);
                }
              }}
            />
          </label>
        </section>

        {loading && <p className="message">読み込み中…</p>}
        {error && <p className="message error">{error}</p>}

        {/* 結果カード */}
        {!loading && items.length > 0 && (
          <section className="card">
            <h2 className="city">{cityName}</h2>
            <button
              type="button"
              className="fav-toggle"
              onClick={handleToggleFavorite}
            >
              {isCurrentFavorite ? "★ お気に入りから外す" : "☆ お気に入りに追加"}
            </button>
            {favMessage && <p className="fav-message">{favMessage}</p>}
            <p className="date">{formatJa(selected)}の予報</p>

            {dayItems.length === 0 ? (
              <p>この日の予報はありません。</p>
            ) : (
              <ul className="list">
                {dayItems.map((i) => (
                  <li key={i.time} className="item">
                    <span className="time">{i.time}</span>
                    <img
                      src={`https://openweathermap.org/img/wn/${i.icon}@2x.png`}
                      alt={i.description}
                      width={48}
                      height={48}
                    />
                    <span className="desc">{i.description}</span>
                    <span className="temp">{i.temp}℃</span>
                    <span className="sub-info">
                      💧{i.humidity}%<br />☔{i.pop}%
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="note">💧=湿度 ☔=降水確率</p>
          </section>
        )}
      </div>
    </main>
  );
}
