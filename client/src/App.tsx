import { Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { Dashboard } from '@/pages/Dashboard'
import { ModulePlaceholder } from '@/pages/ModulePlaceholder'
import { NotFound } from '@/pages/NotFound'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Dashboard />} />
        <Route
          path="orders"
          element={
            <ModulePlaceholder
              title="Orders"
              description="Staff order taking, running tabs and kitchen rounds will live here."
            />
          }
        />
        <Route
          path="tables"
          element={
            <ModulePlaceholder
              title="Tables"
              description="Floor layout, seating capacity and printable QR codes will live here."
            />
          }
        />
        <Route
          path="reservations"
          element={
            <ModulePlaceholder
              title="Reservations"
              description="Thirty-minute booking slots and table availability will live here."
            />
          }
        />
        <Route
          path="kitchen"
          element={
            <ModulePlaceholder
              title="Kitchen"
              description="The kitchen display for new, preparing and ready items will live here."
            />
          }
        />
        <Route
          path="menu"
          element={
            <ModulePlaceholder
              title="Menu"
              description="Categories, dishes, pricing and availability will live here."
            />
          }
        />
        <Route
          path="billing"
          element={
            <ModulePlaceholder
              title="Billing"
              description="Invoices, discounts, tax and payments will live here."
            />
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
