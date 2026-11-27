import { ja } from "date-fns/locale";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

/** 表示は常に JST。保存・送信は UTC(マニフェスト 7.5)。ブラウザの TZ に依存させない */
const TIME_ZONE = "Asia/Tokyo";

/** `datetime-local` の入力値の書式(秒なし) */
const LOCAL_PATTERN = "yyyy-MM-dd'T'HH:mm";

/** UTC の ISO 文字列を JST で整形する。例: formatJst(iso, "M月d日(E) HH:mm") */
export function formatJst(iso: string, pattern = "yyyy/MM/dd HH:mm"): string {
  return formatInTimeZone(iso, TIME_ZONE, pattern, { locale: ja });
}

/** `datetime-local` の値(JST の壁時計)を UTC の ISO 文字列にする。送信前に使う */
export function jstLocalToUtcIso(datetimeLocal: string): string {
  return fromZonedTime(datetimeLocal, TIME_ZONE).toISOString();
}

/** 任意項目用。空欄は null(登録締切・キャンセル期限は「開催開始まで」= null) */
export function jstLocalToUtcIsoOrNull(datetimeLocal: string): string | null {
  return datetimeLocal === "" ? null : jstLocalToUtcIso(datetimeLocal);
}

/** UTC の ISO 文字列を `datetime-local` の初期値(JST)にする。編集フォーム用 */
export function utcIsoToJstLocal(iso: string): string {
  return formatInTimeZone(iso, TIME_ZONE, LOCAL_PATTERN);
}
