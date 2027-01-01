import type { RouteObject } from 'react-router'
import { reloadAfterAction } from './api/runAction.ts'
import { callbackLoader, requireLogin } from './auth/authRoutes.ts'
import { LoginFailedPage } from './auth/LoginFailedPage.tsx'
import { homeLoader } from './home/homeLoader.ts'
import { GoalPage } from './goals/GoalPage.tsx'
import { goalAction, goalLoader, suggestionLoader } from './goals/goalRoutes.ts'
import { HomePage } from './home/HomePage.tsx'
import { AppLayout } from './layout/AppLayout.tsx'
import { ErrorPage } from './layout/ErrorPage.tsx'
import { LoadingPage } from './layout/LoadingPage.tsx'
import { NotFoundPage } from './layout/NotFoundPage.tsx'
import { MorePage } from './more/MorePage.tsx'
import { ProfilePage } from './profile/ProfilePage.tsx'
import { profileAction, profileLoader } from './profile/profileRoute.ts'
import { WeightErrorPage } from './weights/WeightErrorPage.tsx'
import { WeightPage } from './weights/WeightPage.tsx'
import {
  newWeightLoader,
  weightAction,
  weightLoader,
  weightOfDayLoader,
  weightsLoader,
} from './weights/weightRoutes.ts'
import { WeightsPage } from './weights/WeightsPage.tsx'

/** Every route of the app. main.tsx builds the browser router from them; tests use a memory router. */
export const routes: RouteObject[] = [
  {
    path: '/callback',
    loader: callbackLoader,
    // Never shown (the loader always redirects), but without it React Router warns with the whole URL, code included.
    element: <LoadingPage />,
    hydrateFallbackElement: <LoadingPage />,
    errorElement: <LoginFailedPage />,
  },
  {
    // Every page below needs a logged-in user.
    middleware: [requireLogin],
    element: <AppLayout />,
    hydrateFallbackElement: <LoadingPage />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, loader: homeLoader, element: <HomePage /> },
      { path: 'body', loader: weightsLoader, element: <WeightsPage /> },
      {
        path: 'body/weights/new',
        loader: newWeightLoader,
        action: weightAction,
        shouldRevalidate: reloadAfterAction,
        element: <WeightPage />,
      },
      { path: 'body/weights/on/:date', loader: weightOfDayLoader, element: <LoadingPage /> },
      {
        path: 'body/weights/:id',
        loader: weightLoader,
        action: weightAction,
        shouldRevalidate: reloadAfterAction,
        element: <WeightPage />,
        errorElement: <WeightErrorPage />,
      },
      { path: 'more', element: <MorePage /> },
      {
        path: 'more/profile',
        loader: profileLoader,
        action: profileAction,
        shouldRevalidate: reloadAfterAction,
        element: <ProfilePage />,
      },
      {
        path: 'more/goal',
        loader: goalLoader,
        action: goalAction,
        shouldRevalidate: reloadAfterAction,
        element: <GoalPage />,
      },
      // Only for the button of the goal's form, which asks when the user wants.
      {
        path: 'more/goal/suggestion',
        loader: suggestionLoader,
        shouldRevalidate: () => false,
        element: <NotFoundPage />,
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
