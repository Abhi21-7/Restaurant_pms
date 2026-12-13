import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { AppShell } from '@/components/layout/AppShell'
import { BillingPage } from '@/pages/BillingPage'
import { BookPage } from '@/pages/BookPage'
import { Dashboard } from '@/pages/Dashboard'
import { KitchenPage } from '@/pages/KitchenPage'
import { LoginPage } from '@/pages/LoginPage'
import { MenuPage } from '@/pages/MenuPage'
import { NotFound } from '@/pages/NotFound'
import { OrdersPage } from '@/pages/OrdersPage'
import { PublicOrderPage } from '@/pages/PublicOrderPage'
import { ReservationsPage } from '@/pages/ReservationsPage'
import { TablesPage } from '@/pages/TablesPage'
import { documentTitle } from '@/components/layout/nav'

export default function App() {
  const location = useLocation()

  useEffect(() => {
    document.title = documentTitle(location.pathname)
  }, [location.pathname])

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/t/:token" element={<PublicOrderPage />} />
      <Route path="/book" element={<BookPage />} />

      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="orders"
          element={
            <ProtectedRoute roles={['ADMIN', 'WAITER']}>
              <OrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="tables"
          element={
            <ProtectedRoute roles={['ADMIN', 'WAITER']}>
              <TablesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="reservations"
          element={
            <ProtectedRoute roles={['ADMIN', 'WAITER']}>
              <ReservationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="kitchen"
          element={
            <ProtectedRoute roles={['ADMIN', 'KITCHEN']}>
              <KitchenPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="menu"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <MenuPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="billing"
          element={
            <ProtectedRoute roles={['ADMIN', 'CASHIER']}>
              <BillingPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
