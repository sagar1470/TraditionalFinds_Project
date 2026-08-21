import { useEffect } from 'react'

/**
 * Closes a popover/drawer on outside click or Escape.
 *
 * The old header dropdowns were hover-only (unusable by keyboard and awkward on
 * touch) or toggled state that nothing listened to. This gives every menu the
 * dismissal behaviour users expect.
 *
 * @param {React.RefObject<HTMLElement>} ref    element that should stay open
 * @param {boolean}                      active whether the listener is armed
 * @param {() => void}                   onDismiss
 */
const useDismiss = (ref, active, onDismiss) => {
  useEffect(() => {
    if (!active) return

    const handlePointerDown = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        onDismiss()
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onDismiss()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [ref, active, onDismiss])
}

export default useDismiss
