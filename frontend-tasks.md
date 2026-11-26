# フロントエンド実装タスクリスト

> 参照: `docs/manifest.md` v1.0(4 章 画面遷移・構成、6 章 API設計、2 章 ロール定義、7〜9 章 技術スタック・ディレクトリ構成・開発環境)、`docs/coding_standards.md`(2 章 フロントエンド規約)
> 各タスクは 15 分以内で完了できる粒度。完了したら `[x]` にする。
> プロジェクトルートは既存リポジトリ `internal-event-registration-system/`。`frontend/` はテンプレートの土台(Vite + React + TS + Tailwind + TanStack Query + React Router)が既にあり、サインアップ・todos は削除済み。以下のパスはすべてルートからの相対パス。
> 画面 ID(P-xx / M-xx)はマニフェスト 4.1 / 4.2、API の ID(E1, R1 など)は 6 章のエンドポイント一覧に対応する。
> バックエンドは全 Phase 完了済み(`backend-tasks.md`)。モックは不要で、実 API に対して動作確認できる。
> `backend/` は編集しない。

## Phase 1: 環境構築・基本設定 【直列】
- 依存: なし(バックエンドの Docker 環境 `db` / `backend` が起動できること)
- 主な編集ファイル: `frontend/package.json`, `frontend/vite.config.ts`, `frontend/Dockerfile`, `docker-compose.yml`, `.claude/launch.json`

- [ ] 1-1 `frontend/` の既存構成がマニフェスト 8 章のツリー(`app/`, `features/`, `components/ui/`, `utils/`, `lib/`, `config/`, `hooks/`, `styles/`, `testing/`)と一致することを確認する(新規作成はしない)
- [ ] 1-2 `date-fns` 4 と `date-fns-tz` 3 を `frontend` ワークスペースに追加する(`npm install date-fns date-fns-tz -w frontend`)
- [ ] 1-3 `frontend/vite.config.ts` のプロキシ先を環境変数 `API_PROXY_TARGET`(既定 `http://localhost:3000`)にする(マニフェスト 9.4。現在の `BACKEND_URL` を置き換える)
- [ ] 1-4 `frontend/Dockerfile` を作成する(`node:24`、ワークスペースの `package.json` 群をコピーして `npm ci`、`EXPOSE 5173`)。`backend/Dockerfile` と同じ構成にする
- [ ] 1-5 `docker-compose.yml` に `frontend` サービスを追加する: `depends_on: backend`、ポート `5173:5173`、`API_PROXY_TARGET=http://backend:3000`、`TZ=UTC`、`./frontend` と `./shared` のマウント、`node_modules` は名前付きボリューム、`command: npm run dev -w frontend -- --host 0.0.0.0`
- [ ] 1-6 `docker compose up -d` だけで `db` / `backend` / `frontend` が起動し、http://localhost:5173 でログイン画面が表示され、seed ユーザーでログインできることを確認する
- [ ] 1-7 ローカル実行(`npm run dev -w frontend`、`.claude/launch.json` の `web`)でも同じ確認ができることを確認する

## Phase 2: 共通基盤 【直列】
- 依存: Phase 1、バックエンド全 Phase(完了済み)
- 主な編集ファイル: `frontend/src/utils/datetime.ts`, `frontend/src/lib/**`, `frontend/src/components/ui/**`, `frontend/src/app/router.tsx`, `frontend/src/app/root-layout.tsx`, `frontend/src/app/route-guards.tsx`, `frontend/src/app/provider.tsx`, `frontend/src/app/routes/*-page.tsx`(プレースホルダ), `frontend/src/features/categories/api/categories.api.ts`, `frontend/src/features/categories/api/category-queries.ts`, `frontend/src/testing/**`
- ルート表・ナビゲーション・カテゴリ一覧の取得など、複数 Phase が使うファイルはこの Phase で確定させる。Phase 3〜8 は自分の feature とページファイルだけを編集する。

### 日時・API クライアント
- [ ] 2-1 `frontend/src/utils/datetime.ts`: `formatJst(iso, pattern)`(表示は `Asia/Tokyo` 固定)、`jstLocalToUtcIso(datetimeLocal)`(`datetime-local` の値を JST として UTC の ISO 文字列にする)、`utcIsoToJstLocal(iso)`(編集フォームの初期値用)
- [ ] 2-2 `frontend/src/utils/datetime.test.ts`: ブラウザの TZ に依存せず JST ⇔ UTC が往復すること、日付をまたぐ時刻(JST 08:00 = 前日 UTC 23:00)の変換
- [ ] 2-3 `frontend/src/lib/api-client.ts`: `ApiError` に `isConflict` など判定のヘルパーを足すかを検討し、409 / 403 / 404 をコンポーネントで分岐しやすくする(既存の `{ data }` / `{ error }` の扱いは変えない)
- [ ] 2-4 `frontend/src/lib/query-client.ts`: 4xx(`ApiError` の 400〜499)はリトライしない設定にする。401 を受けたら `me` のキャッシュを null にしてルートガードが `/login` に送るようにする
- [ ] 2-5 `frontend/src/lib/form-errors.ts`: Zod のエラーとサーバーの `details`(`{ field, message }[]`)を「フィールド名 → メッセージ」の形にそろえる関数

### 共通 UI(`frontend/src/components/ui/`)
- [ ] 2-6 `modal.tsx`: モーダルの外枠(`<dialog>` ベース、Esc で閉じる、フォーカスを戻す、タイトル必須)
- [ ] 2-7 `confirm-dialog.tsx`: 確認ダイアログ(タイトル・本文・確定ボタンの文言・危険操作の色・送信中の無効化)。M-01 / M-02 / M-03 / M-04 / M-06 の土台
- [ ] 2-8 `toast.tsx` と `frontend/src/hooks/use-toast.ts`: トースト表示(成功 / エラー / 警告)。プロバイダを `app/provider.tsx` に組み込む
- [ ] 2-9 フォーム部品: `text-area.tsx`、`select.tsx`、`checkbox.tsx`(既存の `form-field.tsx` と同じエラー表示の作法)
- [ ] 2-10 表示部品: `badge.tsx`(カテゴリ・タグ・状態ラベル)、`pagination.tsx`(page / limit / total)、`empty-state.tsx`
- [ ] 2-11 `frontend/src/components/ui/*.test.tsx`: Modal の Esc で閉じる、ConfirmDialog の確定・キャンセル、Pagination の前後ボタンの活性

### ルーティング・レイアウト・ガード
- [ ] 2-12 `app/route-guards.tsx`: `RequireAuth` が `returnTo`(元の URL)を `/login` に渡すようにする。`AdminOnly` ガードを追加(MEMBER は P-10 を表示)
- [ ] 2-13 `app/routes/` にプレースホルダのページを作る: `events-page`(P-02)、`event-detail-page`(P-03)、`event-new-page`(P-04)、`event-edit-page`(P-05)、`attendance-page`(P-06)、`feedback-page`(P-07)、`my-page`(P-08)、`admin-categories-page`(P-09)、`forbidden-page`(P-10)。`home-page.tsx` は削除する
- [ ] 2-14 `app/router.tsx`: 4.1 の URL どおりに全ルートを登録する(`/` → `/events` へリダイレクト、`/admin/categories` は `AdminOnly`、`*` は P-11)。以降の Phase はこのファイルを編集しない
- [ ] 2-15 `app/root-layout.tsx`: ヘッダー(ロゴ → P-02、「イベント一覧」「マイページ」、ADMIN のみ「カテゴリ管理」、ユーザー名、ログアウト)。幅を一覧のグリッドに合わせて広げる。スマートフォン幅の左右余白を既存の値(`px-4`)にそろえる
- [ ] 2-16 `app/routes/forbidden-page.tsx`(P-10): 「権限がありません」と一覧へのリンク。`not-found-page.tsx`(P-11)の文言を日本語にする
- [ ] 2-17 `frontend/src/components/api-error-view.tsx`(共通): `ApiError` の 403 → P-10 の表示、404 → P-11 の表示、それ以外 → 再試行付きエラー、を出し分ける(各ページの読み込みエラーで使う)

### 複数画面が使うデータ取得
- [ ] 2-18 `features/categories/api/categories.api.ts` と `category-queries.ts`: キーファクトリ `categoryKeys` と、C1 の一覧取得 `useCategories({ includeInactive })`(P-02・P-04・P-05 の選択肢、P-09 の一覧で使う)。管理用の更新系は Phase 7 で別ファイルに作る
- [ ] 2-19 `frontend/src/testing/fixtures.ts`: テスト用の `EventSummary` / `EventDetail` / `User` / `Category` の作成関数(`permissions` を上書きできる)
- [ ] 2-20 `npm run typecheck && npm run lint && npm test -w frontend` が通り、ログイン後に `/events` のプレースホルダへ遷移することを確認する

## Phase 3: ログイン画面(P-01) 【並列可】
- 依存: Phase 2、バックエンド Phase 3(A1〜A3)
- 主な編集ファイル: `frontend/src/features/auth/**`, `frontend/src/app/routes/login-page.tsx`
- 対象画面・モーダル: P-01、ヘッダーのログアウト
- 使用API: A1 `POST /api/auth/login`, A2 `POST /api/auth/logout`, A3 `GET /api/auth/me`

- [ ] 3-1 `features/auth/components/login-form.tsx`: ラベル・ボタン・エラーを日本語にする。共有スキーマ `loginSchema` でクライアント検証し、サーバーの 401 はフォーム上部に表示する
- [ ] 3-2 ログイン成功後に `returnTo`(無ければ `/events`)へ遷移する。ログイン済みで P-01 を開いたら `/events` へ
- [ ] 3-3 ログアウト(`useLogout`)でキャッシュをすべて消し、`/login` に遷移する
- [ ] 3-4 `login-form.test.tsx`: 未ログインで保護ページを開くと P-01、ログイン後に元のページへ戻る、401 のエラー表示、クライアント検証(API を呼ばない)

## Phase 4: イベント(一覧・作成・編集・詳細の基本情報)(P-02 / P-04 / P-05 / M-02 / M-03) 【並列可】
- 依存: Phase 2、バックエンド Phase 4(E1〜E5)・Phase 8(T1)
- 主な編集ファイル: `frontend/src/features/events/**`, `frontend/src/app/routes/events-page.tsx`, `event-new-page.tsx`, `event-edit-page.tsx`
- 対象画面・モーダル: P-02, P-04, P-05, M-02, M-03(P-03 の基本情報部品も作る。ページの組み立ては Phase 9)
- 使用API: E1 `GET /api/events`, E2 `GET /api/events/:eventId`, E3 `POST /api/events`, E4 `PATCH /api/events/:eventId`, E5 `DELETE /api/events/:eventId`, T1 `GET /api/tags`, C1(Phase 2 の `useCategories` をページから渡す)

### API・フック
- [ ] 4-1 `features/events/api/events.api.ts`: E1〜E5 のリクエスト関数(一覧のクエリ文字列の組み立てを含む)
- [ ] 4-2 `features/events/api/event-queries.ts`: キーファクトリ `eventKeys`(`all` / `lists` / `list(filters)` / `details` / `detail(id)`)と `useEvents(filters)`, `useEventDetail(id)`
- [ ] 4-3 `features/events/api/event-queries.ts`: `useCreateEvent`, `useUpdateEvent`(成功時に `detail` を置き換え、`lists` と `["me"]` を無効化)、`useDeleteEvent`
- [ ] 4-4 `features/events/api/tags.api.ts` + `useTagSuggestions(q)`(T1、入力 300ms デバウンス)

### P-02 一覧
- [ ] 4-5 `features/events/hooks/use-event-filters.ts`: 検索条件(`q` / `categoryId` / `tag` / `sort` / `includePast` / `page`)を URL のクエリと同期する
- [ ] 4-6 `features/events/components/event-search-form.tsx`: キーワード(デバウンス)・カテゴリ選択(選択肢は props)・タグ入力・ソート切替・「過去のイベントも表示」
- [ ] 4-7 `features/events/components/tag-input.tsx`: オートコンプリート付きタグ入力(候補は `useTagSuggestions`。検索用は 1 件、フォーム用は最大 10 件の複数)
- [ ] 4-8 `features/events/components/event-card.tsx`: タイトル・カテゴリ・タグ(クリックで `?tag=` 絞り込み)・開催日時(JST)・主催者・定員/登録者数/空き数・自分の状態のバッジ
- [ ] 4-9 `features/events/components/event-list.tsx`: カードのグリッド(スマートフォン幅 1 列)、読み込み中・エラー・空の状態、ページング
- [ ] 4-10 `app/routes/events-page.tsx`(P-02): 検索フォーム + 一覧 + 「新規作成」ボタン。カテゴリの選択肢は `useCategories` から渡す

### P-04 / P-05 フォーム
- [ ] 4-11 `features/events/components/event-form.tsx`: タイトル・説明・場所・開始/終了日時(`datetime-local`)・定員・登録締切・キャンセル期限・カテゴリ(有効のみ)・タグ。`createEventSchema` で検証し、送信前に JST → UTC 変換
- [ ] 4-12 `event-form.tsx`: サーバーの `details` を各欄に表示。開催開始後の編集では日時・定員・締切・期限を読み取り専用にする(`EVENT_ALREADY_STARTED` を事前に防ぐ)
- [ ] 4-13 `app/routes/event-new-page.tsx`(P-04): 作成後に P-03 へ遷移
- [ ] 4-14 `app/routes/event-edit-page.tsx`(P-05): 既存値を JST の入力値に変換して表示。`permissions.canEdit` が無ければ P-10
- [ ] 4-15 `features/events/components/schedule-change-confirm.tsx`(M-02): 参加確定者がいる状態で開始・終了日時を変えて保存したら「参加者 N 名がいます」の確認を出してから E4 を呼ぶ
- [ ] 4-16 P-05 の保存後、レスポンスの `warnings`(`SCHEDULE_CHANGED_WITH_PARTICIPANTS` / `WAITLIST_PROMOTED`)をトーストで表示して P-03 へ遷移する。409(`CAPACITY_BELOW_REGISTERED` など)はメッセージを表示する

### P-03 の基本情報部品・削除
- [ ] 4-17 `features/events/components/event-header.tsx`: カテゴリ・タグ・タイトルと、`permissions` に応じた「編集」「出席管理」「削除」ボタン
- [ ] 4-18 `features/events/components/event-info.tsx`: 日時(JST)・場所・主催者・締切・期限(未設定なら開始日時)・説明(`whitespace-pre-wrap`)・参加者リスト(氏名・登録順)・空き状況
- [ ] 4-19 `features/events/components/schedule-changed-banner.tsx`: `scheduleChangedAt` があり `myStatus` が `REGISTERED` のときだけ表示
- [ ] 4-20 `features/events/components/delete-event-button.tsx`(M-03): 参加確定者数・待機者数を表示する確認ダイアログ → E5 → P-02 へ

### テスト
- [ ] 4-21 `event-list.test.tsx`: カード表示、空の状態、タグクリックで URL が `?tag=` になる、ページング
- [ ] 4-22 `event-form.test.tsx`: 終了 <= 開始などのクライアント検証、サーバーの `details` の表示、JST で入力した値が UTC で送られる
- [ ] 4-23 `event-header.test.tsx`: `permissions` による編集・削除ボタンの出し分け、M-03 の確認後に E5 が呼ばれる

## Phase 5: 参加登録・出席管理(P-03 の参加パネル / P-06 / M-01 / M-04) 【並列可】
- 依存: Phase 2、バックエンド Phase 5(R1〜R5)・Phase 6(W1〜W2)
- 主な編集ファイル: `frontend/src/features/registrations/**`, `frontend/src/app/routes/attendance-page.tsx`
- 対象画面・モーダル: P-03(参加パネル部品)、P-06, M-01, M-04
- 使用API: R1 `POST /api/events/:eventId/registration`, R2 `DELETE /api/events/:eventId/registration`, R3 `GET /api/events/:eventId/registrations`, R4 `DELETE /api/events/:eventId/registrations/:registrationId`, R5 `PUT /api/events/:eventId/registrations/:registrationId/attendance`, W1 `POST /api/events/:eventId/waitlist`, W2 `DELETE /api/events/:eventId/waitlist`

- [ ] 5-1 `features/registrations/api/registrations.api.ts`: R1〜R5・W1・W2 のリクエスト関数
- [ ] 5-2 `features/registrations/api/registration-queries.ts`: キーファクトリ `registrationKeys` と `useEventRegistrations(eventId)`(R3)
- [ ] 5-3 `registration-queries.ts`: `useRegister` / `useJoinWaitlist`(成功時にレスポンスの `event` で `["events","detail",id]` を置き換え)、`useCancelRegistration` / `useLeaveWaitlist`(成功後に詳細を再取得)。すべて `["events","list"]` と `["me"]` を無効化する。楽観的更新はしない(空き判定はサーバーが行うため)
- [ ] 5-4 409(`EVENT_FULL` / `REGISTRATION_CLOSED` / `CANCEL_DEADLINE_PASSED` / `SEATS_AVAILABLE` / `ALREADY_REGISTERED`)と 404 を受けたらトーストでメッセージを出し、詳細を再取得する
- [ ] 5-5 `features/registrations/components/registration-panel.tsx`: 定員・参加・残り席・待機人数・締切・期限の表示
- [ ] 5-6 `features/registrations/components/registration-button.tsx`: マニフェスト 4 章の状態どおりに 1 つのボタンを切り替える(主催者 / 受付終了 / 参加登録 / キャンセル待ちに登録 / キャンセル / 期限切れ / n 番目で待機中 + 待機解除)。送信中は無効化
- [ ] 5-7 `features/registrations/components/cancel-registration-dialog.tsx`(M-01): 期限内であること・再登録は空きがある場合のみであることを表示して R2
- [ ] 5-8 `features/registrations/components/attendance-table.tsx`: 参加確定者ごとの「出席 / 欠席 / 未マーク」切替(R5)と集計。開催開始前は無効化して「開催開始後にマークできます」
- [ ] 5-9 `features/registrations/components/waitlist-table.tsx`: 待機者(順位・登録日時)
- [ ] 5-10 `features/registrations/components/force-cancel-dialog.tsx`(M-04): ADMIN のみ各行に表示。期限を無視すること・開催前なら先頭が繰り上がることを表示して R4
- [ ] 5-11 `app/routes/attendance-page.tsx`(P-06): イベント名(E2)+ 出席テーブル + 待機テーブル。403 / 404 は P-10 / P-11
- [ ] 5-12 `registration-button.test.tsx`: 状態ごとのボタンの文言・活性、R1 成功で表示が「キャンセル」になる、409 `EVENT_FULL` でトーストと再取得
- [ ] 5-13 `attendance-table.test.tsx`: 開催前は無効、出席マークで R5 が呼ばれ集計が変わる、ADMIN のみ強制キャンセルが表示される

## Phase 6: フィードバック(P-03 のレビュー部品 / P-07) 【並列可】
- 依存: Phase 2、バックエンド Phase 7(F1〜F4)
- 主な編集ファイル: `frontend/src/features/feedbacks/**`, `frontend/src/app/routes/feedback-page.tsx`
- 対象画面・モーダル: P-03(レビュー部品)、P-07
- 使用API: F1 `GET /api/events/:eventId/feedbacks`, F2 `POST /api/events/:eventId/feedback`, F3 `PATCH /api/events/:eventId/feedback`, F4 `PATCH /api/feedbacks/:feedbackId/visibility`

- [ ] 6-1 `features/feedbacks/api/feedbacks.api.ts` と `feedback-queries.ts`: キーファクトリ `feedbackKeys`、`useFeedbacks(eventId, page)`、`useCreateFeedback` / `useUpdateFeedback` / `useSetFeedbackVisibility`(成功時に一覧と `["events","detail",id]` を無効化)
- [ ] 6-2 `features/feedbacks/components/star-rating.tsx`: 表示用と入力用(1〜5、キーボード操作可)
- [ ] 6-3 `features/feedbacks/components/review-section.tsx`: 平均評価(小数第 1 位、0 件は「まだ評価はありません」)・件数・一覧・ページング。読み込み中・エラー・空
- [ ] 6-4 `features/feedbacks/components/review-item.tsx`: 星・コメント・投稿者(匿名なら「匿名」、ADMIN には投稿者名)・日時。ADMIN には「非公開にする / 再公開する」トグルと「非公開」ラベル
- [ ] 6-5 `features/feedbacks/components/feedback-form.tsx`: 星・コメント(残り文字数)・匿名チェック。`createFeedbackSchema` で検証、投稿済みなら編集モード、非公開化されていれば「非公開になっています」
- [ ] 6-6 `app/routes/feedback-page.tsx`(P-07): E2 の `permissions.canPostFeedback` / `canEditFeedback` のどちらも無ければ P-03 に戻して理由を表示。投稿・編集後は P-03 へ
- [ ] 6-7 `review-section.test.tsx`: 平均と件数、匿名の表示、ADMIN の非公開化トグルで F4 が呼ばれる
- [ ] 6-8 `feedback-form.test.tsx`: クライアント検証、F2 成功で P-03 へ、投稿済みのとき編集モード(F3)

## Phase 7: カテゴリ管理(P-09 / M-05 / M-06) 【並列可】
- 依存: Phase 2(`useCategories`)、バックエンド Phase 8(C1〜C4)
- 主な編集ファイル: `frontend/src/features/categories/api/category-admin-queries.ts`, `frontend/src/features/categories/components/**`, `frontend/src/app/routes/admin-categories-page.tsx`
- 対象画面・モーダル: P-09, M-05, M-06
- 使用API: C1 `GET /api/categories?includeInactive=true`, C2 `POST /api/categories`, C3 `PATCH /api/categories/:categoryId`, C4 `DELETE /api/categories/:categoryId`

- [ ] 7-1 `features/categories/api/category-admin-queries.ts`: `useCreateCategory` / `useUpdateCategory` / `useDeleteCategory`(成功時に `categoryKeys.all` を無効化)。リクエスト関数も同じファイルか `category-admin.api.ts` に置く(Phase 2 のファイルは編集しない)
- [ ] 7-2 `features/categories/components/category-table.tsx`: 名前・表示順・有効/無効・使用件数(`eventCount`)。有効/無効の切替(C3)
- [ ] 7-3 `features/categories/components/category-form-modal.tsx`(M-05): 名前・表示順。`CATEGORY_NAME_TAKEN` は名前欄の下に表示
- [ ] 7-4 `features/categories/components/delete-category-dialog.tsx`(M-06): `eventCount = 0` のときだけ削除ボタンを出す。409 `CATEGORY_IN_USE` を受けたら無効化を案内
- [ ] 7-5 `app/routes/admin-categories-page.tsx`(P-09): 一覧 + 「＋カテゴリ追加」
- [ ] 7-6 `category-table.test.tsx`: 使用中は削除ボタンが出ない、追加の重複エラー表示、無効化で C3 が呼ばれる。MEMBER が `/admin/categories` を開くと P-10

## Phase 8: マイページ(P-08) 【並列可】
- 依存: Phase 2、バックエンド Phase 9(M1〜M2)
- 主な編集ファイル: `frontend/src/features/me/**`, `frontend/src/app/routes/my-page.tsx`
- 対象画面・モーダル: P-08
- 使用API: M1 `GET /api/me/events`, M2 `GET /api/me/stats`

- [ ] 8-1 `features/me/api/me.api.ts` と `me-queries.ts`: キーファクトリ `meKeys`(`all = ["me"]` から始める。他 feature の無効化対象)、`useMyEvents`、`useMyStats`
- [ ] 8-2 `features/me/components/my-stats.tsx`: 累計参加数・出席率(% 表示、`null` は「-」)を数値で、カテゴリ別を Tailwind の横棒で表示
- [ ] 8-3 `features/me/components/my-event-section.tsx`: 区分見出し + イベントの簡易リスト(タイトル・日時・状態)+ 空の状態
- [ ] 8-4 `features/me/components/history-list.tsx`: 参加履歴(出席状態のバッジ、フィードバックを書く / 編集するリンク → P-07)
- [ ] 8-5 `app/routes/my-page.tsx`(P-08): 統計 + 主催予定 / 主催済み / 参加予定 / キャンセル待ち(順位)/ 参加履歴
- [ ] 8-6 `my-stats.test.tsx` と `history-list.test.tsx`: 出席率の % 表示と「-」、カテゴリ別の棒、履歴のリンク

## Phase 9: 統合・最終確認 【直列】
- 依存: Phase 3〜8
- 主な編集ファイル: `frontend/src/app/routes/event-detail-page.tsx`, `docs/screenshots/**`, `README.md`

- [ ] 9-1 `app/routes/event-detail-page.tsx`(P-03): 日時変更バナー + EventHeader + EventInfo + 参加パネル/ボタン + ReviewSection を組み合わせる(4.3 のレイアウト)。403 / 404 は P-10 / P-11
- [ ] 9-2 `event-detail-page.test.tsx`: 未参加 → 参加登録 → キャンセル(M-01)の流れ、満席でキャンセル待ちボタン、主催者には編集ボタン
- [ ] 9-3 `npm run typecheck && npm run lint && npm run format:check && npm test` がすべて通ることを確認する
- [ ] 9-4 スマートフォン幅(375px)で全ページを確認し、本文・注記が左右の端に詰まっていないか確認する(詰まっている場合は既存の余白 `px-4` に合わせる)
- [ ] 9-5 `docker compose up -d` だけで全画面が動くことを、主要シナリオ(ログイン → 作成 → 登録 → 満席 → 待機 → キャンセルで繰り上げ → 開催後の出席マーク → フィードバック → マイページ → カテゴリ管理・レビュー非公開化)で通し確認する
- [ ] 9-6 主要画面のスクリーンショットを `docs/screenshots/` に保存する(提出物)
- [ ] 9-7 `README.md` の「現在、Docker で起動するのは db と backend」の注記を更新し、画面の起動方法を Docker のみにそろえる

## 並列実装サマリー

| Phase | 種別 | 依存Phase | 並列実行可能な相手 | 理由（依存・共通ファイル） |
|---|---|---|---|---|
| 1 環境構築 | 直列 | なし | なし | `docker-compose.yml`・Vite 設定・依存関係を編集する |
| 2 共通基盤 | 直列 | 1 | なし | ルート表・レイアウト・共通 UI・日時変換・カテゴリ一覧の取得など、全画面が使うファイルをここで確定させる |
| 3 ログイン | 並列可 | 2 | 4, 5, 6, 7, 8 | `features/auth/**` と `login-page.tsx` だけを編集する |
| 4 イベント | 並列可 | 2 | 3, 5, 6, 7, 8 | `features/events/**` と P-02 / P-04 / P-05 のページだけを編集する |
| 5 参加登録・出席 | 並列可 | 2 | 3, 4, 6, 7, 8 | `features/registrations/**` と `attendance-page.tsx` だけを編集する。詳細のキャッシュは配列リテラルのキーで更新する |
| 6 フィードバック | 並列可 | 2 | 3, 4, 5, 7, 8 | `features/feedbacks/**` と `feedback-page.tsx` だけを編集する |
| 7 カテゴリ管理 | 並列可 | 2 | 3, 4, 5, 6, 8 | `features/categories/` のうち管理用の新しいファイルと `admin-categories-page.tsx` だけを編集する(Phase 2 の一覧取得ファイルは触らない) |
| 8 マイページ | 並列可 | 2 | 3, 4, 5, 6, 7 | `features/me/**` と `my-page.tsx` だけを編集する |
| 9 統合・最終確認 | 直列 | 3〜8 | なし | P-03 は events・registrations・feedbacks の部品を組み合わせるため、全部品がそろってから組み立てる |

- feature は他の feature を import できない(ESLint で強制)。他 feature のキャッシュを無効化するときは、キーファクトリと同じ形の配列リテラル(`["events", "detail", id]`、`["events", "list"]`、`["me"]`)を使い、レビューで形の一致を確認する。
- 並列 Phase で共通 UI・ルート表・日時変換に不足が見つかった場合は、その Phase で直さず、Phase 2 の追加タスクとして記録して直列で修正する。

### 推奨実行順序
1. Phase 1 → Phase 2(直列)
2. Phase 3 / 4 / 5 / 6 / 7 / 8(並列)
3. Phase 9(統合・直列)

**カバレッジ: 全 11 画面・6 モーダルをカバー**(P-01: Phase 3、P-02・P-04・P-05: Phase 4、P-03: Phase 4〜6 の部品 + Phase 9、P-06: Phase 5、P-07: Phase 6、P-08: Phase 8、P-09: Phase 7、P-10・P-11: Phase 2 / M-01・M-04: Phase 5、M-02・M-03: Phase 4、M-05・M-06: Phase 7)

**要確認: なし**(すべての画面操作に対応する API がマニフェスト 6 章にある。バックエンドは全 Phase 完了済み)
