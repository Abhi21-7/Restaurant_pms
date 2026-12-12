import { Construction } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface ModulePlaceholderProps {
  title: string
  description: string
}

export function ModulePlaceholder({ title, description }: ModulePlaceholderProps) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted">
        <Construction className="size-5 text-muted-foreground" strokeWidth={1.5} />
      </div>
      <h1 className="mt-4 font-heading text-2xl font-semibold tracking-tight md:text-3xl">
        {title}
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
      <Badge variant="secondary" className="mt-5">
        Coming in a later task
      </Badge>
    </div>
  )
}
