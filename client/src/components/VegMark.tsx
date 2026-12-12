export function VegMark({ isVeg }: { isVeg: boolean }) {
  return (
    <span
      className={`inline-flex size-3.5 shrink-0 items-center justify-center rounded-[3px] border ${
        isVeg ? 'border-status-ready text-status-ready' : 'border-destructive text-destructive'
      }`}
      title={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
    >
      <span className="size-1.5 rounded-full bg-current" />
    </span>
  )
}
