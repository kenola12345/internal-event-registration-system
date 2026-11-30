# CLAUDE.md

## Project

社内イベント参加登録システム(拡張版)。社員がイベントを探して参加登録・キャンセルし、主催者(= イベントの作成者)が出席を管理する。フルスタック TypeScript: React + Express + Prisma + PostgreSQL、JWT(httpOnly Cookie)認証。

- ロール: `MEMBER` / `ADMIN`。主催者は固定ロールではなく「イベントの作成者」。イベント単位の権限は `backend/src/services/policies/event-policy.ts` に集約。
- 機能: 認証、イベント CRUD、参加登録・キャンセル、カテゴリ・タグ、出席管理、キャンセル待ち + 自動繰り上げ、フィードバック、マイページ。
- **仕様の正は `docs/manifest.md`**(v1.0 確定版)。画面 ID は P-xx / M-xx、API ID は A1〜H1(6 章)。迷ったらまずここを読む。コード規約は `docs/coding_standards.md`、構成の理由は `docs/ARCHITECTURE.md`。進捗は `backend-tasks.md` / `frontend-tasks.md`(全完了)。
- 仕様と実装が食い違ったら、勝手にどちらかへ寄せず、食い違いを報告してから直す。

## Stack

- npm workspaces: `frontend/`, `backend/`, `shared/`(両方が使う Zod スキーマと型)
- TypeScript 全域、`strict`、`any` 禁止
- Frontend: React 19, Vite, React Router, TanStack Query, Tailwind CSS v4, date-fns / date-fns-tz
- Backend: Node (ESM), Express 5, Zod, Prisma 7(driver adapter `@prisma/adapter-pg`), PostgreSQL 17, JWT, bcrypt
- ID は `cuid` 文字列。日時は UTC で保存・送受信し、画面でのみ JST 表示(`frontend/src/utils/datetime.ts`)

## Commands (ルートで実行)

```bash
docker compose up -d                   # db + backend + frontend を一括起動(画面 :5173 / API :3000)
npm install
npm run db:up                          # DB だけ起動(ホスト 5433)
npm run db:migrate                     # prisma migrate dev
npm run db:seed                        # admin / alice / bob / carol / dave / erin @example.com, password123
npm run dev                            # API :3000 + 画面 :5173(Vite が /api を転送)
npm test                               # backend(Supertest, DB app_test)+ frontend(Vitest)
npm run e2e                            # Playwright E2E(docker compose up -d 済みの画面 :5173 に対して。E2E_BASE_URL で変更)
npm run typecheck && npm run lint && npm run format:check
npm run format
```

ポートが他のアプリと重なるときは、Git 管理外のルート `.env` で `POSTGRES_PORT` / `BACKEND_PORT` / `FRONTEND_PORT` を変える(その場合、ホストから実行するテストは `DATABASE_URL` をそのポートに合わせて上書きする)。

## Architecture rules

**Backend のリクエストの流れ:** `routes/` → middleware(`validate`, `requireAuth`)→ `controllers/` → `services/` → `repositories/` → Prisma。

- `routes/`: URL とミドルウェアだけ。新しいルーターは `routes/index.ts` に登録する。
- `controllers/`: HTTP のみ。入力は `getValidated(req, part, schema)`、ユーザーは `currentUser(req)`、結果は `{ data }` で返す。Prisma・業務ルールを書かない。
- `services/`: 業務ルール・権限判定・トランザクション境界(`runInTransaction`)。`req` / `res` にも Prisma クライアントにも触れない。想定内の失敗は `AppError`。
- `repositories/`: Prisma クエリだけ(`<resource>.repository.ts`)。第 1 引数に `Db`(`defaultDb` か、トランザクション内の `tx`)を受け取り、業務ルールの判断はしない。`lockEvent`(`FOR UPDATE`)もここ。
- 環境変数は `config/env.ts` 経由のみ。他で `process.env` を読まない。
- Express 5 は rejected promise をエラーハンドラへ渡す: コントローラに try/catch を書かない。
- 入力は **すべて** Zod で検証する(`validate({ params, query, body })`)。スキーマは `shared/`。
- レスポンスは成功 `{ data }`、失敗 `{ error: { code, message, details? } }`。エラーコードと HTTP ステータスは `shared/src/api.ts` の `ERROR_STATUS` が唯一の定義。
- 本人データは `userId` で絞る(他人のデータは 404)。ただしイベントは全員に公開なので、他人のイベントへの編集系は 403、論理削除済みは誰にも 404。
- 定員・キャンセル待ちに関わる更新はトランザクション内で `lockEvent`(`SELECT … FOR UPDATE`)を取ってから行う。トランザクション内のクエリは `Promise.all` にせず順番に実行する(pg は 1 接続)。
- キャンセル待ちの `position` は「現在の最大 + 1」で採番し、振り直さない。繰り上げは `waitlist_promotions` に追記し、ログは commit 後に出す。
- ユーザーは `toUser()` を通してのみ外に出す(`passwordHash` を漏らさない)。
- パスワード・トークン・Cookie・リクエストボディをログに出さない。

**Frontend(依存は一方向: shared → features → app):**

- `app/`: ルート表(`router.tsx`)、プロバイダ、レイアウト、ページ。feature を組み合わせるのはここだけ。
- `features/<name>/`: `api/`(リクエスト関数 + TanStack Query フック + キーファクトリ)、`components/`、必要なら `hooks/` `utils/`。**他の feature と `app/` を import しない**(ESLint で強制)。feature 内は相対 import。他 feature のキャッシュを無効化するときは配列リテラル(`["events","detail",id]`、`["events","list"]`、`["me"]`)を使う。
- 共有コード(`components/`, `hooks/`, `lib/`, `utils/`, `config/`)は feature / `app/` を import しない。2 つ目の feature が必要になってから共有へ昇格する。
- barrel(`index.ts`)を作らない。ファイルを直接 import する。
- 状態はサーバー状態 = TanStack Query、フォームは各コンポーネント。サーバー状態を `useState` や グローバルストアに複製しない。
- 参加登録系の操作に楽観的更新はしない(空き判定はサーバーが行う)。成功・409・404 のあとは詳細を取り直す。
- ボタンの出し分けは API が返す `permissions` で行い、ロールをフロントで再計算しない。
- Tailwind のトークンは `styles/index.css`(`@theme`)で定義し、JSX に色を直書きしない。
- ファイル名は kebab-case、コンポーネントは PascalCase の named export。
- 一覧・データ表示は loading / error / empty の 3 状態を必ず扱う。
- フォームは共有 Zod スキーマでクライアント検証し、サーバーの `details` を各欄に出す(`lib/form-errors.ts`)。
- UI 文言は日本語。スマートフォン幅の左右余白は既存の `px-4` に合わせ、新しい値を作らない。

## Conventions

- 機能追加の順: shared スキーマ → Prisma モデル + migration → service → controller → route → API テスト → frontend feature → ページ + ルート 1 行。
- テスト: backend は `backend/tests/*.api.test.ts`(実 DB、Prisma はモックしない)。frontend はコンポーネントの隣に `*.test.tsx`、`src/testing/render-app.tsx` の `renderApp()` と `fixtures.ts` を使う。
- import 順は `simple-import-sort` が強制(`npm run lint -- --fix` で直る)。
- コメントは WHY(業務ルール・セキュリティ上の理由)を書く。何をしているかは書かない。コメントは日本語。
- `.env` や秘密情報をコミットしない(`.env.example` と `.env.test` はコミット可)。
- スキーマ変更は新しい migration(`npm run db:migrate`)。適用済みの migration は編集しない。
- コミットメッセージは Conventional Commits(`feat(frontend): …`)。

## Gotchas

- Prisma 7 は `.env` を自分では読まない: `prisma.config.ts` が読む。接続 URL は `schema.prisma` に書かない。
- backend テストは `backend/.env.test` を読み、`tests/global-setup.ts` で `prisma migrate deploy` を実行する。
- `app_test` DB は Docker ボリュームの初回作成時にだけ `docker/postgres-init/` が作る。無い場合は `docker compose down -v && npm run db:up`(開発データは消える)。
- TypeScript 6: `baseUrl` を設定しない。`@/*` エイリアスは `paths` のみ。フォームの submit は `react` の `SubmitEvent`。
- 各 `tsconfig.json` が継承する `tsconfig.base.json` は Dockerfile でもコピーする(無いと Vite が tsconfig を読めない)。
- Docker の frontend は backend の healthcheck が通ってから起動する(起動直後の `/api` 失敗を防ぐ)。
- 日時: `datetime-local` の値は JST として扱い、送信時に `jstLocalToUtcIso()` で UTC にする。表示は `formatJst()`(曜日は日本語)。

## Prisma Schema

```prisma
generator client {
  provider = "prisma-client-js"
}

// Prisma 7: 接続 URL は prisma.config.ts で読み込む
datasource db {
  provider = "postgresql"
}

enum UserRole {
  MEMBER
  ADMIN
}

enum AttendanceStatus {
  UNMARKED
  PRESENT
  ABSENT
}

enum PromotionTrigger {
  CANCELLATION
  ADMIN_CANCELLATION
  CAPACITY_INCREASE
}

/// テンプレートの列名(camelCase)を維持する
model User {
  id           String   @id @default(cuid())
  /// 小文字に正規化して保存
  email        String   @unique
  name         String
  /// bcrypt ハッシュ。auth サービス以外で select しない
  passwordHash String
  role         UserRole @default(MEMBER)
  createdAt    DateTime @default(now()) @db.Timestamptz(3)
  updatedAt    DateTime @updatedAt @db.Timestamptz(3)

  organizedEvents    Event[]             @relation("EventOrganizer")
  registrations      Registration[]      @relation("RegistrationUser")
  markedAttendances  Registration[]      @relation("AttendanceMarkedBy")
  waitlistEntries    WaitlistEntry[]
  promotionsReceived WaitlistPromotion[] @relation("PromotedUser")
  promotionsVacated  WaitlistPromotion[] @relation("VacatedByUser")
  feedbacks          Feedback[]          @relation("FeedbackAuthor")
  hiddenFeedbacks    Feedback[]          @relation("FeedbackHiddenBy")

  @@map("users")
}

model Category {
  id        String   @id @default(cuid())
  /// 大文字小文字を区別しない一意性は lower(name) の一意インデックス(マイグレーション SQL)で担保
  name      String   @unique @db.VarChar(30)
  sortOrder Int      @default(0) @map("sort_order")
  isActive  Boolean  @default(true) @map("is_active")
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(3)

  events Event[]

  @@map("categories")
}

model Event {
  id                   String    @id @default(cuid())
  title                String    @db.VarChar(100)
  /// 最大 2000 文字(Zod で検証)
  description          String
  location             String?   @db.VarChar(100)
  startsAt             DateTime  @map("starts_at") @db.Timestamptz(3)
  endsAt               DateTime  @map("ends_at") @db.Timestamptz(3)
  capacity             Int
  /// NULL = 開催開始まで
  registrationDeadline DateTime? @map("registration_deadline") @db.Timestamptz(3)
  /// NULL = 開催開始まで
  cancelDeadline       DateTime? @map("cancel_deadline") @db.Timestamptz(3)
  scheduleChangedAt    DateTime? @map("schedule_changed_at") @db.Timestamptz(3)
  categoryId           String    @map("category_id")
  organizerId          String    @map("organizer_id")
  /// 論理削除
  deletedAt            DateTime? @map("deleted_at") @db.Timestamptz(3)
  createdAt            DateTime  @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt            DateTime  @updatedAt @map("updated_at") @db.Timestamptz(3)

  category        Category            @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  organizer       User                @relation("EventOrganizer", fields: [organizerId], references: [id], onDelete: Restrict)
  tags            EventTag[]
  registrations   Registration[]
  waitlistEntries WaitlistEntry[]
  promotions      WaitlistPromotion[]
  feedbacks       Feedback[]

  @@index([deletedAt, startsAt])
  @@index([categoryId])
  @@index([organizerId])
  @@map("events")
}

model Tag {
  id        String   @id @default(cuid())
  /// 正規化済み(trim → NFKC → 英字小文字化 → 連続空白を 1 つ)
  name      String   @unique @db.VarChar(20)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)

  events EventTag[]

  @@map("tags")
}

model EventTag {
  eventId String @map("event_id")
  tagId   String @map("tag_id")

  event Event @relation(fields: [eventId], references: [id], onDelete: Cascade)
  tag   Tag   @relation(fields: [tagId], references: [id], onDelete: Cascade)

  @@id([eventId, tagId])
  @@index([tagId])
  @@map("event_tags")
}

model Registration {
  id                   String           @id @default(cuid())
  eventId              String           @map("event_id")
  userId               String           @map("user_id")
  attendance           AttendanceStatus @default(UNMARKED)
  attendanceMarkedAt   DateTime?        @map("attendance_marked_at") @db.Timestamptz(3)
  attendanceMarkedById String?          @map("attendance_marked_by_id")
  /// 参加確定日時(registeredAt)
  createdAt            DateTime         @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt            DateTime         @updatedAt @map("updated_at") @db.Timestamptz(3)

  event              Event @relation(fields: [eventId], references: [id], onDelete: Restrict)
  user               User  @relation("RegistrationUser", fields: [userId], references: [id], onDelete: Restrict)
  attendanceMarkedBy User? @relation("AttendanceMarkedBy", fields: [attendanceMarkedById], references: [id], onDelete: SetNull)

  @@unique([eventId, userId])
  @@index([userId])
  @@map("registrations")
}

model WaitlistEntry {
  id        String   @id @default(cuid())
  eventId   String   @map("event_id")
  userId    String   @map("user_id")
  /// 現在の待機行の最大 + 1 で採番し、振り直さない
  position  Int
  /// 待機登録日時(joinedAt)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)

  event Event @relation(fields: [eventId], references: [id], onDelete: Restrict)
  user  User  @relation(fields: [userId], references: [id], onDelete: Restrict)

  @@unique([eventId, userId])
  @@unique([eventId, position])
  @@index([userId])
  @@map("waitlist_entries")
}

/// 繰り上げ履歴。追記のみ
model WaitlistPromotion {
  id               String           @id @default(cuid())
  eventId          String           @map("event_id")
  promotedUserId   String           @map("promoted_user_id")
  vacatedByUserId  String?          @map("vacated_by_user_id")
  trigger          PromotionTrigger
  waitlistPosition Int              @map("waitlist_position")
  promotedAt       DateTime         @default(now()) @map("promoted_at") @db.Timestamptz(3)

  event         Event @relation(fields: [eventId], references: [id], onDelete: Restrict)
  promotedUser  User  @relation("PromotedUser", fields: [promotedUserId], references: [id], onDelete: Restrict)
  vacatedByUser User? @relation("VacatedByUser", fields: [vacatedByUserId], references: [id], onDelete: SetNull)

  @@index([eventId, promotedAt])
  @@index([promotedUserId])
  @@map("waitlist_promotions")
}

model Feedback {
  id          String    @id @default(cuid())
  eventId     String    @map("event_id")
  /// 匿名投稿でも保存する
  userId      String    @map("user_id")
  rating      Int       @db.SmallInt
  comment     String    @db.VarChar(200)
  isAnonymous Boolean   @default(false) @map("is_anonymous")
  isHidden    Boolean   @default(false) @map("is_hidden")
  hiddenAt    DateTime? @map("hidden_at") @db.Timestamptz(3)
  hiddenById  String?   @map("hidden_by_id")
  createdAt   DateTime  @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt   DateTime  @updatedAt @map("updated_at") @db.Timestamptz(3)

  event    Event @relation(fields: [eventId], references: [id], onDelete: Restrict)
  user     User  @relation("FeedbackAuthor", fields: [userId], references: [id], onDelete: Restrict)
  hiddenBy User? @relation("FeedbackHiddenBy", fields: [hiddenById], references: [id], onDelete: SetNull)

  @@unique([eventId, userId])
  @@index([eventId, isHidden])
  @@map("feedbacks")
}
```
