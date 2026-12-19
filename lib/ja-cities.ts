// 日本語の都市名 → 英語の都市名 の対応表。
// OpenWeatherMap は英語の名前が一番確実なので、日本語で入力されたらここで英語に変換します。
// [漢字, ひらがな, 英語名]

const CITIES: [string, string, string][] = [
  ["札幌", "さっぽろ", "Sapporo"],
  ["函館", "はこだて", "Hakodate"],
  ["旭川", "あさひかわ", "Asahikawa"],
  ["青森", "あおもり", "Aomori"],
  ["盛岡", "もりおか", "Morioka"],
  ["仙台", "せんだい", "Sendai"],
  ["秋田", "あきた", "Akita"],
  ["山形", "やまがた", "Yamagata"],
  ["福島", "ふくしま", "Fukushima"],
  ["水戸", "みと", "Mito"],
  ["宇都宮", "うつのみや", "Utsunomiya"],
  ["前橋", "まえばし", "Maebashi"],
  ["さいたま", "さいたま", "Saitama"],
  ["千葉", "ちば", "Chiba"],
  ["東京", "とうきょう", "Tokyo"],
  ["横浜", "よこはま", "Yokohama"],
  ["川崎", "かわさき", "Kawasaki"],
  ["新潟", "にいがた", "Niigata"],
  ["富山", "とやま", "Toyama"],
  ["金沢", "かなざわ", "Kanazawa"],
  ["福井", "ふくい", "Fukui"],
  ["甲府", "こうふ", "Kofu"],
  ["長野", "ながの", "Nagano"],
  ["岐阜", "ぎふ", "Gifu"],
  ["静岡", "しずおか", "Shizuoka"],
  ["浜松", "はままつ", "Hamamatsu"],
  ["名古屋", "なごや", "Nagoya"],
  ["津", "つ", "Tsu"],
  ["大津", "おおつ", "Otsu"],
  ["京都", "きょうと", "Kyoto"],
  ["大阪", "おおさか", "Osaka"],
  ["神戸", "こうべ", "Kobe"],
  ["奈良", "なら", "Nara"],
  ["和歌山", "わかやま", "Wakayama"],
  ["鳥取", "とっとり", "Tottori"],
  ["松江", "まつえ", "Matsue"],
  ["岡山", "おかやま", "Okayama"],
  ["広島", "ひろしま", "Hiroshima"],
  ["山口", "やまぐち", "Yamaguchi"],
  ["徳島", "とくしま", "Tokushima"],
  ["高松", "たかまつ", "Takamatsu"],
  ["松山", "まつやま", "Matsuyama"],
  ["高知", "こうち", "Kochi"],
  ["福岡", "ふくおか", "Fukuoka"],
  ["北九州", "きたきゅうしゅう", "Kitakyushu"],
  ["佐賀", "さが", "Saga"],
  ["長崎", "ながさき", "Nagasaki"],
  ["熊本", "くまもと", "Kumamoto"],
  ["大分", "おおいた", "Oita"],
  ["宮崎", "みやざき", "Miyazaki"],
  ["鹿児島", "かごしま", "Kagoshima"],
  ["那覇", "なは", "Naha"],
];

const TABLE = new Map<string, string>();
for (const [kanji, kana, en] of CITIES) {
  TABLE.set(kanji, en);
  TABLE.set(kana, en);
}

// 日本語(ひらがな・カタカナ・漢字)が含まれているか
export function hasJapanese(text: string): boolean {
  return /[\u3040-\u30ff\u3400-\u9fff]/.test(text);
}

// カタカナ → ひらがな("トウキョウ" → "とうきょう")
function toHiragana(text: string): string {
  return text.replace(/[\u30a1-\u30f6]/g, (c) =>
    String.fromCharCode(c.charCodeAt(0) - 0x60)
  );
}

// 「東京都」「大阪市」のような末尾の 都/道/府/県/市 を取り除いて表を引く
export function lookupJapaneseCity(input: string): string | null {
  const text = toHiragana(input.trim());
  const direct = TABLE.get(text);
  if (direct) return direct;
  const stripped = text.replace(/[都道府県市]$/, "");
  return stripped ? TABLE.get(stripped) ?? null : null;
}
