import { Navigate, type RouteObject } from "react-router";

import { RootLayout } from "./root-layout";
import { AdminOnly, GuestOnly, RequireAuth } from "./route-guards";
import { AdminCategoriesPage } from "./routes/admin-categories-page";
import { AttendancePage } from "./routes/attendance-page";
import { EventDetailPage } from "./routes/event-detail-page";
import { EventEditPage } from "./routes/event-edit-page";
import { EventNewPage } from "./routes/event-new-page";
import { EventsPage } from "./routes/events-page";
import { FeedbackPage } from "./routes/feedback-page";
import { LoginPage } from "./routes/login-page";
import { MyPage } from "./routes/my-page";
import { NotFoundPage } from "./routes/not-found-page";

/** 全ルート(マニフェスト 4.1 の URL と一致させる)。後続の Phase はこのファイルを編集しない */
export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      {
        element: <GuestOnly />,
        children: [{ path: "/login", element: <LoginPage /> }],
      },
      {
        element: <RequireAuth />,
        children: [
          { path: "/", element: <Navigate to="/events" replace /> },
          { path: "/events", element: <EventsPage /> },
          { path: "/events/new", element: <EventNewPage /> },
          { path: "/events/:eventId", element: <EventDetailPage /> },
          { path: "/events/:eventId/edit", element: <EventEditPage /> },
          { path: "/events/:eventId/attendance", element: <AttendancePage /> },
          { path: "/events/:eventId/feedback", element: <FeedbackPage /> },
          { path: "/me", element: <MyPage /> },
          {
            element: <AdminOnly />,
            children: [{ path: "/admin/categories", element: <AdminCategoriesPage /> }],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
