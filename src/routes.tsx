import type { RouteObject } from 'react-router'
import { reloadAfterAction } from './api/runAction.ts'
import { callbackLoader, requireLogin } from './auth/authRoutes.ts'
import { LoginFailedPage } from './auth/LoginFailedPage.tsx'
import { bodyLoader } from './body/bodyLoader.ts'
import { BodyTabs } from './body/BodyTabs.tsx'
import { FoodErrorPage } from './foods/FoodErrorPage.tsx'
import { FoodFormPage } from './foods/FoodFormPage.tsx'
import { FoodPage } from './foods/FoodPage.tsx'
import { foodAction, foodLoader, foodsLoader } from './foods/foodRoutes.ts'
import { FoodsPage } from './foods/FoodsPage.tsx'
import { homeLoader } from './home/homeLoader.ts'
import { GoalPage } from './goals/GoalPage.tsx'
import { goalAction, goalLoader, suggestionLoader } from './goals/goalRoutes.ts'
import { RecordErrorPage } from './body/RecordErrorPage.tsx'
import { HomePage } from './home/HomePage.tsx'
import { AppLayout } from './layout/AppLayout.tsx'
import { ErrorPage } from './layout/ErrorPage.tsx'
import { LoadingPage } from './layout/LoadingPage.tsx'
import { NotFoundPage } from './layout/NotFoundPage.tsx'
import { HistoryPage } from './machines/HistoryPage.tsx'
import { historyLoader, machinesLoader, resultLoader } from './machines/machineRoutes.ts'
import { MachinesPage } from './machines/MachinesPage.tsx'
import { historyPath, MEASURES } from './machines/measures.ts'
import { ResultPage } from './machines/ResultPage.tsx'
import { MorePage } from './more/MorePage.tsx'
import { ProfilePage } from './profile/ProfilePage.tsx'
import { profileAction, profileLoader } from './profile/profileRoute.ts'
import { SessionPage } from './skinfolds/SessionPage.tsx'
import { SkinfoldFormPage } from './skinfolds/SkinfoldFormPage.tsx'
import { SkinfoldHistoryPage } from './skinfolds/SkinfoldHistoryPage.tsx'
import {
  newSessionLoader,
  sessionAction,
  sessionLoader,
  skinfoldHistoryLoader,
  skinfoldsLoader,
} from './skinfolds/skinfoldRoutes.ts'
import { SkinfoldsPage } from './skinfolds/SkinfoldsPage.tsx'
import { SKINFOLD_METHODS } from './skinfolds/types.ts'
import { TAPE_MEASURES } from './tape/measures.ts'
import { TapeFormPage } from './tape/TapeFormPage.tsx'
import { TapeHistoryPage } from './tape/TapeHistoryPage.tsx'
import { TapePage } from './tape/TapePage.tsx'
import { newTapeLoader, tapeAction, tapeHistoryLoader, tapeLoader, tapesLoader } from './tape/tapeRoutes.ts'
import { TapesPage } from './tape/TapesPage.tsx'
import { WeightPage } from './weights/WeightPage.tsx'
import { newWeightLoader, weightAction, weightLoader, weightsLoader } from './weights/weightRoutes.ts'
import { WeightsPage } from './weights/WeightsPage.tsx'

/** What the pages of one weight share. */
const weightPage = {
  action: weightAction,
  shouldRevalidate: reloadAfterAction,
  element: <WeightPage />,
  errorElement: <RecordErrorPage />,
}

/** What the pages of one session of skinfolds share. */
const sessionPage = {
  action: sessionAction,
  shouldRevalidate: reloadAfterAction,
  element: <SkinfoldFormPage />,
  errorElement: <RecordErrorPage />,
}

/** What the pages of one record of the tape share. */
const tapePage = {
  action: tapeAction,
  shouldRevalidate: reloadAfterAction,
  element: <TapeFormPage />,
  errorElement: <RecordErrorPage />,
}

/** What the pages of one food share. */
const foodPage = {
  action: foodAction,
  shouldRevalidate: reloadAfterAction,
  errorElement: <FoodErrorPage />,
}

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
      { path: 'foods', loader: foodsLoader, element: <FoodsPage /> },
      { ...foodPage, path: 'foods/new', element: <FoodFormPage /> },
      { ...foodPage, path: 'foods/:id', loader: foodLoader, element: <FoodPage /> },
      { ...foodPage, path: 'foods/:id/edit', loader: foodLoader, element: <FoodFormPage /> },
      {
        loader: bodyLoader,
        element: <BodyTabs />,
        children: [
          { path: 'body', loader: weightsLoader, element: <WeightsPage /> },
          {
            path: 'body/machines',
            loader: machinesLoader,
            // Of the form that an empty list shows.
            action: weightAction,
            shouldRevalidate: reloadAfterAction,
            element: <MachinesPage />,
          },
          {
            path: 'body/skinfolds',
            loader: skinfoldsLoader,
            action: sessionAction,
            shouldRevalidate: reloadAfterAction,
            element: <SkinfoldsPage />,
          },
          {
            path: 'body/tape-measures',
            loader: tapesLoader,
            action: tapeAction,
            shouldRevalidate: reloadAfterAction,
            element: <TapesPage />,
          },
        ],
      },
      ...MEASURES.map((measure) => ({
        path: historyPath(measure),
        loader: historyLoader,
        element: <HistoryPage measure={measure} />,
      })),
      // Any other one isn't the id of a result.
      { path: 'body/machines/history/*', element: <NotFoundPage /> },
      // The same form from both lists: a weight and its machine's result are one record.
      ...['body/weights', 'body/machines'].flatMap((items) => [
        { ...weightPage, path: `${items}/new`, loader: newWeightLoader },
        { ...weightPage, path: `${items}/on/:date`, loader: weightLoader },
      ]),
      { ...weightPage, path: 'body/weights/:id', loader: weightLoader },
      { ...weightPage, path: 'body/machines/:id/edit', loader: weightLoader },
      { ...weightPage, path: 'body/machines/:id', loader: resultLoader, element: <ResultPage /> },
      ...SKINFOLD_METHODS.map((method) => ({
        path: `body/skinfolds/history/${method}`,
        loader: skinfoldHistoryLoader,
        element: <SkinfoldHistoryPage method={method} />,
      })),
      { path: 'body/skinfolds/history/*', element: <NotFoundPage /> },
      { ...sessionPage, path: 'body/skinfolds/new', loader: newSessionLoader },
      { ...sessionPage, path: 'body/skinfolds/on/:date', loader: sessionLoader },
      { ...sessionPage, path: 'body/skinfolds/:id/edit', loader: sessionLoader },
      { ...sessionPage, path: 'body/skinfolds/:id', loader: sessionLoader, element: <SessionPage /> },
      ...TAPE_MEASURES.map((measure) => ({
        path: `body/tape-measures/history/${measure.key}`,
        loader: tapeHistoryLoader,
        element: <TapeHistoryPage measure={measure} />,
      })),
      { path: 'body/tape-measures/history/*', element: <NotFoundPage /> },
      { ...tapePage, path: 'body/tape-measures/new', loader: newTapeLoader },
      { ...tapePage, path: 'body/tape-measures/on/:date', loader: tapeLoader },
      { ...tapePage, path: 'body/tape-measures/:id/edit', loader: tapeLoader },
      { ...tapePage, path: 'body/tape-measures/:id', loader: tapeLoader, element: <TapePage /> },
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
