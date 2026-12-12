import { Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { AppShell } from '@/components/layout/AppShell'
import { Dashboard } from '@/pages/Dashboard'
import { LoginPage } from '@/pages/LoginPage'
import { MenuPage } from '@/pages/MenuPage'
import { ModulePlaceholder } from '@/pages/ModulePlaceholder'
import { NotFound } from '@/pages/NotFound'
import { PublicOrderPage } from '@/pages/PublicOrderPage'
import { TablesPage } from '@/pages/TablesPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/t/:token" element={<PublicOrderPage />} />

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
            <ProtectedRoute roles={['ADMIN', 'WAITER']}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="orders"
          element={
            <ProtectedRoute roles={['ADMIN', 'WAITER']}>
              <ModulePlaceholder
                title="Orders"
                description="Staff order taking, running tabs and kitchen rounds will live here."
              />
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
              <ModulePlaceholder
                title="Reservations"
                description="Thirty-minute booking slots and table availability will live here."
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="kitchen"
          element={
            <ProtectedRoute roles={['ADMIN', 'KITCHEN']}>
              <ModulePlaceholder
                title="Kitchen"
                description="The kitchen display for new, preparing and ready items will live here."
              />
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
              <ModulePlaceholder
                title="Billing"
                description="Invoices, discounts, tax and payments will live here."
              />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
