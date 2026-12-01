import { Link, NavLink, Outlet, useLocation } from "react-router";

import { Button } from "@/components/ui/button";
import { useLogout, useMe } from "@/features/auth/api/auth-queries";

const NAV_LINK_CLASS = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium ${isActive ? "bg-brand-50 text-brand-700" : "text-muted hover:text-ink"}`;

/** Shared page frame (header + content). Every route renders inside <Outlet />. */
export function RootLayout() {
  const { user } = useMe();
  const logout = useLogout();
  const { pathname } = useLocation();

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-6 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Link to="/events" className="text-xl font-bold">
          社内イベント
        </Link>
        {user && (
          <>
            <nav aria-label="メインメニュー" className="flex items-center gap-1">
              <NavLink to="/events" end className={NAV_LINK_CLASS}>
                イベント一覧
              </NavLink>
              <NavLink to="/me" className={NAV_LINK_CLASS}>
                マイページ
              </NavLink>
              {user.role === "ADMIN" && (
                <NavLink to="/admin/categories" className={NAV_LINK_CLASS}>
                  カテゴリ管理
                </NavLink>
              )}
            </nav>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted">{user.name}</span>
              <Button
                variant="secondary"
                onClick={() => {
                  logout.mutate();
                }}
              >
                ログアウト
              </Button>
            </div>
          </>
        )}
      </header>
      {/* 画面(パス)が変わるたびに作り直して、入場のフェードを再生する */}
      <main key={pathname} className="flex flex-1 animate-fade-in flex-col">
        <Outlet />
      </main>
    </div>
  );
}
