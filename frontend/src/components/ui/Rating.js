import React from 'react'
import { IoStar, IoStarHalf, IoStarOutline } from 'react-icons/io5'

/**
 * Honest rating display.
 *
 * The old cards hard-coded five filled stars and "(24 reviews)" on every single
 * product, which is a fake trust signal. This component renders stars only when
 * a real rating exists and otherwise says so plainly.
 */
const Rating = ({ value, count, size = 'sm', className = '' }) => {
  const hasRating = typeof value === 'number' && value > 0
  const starSize = size === 'lg' ? 'h-5 w-5' : 'h-4 w-4'

  if (!hasRating) {
    return (
      <p className={`text-xs text-ink-500 ${className}`}>
        {count ? `${count} review${count === 1 ? '' : 's'}` : 'Not yet reviewed'}
      </p>
    )
  }

  const rounded = Math.round(value * 2) / 2

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <div
        className="flex items-center text-brass-500"
        role="img"
        aria-label={`Rated ${value} out of 5`}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          if (rounded >= star) return <IoStar key={star} className={starSize} />
          if (rounded >= star - 0.5) return <IoStarHalf key={star} className={starSize} />
          return <IoStarOutline key={star} className={`${starSize} text-ink-300`} />
        })}
      </div>

      <span className="text-xs font-medium text-ink-600">
        {value.toFixed(1)}
        {typeof count === 'number' && count > 0 && (
          <span className="font-normal text-ink-500"> ({count})</span>
        )}
      </span>
    </div>
  )
}

export default Rating
