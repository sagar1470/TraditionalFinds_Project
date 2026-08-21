import React from 'react'

/**
 * Label + control + error/hint, wired together properly.
 *
 * The old auth forms used bare `<label>` elements with no `htmlFor`, so clicking
 * a label didn't focus its field and screen readers announced the inputs as
 * unlabelled. Signup instead used floating labels positioned over the input,
 * which had the same problem plus a placeholder of `" "` to drive the animation.
 */
const FormField = ({
  id,
  label,
  error,
  hint,
  required = false,
  children,
  className = '',
}) => {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
        {required && (
          <span className="text-clay-700" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>

      {/* The control receives the wiring so callers don't have to repeat it */}
      {React.cloneElement(children, {
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy,
        'aria-required': required || undefined,
      })}

      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-red-700">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-ink-500">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export default FormField
