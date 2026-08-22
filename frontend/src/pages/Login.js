import React, { useContext, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { FiArrowRight } from 'react-icons/fi'

import SummaryApi from '../common'
import Context from '../context'
import AuthLayout from '../components/auth/AuthLayout'
import FormField from '../components/ui/FormField'
import PasswordInput from '../components/ui/PasswordInput'
import { setToken } from '../helpers/authToken'

const Login = () => {
  const [form, setForm] = useState({ email: '', password: '' })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const navigate = useNavigate()
  const location = useLocation()
  const { fetchUserDetails, fetchUserAddToCart } = useContext(Context)

  // Return people to wherever they were headed before being asked to sign in
  const redirectTo = location.state?.from || '/'

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((previous) => ({ ...previous, [name]: value }))
    setFormError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setFormError('')

    try {
      const response = await fetch(SummaryApi.SignIn.url, {
        method: SummaryApi.SignIn.method,
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form),
      })
      const result = await response.json()

      if (result?.success) {
        toast.success(result.message || 'Signed in')
        // Store token in localStorage for cross-site auth
        if (result.token) {
          setToken(result.token)
        }
        // Refresh session state before navigating, so the header renders the
        // signed-in state on the very first paint of the next page
        await Promise.all([fetchUserDetails?.(), fetchUserAddToCart?.()])
        navigate(redirectTo, { replace: true })
      } else {
        // Shown inline as well as in a toast — a toast alone is easy to miss,
        // and it disappears before someone using a screen reader reaches it
        setFormError(result?.message || 'Those details did not match an account.')
      }
    } catch (error) {
      setFormError('Could not reach the server. Please check your connection.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to track orders, save your cart and check out faster."
      footer={
        <p className="text-sm text-ink-600">
          New to Traditional Finds?{' '}
          <Link
            to="/signup"
            className="inline-flex items-center gap-1 font-semibold text-clay-700 transition-colors hover:text-clay-800"
          >
            Create an account
            <FiArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {formError}
          </div>
        )}

        <FormField id="login-email" label="Email address" required>
          <input
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            placeholder="you@example.com"
            className="input"
            required
          />
        </FormField>

        <div>
          <FormField id="login-password" label="Password" required>
            <PasswordInput
              name="password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              placeholder="Your password"
              required
            />
          </FormField>

          <div className="mt-2 text-right">
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-ink-600 transition-colors hover:text-clay-700"
            >
              Forgot your password?
            </Link>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary btn-lg w-full justify-center"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  )
}

export default Login
