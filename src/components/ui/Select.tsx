import { forwardRef, type SelectHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...rest }, ref,
) {
  return (
    <select
      ref={ref}
      className={cn(
        'h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-stone-900 transition-colors focus:border-accent disabled:bg-stone-100',
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  )
})
