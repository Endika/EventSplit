import { useCallback, useEffect, useRef, type KeyboardEvent } from 'react'
import { initialFocus, tabWrapTarget } from '@/presentation/utils/focusTrap'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

/**
 * Everything the user can tab to, in document order. The selector already
 * rules out disabled and hidden controls; the panel's own content is either
 * rendered or it is not, so there is nothing else to filter.
 */
function focusableIn(panel: HTMLElement): HTMLElement[] {
  return [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)]
}

/**
 * What makes a panel work without a mouse: Escape, a focus trap, and focus
 * handed back to whatever opened it.
 */
export function useDialogFocus(open: boolean, onEscape?: () => void) {
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    if (!panel) return
    triggerRef.current = document.activeElement as HTMLElement | null

    // React's own autoFocus has already run; don't fight a form that chose its
    // own first field.
    if (!panel.contains(document.activeElement)) {
      initialFocus(focusableIn(panel), closeRef.current, panel).focus()
    }

    return () => {
      const trigger = triggerRef.current
      if (trigger?.isConnected) trigger.focus()
    }
  }, [open])

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Escape') {
        if (!onEscape) return
        // Stop here so of two stacked dialogs only the one on top closes.
        e.stopPropagation()
        onEscape()
        return
      }
      if (e.key !== 'Tab') return
      const panel = panelRef.current
      if (!panel) return
      // The dialog underneath must not move the focus as well.
      e.stopPropagation()
      const target = tabWrapTarget(focusableIn(panel), document.activeElement, panel, e.shiftKey)
      if (target) {
        e.preventDefault()
        target.focus()
      }
    },
    [onEscape],
  )

  return { panelRef, closeRef, onKeyDown }
}
