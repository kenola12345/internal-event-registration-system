import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";

import { ApiError } from "./api-client";

/**
 * ログインユーザーのキャッシュキー(features/auth の authKeys.me と同じ値)。
 * 共有コードは features を import できないため、ここでは配列リテラルで持つ。
 */
const ME_KEY = ["auth", "me"] as const;

/**
 * One QueryClient for the app.
 * - 4xx は再試行しても変わらないのでリトライしない
 * - セッション切れ(401 UNAUTHENTICATED)を受けたら me を null にして、ルートガードが /login に送る
 */
export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        handleUnauthenticated(client, error);
      },
    }),
    mutationCache: new MutationCache({
      onError: (error) => {
        handleUnauthenticated(client, error);
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
          return failureCount < 1;
        },
      },
      mutations: { retry: false },
    },
  });
  return client;
}

function handleUnauthenticated(client: QueryClient, error: Error): void {
  if (error instanceof ApiError && error.isUnauthenticated) {
    client.setQueryData(ME_KEY, null);
  }
}
