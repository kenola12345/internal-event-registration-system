import type { Category as CategoryRow, Prisma } from "@prisma/client";

import type { Db } from "./db.js";

// categories テーブルのクエリ。

export type { CategoryRow };

const ORDER_BY = [{ sortOrder: "asc" as const }, { name: "asc" as const }];

export function findCategoryById(db: Db, id: string): Promise<CategoryRow | null> {
  return db.category.findUnique({ where: { id } });
}

export function findActiveCategories(db: Db): Promise<CategoryRow[]> {
  return db.category.findMany({ where: { isActive: true }, orderBy: ORDER_BY });
}

/** 管理画面用。_count は論理削除済みイベントも数える(削除可否の判定と一致させる) */
export function findAllCategoriesWithUsage(db: Db) {
  return db.category.findMany({
    orderBy: ORDER_BY,
    include: { _count: { select: { events: true } } },
  });
}

/** 大文字小文字を区別せず同名のカテゴリ ID を返す(DB の lower(name) 一意インデックスと同じ比較) */
export async function findCategoryIdsByLowerName(db: Db, name: string): Promise<string[]> {
  const rows = await db.$queryRaw<{ id: string }[]>`
    SELECT id FROM categories WHERE lower(name) = lower(${name})
  `;
  return rows.map((row) => row.id);
}

export function insertCategory(db: Db, data: Prisma.CategoryCreateInput): Promise<CategoryRow> {
  return db.category.create({ data });
}

export function updateCategoryById(
  db: Db,
  id: string,
  data: Prisma.CategoryUpdateInput,
): Promise<CategoryRow> {
  return db.category.update({ where: { id }, data });
}

export async function deleteCategoryById(db: Db, id: string): Promise<void> {
  await db.category.delete({ where: { id } });
}
