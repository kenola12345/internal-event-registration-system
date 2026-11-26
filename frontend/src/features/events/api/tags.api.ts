import type { TagSuggestion } from "@template/shared";

import { apiFetch } from "@/lib/api-client";

/** T1 タグ候補(前方一致・使用数の多い順)。正規化はサーバーが行う */
export const fetchTagSuggestions = (q: string, limit = 10): Promise<TagSuggestion[]> =>
  apiFetch<TagSuggestion[]>(`/tags?${new URLSearchParams({ q, limit: String(limit) }).toString()}`);
