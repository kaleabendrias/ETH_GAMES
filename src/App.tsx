import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { RouteErrorPage } from './components/RouteErrorPage';
import { AboutPage } from './pages/AboutPage';
import { GamePage } from './pages/GamePage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ResearchEntryPage, researchEntryLoader } from './pages/ResearchEntryPage';
import { ResearchPage } from './pages/ResearchPage';
import { ResearchSummaryPage, researchSummaryLoader } from './pages/ResearchSummaryPage';

export const appRoutes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    hydrateFallbackElement: <div className="archive-loading" role="status">Opening the archive…</div>,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'research', element: <ResearchPage /> },
      {
        path: 'research/summary',
        element: <ResearchSummaryPage />,
        loader: researchSummaryLoader,
      },
      {
        path: 'research/:entryId',
        element: <ResearchEntryPage />,
        loader: researchEntryLoader,
      },
      { path: 'games/:gameId', element: <GamePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(appRoutes);

export function App() {
  return <RouterProvider router={router} />;
}
