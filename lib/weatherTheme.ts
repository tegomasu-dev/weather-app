// 天気に合わせた背景色を決める。
// OpenWeatherMap の天気ID(main)を見て、グラデーションを返します。

export function getBackground(main: string | undefined): string {
  switch (main) {
    case "Clear": // 晴れ = 明るい青
      return "linear-gradient(160deg, #4fc3f7, #81d4fa)";
    case "Clouds": // くもり = 淡い青灰色
      return "linear-gradient(160deg, #90a4ae, #b0bec5)";
    case "Rain":
    case "Drizzle": // 雨 = グレー
      return "linear-gradient(160deg, #607d8b, #90a4ae)";
    case "Thunderstorm": // 雷 = 濃いグレー紫
      return "linear-gradient(160deg, #455a64, #5c6bc0)";
    case "Snow": // 雪 = 白っぽい水色
      return "linear-gradient(160deg, #cfd8dc, #e1f5fe)";
    default: // 霧など、その他
      return "linear-gradient(160deg, #a5b4bf, #cfd8dc)";
  }
}
