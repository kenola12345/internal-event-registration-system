import type { User as UserRow } from "@prisma/client";

import type { Db } from "./db.js";

// users テーブルのクエリ。パスワードハッシュを含む行を返すので、API へ出すときは必ず toUser() を通す。

export type { UserRow };

export function findUserByEmail(db: Db, email: string): Promise<UserRow | null> {
  return db.user.findUnique({ where: { email } });
}

export function findUserById(db: Db, id: string): Promise<UserRow | null> {
  return db.user.findUnique({ where: { id } });
}

/** 認証ミドルウェア用。ロールは常に DB の現在値を使う(マニフェスト 2.5) */
export function findUserRoleById(db: Db, id: string) {
  return db.user.findUnique({ where: { id }, select: { id: true, role: true } });
}
