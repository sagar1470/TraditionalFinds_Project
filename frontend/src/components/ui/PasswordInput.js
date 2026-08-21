import React, { useState } from 'react'
import { FiEye, FiEyeOff } from 'react-icons/fi'

/**
 * Password field with a show/hide toggle.
 *
 * The old toggles were unlabelled buttons, so a screen reader announced only
 * "button" with no indication of what it did or which state it was in. This one
 * carries an aria-label and aria-pressed, and is excluded from the tab order's
 * confusion by sitting immediately after its own input.
 */
const PasswordInput = ({ className = '', ...inputProps }) => {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <input
        {...inputProps}
        type={visible ? 'text' : 'password'}
        className={`input pr-12 ${className}`}
      />

      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full p-2 text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-800"
      >
        {visible ? (
          <FiEyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <FiEye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  )
}

export default PasswordInput
