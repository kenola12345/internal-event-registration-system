import type { Prisma } from "@prisma/client";

import { prisma } from "../lib/prisma.js";

/**
 * リポジトリが受け取る DB ハンドル。通常は共有の prisma、トランザクション内では tx を渡す。
 * WHY: 業務ルール(いつトランザクションを張るか)は service が決め、
 * リポジトリは渡されたハンドルで 1 つのクエリを実行するだけにするため。
 */
export type Db = Prisma.TransactionClient;

/** トランザクション外で使う既定のハンドル */
export const defaultDb: Db = prisma;

/** service がトランザクション境界を張るための入口。Prisma を service から直接触らせない */
export function runInTransaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
  return prisma.$transaction(fn);
}
