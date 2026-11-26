import { formatJst } from "@/utils/datetime";

const WEEKDAYS = ["月", "火", "水", "木", "金", "土", "日"];

/**
 * 曜日付きの JST 表示(例: 12月1日(火) 10:00 / 年付きは 2026/12/01(火) 10:00)。
 * `formatJst` は date-fns の既定ロケール(英語)のため `E` が "Tue" になる。曜日だけ日本語にする
 */
export function formatJstWithWeekday(iso: string, withYear = false): string {
  const weekday = WEEKDAYS[Number(formatJst(iso, "i")) - 1] ?? "";
  const date = formatJst(iso, withYear ? "yyyy/MM/dd" : "M月d日");
  return `${date}(${weekday}) ${formatJst(iso, "HH:mm")}`;
}
