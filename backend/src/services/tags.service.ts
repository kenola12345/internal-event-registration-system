import type { ListTagsQuery, TagSuggestion } from "@template/shared";

import { defaultDb } from "../repositories/db.js";
import { searchTagSuggestions } from "../repositories/tag.repository.js";

// タグ候補(T1)のビジネスルール(マニフェスト 3-4)

/**
 * T1 タグ候補を返す。q(正規化済み)で前方一致し、未削除イベントでの使用件数の多い順 → 名前順。
 * WHY: 候補は「よく使われているタグ」を上に出す(マニフェスト 3-4)。使用件数 0 のタグも候補に含める。
 */
export async function listTags({ q, limit }: ListTagsQuery): Promise<TagSuggestion[]> {
  return searchTagSuggestions(defaultDb, q, limit);
}
