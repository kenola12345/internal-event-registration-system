import type { TagSuggestion } from "@template/shared";

import type { Db } from "./db.js";

// tags / event_tags テーブルのクエリ。

/**
 * 正規化済みのタグ名に対応するタグ ID を返す。未登録のタグはここで作成する。
 * 同じ新規タグを同時に作るリクエストがあっても一意制約違反にならないよう skipDuplicates で作成する。
 */
export async function ensureTagIds(db: Db, names: string[]): Promise<string[]> {
  if (names.length === 0) return [];
  await db.tag.createMany({ data: names.map((name) => ({ name })), skipDuplicates: true });
  const tags = await db.tag.findMany({ where: { name: { in: names } }, select: { id: true } });
  return tags.map((tag) => tag.id);
}

export async function findTagNamesOfEvent(db: Db, eventId: string): Promise<string[]> {
  const rows = await db.eventTag.findMany({
    where: { eventId },
    select: { tag: { select: { name: true } } },
  });
  return rows.map((row) => row.tag.name);
}

/** イベントのタグを指定の集合で丸ごと置き換える */
export async function replaceEventTags(db: Db, eventId: string, tagIds: string[]): Promise<void> {
  await db.eventTag.deleteMany({ where: { eventId } });
  await db.eventTag.createMany({ data: tagIds.map((tagId) => ({ eventId, tagId })) });
}

/**
 * タグ候補。前方一致(starts_with なので % や _ をワイルドカードにしない)、
 * 未削除イベントでの使用件数の多い順 → 名前順。集計と並び替えを DB 側で行ってから limit を掛ける。
 */
export function searchTagSuggestions(db: Db, q: string, limit: number): Promise<TagSuggestion[]> {
  return db.$queryRaw<TagSuggestion[]>`
    SELECT t.name, COUNT(e.id)::int AS "eventCount"
    FROM tags t
    LEFT JOIN event_tags et ON et.tag_id = t.id
    LEFT JOIN events e ON e.id = et.event_id AND e.deleted_at IS NULL
    WHERE starts_with(t.name, ${q})
    GROUP BY t.id, t.name
    ORDER BY "eventCount" DESC, t.name ASC
    LIMIT ${limit}
  `;
}
