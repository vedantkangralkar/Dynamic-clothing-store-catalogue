import { useEffect } from 'react'

/** Calls onIdle after `minutes` without user activity. */
export function useIdleLogout(enabled: boolean, onIdle: () => void, minutes = 30) {
  useEffect(() => {
    if (!enabled) return
    let timer: number
    const reset = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(onIdle, minutes * 60_000)
    }
    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'] as const
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    reset()
    return () => {
      window.clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [enabled, onIdle, minutes])
}
