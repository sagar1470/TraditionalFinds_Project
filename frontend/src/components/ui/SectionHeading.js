import React from 'react'
import { Link } from 'react-router-dom'
import { FiArrowRight } from 'react-icons/fi'

/**
 * Consistent section header used across the storefront.
 *
 * The previous build styled every heading differently (red gradient text in one
 * place, plain stone in another, a 3/5-width rule in a third). This centralises it.
 */
const SectionHeading = ({
  title,
  subtitle,
  actionLabel,
  actionTo,
  align = 'left',
  as: Tag = 'h2',
  className = '',
  children,
}) => {
  const centered = align === 'center'

  return (
    <div
      className={`mb-8 flex flex-col gap-4 sm:flex-row sm:items-end ${
        centered ? 'sm:flex-col sm:items-center' : 'sm:justify-between'
      } ${className}`}
    >
      <div className={centered ? 'text-center' : ''}>
        <Tag className="text-2xl font-semibold tracking-tight text-ink-950 md:text-3xl">
          {title}
        </Tag>

        {subtitle && (
          <p
            className={`mt-2 max-w-2xl text-sm text-ink-600 md:text-base ${
              centered ? 'mx-auto' : ''
            }`}
          >
            {subtitle}
          </p>
        )}

        <span
          className={`mt-4 block h-0.5 w-16 rounded-full bg-clay-600 ${
            centered ? 'mx-auto' : ''
          }`}
          aria-hidden="true"
        />
      </div>

      {/* Either a "view all" link or custom controls (e.g. carousel arrows) */}
      {children ||
        (actionLabel && actionTo && (
          <Link
            to={actionTo}
            className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-clay-700 hover:text-clay-800"
          >
            {actionLabel}
            <FiArrowRight
              className="transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        ))}
    </div>
  )
}

export default SectionHeading
