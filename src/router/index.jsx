import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import BaseLayout from '@/layouts/BaseLayout'
import AuthLayout from '@/layouts/AuthLayout'
import ProtectedRoute from './ProtectedRoute'
import HomeByRole from './HomeByRole'

import AdminPanel from '@/pages/admin/AdminPanel'
import EcoAnalysis from '@/pages/EcoAnalysis'
import WikiPage from '@/pages/WikiPage'
import UsersPage from '@/pages/UsersPage'
import NewsEditor from '@/pages/NewsEditor'
import LoginPage from '@/pages/LoginPage'
import NotFound from '@/pages/NotFound'

const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <BaseLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        path: '',
        element: <HomeByRole />,
      },
      {
        path: 'admin',
        element: (
          <ProtectedRoute roles={['admin']}>
            <AdminPanel />
          </ProtectedRoute>
        ),
      },
      {
        path: 'eco-analysis',
        element: (
          <ProtectedRoute roles={['ecologist', 'admin']}>
            <EcoAnalysis />
          </ProtectedRoute>
        ),
      },
      {
        path: 'wiki',
        element: (
          <ProtectedRoute roles={['ecologist', 'admin']}>
            <WikiPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'users',
        element: (
          <ProtectedRoute roles={['pr', 'admin']}>
            <UsersPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'news-editor',
        element: (
          <ProtectedRoute roles={['pr']}>
            <NewsEditor />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: '/login',
    element: (
      <ProtectedRoute guestOnly>
        <AuthLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        path: '',
        element: <LoginPage />,
      },
    ],
  },
  {
    path: '*',
    element: <NotFound />,
  },
])

export default function Router() {
  return <RouterProvider router={router} />
}

