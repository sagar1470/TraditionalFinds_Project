import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { FiAlertTriangle, FiArrowLeft } from 'react-icons/fi'

import SummaryApi from '../common'
import AuthLayout from '../components/auth/AuthLayout'
import FormField from '../components/ui/FormField'
import PasswordInput from '../components/ui/PasswordInput'
import PasswordRequirements, {
  firstUnmetRule,
  isPasswordValid,
} from '../components/auth/PasswordRequirements'
import { fetchWithAuth } from '../helpers/authToken'

/* ============================================================================
 * SECURITY WARNING — this flow is not safe to ship as-is.
 *
 * POST /api/forget-password is unauthenticated and accepts nothing but
 * { email, password }. The controller looks the user up by email and overwrites
 * their password hash immediately. There is no emailed reset link, no token, no
 * expiry, no OTP and no proof that the requester owns the address — so knowing
 * somebody's email address is enough to take over their account.
 *
 * Nothing on this page can fix that; an attacker would call the endpoint
 * directly. It has to be fixed on the server:
 *
 *   1. POST /forgot-password takes only an email. Generate a single-use token,
 *      store its hash with a short expiry against the user, and email the link.
 *      Always respond with the same message so the endpoint can't be used to
 *      discover which addresses are registered.
 *   2. POST /reset-password takes { token, password }. Verify the hash, check the
 *      expiry, set the new password, then invalidate the token and existing
 *      sessions.
 *   3. Rate-limit both routes.
 *
 * Until then this page deliberately makes no security claims and shows no
 * padlock or "secure" wording, because that would be misleading.
 * ==========================================================================*/

const ForgetPassword = () => {
  const navigate = useNavigate()

  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '' })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((previous) => ({ ...previous, [name]: value }))
    setErrors((previous) => ({ ...previous, [name]: '' }))
    setFormError('')
  }

  const validate = () => {
    const nextErrors = {}

    if (!form.email.trim()) {
      nextErrors.email = 'Please enter your email address.'
    }

    if (!form.password) {
      nextErrors.password = 'Please choose a new password.'
    } else if (!isPasswordValid(form.password)) {
      nextErrors.password = `Your password still needs: ${firstUnmetRule(form.password)?.toLowerCase()}.`
    }

    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'These passwords do not match.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')

    if (!validate()) return

    setSubmitting(true)
    try {
      const response = await fetchWithAuth(SummaryApi.ForgetPassword.url, {
        method: SummaryApi.ForgetPassword.method,
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: form.email.trim(), password: form.password }),
      })
      const result = await response.json()

      if (result?.success) {
        toast.success(result.message || 'Password updated. Please sign in.')
        navigate('/login')
      } else {
        setFormError(result?.message || 'Could not update the password.')
      }
    } catch (error) {
      setFormError('Could not reach the server. Please check your connection.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Enter the email address on your account along with the password you'd like to use."
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-clay-700 transition-colors hover:text-clay-800"
        >
          <FiArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to sign in
        </Link>
      }
    >
      {/* Developer-facing only. Deliberately not shown to end users, since
          spelling out the weakness in production would just advertise it. */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mb-6 flex gap-3 rounded-xl border border-brass-300 bg-brass-50 px-4 py-3">
          <FiAlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-brass-700"
            aria-hidden="true"
          />
          <div className="text-xs leading-relaxed text-brass-900">
            <p className="font-semibold">Development notice: this reset flow is insecure.</p>
            <p className="mt-1">
              The endpoint changes a password from an email address alone, with no token or
              ownership check, so any account can be taken over. See the comment at the top
              of <code>ForgotPassword.js</code> for what needs to change server-side.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {formError}
          </div>
        )}

        <FormField id="reset-email" label="Email address" error={errors.email} required>
          <input
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            placeholder="you@example.com"
            className="input"
          />
        </FormField>

        <div>
          <FormField id="reset-password" label="New password" error={errors.password} required>
            <PasswordInput
              name="password"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
              placeholder="Choose a new password"
            />
          </FormField>

          <PasswordRequirements value={form.password} className="mt-3" />
        </div>

        <FormField
          id="reset-confirm"
          label="Confirm new password"
          error={errors.confirmPassword}
          required
        >
          <PasswordInput
            name="confirmPassword"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={handleChange}
            placeholder="Re-enter the new password"
          />
        </FormField>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary btn-lg w-full justify-center"
        >
          {submitting ? 'Updating password…' : 'Update password'}
        </button>
      </form>
    </AuthLayout>
  )
}

export default ForgetPassword
