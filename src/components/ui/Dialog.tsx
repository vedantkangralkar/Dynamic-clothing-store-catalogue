import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  /** 'dialog' = centred modal, 'drawer' = right-hand panel */
  variant?: 'dialog' | 'drawer'
  className?: string
}

/** Built on the native <dialog>: focus trap, Esc to close and inert background come for free. */
export function Dialog({ open, onClose, title, children, variant = 'dialog', className }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose() }}
      className={cn(
        'bg-transparent p-0 backdrop:bg-stone-900/40 backdrop:backdrop-blur-[2px]',
        variant === 'dialog' && 'm-auto w-[min(32rem,calc(100vw-2rem))]',
        variant === 'drawer' && 'm-0 ml-auto h-dvh max-h-none w-[min(42rem,100vw)]',
      )}
    >
      {open && (
        <div
          className={cn(
            'flex flex-col bg-white shadow-xl',
            variant === 'dialog' ? 'max-h-[85vh] rounded-2xl' : 'h-full rounded-none sm:rounded-l-2xl',
            className,
          )}
        >
          <header className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
            <h2 className="text-lg font-semibold">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100">
              <X className="h-5 w-5" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </div>
      )}
    </dialog>
  )
}

export const Drawer = (props: Omit<Props, 'variant'>) => <Dialog {...props} variant="drawer" />
