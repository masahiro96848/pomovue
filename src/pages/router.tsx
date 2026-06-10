import { createBrowserRouter } from "react-router";

import { AuthedLayout, authedLoader } from "./(authenticated)/_layout";
import { Calendar } from "./(authenticated)/calendar";
import { GoalDetail } from "./(authenticated)/goal-detail";
import { Goals } from "./(authenticated)/goals";
import { Insights } from "./(authenticated)/insights";
import { Plan } from "./(authenticated)/plan";
import { Review } from "./(authenticated)/review";
import { Settings } from "./(authenticated)/settings";
import { Tasks } from "./(authenticated)/tasks";
import { GuestLayout, guestLoader } from "./(guest)/_layout";
import { Login } from "./(guest)/login";
import { Signup } from "./(guest)/signup";
import { OnboardingLayout, onboardingLoader } from "./(onboarding)/_layout";
import { Onboarding } from "./(onboarding)/onboarding";
import { PublicLayout } from "./(public)/_layout";
import { Landing } from "./(public)/landing";
import { Privacy } from "./(public)/privacy";
import { Terms } from "./(public)/terms";
import { AppErrorBoundary } from "./error-boundary";
import { NotFoundPage } from "./not-found";
import { RootLayout } from "./root";

import type { RouteObject } from "react-router";

// ルートツリー（screens.md の定義に対応）。
// 各 leaf は移行が進むまで PagePlaceholder。実画面ができ次第 components/pages の薄い shell に差し替える。
export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { path: "/", element: <Landing /> },
          { path: "/privacy", element: <Privacy /> },
          { path: "/terms", element: <Terms /> },
        ],
      },
      {
        element: <GuestLayout />,
        loader: guestLoader,
        children: [
          { path: "/login", element: <Login /> },
          { path: "/signup", element: <Signup /> },
        ],
      },
      {
        element: <AuthedLayout />,
        loader: authedLoader,
        errorElement: <AppErrorBoundary />,
        children: [
          { path: "/tasks", element: <Tasks /> },
          { path: "/calendar", element: <Calendar /> },
          { path: "/plan", element: <Plan /> },
          { path: "/goals", element: <Goals /> },
          { path: "/goals/:id", element: <GoalDetail /> },
          { path: "/review", element: <Review /> },
          { path: "/insights", element: <Insights /> },
          { path: "/settings", element: <Settings /> },
        ],
      },
      {
        element: <OnboardingLayout />,
        loader: onboardingLoader,
        children: [{ path: "/onboarding", element: <Onboarding /> }],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
