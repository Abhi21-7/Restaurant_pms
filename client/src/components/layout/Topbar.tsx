import { useState } from 'react'
import { format } from 'date-fns'
import { Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { pageTitle } from './nav'

interface TopbarProps {
  onOpenMenu: () => void
}

export function Topbar({ onOpenMenu }: TopbarProps) {
  const location = useLocation()
  const [today] = useState(() => format(new Date(), 'EEEE, d MMMM yyyy'))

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

      <div className="flex items-center gap-2">
        <div className="hidden text-right leading-tight sm:block">
          <p className="text-sm font-medium">Admin</p>
          <p className="text-xs text-muted-foreground">Administrator</p>
        </div>
        <Avatar>
          <AvatarFallback className="bg-primary text-primary-foreground">AD</AvatarFallback>
        </Avatar>
      </div>
    </header>
  )
}
