import { Navigate, Outlet, useLocation } from "react-router";

import { Spinner } from "@/components/ui/spinner";
import { useMe } from "@/features/auth/api/auth-queries";

import { ForbiddenPage } from "./routes/forbidden-page";

/** ログイン後に元のページへ戻すため、P-01 へ渡す state の形 */
export type LoginRedirectState = { returnTo: string };

/** Wrap pages that need a login. Guests are sent to /login with `returnTo` (the URL they wanted). */
export function RequireAuth() {
  const { user, isLoading } = useMe();
  const location = useLocation();
  if (isLoading) return <Spinner />;
  if (!user) {
    const state: LoginRedirectState = { returnTo: `${location.pathname}${location.search}` };
    return <Navigate to="/login" replace state={state} />;
  }
  return <Outlet />;
}

/** Wrap the login page. Already-logged-in users are sent to the event list. */
export function GuestOnly() {
  const { user, isLoading } = useMe();
  if (isLoading) return <Spinner />;
  if (user) return <Navigate to="/events" replace />;
  return <Outlet />;
}

/** ADMIN 専用ルート。MEMBER には URL を変えずに P-10 を表示する(マニフェスト 4.1)。API 側でも必ず 403 になる */
export function AdminOnly() {
  const { user } = useMe();
  if (user?.role !== "ADMIN") return <ForbiddenPage />;
  return <Outlet />;
}
