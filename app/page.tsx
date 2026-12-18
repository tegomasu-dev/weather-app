"use client"; // ブラウザ側で動く画面(ボタン操作などがあるため)

import { useState } from "react";
import { addDays, formatJa, todayJst } from "@/lib/date";
import { getBackground } from "@/lib/weatherTheme";
import { judgeUmbrella, umbrellaMessage } from "@/lib/umbrella";
import { judgeClothing } from "@/lib/clothing";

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

  const minDate = todayJst(); // 選べる最初の日 = 今日(JST)
  const maxDate = addDays(minDate, 4); // 今日から5日間

  // 自分のAPI Route(/api/weather)だけを呼ぶ
  async function load(qs: string) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/weather?${qs}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "うまく取得できませんでした。");
        setItems([]);
        return;
      }
      setItems(data.items);
      setCityName(`${data.city}(${data.country})`);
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
    load(`city=${encodeURIComponent(query.trim())}`);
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
      (pos) => load(`lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`),
      () => {
        setLoading(false);
        setError("現在地を取得できませんでした。位置情報の許可を確認してください。");
      }
    );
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
