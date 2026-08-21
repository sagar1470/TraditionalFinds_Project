import React, { useCallback, useEffect, useRef, useState } from 'react'
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi'

/**
 * Horizontal, snap-scrolling rail for product rows.
 *
 * Improvements over the old inline implementations:
 * - Arrows are hidden when there is nothing to scroll to, instead of always
 *   showing and silently doing nothing at the ends.
 * - Arrows are disabled (not just inert) and labelled for screen readers.
 * - Scrolls by a viewport-relative amount rather than a fixed 300px.
 * - Native scrolling is preserved, so touch/trackpad/keyboard all still work.
 */
/** Default item widths, tuned for the tall poster-style ProductCard. */
const DEFAULT_ITEM_WIDTH =
  'w-[calc(75%-0.5rem)] xs:w-[calc(60%-0.5rem)] sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)] xl:w-[calc(25%-1.125rem)]'

const ProductRail = ({
  children,
  ariaLabel = 'Product list',
  className = '',
  itemClassName = DEFAULT_ITEM_WIDTH,
}) => {
  const scroller = useRef(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const syncArrows = useCallback(() => {
    const el = scroller.current
    if (!el) return
    const maxScroll = el.scrollWidth - el.clientWidth
    setCanScrollLeft(el.scrollLeft > 8)
    setCanScrollRight(el.scrollLeft < maxScroll - 8)
  }, [])

  useEffect(() => {
    const el = scroller.current
    if (!el) return

    syncArrows()
    el.addEventListener('scroll', syncArrows, { passive: true })

    // Re-evaluate when the rail or its contents resize (e.g. data loads in)
    const observer = new ResizeObserver(syncArrows)
    observer.observe(el)
    Array.from(el.children).forEach((child) => observer.observe(child))

    return () => {
      el.removeEventListener('scroll', syncArrows)
      observer.disconnect()
    }
  }, [syncArrows, children])

  const scrollBy = (direction) => {
    const el = scroller.current
    if (!el) return
    el.scrollBy({ left: direction * el.clientWidth * 0.85, behavior: 'smooth' })
  }

  const arrowBase =
    'absolute top-1/2 z-20 hidden -translate-y-1/2 items-center justify-center rounded-full border border-ink-200 bg-white/95 p-2.5 text-ink-800 shadow-card backdrop-blur transition-all hover:border-clay-600 hover:text-clay-700 disabled:pointer-events-none disabled:opacity-0 md:flex'

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => scrollBy(-1)}
        disabled={!canScrollLeft}
        aria-label="Scroll left"
        className={`${arrowBase} -left-3 lg:-left-4`}
      >
        <FiChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>

      <ul
        ref={scroller}
        aria-label={ariaLabel}
        className="no-scrollbar snap-rail -mx-1 flex gap-4 overflow-x-auto px-1 pb-2 md:gap-6"
      >
        {React.Children.map(children, (child, index) => (
          <li key={index} className={`snap-item shrink-0 ${itemClassName}`}>
            {child}
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => scrollBy(1)}
        disabled={!canScrollRight}
        aria-label="Scroll right"
        className={`${arrowBase} -right-3 lg:-right-4`}
      >
        <FiChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  )
}

export default ProductRail
