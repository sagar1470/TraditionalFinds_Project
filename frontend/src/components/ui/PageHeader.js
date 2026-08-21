import React from 'react'

/**
 * Consistent heading block for admin sections.
 *
 * Each admin page previously invented its own title treatment — one used a
 * 4xl blue heading, one a 2xl grey heading inside a shadowed pill, and two had
 * no heading at all, so you couldn't tell which section you were looking at.
 */
const PageHeader = ({ title, description, meta, actions, className = '' }) => (
  <div
    className={`mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between ${className}`}
  >
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold tracking-tight text-ink-950 md:text-2xl">{title}</h1>
        {meta && <span className="badge-neutral">{meta}</span>}
      </div>
      {description && <p className="mt-1.5 text-sm text-ink-600">{description}</p>}
    </div>

    {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
  </div>
)

export default PageHeader
