import { NavLink, Link } from 'react-router-dom'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useAuth } from '@/components/auth/AuthProvider'
import { initials, roleLabel } from '@/lib/format'
import { cn } from '@/lib/utils'
import { navItems } from './nav'

interface SidebarProps {
  onNavigate?: () => void
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { user } = useAuth()
  const visibleItems = navItems.filter((item) => user && item.roles.includes(user.role))

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center border-b border-sidebar-border px-5">
        <Link to="/" onClick={onNavigate} className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary font-heading text-lg text-primary-foreground">
            R
          </span>
          <span className="leading-tight">
            <span className="block font-heading text-lg">Restaurant</span>
            <span className="block text-[10px] font-medium tracking-[0.22em] text-muted-foreground uppercase">
              PMS
            </span>
          </span>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
          Workspace
        </p>
        <nav className="space-y-1">
          {visibleItems.map(({ label, to, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn('size-4', isActive ? 'text-primary' : 'text-muted-foreground')}
                    strokeWidth={1.5}
                  />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-6 rounded-lg border border-sidebar-border bg-background p-3">
          <div className="flex items-center gap-2 text-xs font-medium text-foreground">
            <span className="size-1.5 rounded-full bg-status-ready" />
            Demo environment
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            Signed in as {user ? roleLabel(user.role) : 'staff'}.
          </p>
        </div>
      </div>

      <div className="border-t border-sidebar-border p-4">
        <div className="flex items-center gap-3 rounded-lg bg-muted/60 p-2.5">
          <Avatar size="sm">
            <AvatarFallback className="bg-primary text-primary-foreground">
              {user ? initials(user.name) : '—'}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user?.name ?? 'Staff'}</p>
            <p className="truncate text-xs text-muted-foreground">
              {user ? roleLabel(user.role) : ''}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
