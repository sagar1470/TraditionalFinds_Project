import React from 'react'
import { Link } from 'react-router-dom'
import { FiInbox } from 'react-icons/fi'

/**
 * Replaces the bare "No Data" / "No Data Found...." strings the old pages showed.
 * An empty state should explain what happened and offer a way forward.
 */
const EmptyState = ({
  icon: Icon = FiInbox,
  title = 'Nothing here yet',
  description,
  actionLabel,
  actionTo,
  onAction,
  className = '',
}) => (
  <div
    className={`card flex flex-col items-center justify-center px-6 py-14 text-center ${className}`}
  >
    <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-clay-50 text-clay-700">
      <Icon className="h-6 w-6" aria-hidden="true" />
    </span>

    <h3 className="text-lg font-semibold text-ink-900">{title}</h3>

    {description && <p className="mt-2 max-w-md text-sm text-ink-600">{description}</p>}

    {actionLabel && actionTo && (
      <Link to={actionTo} className="btn-primary mt-6">
        {actionLabel}
      </Link>
    )}

    {actionLabel && !actionTo && onAction && (
      <button type="button" onClick={onAction} className="btn-primary mt-6">
        {actionLabel}
      </button>
    )}
  </div>
)

export default EmptyState
