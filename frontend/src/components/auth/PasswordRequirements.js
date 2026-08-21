import React from 'react'
import { FiCheck } from 'react-icons/fi'

/**
 * Password rules, defined once and shared by signup and password reset.
 *
 * The old rule was a single regex, `[A-Za-z\d@$!%*?&]{8,}` with lookaheads. Two
 * problems: it rejected any password containing a character outside that set
 * (so a strong passphrase with a hyphen or "#" failed), and on failure it built
 * a multi-line message with "\n" separators which collapsed to one run-on line
 * in HTML. Showing the rules as a live checklist means people can see what's
 * still missing while they type, instead of only after submitting.
 */
export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (value) => value.length >= 8 },
  { id: 'lower', label: 'One lowercase letter', test: (value) => /[a-z]/.test(value) },
  { id: 'upper', label: 'One uppercase letter', test: (value) => /[A-Z]/.test(value) },
  { id: 'digit', label: 'One number', test: (value) => /\d/.test(value) },
  {
    id: 'symbol',
    label: 'One symbol',
    // Any non-alphanumeric character counts, rather than a fixed shortlist
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
]

export const isPasswordValid = (value = '') => PASSWORD_RULES.every((rule) => rule.test(value))

export const firstUnmetRule = (value = '') =>
  PASSWORD_RULES.find((rule) => !rule.test(value))?.label

const PasswordRequirements = ({ value = '', className = '' }) => (
  <ul className={`grid grid-cols-1 gap-1.5 sm:grid-cols-2 ${className}`}>
    {PASSWORD_RULES.map((rule) => {
      const met = rule.test(value)

      return (
        <li
          key={rule.id}
          className={`flex items-center gap-1.5 text-xs transition-colors ${
            met ? 'text-emerald-700' : 'text-ink-500'
          }`}
        >
          <span
            className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full transition-colors ${
              met ? 'bg-emerald-600 text-white' : 'border border-ink-300'
            }`}
            aria-hidden="true"
          >
            {met && <FiCheck className="h-2.5 w-2.5" strokeWidth={3} />}
          </span>
          <span>{rule.label}</span>
          <span className="sr-only">{met ? ' — met' : ' — not yet met'}</span>
        </li>
      )
    })}
  </ul>
)

export default PasswordRequirements
