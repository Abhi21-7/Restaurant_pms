import { useState } from 'react'
import { LogOut, Menu } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/components/auth/AuthProvider'
import { formatDate, initials, roleLabel } from '@/lib/format'
import { pageTitle } from './nav'

interface TopbarProps {
  onOpenMenu: () => void
}

export function Topbar({ onOpenMenu }: TopbarProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [today] = useState(() => formatDate(new Date(), 'long'))
  const [signingOut, setSigningOut] = useState(false)

  async function handleLogout() {
    setSigningOut(true)
    try {
      await logout()
    } catch {
      // AuthProvider's onSettled already clears cached auth state
    } finally {
      setSigningOut(false)
      navigate('/login', { replace: true })
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur md:px-8">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onOpenMenu}
        aria-label="Open navigation"
      >
        <Menu className="size-5" strokeWidth={1.5} />
      </Button>

      <div className="min-w-0 flex-1">
        <p className="truncate font-heading text-lg leading-tight">{pageTitle(location.pathname)}</p>
        <p className="hidden truncate text-xs text-muted-foreground sm:block">{today}</p>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" className="h-auto gap-2 px-2 py-1" />}
        >
          <div className="hidden text-right leading-tight sm:block">
            <p className="text-sm font-medium">{user?.name ?? 'Staff'}</p>
            <p className="text-xs text-muted-foreground">
              {user ? roleLabel(user.role) : ''}
            </p>
          </div>
          <Avatar>
            <AvatarFallback className="bg-primary text-primary-foreground">
              {user ? initials(user.name) : '—'}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52">
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              <span className="block text-sm font-medium text-foreground">{user?.name}</span>
              <span className="block text-xs text-muted-foreground">{user?.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              disabled={signingOut}
              onClick={() => void handleLogout()}
            >
              <LogOut className="size-4" strokeWidth={1.5} />
              {signingOut ? 'Signing out' : 'Sign out'}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}