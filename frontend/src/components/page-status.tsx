import { Link } from "react-router";

/** P-10 権限エラーの本体。403 と、ADMIN 専用ルートへの MEMBER のアクセスで共通に使う */
export function ForbiddenView() {
  return (
    <div className="flex flex-col items-start gap-2">
      <h2 className="text-xl font-semibold">権限がありません</h2>
      <p className="text-sm text-muted">このページを表示する権限がありません。</p>
      <Link to="/events" className="text-brand-600 underline">
        イベント一覧へ
      </Link>
    </div>
  );
}

/** P-11 の本体。該当なしのルートと、存在しない・削除済みイベントの 404 で共通に使う */
export function NotFoundView() {
  return (
    <div className="flex flex-col items-start gap-2">
      <h2 className="text-xl font-semibold">ページが見つかりません</h2>
      <p className="text-sm text-muted">
        URL が間違っているか、イベントが削除された可能性があります。
      </p>
      <Link to="/events" className="text-brand-600 underline">
        イベント一覧へ
      </Link>
    </div>
  );
}
