import { Navigate, type RouteObject } from 'react-router'
import { callbackLoader, requireLogin } from './auth/authRoutes.ts'
import { LoginFailedPage } from './auth/LoginFailedPage.tsx'
import { HomePage } from './home/HomePage.tsx'
import { t } from './i18n/t.ts'
import { AppLayout } from './layout/AppLayout.tsx'

const loading = <p>{t('app.loading')}</p>

/** Every route of the app. main.tsx builds the browser router from them; tests use a memory router. */
export const routes: RouteObject[] = [
  {
    path: '/callback',
    loader: callbackLoader,
    // Never shown (the loader always redirects), but without it React Router warns with the whole URL, code included.
    element: loading,
    hydrateFallbackElement: loading,
    errorElement: <LoginFailedPage />,
  },
  {
    // Every page below needs a logged-in user.
    middleware: [requireLogin],
    element: <AppLayout />,
    hydrateFallbackElement: loading,
    errorElement: <LoginFailedPage />,
    children: [
      { index: true, element: <HomePage /> },
      // An address without a page opens the home page.
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]
